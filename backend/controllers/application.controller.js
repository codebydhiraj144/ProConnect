import Application from "../models/application.model.js";
import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import { createNotification } from "../utils/createNotification.js";

const extractToken = (req) =>
  req.query?.token ||
  req.body?.token ||
  req.headers?.authorization?.replace(/^Bearer\s+/i, "") ||
  "";

const getUserFromToken = async (token) => {
  if (!token) return null;
  return await User.findOne({ token });
};

export const applyToJob = async (req, res) => {
  try {
    const token = extractToken(req);
    const { jobId, coverNote } = req.body;

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!jobId) {
      return res.status(400).json({ message: "Job ID is required" });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.status !== "Open") {
      return res.status(400).json({ message: "This job is closed for applications" });
    }

    if (job.postedBy.toString() === user._id.toString()) {
      return res.status(400).json({ message: "You cannot apply to your own job post" });
    }

    const existing = await Application.findOne({
      jobId: job._id,
      applicantId: user._id,
    });

    if (existing) {
      return res.status(409).json({ message: "You have already applied to this job" });
    }

    let uploadedResumeUrl = "";
    let uploadedResumeName = "";

    if (req.file) {
      uploadedResumeUrl = `/uploads/resumes/${req.file.filename}`;
      uploadedResumeName = req.file.originalname;
    } else if (req.body?.useProfileResume === "true" || req.body?.resumeUrl) {
      uploadedResumeUrl =
        (req.body?.resumeUrl || "").trim() ||
        (user.username ? `/resume-preview/${user.username}` : "");
      uploadedResumeName = "CareerLoop Resume";
    }

    const application = new Application({
      jobId: job._id,
      applicantId: user._id,
      recruiterId: job.postedBy,
      coverNote: (coverNote || "").trim(),
      resumeUrl: uploadedResumeUrl,
      resumeName: uploadedResumeName,
      status: "Applied",
      isRead: false,
    });

    await application.save();

    await createNotification({
      recipientId: job.postedBy,
      senderId: user._id,
      type: "JOB_APPLIED",
      title: "New Job Application",
      message: `${user.name} applied for ${job.title} at ${job.company}.`,
      link: "/recruiter/jobs",
    });

    return res.status(201).json({
      message: "Application submitted successfully",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already applied to this job" });
    }
    return res.status(500).json({ message: error.message });
  }
};

export const getMyApplications = async (req, res) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const applications = await Application.find({ applicantId: user._id })
      .populate("jobId", "title company location jobType stipendOrSalary status")
      .sort({ createdAt: -1 });

    const appliedJobIds = applications
      .filter((app) => app.jobId)
      .map((app) =>
        app.jobId._id ? app.jobId._id.toString() : app.jobId.toString()
      );

    return res.status(200).json({ applications, appliedJobIds });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getJobApplicants = async (req, res) => {
  try {
    const token = extractToken(req);
    const { jobId } = req.params;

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
      return res.status(403).json({ message: "Not authorized to view applicants for this job" });
    }

    const applications = await Application.find({ jobId })
      .populate("applicantId", "name username email profilePicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({ applications });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const markApplicationRead = async (req, res) => {
  try {
    const token = extractToken(req);
    const { applicationId } = req.params;

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.recruiterId.toString() !== user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this application" });
    }

    application.isRead = true;
    await application.save();

    const job = await Job.findById(application.jobId).select("title company");

    await createNotification({
      recipientId: application.applicantId,
      senderId: user._id,
      type: "APPLICATION_READ",
      title: "Application Viewed",
      message: `${user.name} viewed your application for ${job?.title || "a job"}${job?.company ? ` at ${job.company}` : ""}.`,
      link: "/jobs",
    });

    return res.status(200).json({
      message: "Application marked as read",
      application,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getRecruiterApplications = async (req, res) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const applications = await Application.find({ recruiterId: user._id })
      .populate("applicantId", "name username email profilePicture")
      .populate("jobId", "title company location jobType")
      .sort({ createdAt: -1 });

    const groupedByJob = {};
    for (const app of applications) {
      if (!app.jobId) continue;
      const jobKey = app.jobId._id ? app.jobId._id.toString() : app.jobId.toString();
      if (!groupedByJob[jobKey]) {
        groupedByJob[jobKey] = [];
      }
      groupedByJob[jobKey].push(app);
    }

    const unreadTotal = applications.filter((a) => !a.isRead).length;

    return res.status(200).json({
      applications,
      groupedByJob,
      totalApplications: applications.length,
      unreadTotal,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateApplicationStatus = async (req, res) => {
  try {
    const token = extractToken(req);
    const { applicationId } = req.params;
    const { status } = req.body;

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required" });
    }

    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const allowedStatuses = ["Applied", "Shortlisted", "Rejected"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid status. Must be Applied, Shortlisted, or Rejected",
      });
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.recruiterId.toString() !== user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this application" });
    }

    application.status = status;
    if (status === "Shortlisted" || status === "Rejected") {
      application.isRead = true;
    }

    await application.save();

    const job = await Job.findById(application.jobId).select("title company");

    await createNotification({
      recipientId: application.applicantId,
      senderId: user._id,
      type: "APPLICATION_STATUS",
      title: `Application ${status}`,
      message: `Your application for ${job?.title || "a job"}${job?.company ? ` at ${job.company}` : ""} is now ${status}.`,
      link: "/jobs",
    });

    return res.status(200).json({
      message: `Application marked as ${status}`,
      application,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};