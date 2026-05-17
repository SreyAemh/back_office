import { NextFunction, Request, Response } from "express";
import path from "path";
import { ApiResponse } from "../../../core/types/api.type";
import { deleteFileCallback } from "../../../core/utils/removeDiskStorageFiles";
import { uploadDepositsFileService } from "../services/depositsFileUpload.service";

// -----------------------
// Upload file 
// -----------------------
export const uploadDepositsFileController = async (
  req: Request, 
  res: Response,
  next: NextFunction
) => {
  const response: ApiResponse = { success: false, message: "", data: null };

  try {
    if (!req.file) {
      response.message = "No file uploaded";
      return res.status(400).json(response);
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let result: any = null;

    switch (ext) {
      case ".csv":
        result = await uploadDepositsFileService(req.file.path, ","); // comma delimiter
        break;
      case ".tsv":
        result = await uploadDepositsFileService(req.file.path, "\t"); // tab delimiter
        break;
    }

    const fileType = ext === ".tsv" ? "TSV" : ext === ".csv" ? "CSV" : "File";

    response.success = result.errors.length === 0;
    response.message = result.errors.length === 0 
      ? `${fileType} uploaded successfully`
      : `${fileType} uploaded with ${result.errors.length} error(s)`;
    response.data = result;

    // Delete file after uploaded
    deleteFileCallback(req.file.path)

    res.status(result.errors.length > 0 ? 400 : 200).json(response);

  } catch (err: any) {
    next(err);
  };
};