import express from 'express';

import cors from 'cors';

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import postRoutes from "./routes/post.routes.js";
import userRoutes from "./routes/user.routes.js";
import path from 'path';
import profileRoutes from './routes/profile.routes.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json()); 
app.use(postRoutes);
app.use(userRoutes)
app.use(express.static("uploads"))
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/profile', profileRoutes);

const start = async() =>{
    const connectDB = await mongoose.connect("mongodb+srv://dhiraj:dhiraj1234@linkedin-clone-db.rnwtdxt.mongodb.net/?appName=LinkedIn-Clone-DB")
     app.listen(9090, () =>{
        console.log("server is running on port 9090")
     })

} 
start();