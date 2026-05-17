import { NextFunction, Request, Response } from "express";
import path from "path";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { uploadDialyFileService } from "../services/contactDailyFileUpload.service";

// -----------------------
// Upload file 
// -----------------------
export const uploadDailyFileController = async (
  req: Request, 
  res: Response,
  next: NextFunction
) => {
  const response: ApiResponse = { success: false, message: "", data: null };

  try {
    // Get userId from token
    const userId = getUserIdFromRequest(req);

    // Check if the user is authenticated
    if (!userId) 
      throw new AppError("Upload Daily file failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    if (!req.file) {
      response.message = "No file uploaded";
      return res.status(HttpStatus.BAD_REQUEST).json(response);
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let result: any = null;

    switch (ext) {
      case ".csv":
        result = await uploadDialyFileService(req.file.path, ",", userId); // comma delimiter
        break;
      case ".tsv":
        result = await uploadDialyFileService(req.file.path, "\t", userId); // tab delimiter
        break;
    }

    const fileType = ext === ".tsv" ? "TSV" : ext === ".csv" ? "CSV" : "File";

    response.success = result.errors.length === 0;
    response.message = result.errors.length === 0 
      ? `${fileType} uploaded successfully`
      : `${fileType} uploaded with ${result.errors.length} error(s)`;
    response.data = result;

    // Delete file after uploaded
    // deleteFileCallback(req.file.path)

    res.status(result.errors.length > 0 ? 400 : 200).json(response);

  } catch (err: any) {
    next(err);
  };
};