/**
 * ==========================================================================
 * Admin Controller (Protected - Admin Role Required)
 * Platform metrics, user management, contact messages, and doc verification.
 * ==========================================================================
 */

const User = require('../models/User');
const Scholarship = require('../models/Scholarship');
const ScholarshipSource = require('../models/ScholarshipSource');
const Application = require('../models/Application');
const SavedScholarship = require('../models/SavedScholarship');
const ContactMessage = require('../models/ContactMessage');
const DocumentChecklist = require('../models/DocumentChecklist');
const { isValidObjectId } = require('../utils/safeHelpers');

/**
 * GET /api/admin/overview
 */
async function getAdminOverview(req, res, next) {
  try {
    const [
      totalScholarships,
      activeScholarships,
      centralSchemes,
      stateSchemes,
      utSchemes,
      privateSchemes,
      pendingVerification,
      expiredSchemes,
      totalUsers,
      totalApplications,
      totalSaved,
      totalSources,
      openMessages
    ] = await Promise.all([
      Scholarship.countDocuments(),
      Scholarship.countDocuments({ isActive: true }),
      Scholarship.countDocuments({ providerCategory: { $in: ['Central Government', 'NSP Scheme'] } }),
      Scholarship.countDocuments({ providerCategory: 'State Government' }),
      Scholarship.countDocuments({ providerCategory: 'UT Government' }),
      Scholarship.countDocuments({
        providerCategory: { $in: ['Private / CSR', 'NGO / Foundation / Trust', 'Bank Education Scholarship', 'University / College'] }
      }),
      Scholarship.countDocuments({ verificationStatus: { $in: ['Verification Pending', 'Not Verified'] } }),
      Scholarship.countDocuments({ verificationStatus: 'Expired' }),
      User.countDocuments(),
      Application.countDocuments(),
      SavedScholarship.countDocuments(),
      ScholarshipSource.countDocuments(),
      ContactMessage.countDocuments({ status: 'New' })
    ]);

    return res.json({
      success: true,
      data: {
        totalScholarships,
        activeScholarships,
        centralSchemes,
        stateSchemes,
        utSchemes,
        privateSchemes,
        pendingVerification,
        expiredSchemes,
        totalUsers,
        totalApplications,
        totalSaved,
        totalSources,
        openMessages
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/users
 */
async function listUsers(req, res, next) {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 }).limit(200);
    return res.json({
      success: true,
      count: users.length,
      data: users.map((u) => ({
        ...u.toSafeJSON(),
        isActive: u.isActive,
        lastLoginAt: u.lastLoginAt
      }))
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/users/:id
 */
async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    // Prevent admin from locking themselves out
    if (user._id.toString() === req.user._id.toString() && req.body.isActive === false) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account.' });
    }

    if (req.body.role && ['student', 'admin'].includes(req.body.role)) {
      user.role = req.body.role;
    }
    if (typeof req.body.isActive === 'boolean') {
      user.isActive = req.body.isActive;
    }
    await user.save({ validateBeforeSave: false });

    return res.json({
      success: true,
      message: 'User updated successfully.',
      data: { ...user.toSafeJSON(), isActive: user.isActive }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/messages
 */
async function listContactMessages(req, res, next) {
  try {
    const messages = await ContactMessage.find({}).sort({ createdAt: -1 }).limit(100);
    return res.json({ success: true, count: messages.length, data: messages });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/messages/:id
 */
async function updateContactStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }
    const { status } = req.body || {};
    if (!['New', 'Reviewed', 'Resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }
    const updated = await ContactMessage.findByIdAndUpdate(id, { status }, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Message not found.' });
    return res.json({ success: true, message: 'Message status updated.', data: updated });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/documents/:id/verify
 * Allows an authorized admin to explicitly verify a user's document item.
 */
async function verifyUserDocument(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid document checklist ID.' });
    }
    const item = await DocumentChecklist.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'Verified',
          verifiedNote: `Verified by admin ${req.user.fullName} on ${new Date().toLocaleDateString('en-IN')}`
        }
      },
      { new: true }
    );
    if (!item) return res.status(404).json({ success: false, message: 'Document item not found.' });
    return res.json({ success: true, message: 'Document marked as Verified.', data: item });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminOverview,
  listUsers,
  updateUserStatus,
  listContactMessages,
  updateContactStatus,
  verifyUserDocument
};
