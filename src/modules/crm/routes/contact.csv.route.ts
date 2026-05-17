import { Router } from "express";
import multer from "multer";
import { uploadFileController } from "../controllers/contact.csv.controller";

const contactCsvRoute = Router();
const upload = multer({ dest: "uploads/" });

contactCsvRoute.post("/upload-csv", upload.single("file"), uploadFileController);

export default contactCsvRoute;
