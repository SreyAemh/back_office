import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { uploadCallLogsFileController } from "../controllers/callLogsFileUpload.controller";


const uploadCallLogsFileRoute = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/";
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});

const upload = multer({ storage });

uploadCallLogsFileRoute.post("/upload-file", upload.single("file"), uploadCallLogsFileController);

export default uploadCallLogsFileRoute;
