import { Router } from "express";
import multer from "multer";
import { uploadDailyFileController } from "../controllers/contactDailyFileUpload.controller";
import fs from "fs";
import path from "path";

const contactDailyFileRoute = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads";
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});

const upload = multer({ storage });

contactDailyFileRoute.post("/upload-daily-file", upload.single("file"), uploadDailyFileController);

export default contactDailyFileRoute;
