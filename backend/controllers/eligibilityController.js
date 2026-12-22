/**
 * ==========================================================================
 * Eligibility Controller
 * Evaluates student details deterministically against MongoDB scholarship rules.
 * Saves history in EligibilityRecords when the user is logged in.
 * ==========================================================================
 */

const Scholarship = require('../models/Scholarship');
const EligibilityRecord = require('../models/EligibilityRecord');
const { evaluateEligibility } = require('../utils/eligibilityEngine');
const { attachDeadlineInfo } = require('../utils/deadlineUtils');
const { isValidObjectId } = require('../utils/safeHelpers');

/**
 * POST /api/eligibility/check
 * Body: { student: {...}, scholarshipId?: "..." }
 * (Also accepts flat student fields directly in req.body)
 */
async function checkEligibility(req, res, next) {
  try {
    const body = req.body || {};
    const student = body.student && typeof body.student === 'object' ? body.student : body;
    const scholarshipId = body.scholarshipId || null;

    // Single-scholarship evaluation mode
    if (scholarshipId) {
      const query = isValidObjectId(scholarshipId) ? { _id: scholarshipId } : { slug: scholarshipId };
      const scholarship = await Scholarship.findOne(query);
      if (!scholarship) {
        return res.status(404).json({ success: false, message: 'Scholarship not found.' });
      }

      const evaluation = evaluateEligibility(student, scholarship);

      if (req.user) {
        await EligibilityRecord.create({
          userId: req.user._id,
          scholarshipId: scholarship._id,
          studentSnapshot: {
            state: student.state || '',
            category: student.category || '',
            course: student.course || '',
            educationLevel: student.educationLevel || '',
            annualFamilyIncome: student.annualFamilyIncome ?? student.familyIncome ?? null,
            previousMarks: student.previousMarks ?? student.percentage ?? null,
            collegeType: student.collegeType || '',
            gender: student.gender || ''
          },
          summary: {
            totalChecked: 1,
            eligibleCount: evaluation.status === 'Eligible' ? 1 : 0,
            needsVerificationCount: evaluation.status === 'Needs Verification' ? 1 : 0,
            notEligibleCount: evaluation.status === 'Not Eligible' ? 1 : 0
          },
          singleResult: {
            status: evaluation.status,
            matchedCriteria: evaluation.matchedCriteria,
            unmatchedCriteria: evaluation.unmatchedCriteria,
            missingInfo: evaluation.missingInfo
          }
        });
      }

      return res.json({
        success: true,
        scholarship: attachDeadlineInfo(scholarship),
        evaluation
      });
    }

    // Full national matching mode across all active schemes in MongoDB
    const scholarships = await Scholarship.find({ isActive: true }).sort({ isFeatured: -1, name: 1 });

    const results = scholarships.map((sch) => ({
      scholarship: attachDeadlineInfo(sch),
      evaluation: evaluateEligibility(student, sch)
    }));

    // Order: Eligible -> Needs Verification -> Not Eligible
    const statusOrder = { Eligible: 0, 'Needs Verification': 1, 'Not Eligible': 2 };
    results.sort((a, b) => {
      const diff = (statusOrder[a.evaluation.status] ?? 3) - (statusOrder[b.evaluation.status] ?? 3);
      if (diff !== 0) return diff;
      // Prioritize state-specific matches when student provided a state
      if (student.state) {
        const sLow = student.state.toLowerCase();
        const aExact = a.scholarship.stateApplicability.toLowerCase() === sLow ? 0 : 1;
        const bExact = b.scholarship.stateApplicability.toLowerCase() === sLow ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
      }
      return (b.scholarship.amountNumericEstimate || 0) - (a.scholarship.amountNumericEstimate || 0);
    });

    const summary = {
      totalChecked: results.length,
      eligibleCount: results.filter((r) => r.evaluation.status === 'Eligible').length,
      needsVerificationCount: results.filter((r) => r.evaluation.status === 'Needs Verification').length,
      notEligibleCount: results.filter((r) => r.evaluation.status === 'Not Eligible').length
    };

    if (req.user) {
      await EligibilityRecord.create({
        userId: req.user._id,
        studentSnapshot: {
          name: student.name || req.user.fullName,
          state: student.state || '',
          category: student.category || '',
          course: student.course || '',
          educationLevel: student.educationLevel || '',
          annualFamilyIncome: student.annualFamilyIncome ?? student.familyIncome ?? null,
          previousMarks: student.previousMarks ?? student.percentage ?? null,
          collegeType: student.collegeType || '',
          gender: student.gender || '',
          hasDisability: student.hasDisability ?? null,
          isDomicile: student.isDomicile ?? null,
          isMinority: student.isMinority ?? null
        },
        summary
      });
    }

    return res.json({
      success: true,
      summary,
      savedToHistory: Boolean(req.user),
      data: results
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/eligibility/history (Authenticated user's own history only)
 */
async function getEligibilityHistory(req, res, next) {
  try {
    const records = await EligibilityRecord.find({ userId: req.user._id })
      .populate('scholarshipId', 'name provider stateApplicability officialWebsite')
      .sort({ createdAt: -1 })
      .limit(20);

    return res.json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { checkEligibility, getEligibilityHistory };
