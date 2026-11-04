import multer from "multer";
import { Router } from "express";
import { 
  register, 
  login, 
  uploadprofilepicture, 
  update_profile_picture,
  update_cover_picture, 
  updateUserProfile, 
  getUserAndProfile, 
  updateProfileData, 
  getAllUserProfile, 
  downloadProfile,
  sendConnectionRequest,
  getMyConnectionRequests,
  whatAreMyConnections,
  acceptConnectionRequest,
  getUserProfileAndUserBasedUsername
} from "../controllers/user.controller.js";

const router = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

router.route("/register").post(register);
router.route("/login").post(login);
router.route("/user_update").post(updateUserProfile);
router.route("/update_profile_picture").post(upload.single("profile_picture"), update_profile_picture);

// Support both endpoint variations
router.route("/get_user_and_profile").get(getUserAndProfile);
router.route("/get_user_and_profile_info").get(getUserAndProfile);

router.route("/update_profile_data").post(updateProfileData);
router.route("/user/get_all_users").get(getAllUserProfile);
router.route("/user/download_resume").get(downloadProfile);
router.route("/user/send_connection_request").post(sendConnectionRequest);
router.route("/user/getConnectionRequests").get(getMyConnectionRequests);
router.route("/user/user_connection_request").get(whatAreMyConnections);
router.route("/user/accept_connection_request").post(acceptConnectionRequest);
router.route("/user/get_user_profile_and_user_based_username").get(getUserProfileAndUserBasedUsername);
router.route("/update_cover_picture").post(upload.single("cover_picture"), update_cover_picture);

export default router;