import { Server } from "socket.io";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { areUsersConnected } from "../utils/areUsersConnected.js";

const onlineUsers = new Map(); // userId -> Set(socketId)

const emitOnlineUsers = (io) => {
  io.emit("online_users", Array.from(onlineUsers.keys()));
};

export const initChatSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    socket.on("register_user", async ({ token }) => {
      try {
        if (!token) return;
        const user = await User.findOne({ token }).select("_id");
        if (!user) return;

        const userIdStr = String(user._id);
        socket.data.userId = userIdStr;
        socket.join(userIdStr);

        if (!onlineUsers.has(userIdStr)) {
          onlineUsers.set(userIdStr, new Set());
        }
        onlineUsers.get(userIdStr).add(socket.id);
        emitOnlineUsers(io);
      } catch (err) {
        console.error("Socket register error:", err.message);
      }
    });

    socket.on("send_message", async ({ token, receiverId, text }) => {
      try {
        const cleanText = (text || "").trim();
        if (!token || !receiverId || !cleanText) {
          socket.emit("message_error", {
            message: "Receiver and message text are required",
          });
          return;
        }

        const sender = await User.findOne({ token }).select("_id");
        if (!sender) {
          socket.emit("message_error", { message: "Invalid user session" });
          return;
        }

        const connected = await areUsersConnected(sender._id, receiverId);
        if (!connected) {
          socket.emit("message_error", {
            message: "Messaging is only available for accepted connections",
          });
          return;
        }

        const savedMessage = await Message.create({
          senderId: sender._id,
          receiverId,
          text: cleanText,
        });

        io.to(String(sender._id)).emit("receive_message", savedMessage);
        io.to(String(receiverId)).emit("receive_message", savedMessage);
      } catch (err) {
        socket.emit("message_error", { message: "Failed to send message" });
      }
    });

    socket.on("mark_seen", async ({ token, senderId }) => {
      try {
        if (!token || !senderId) return;
        const receiver = await User.findOne({ token }).select("_id");
        if (!receiver) return;

        await Message.updateMany(
          { senderId, receiverId: receiver._id, seen: false },
          { $set: { seen: true, seenAt: new Date() } }
        );

        io.to(String(senderId)).emit("messages_seen", {
          byUserId: String(receiver._id),
        });
      } catch (err) {
        console.error("Mark seen error:", err.message);
      }
    });

    socket.on("delete_message", async ({ token, messageId }) => {
      try {
        if (!token || !messageId) return;
        const user = await User.findOne({ token }).select("_id");
        if (!user) return;

        const msg = await Message.findById(messageId);
        if (!msg) {
          io.to(String(user._id)).emit("message_deleted", { messageId });
          return;
        }

        if (String(msg.senderId) !== String(user._id)) {
          socket.emit("message_error", {
            message: "You can only delete your own messages",
          });
          return;
        }

        await Message.findByIdAndDelete(messageId);
        io.to(String(msg.senderId)).emit("message_deleted", { messageId });
        io.to(String(msg.receiverId)).emit("message_deleted", { messageId });
      } catch (err) {
        console.error("Delete message socket error:", err.message);
      }
    });

    socket.on("disconnect", () => {
      const userIdStr = socket.data.userId;
      if (userIdStr && onlineUsers.has(userIdStr)) {
        const sockets = onlineUsers.get(userIdStr);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userIdStr);
        }
        emitOnlineUsers(io);
      }
    });
  });

  return io;
};