import Notification from "../models/notification.module.js";

export async function createNotification({
  recipientId,
  senderId = null,
  type,
  title,
  message,
  link = "/dashboard",
}) {
  if (!recipientId || !title || !message) return null;

  if (senderId && String(senderId) === String(recipientId)) {
    return null;
  }

  return Notification.create({
    recipientId,
    senderId,
    type,
    title,
    message,
    link,
    isRead: false,
  });
}