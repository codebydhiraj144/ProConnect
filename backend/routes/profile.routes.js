// backend/routes/profile.routes.js
import express from 'express';
import { downloadResumePDF } from '../controllers/profile.controller.js';

const router = express.Router();

// Add your auth middleware here if needed
router.get('/download-resume', downloadResumePDF);

export default router;