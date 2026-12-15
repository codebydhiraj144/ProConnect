import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import Profile from "../models/profile.model.js";

const extractToken = (req) =>
  req.query?.token ||
  req.body?.token ||
  req.headers?.authorization?.replace(/^Bearer\s+/i, "") ||
  "";

const getUserFromToken = async (token) => {
  if (!token) return null;
  return await User.findOne({ token });
};

export const createJob = async (req, res) => {
  try {
    const {
      title,
      company,
      location,
      jobType,
      experienceLevel,
      batchEligibility,
      stipendOrSalary,
      requiredSkills,
      description,
    } = req.body;

    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters can post jobs" });
    }

    const finalCompany = (company || user.companyName || "").trim();
    if (!title?.trim() || !finalCompany || !description?.trim()) {
      return res.status(400).json({
        message: "Job title, company name, and description are required",
      });
    }

    const normalizedSkills = Array.isArray(requiredSkills)
      ? requiredSkills.map((s) => s.trim()).filter(Boolean)
      : typeof requiredSkills === "string"
      ? requiredSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const newJob = new Job({
      title: title.trim(),
      company: finalCompany,
      location: (location || "Remote").trim(),
      jobType: jobType === "Internship" ? "Internship" : "Full-Time",
      experienceLevel: (experienceLevel || "0–1 yrs (Fresher)").trim(),
      batchEligibility: (batchEligibility || "2026, 2027").trim(),
      stipendOrSalary: (stipendOrSalary || "").trim(),
      requiredSkills: normalizedSkills,
      description: description.trim(),
      postedBy: user._id,
    });

    await newJob.save();

    return res.status(201).json({
      message: "Job posted successfully",
      job: newJob,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getRecruiterJobs = async (req, res) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const jobs = await Job.find({ postedBy: user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ jobs });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAllJobs = async (req, res) => {
  try {
    const { search, jobType } = req.query;
    const filter = { status: "Open" };

    if (jobType && jobType !== "All") {
      filter.jobType = jobType;
    }

    if (search?.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { title: regex },
        { company: regex },
        { location: regex },
        { requiredSkills: regex },
      ];
    }

    const jobs = await Job.find(filter)
      .populate("postedBy", "name username companyName")
      .sort({ createdAt: -1 });

    return res.status(200).json({ jobs });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateJobStatus = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status } = req.body;
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    if (!["Open", "Closed"].includes(status)) {
      return res.status(400).json({ message: "Status must be Open or Closed" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.postedBy.toString() !== user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this job" });
    }

    job.status = status;
    await job.save();

    return res.status(200).json({
      message: `Job marked as ${status}`,
      job,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.postedBy.toString() !== user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this job" });
    }

    await Job.findByIdAndDelete(jobId);
    return res.status(200).json({ message: "Job deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const toggleSavedJob = async (req, res) => {
  try {
    const { jobId } = req.body;
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    if (!jobId) {
      return res.status(400).json({ message: "Job ID is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const profile = await Profile.findOne({ userId: user._id });
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    if (!Array.isArray(profile.savedJobs)) {
      profile.savedJobs = [];
    }

    const alreadySaved = profile.savedJobs.some(
      (id) => id.toString() === jobId.toString()
    );

    if (alreadySaved) {
      profile.savedJobs = profile.savedJobs.filter(
        (id) => id.toString() !== jobId.toString()
      );
    } else {
      profile.savedJobs.push(jobId);
    }

    await profile.save();

    return res.status(200).json({
      message: alreadySaved ? "Job removed from saved" : "Job saved successfully",
      savedJobs: profile.savedJobs,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getSavedJobs = async (req, res) => {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const profile = await Profile.findOne({ userId: user._id }).populate({
      path: "savedJobs",
      populate: { path: "postedBy", select: "name username companyName" },
    });

    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const validSavedJobs = (profile.savedJobs || []).filter(Boolean);

    return res.status(200).json({
      savedJobs: validSavedJobs,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};