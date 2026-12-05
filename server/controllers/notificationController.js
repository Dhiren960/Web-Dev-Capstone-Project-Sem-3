const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get notifications for logged-in user
// @route   GET /api/notifications
// @access  Private
const getNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipientId: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ recipientId: req.user._id, isRead: false }),
  ]);

  res.json({
    success: true,
    notifications,
    unreadCount,
  });
});

// @desc    Mark a single notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findById(req.params.id);
  if (!notif) {
    throw new ApiError(404, 'Notification not found.');
  }
  if (!notif.recipientId.equals(req.user._id)) {
    throw new ApiError(403, 'Not authorized to update this notification.');
  }

  notif.isRead = true;
  await notif.save();

  res.json({ success: true, notification: notif });
});

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientId: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.json({ success: true, message: 'All notifications marked as read.' });
});

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = asyncHandler(async (req, res) => {
  const notif = await Notification.findById(req.params.id);
  if (!notif) {
    throw new ApiError(404, 'Notification not found.');
  }
  if (!notif.recipientId.equals(req.user._id)) {
    throw new ApiError(403, 'Not authorized to delete this notification.');
  }

  await notif.deleteOne();
  res.json({ success: true, message: 'Notification removed.' });
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
