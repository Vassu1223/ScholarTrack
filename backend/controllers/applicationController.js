/**
 * ==========================================================================
 * Application Process Tracker Controller (Protected - User-Scoped)
 * Manages the 10-stage scholarship application tracker.
 *
 * Honesty Rule:
 * - Student updates are ALWAYS marked "User Updated".
 * - Only admins/authorized verifiers may set "Officially Verified".
 * ==========================================================================
 */

const Application = require('../models/Application');
const Scholarship = require('../models/Scholarship');
const Notification = require('../models/Notification');
const { attachDeadlineInfo } = require('../utils/deadlineUtils');
const { isValidObjectId } = require('../utils/safeHelpers');

const STAGE_NEXT_STEPS = {
  'Scholarship Selected': 'Run the Eligibility Checker and review required documents.',
  'Eligibility Checked': 'Gather all mandatory certificates and verify bank NPCI DBT seeding.',
  'Documents Prepared': 'Visit the official portal link and start your registration.',
  'Application Started': 'Complete all form sections accurately and submit before the deadline.',
  'Applied on Official Portal': 'Submit required hard copies / verification request to your institute nodal officer.',
  'Institute Verification': 'Follow up with your college scholarship cell to ensure timely forwarding.',
  'Department Verification': 'Track status on the official government/provider portal using your reference ID.',
  Approved: 'Monitor your Aadhaar-seeded bank account for sanction & disbursement notice.',
  Rejected: 'Review the rejection reason on the official portal and check if correction/appeal window is open.',
  'Scholarship Disbursed': 'Confirm receipt in your bank passbook and keep records for renewal next year.'
};

/**
 * POST /api/applications
 * Body: { scholarshipId, currentStage?, applicationReference?, notes?, appliedDate? }
 */
async function createApplication(req, res, next) {
  try {
    const { scholarshipId, currentStage, applicationReference, notes, appliedDate } = req.body || {};
    if (!scholarshipId || !isValidObjectId(scholarshipId)) {
      return res.status(400).json({ success: false, message: 'A valid scholarshipId is required.' });
    }

    const scholarship = await Scholarship.findById(scholarshipId);
    if (!scholarship) {
      return res.status(404).json({ success: false, message: 'Scholarship not found.' });
    }

    const existing = await Application.findOne({ userId: req.user._id, scholarshipId: scholarship._id });
    if (existing) {
      await existing.populate('scholarshipId');
      return res.status(200).json({
        success: true,
        alreadyExists: true,
        message: 'This scholarship is already in My Applications.',
        data: existing
      });
    }

    const stage = Application.STAGES.includes(currentStage) ? currentStage : 'Scholarship Selected';

    const app = await Application.create({
      userId: req.user._id,
      scholarshipId: scholarship._id,
      currentStage: stage,
      statusVerificationLabel: 'User Updated',
      applicationReference: String(applicationReference || '').trim().slice(0, 80),
      appliedDate: appliedDate ? new Date(appliedDate) : null,
      notes: String(notes || '').trim().slice(0, 1000),
      nextStep: STAGE_NEXT_STEPS[stage] || 'Check official portal instructions.',
      timeline: [
        {
          stage,
          updatedAt: new Date(),
          sourceLabel: 'User Updated',
          note: notes ? String(notes).trim().slice(0, 300) : 'Added to My Applications tracker.'
        }
      ]
    });

    await app.populate('scholarshipId');

    await Notification.create({
      userId: req.user._id,
      scholarshipId: scholarship._id,
      type: 'application',
      title: 'Application Tracking Started',
      message: `Added "${scholarship.name}" to My Applications (Status: ${stage} — User Updated).`
    });

    return res.status(201).json({
      success: true,
      message: 'Scholarship added to My Applications.',
      data: {
        ...app.toObject(),
        scholarship: attachDeadlineInfo(app.scholarshipId)
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/applications
 */
async function getApplications(req, res, next) {
  try {
    const apps = await Application.find({ userId: req.user._id })
      .populate('scholarshipId')
      .sort({ updatedAt: -1 });

    const data = apps
      .filter((a) => a.scholarshipId)
      .map((a) => ({
        ...a.toObject(),
        scholarship: attachDeadlineInfo(a.scholarshipId)
      }));

    return res.json({
      success: true,
      count: data.length,
      stages: Application.STAGES,
      data
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/applications/:id
 */
async function getApplicationById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const app = await Application.findOne({ _id: id, userId: req.user._id }).populate('scholarshipId');
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application record not found.' });
    }

    return res.json({
      success: true,
      stages: Application.STAGES,
      data: {
        ...app.toObject(),
        scholarship: app.scholarshipId ? attachDeadlineInfo(app.scholarshipId) : null
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/applications/:id
 * Allows user to manually update stage, notes, reference number, appliedDate.
 * Always stamps "User Updated" for student updates.
 */
async function updateApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const app = await Application.findOne({ _id: id, userId: req.user._id });
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application record not found.' });
    }

    const { currentStage, notes, applicationReference, appliedDate, stageNote } = req.body || {};

    if (currentStage !== undefined) {
      if (!Application.STAGES.includes(currentStage)) {
        return res.status(400).json({
          success: false,
          message: `Invalid stage. Allowed stages: ${Application.STAGES.join(', ')}`
        });
      }
      if (currentStage !== app.currentStage) {
        app.currentStage = currentStage;
        app.statusVerificationLabel = 'User Updated';
        app.nextStep = STAGE_NEXT_STEPS[currentStage] || app.nextStep;
        app.timeline.push({
          stage: currentStage,
          updatedAt: new Date(),
          sourceLabel: 'User Updated',
          note: String(stageNote || notes || `Stage updated to ${currentStage}.`).slice(0, 500)
        });
      }
    }

    if (notes !== undefined) app.notes = String(notes).trim().slice(0, 1000);
    if (applicationReference !== undefined) {
      app.applicationReference = String(applicationReference).trim().slice(0, 80);
    }
    if (appliedDate !== undefined) {
      app.appliedDate = appliedDate ? new Date(appliedDate) : null;
    }

    await app.save();
    await app.populate('scholarshipId');

    return res.json({
      success: true,
      message: 'Application tracker updated (labeled User Updated).',
      data: {
        ...app.toObject(),
        scholarship: app.scholarshipId ? attachDeadlineInfo(app.scholarshipId) : null
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/applications/:id
 */
async function deleteApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }
    const deleted = await Application.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Application record not found.' });
    }
    return res.json({ success: true, message: 'Application removed from tracker.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createApplication,
  getApplications,
  getApplicationById,
  updateApplication,
  deleteApplication
};
