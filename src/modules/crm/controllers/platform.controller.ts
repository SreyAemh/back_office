import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { 
    createPlatformSchema, 
    updatePlatformSchema 
} from "../dtos/validators/platform.schema";
import { 
    createPlatformService, 
    deletePlatformService, 
    getAllPlatformsService, 
    getPlatformByIdService, 
    updatePlatformService 
} from "../services/platform.service";

// -----------------------
// Get All
// -----------------------
export const getAllPlatformsController = async (
  req: Request,
   res: Response<ApiResponse<any>>, 
   next: NextFunction
  ) => {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 10;
      const search = (req.query.search as string) || undefined;

      const result = await getAllPlatformsService(page, limit, search);

      return res.status(HttpStatus.OK).json({
        success: true,
        message: "Platforms retrieved successfully",
        data: result.data,
        pagination: result.pagination,
      });
    } catch (err) {
      next(err);
    };
};

// -----------------------
// Get By ID
// -----------------------
export const getPlatformByIdController = async (
  req: Request, 
  res: Response<ApiResponse<any>>,
  next: NextFunction
  ) => {
    try {
      const platform_id = Number(req.params.id);
      if (!platform_id || platform_id <= 0) 
        throw new AppError("Get platform by ID failed", HttpStatus.BAD_REQUEST, "Platform ID is required and must be a positive number");

      const platform = await getPlatformByIdService(platform_id);

      return res.status(HttpStatus.OK).json({ success: true, message: "Platform retrieved", data: platform });
    } catch (err: any) {
      next(err);
    }
};

// -----------------------
// Create
// -----------------------
export const createPlatformController = async (
  req: Request, 
  res: Response<ApiResponse<any>>, 
  next: NextFunction
) => {
    try {
      const parsed = createPlatformSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: parsed.error.issues.map(i => i.message).join(", "),
          errors: parsed.error.issues.map(i => ({ path: i.path.join("."), message: i.message })),
        });
      }

      const platform = await createPlatformService(parsed.data);
      return res.status(HttpStatus.CREATED).json({ success: true, message: "Platform created successfully", data: platform });
    } catch (err: any) {
      next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatePlatformController = async (
  req: Request, 
  res: Response<ApiResponse<any>>, 
  next: NextFunction) => {
    try {
      const parsed = updatePlatformSchema.safeParse(req.body);
      if (!parsed.success)
        throw new AppError("Update platform failed", HttpStatus.BAD_REQUEST, parsed.error.issues);
      
      const platform_id = Number(req.params.id);
      if (!platform_id || platform_id <= 0) 
        throw new AppError("Update platform failed", HttpStatus.BAD_REQUEST, "Platform ID is required and must be a positive number");

      const platform = await updatePlatformService(platform_id, parsed.data);
      return res.status(HttpStatus.OK).json({ success: true, message: "Platform updated successfully", data: platform });
    } catch (err: any) {
      next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deletePlatformController = async (
  req: Request, 
  res: Response<ApiResponse<any>>, 
  next: NextFunction) => {
  try {
    const platform_id = Number(req.params.id);
    if (!platform_id || platform_id <= 0) 
      throw new AppError("Delete platform failed", HttpStatus.BAD_REQUEST, "Platform ID is required and must be a positive number");

    const result = await deletePlatformService(platform_id);

    return res.status(HttpStatus.OK).json({ 
      success: true, 
      message: "Platform deleted successfully", 
      data: result 
    });
  } catch (err: any) {
    next(err);
  };
};
