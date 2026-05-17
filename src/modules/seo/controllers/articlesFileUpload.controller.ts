import path from "path";
import { NextFunction, Request, Response } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { ApiResponse } from "../../../core/types/api.type";
import { uploadArticlesFileService } from "../services/articlesFileUpload.service";

// -----------------------
// Upload Article file 
// -----------------------
export const uploadArticlesFileController = async (
  req: Request, 
  res: Response,
  next: NextFunction
) => {
  const response: ApiResponse = { success: false, message: "", data: null };
  
  const userId = getUserIdFromRequest(req);
  if (!userId) 
    throw new AppError("Upload article file failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

  try {
    if (!req.file) {
      response.message = "No file uploaded";
      return res.status(HttpStatus.BAD_REQUEST).json(response);
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let result: any = null;

    switch (ext) {
      case ".csv":
        result = await uploadArticlesFileService(req.file.path, ",", userId); // comma delimiter
        break;
      case ".tsv":
        result = await uploadArticlesFileService(req.file.path, "\t", userId); // tab delimiter
        break;
    }

    const fileType = ext === ".tsv" ? "TSV" : ext === ".csv" ? "CSV" : "File";

    response.success = result.errors.length === 0;
    response.message = result.errors.length === 0 
      ? `Articles ${fileType} file uploaded successfully`
      : `Articles ${fileType} file uploaded with ${result.errors.length} error(s)`;
    response.data = result;

    res.status(result.errors.length > 0 ? HttpStatus.BAD_REQUEST : HttpStatus.OK).json(response);

  } catch (err: any) {
    next(err);
  };
};