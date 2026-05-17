import { Router } from "express";
import multer from "multer";
import { uploadDepositsFileController } from "../controllers/depositsFileUpload.controller";
import path from "path";
import fs from "fs";

const uploadDepositsFileRoute = Router();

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

uploadDepositsFileRoute.post("/upload-file", upload.single("file"), uploadDepositsFileController);

export default uploadDepositsFileRoute;
