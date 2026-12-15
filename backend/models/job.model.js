import mongoose from "mongoose";

const JobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  company: {
    type: String,
    required: true,
    trim: true,
  },
  location: {
    type: String,
    default: "Remote",
    trim: true,
  },
  jobType: {
    type: String,
    enum: ["Internship", "Full-Time"],
    default: "Full-Time",
  },
  experienceLevel: {
    type: String,
    default: "0–1 yrs (Fresher)",
    trim: true,
  },
  batchEligibility: {
    type: String,
    default: "2026, 2027",
    trim: true,
  },
  stipendOrSalary: {
    type: String,
    default: "",
    trim: true,
  },
  requiredSkills: {
    type: [String],
    default: [],
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ["Open", "Closed"],
    default: "Open",
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Job = mongoose.model("Job", JobSchema);

export default Job;