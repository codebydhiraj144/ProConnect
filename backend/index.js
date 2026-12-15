import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import postRoutes from "./routes/post.routes.js";
import userRoutes from "./routes/user.routes.js";
import jobRoutes from "./routes/job.routes.js";
import applicationRoutes from "./routes/application.routes.js";
import messageRoutes from "./routes/message.routes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { initChatSocket } from "./socket/chatSocket.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 9090;
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://dhiraj:dhiraj1234@linkedin-clone-db.rnwtdxt.mongodb.net/?appName=LinkedIn-Clone-DB";

app.use(cors());
app.use(express.json());
app.use(express.static("uploads"));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use(postRoutes);
app.use(userRoutes);
app.use(jobRoutes);
app.use(applicationRoutes);
app.use(messageRoutes);
app.use(notificationRoutes);

initChatSocket(server);

const start = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

start();