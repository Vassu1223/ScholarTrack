/**
 * ==========================================================================
 * Saved Scholarships Controller (Protected - User-Scoped)
 * Every user can only view, create, and delete their own saved scholarships.
 * ==========================================================================
 */

const SavedScholarship = require('../models/SavedScholarship');
const Scholarship = require('../models/Scholarship');
const Notification = require('../models/Notification');
const { attachDeadlineInfo } = require('../utils/deadlineUtils');
const { isValidObjectId } = require('../utils/safeHelpers');

/**
 * POST /api/saved-scholarships
 * Body: { scholarshipId, notes? }
 */
async function saveScholarship(req, res, next) {
  try {
    const { scholarshipId, notes } = req.body || {};
    if (!scholarshipId || !isValidObjectId(scholarshipId)) {
      return res.status(400).json({ success: false, message: 'A valid scholarshipId is required.' });
    }

    const scholarship = await Scholarship.findById(scholarshipId);
    if (!scholarship) {
      return res.status(404).json({ success: false, message: 'Scholarship not found.' });
    }

    const existing = await SavedScholarship.findOne({
      userId: req.user._id,
      scholarshipId: scholarship._id
    });
    if (existing) {
      return res.status(200).json({
        success: true,
        alreadySaved: true,
        message: 'Scholarship is already in your saved list.',
        data: existing
      });
    }

    const saved = await SavedScholarship.create({
      userId: req.user._id,
      scholarshipId: scholarship._id,
      notes: String(notes || '').slice(0, 500)
    });

    // Generate an in-app deadline reminder if deadline is verified and closing soon
    const enriched = attachDeadlineInfo(scholarship);
    if (
      enriched.deadlineStatus === 'Closing Soon' ||
      (enriched.daysRemaining !== null && enriched.daysRemaining >= 0 && enriched.daysRemaining <= 30)
    ) {
      await Notification.create({
        userId: req.user._id,
        scholarshipId: scholarship._id,
        type: 'deadline',
        title: `Deadline Reminder: ${scholarship.name.slice(0, 60)}`,
        message: `${enriched.daysRemaining} day(s) remaining (Last Date: ${enriched.lastDateFormatted}). Complete your documents and apply on the official portal.`
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Scholarship saved to your dashboard.',
      data: saved
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/saved-scholarships
 */
async function getSavedScholarships(req, res, next) {
  try {
    const items = await SavedScholarship.find({ userId: req.user._id })
      .populate('scholarshipId')
      .sort({ createdAt: -1 });

    const data = items
      .filter((item) => item.scholarshipId) // Skip orphaned refs
      .map((item) => ({
        savedId: item._id.toString(),
        notes: item.notes,
        savedAt: item.createdAt,
        scholarship: attachDeadlineInfo(item.scholarshipId)
      }));

    return res.json({
      success: true,
      count: data.length,
      data
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/saved-scholarships/:id
 * Accepts either SavedScholarship._id OR scholarshipId for convenience
 */
async function removeSavedScholarship(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid ID format.' });
    }

    const removed = await SavedScholarship.findOneAndDelete({
      userId: req.user._id,
      $or: [{ _id: id }, { scholarshipId: id }]
    });

    if (!removed) {
      return res.status(404).json({ success: false, message: 'Saved scholarship not found.' });
    }

    return res.json({
      success: true,
      message: 'Scholarship removed from your saved list.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { saveScholarship, getSavedScholarships, removeSavedScholarship };
