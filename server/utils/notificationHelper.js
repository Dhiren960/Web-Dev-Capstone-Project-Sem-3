const Notification = require('../models/Notification');

const createNotification = async ({ recipientId, type = 'system', title, message, link = '' }) => {
  if (!recipientId || !title || !message) return null;
  try {
    return await Notification.create({
      recipientId,
      type,
      title,
      message,
      link,
    });
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
};

module.exports = { createNotification };
