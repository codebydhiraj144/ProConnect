import { Router } from "express";
import {
  getConnectedUsers,
  getChatHistory,
  deleteMessage,
} from "../controllers/message.controller.js";

const router = Router();

// Matches frontend GET /connections?token=... and GET /messages/connections?token=...
router.get("/connections", getConnectedUsers);
router.get("/messages/connections", getConnectedUsers);

// Matches chat history fetch and delete for a message
router.get("/messages/:otherUserId", getChatHistory);
router.delete("/messages/:messageId", deleteMessage);

export default router;