import express from "express";
import Notification from "../models/notification.module.js";
import User from "../models/user.model.js";

const router = express.Router();

const extractToken = (req) =>
  req.query?.token ||
  req.body?.token ||
  req.headers?.authorization?.replace(/^Bearer\s+/i, "") ||
  "";

async function resolveUserId(token) {
  if (!token) return null;
  const user = await User.findOne({ token }).select("_id").lean();
  return user?._id || null;
}

// GET /notifications?token=...
router.get("/notifications", async (req, res) => {
  try {
    const userId = await resolveUserId(extractToken(req));
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const notifications = await Notification.find({ recipientId: userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.status(200).json({ notifications, unreadCount });
  } catch (err) {
    console.error("Error fetching notifications:", err);
    return res.status(500).json({ message: "Failed to load notifications" });
  }
});

// PATCH /notifications/:id/read
router.patch("/notifications/:id/read", async (req, res) => {
  try {
    const userId = await resolveUserId(extractToken(req));
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: userId },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Notification not found" });
    }

    return res.status(200).json({ notification: updated });
  } catch (err) {
    console.error("Error marking notification read:", err);
    return res.status(500).json({ message: "Failed to update notification" });
  }
});

// PATCH /notifications/read-all
router.patch("/notifications/read-all", async (req, res) => {
  try {
    const userId = await resolveUserId(extractToken(req));
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await Notification.updateMany(
      { recipientId: userId, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Error marking all notifications read:", err);
    return res.status(500).json({ message: "Failed to mark all as read" });
  }
});

export default router;