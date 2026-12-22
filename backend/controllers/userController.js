/**
 * ==========================================================================
 * User Controller (Protected - User-Scoped)
 * Profile management and aggregated real-database dashboard summary.
 * ==========================================================================
 */

const Scholarship = require('../models/Scholarship');
const SavedScholarship = require('../models/SavedScholarship');
const Application = require('../models/Application');
const DocumentChecklist = require('../models/DocumentChecklist');
const Notification = require('../models/Notification');
const EligibilityRecord = require('../models/EligibilityRecord');
const { evaluateEligibility } = require('../utils/eligibilityEngine');
const { attachDeadlineInfo } = require('../utils/deadlineUtils');
const { validateProfileUpdate } = require('../utils/validators');
const { DOCUMENT_GUIDES } = require('../seed/documentsData');

/**
 * GET /api/users/profile
 */
async function getProfile(req, res) {
  return res.json({
    success: true,
    data: req.user.toSafeJSON()
  });
}

/**
 * PUT /api/users/profile
 */
async function updateProfile(req, res, next) {
  try {
    const check = validateProfileUpdate(req.body);
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: check.errors[0],
        errors: check.errors
      });
    }

    Object.assign(req.user, check.data);
    await req.user.save();

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: req.user.toSafeJSON()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/users/dashboard
 * Computes dashboard metrics entirely from authenticated user's MongoDB records.
 */
async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user._id;
    const studentProfile = req.user.toSafeJSON();

    const [scholarships, savedDocs, applications, checklistItems, notifications, recentChecks] =
      await Promise.all([
        Scholarship.find({ isActive: true }),
        SavedScholarship.find({ userId }).populate('scholarshipId').sort({ createdAt: -1 }),
        Application.find({ userId }).populate('scholarshipId').sort({ updatedAt: -1 }),
        DocumentChecklist.find({ userId }),
        Notification.find({ userId }).sort({ createdAt: -1 }).limit(15),
        EligibilityRecord.find({ userId }).sort({ createdAt: -1 }).limit(5)
      ]);

    // Evaluate real eligibility against database schemes
    const evaluated = scholarships.map((sch) => ({
      scholarship: attachDeadlineInfo(sch),
      evaluation: evaluateEligibility(studentProfile, sch)
    }));

    const eligibleList = evaluated.filter((r) => r.evaluation.status === 'Eligible');
    const needsVerifList = evaluated.filter((r) => r.evaluation.status === 'Needs Verification');

    const saved = savedDocs
      .filter((s) => s.scholarshipId)
      .map((s) => ({
        savedId: s._id.toString(),
        savedAt: s.createdAt,
        scholarship: attachDeadlineInfo(s.scholarshipId)
      }));

    // Upcoming verified deadlines (saved or matching)
    const upcomingDeadlines = evaluated
      .filter(
        (r) =>
          (r.evaluation.status === 'Eligible' ||
            saved.some((s) => s.scholarship._id.toString() === r.scholarship._id.toString())) &&
          (r.scholarship.deadlineStatus === 'Open' || r.scholarship.deadlineStatus === 'Closing Soon' || r.scholarship.deadlineStatus === 'Upcoming') &&
          r.scholarship.daysRemaining !== null &&
          r.scholarship.daysRemaining >= 0
      )
      .sort((a, b) => a.scholarship.daysRemaining - b.scholarship.daysRemaining)
      .slice(0, 5)
      .map((r) => r.scholarship);

    // Document readiness summary
    const statusMap = {};
    checklistItems.forEach((item) => {
      statusMap[item.docKey] = item;
    });
    const docsReady = DOCUMENT_GUIDES.filter((g) => {
      const s = statusMap[g.docKey]?.status;
      return s === 'Ready' || s === 'Uploaded' || s === 'Verified';
    }).length;

    // Sort matches: state-specific first, then highest estimate
    const sLow = (studentProfile.state || '').toLowerCase();
    const topMatches = [...eligibleList, ...needsVerifList]
      .sort((a, b) => {
        if (a.evaluation.status !== b.evaluation.status) {
          return a.evaluation.status === 'Eligible' ? -1 : 1;
        }
        const aState = a.scholarship.stateApplicability.toLowerCase() === sLow ? 0 : 1;
        const bState = b.scholarship.stateApplicability.toLowerCase() === sLow ? 0 : 1;
        if (aState !== bState) return aState - bState;
        return (b.scholarship.amountNumericEstimate || 0) - (a.scholarship.amountNumericEstimate || 0);
      })
      .slice(0, 8);

    // Recent activity feed built from real DB records
    const recentActivity = [
      ...applications.slice(0, 4).map((a) => ({
        type: 'application',
        title: `Tracked: ${a.scholarshipId ? a.scholarshipId.name : 'Scholarship'}`,
        subtitle: `Stage: ${a.currentStage} (${a.statusVerificationLabel})`,
        timestamp: a.updatedAt
      })),
      ...saved.slice(0, 3).map((s) => ({
        type: 'saved',
        title: `Saved: ${s.scholarship.name}`,
        subtitle: s.scholarship.provider,
        timestamp: s.savedAt
      })),
      ...recentChecks.slice(0, 3).map((c) => ({
        type: 'eligibility',
        title: `Eligibility Check Completed`,
        subtitle: `${c.summary.eligibleCount} Eligible • ${c.summary.needsVerificationCount} Needs Verification`,
        timestamp: c.createdAt
      }))
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    return res.json({
      success: true,
      data: {
        user: studentProfile,
        stats: {
          totalActiveSchemes: scholarships.length,
          eligibleCount: eligibleList.length,
          needsVerificationCount: needsVerifList.length,
          totalMatchingCount: eligibleList.length + needsVerifList.length,
          savedCount: saved.length,
          activeApplicationsCount: applications.filter((a) => a.currentStage !== 'Rejected' && a.currentStage !== 'Scholarship Disbursed').length,
          totalApplicationsCount: applications.length,
          upcomingDeadlinesCount: upcomingDeadlines.length,
          documentsReadyCount: docsReady,
          documentsTotalCount: DOCUMENT_GUIDES.length,
          unreadNotificationsCount: notifications.filter((n) => !n.isRead).length
        },
        topMatches,
        savedScholarships: saved.slice(0, 6),
        applications: applications
          .filter((a) => a.scholarshipId)
          .slice(0, 5)
          .map((a) => ({
            ...a.toObject(),
            scholarship: attachDeadlineInfo(a.scholarshipId)
          })),
        upcomingDeadlines,
        recentActivity,
        notifications
      }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile, getDashboardSummary };
