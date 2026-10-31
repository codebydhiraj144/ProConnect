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

const projectSchema = new mongoose.Schema({
    title: {
        type: String,
        default: ""
    },
    description: {
        type: String,
        default: ""
    },
    link: {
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
    }
}, { timestamps: true });

const Profile = mongoose.model("Profile", profileSchema);

export default Profile;