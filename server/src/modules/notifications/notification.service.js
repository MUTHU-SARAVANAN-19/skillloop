// In-app notifications. Other services call notify() after important events.
const Notification = require('../../models/Notification');
const ApiError = require('../../utils/ApiError');
const { getSkip, pageResult } = require('../../utils/pagination');

async function notify({ userId, type, message, link = '', relatedEntityId = null }) {
  await Notification.create({ userId, type, message, link, relatedEntityId });
}

async function listNotifications(userId, { unread, page, limit }) {
  const filter = { userId };
  if (unread === 'true') filter.isRead = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(getSkip({ page, limit })).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);
  return { ...pageResult(items, total, { page, limit }), unreadCount };
}

async function markRead(userId, id) {
  // Matching on userId too means you can only mark your own notifications.
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { isRead: true },
    { returnDocument: 'after' },
  );
  if (!notification) throw new ApiError(404, 'Notification not found');
  return notification;
}

async function markAllRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
}

module.exports = { notify, listNotifications, markRead, markAllRead };
