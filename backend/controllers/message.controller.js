import Message from "../models/message.model.js";
import Profile from "../models/profile.model.js";
import User from "../models/user.model.js";
import ConnectionRequest from "../models/connections.model.js";
import { areUsersConnected } from "../utils/areUsersConnected.js";

const extractToken = (req) =>
  req.query?.token ||
  req.body?.token ||
  req.headers?.authorization?.replace(/^Bearer\s+/i, "") ||
  "";

export const getConnectedUsers = async (req, res) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const currentUser = await User.findOne({ token }).select("_id");
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Backfill any already-accepted ConnectionRequest records into Profile.connections
    const acceptedRequests = await ConnectionRequest.find({
      status_accepted: true,
      $or: [{ userId: currentUser._id }, { connectionId: currentUser._id }],
    }).lean();

    if (acceptedRequests.length > 0) {
      const peerIds = acceptedRequests.map((connReq) =>
        String(connReq.userId) === String(currentUser._id)
          ? connReq.connectionId
          : connReq.userId
      );

      await Profile.findOneAndUpdate(
        { userId: currentUser._id },
        { $addToSet: { connections: { $each: peerIds } } },
        { upsert: true }
      );

      await Promise.all(
        peerIds.map((peerId) =>
          Profile.findOneAndUpdate(
            { userId: peerId },
            { $addToSet: { connections: currentUser._id } },
            { upsert: true }
          )
        )
      );
    }

    const profile = await Profile.findOne({ userId: currentUser._id }).populate(
      "connections",
      "name username email profilepicture role companyName"
    );

    const connections = profile?.connections || [];

    const enriched = await Promise.all(
      connections.map(async (otherUser) => {
        const lastMessage = await Message.findOne({
          $or: [
            { senderId: currentUser._id, receiverId: otherUser._id },
            { senderId: otherUser._id, receiverId: currentUser._id },
          ],
        })
          .sort({ createdAt: -1 })
          .lean();

        const unreadCount = await Message.countDocuments({
          senderId: otherUser._id,
          receiverId: currentUser._id,
          seen: false,
        });

        return {
          user: otherUser,
          lastMessage: lastMessage || null,
          unreadCount,
        };
      })
    );

    return res.status(200).json({ conversations: enriched });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getChatHistory = async (req, res) => {
  try {
    const { otherUserId } = req.params;
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const currentUser = await User.findOne({ token }).select("_id");
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const connected = await areUsersConnected(currentUser._id, otherUserId);
    if (!connected) {
      return res.status(403).json({
        message: "You can only view or send messages to connected users",
      });
    }

    const messages = await Message.find({
      $or: [
        { senderId: currentUser._id, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUser._id },
      ],
    }).sort({ createdAt: 1 });

    await Message.updateMany(
      { senderId: otherUserId, receiverId: currentUser._id, seen: false },
      { $set: { seen: true, seenAt: new Date() } }
    );

    return res.status(200).json({ messages });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const currentUser = await User.findOne({ token }).select("_id");
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const msg = await Message.findById(messageId);
    if (!msg) {
      return res.status(404).json({ message: "Message not found" });
    }

    if (String(msg.senderId) !== String(currentUser._id)) {
      return res.status(403).json({ message: "You can only delete your own messages" });
    }

    await Message.findByIdAndDelete(messageId);
    return res.status(200).json({ message: "Message deleted", messageId });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};