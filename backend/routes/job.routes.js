import { Router } from "express";
import {
  createJob,
  getRecruiterJobs,
  getAllJobs,
  deleteJob,
  toggleSavedJob,
  getSavedJobs,
} from "../controllers/job.controller.js";

const router = Router();

router.post("/jobs/create", createJob);
router.get("/jobs/recruiter", getRecruiterJobs);
router.get("/jobs/all", getAllJobs);
router.delete("/jobs/:jobId", deleteJob);
router.post('/toggle_saved_job', toggleSavedJob);
router.get('/get_saved_jobs', getSavedJobs);
export default router;