import path from "path";
import { NextFunction, Request, Response } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { uploadCallLogsFileService } from "../services/callLogsFileUpload.service";


// -----------------------
// Upload file 
// -----------------------
export const uploadCallLogsFileController = async (
  req: Request, 
  res: Response,
  next: NextFunction
) => {
  // Get userId from token
  const userId = getUserIdFromRequest(req);
  if (!userId) throw new AppError("Upload call Failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
  const response: ApiResponse = { success: false, message: "", data: null };
  
  try {
    if (!req.file) {
      response.message = "No file uploaded";
      return res.status(HttpStatus.BAD_REQUEST).json(response);
    };

    const ext = path.extname(req.file.originalname).toLowerCase();
    let result: any = null;

    switch (ext) {
      case ".csv":
        result = await uploadCallLogsFileService(req.file.path, ",", userId); // comma delimiter
        break;
      case ".tsv":
        result = await uploadCallLogsFileService(req.file.path, "\t", userId); // tab delimiter
        break;
    }

    const fileType = ext === ".tsv" ? "TSV" : ext === ".csv" ? "CSV" : "File";

    response.success = result.errors.length === 0;
    response.message = result.errors.length === 0 
      ? `${fileType} uploaded successfully`
      : `${fileType} uploaded with ${result.errors.length} error(s)`;
    response.data = result;

    res.status(result.errors.length > 0 ? HttpStatus.BAD_REQUEST : HttpStatus.OK).json(response);

  } catch (err: any) {
    next(err);
  };
};