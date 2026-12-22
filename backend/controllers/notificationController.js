/**
 * ==========================================================================
 * Notifications Controller (Protected - User-Scoped)
 * In-app deadline reminders & application alerts.
 * ==========================================================================
 */

const Notification = require('../models/Notification');
const { isValidObjectId } = require('../utils/safeHelpers');

async function getNotifications(req, res, next) {
  try {
    const list = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40);
    const unreadCount = list.filter((n) => !n.isRead).length;

    return res.json({
      success: true,
      count: list.length,
      unreadCount,
      data: list
    });
  } catch (err) {
    next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    const updated = await Notification.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getNotifications, markAsRead, markAllRead };
