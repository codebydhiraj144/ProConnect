import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  applyToJob,
  getMyApplications,
  getJobApplicants,
  markApplicationRead,
  getRecruiterApplications,
  updateApplicationStatus,
} from "../controllers/application.controller.js";

const router = Router();

const resumeDir = "uploads/resumes";
if (!fs.existsSync(resumeDir)) {
  fs.mkdirSync(resumeDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, resumeDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const uploadResume = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error("Only PDF, DOC, and DOCX files are allowed"));
  },
});

router.post("/applications/apply", uploadResume.single("resume"), applyToJob);
router.get("/applications/my", getMyApplications);
router.get("/applications/job/:jobId", getJobApplicants);
router.get("/applications/recruiter", getRecruiterApplications);
router.patch("/applications/:applicationId/read", markApplicationRead);
router.patch("/applications/:applicationId/status", updateApplicationStatus);
export default router;