import fs from "fs";
import multer from "multer";
import path from "path";
import { Router } from "express";
import { validate } from "../../../core/middlewares/validate";
import { authenticateToken } from "../../../core/middlewares/auth";
import { loginSchema, registerSchema } from "../dtos/validators/authSchema";
import { 
    changePassword, 
    getUserProfileController, 
    getUserProfileImageController, 
    login, logoutController, 
    refreshTokenController, 
    register, 
    updateUserProfileController 
} from "../controllers/auth.controller";

const authRoute = Router();

// Configure multer for profile uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/profiles/";
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

authRoute.post('/register', validate(registerSchema), register);
authRoute.post('/login', validate(loginSchema), login);
authRoute.post('/change-password', authenticateToken, changePassword);
authRoute.post('/logout', authenticateToken, logoutController);
authRoute.post('/refresh', refreshTokenController);
authRoute.get('/profile', authenticateToken, getUserProfileController);
authRoute.put('/update-profile', authenticateToken, upload.single("image"), updateUserProfileController);
authRoute.get('/profile/image', authenticateToken, getUserProfileImageController);

export default authRoute;
