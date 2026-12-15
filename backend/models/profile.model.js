import mongoose from "mongoose";

const educationSchema = new mongoose.Schema({
    school: {
        type: String,
        default: ""
    },
    degree: {
        type: String,
        default: ""
    },
    fieldOfStudy: {
        type: String,
        default: ""
    },
    year: {
        type: String,
        default: ""
    },
    percentage: {
        type: String,
        default: ""
    }
});

const workSchema = new mongoose.Schema({
    company: {
        type: String,
        default: ""
    },
    position: {
        type: String,
        default: ""
    },
    years: {
        type: String,
        default: ""
    }
});

// --- UPDATED PROJECT SCHEMA ---
const projectSchema = new mongoose.Schema({
    title: {
        type: String,
        default: ""
    },
    techStack: {
        type: String,
        default: ""
    },
    description: {
        type: [String], // Stored as an array of clean bullet points
        default: []
    },
    link: {
        type: String,
        default: ""
    }
});
// ------------------------------

const certificationSchema = new mongoose.Schema({
    title: {
        type: String,
        default: ""
    },
    issuer: {
        type: String,
        default: ""
    },
    issueDate: {
        type: String,
        default: ""
    }
});

const profileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    bio: {
        type: String,
        default: ""
    },
    currentPost: {
        type: String,
        default: ""
    },
    phone: {
        type: String,
        default: ""
    },
    location: {
        type: String,
        default: ""
    },
    github: {
        type: String,
        default: ""
    },
    pastWork: {
        type: [workSchema],
        default: []
    },
    education: {
        type: [educationSchema],
        default: []
    },
    skills: {
        type: [String],
        default: []
    },
   projects: {
        type: [projectSchema],
        default: []
    },
    certifications: {
        type: [certificationSchema],
        default: []
    },
    connections: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        default: []
    }
}, { timestamps: true });
const Profile = mongoose.model("Profile", profileSchema);

export default Profile;