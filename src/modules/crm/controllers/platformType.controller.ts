import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { createPlatformSchema } from "../dtos/validators/platformType.schema";
import { 
    createPlatformTypeService, 
    deletePlatformTypeService, 
    getAllPlatformsTypeService, 
    getPlatformTypeByIdService, 
    updatePlatformTypeService 
} from "../services/platformType.service";

// -----------------------
// Get All
// -----------------------
export const getAllPlatformsTypeController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = (req.query.search as string) || undefined;

    const result = await getAllPlatformsTypeService(page, limit, search);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Platforms retrieved successfully",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By Id
// -----------------------
export const getPlatformTypeByIdController = async (
    req: Request, 
    res: Response<ApiResponse<any>>, 
    next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get platform type by ID failed", HttpStatus.BAD_REQUEST, "Platform ID is required and must be a positive number");

    const platform = await getPlatformTypeByIdService(id);

    return res.status(HttpStatus.OK).json({ 
      success: true, 
      message: "Platform type retrieved", 
      data: platform 
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Create
// -----------------------
export const createPlatformTypeController = async (
  req: Request, 
  res: Response<ApiResponse<any>>, 
  next: NextFunction) => {
    try {
      const parsed = createPlatformSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: parsed.error.issues.map(i => i.message).join(", "),
          errors: parsed.error.issues.map(i => ({ path: i.path.join("."), message: i.message })),
        });
      };

      const platform = await createPlatformTypeService(parsed.data);
      return res.status(HttpStatus.CREATED).json({ success: true, message: "Platform created successfully", data: platform });
    } catch (err: any) {
      next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatePlatformTypeController = async (
    req: Request, 
    res: Response<ApiResponse<any>>, 
    next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update platform type failed", HttpStatus.BAD_REQUEST, "Platform ID is required and must be a positive number");

    const platform = await updatePlatformTypeService(id, req.body);
    return res.status(HttpStatus.OK).json({ success: true, message: "Platform type updated", data: platform });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Delete
// -----------------------
export const deletePlatformTypeController = async (
    req: Request, 
    res: Response<ApiResponse<any>>, 
    next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete platform type failed", HttpStatus.BAD_REQUEST, "Platform ID is required and must be a positive number");

    const deleted = await deletePlatformTypeService(id);
    return res.status(HttpStatus.OK).json({ 
      success: true, 
      message: "Platform type deleted", 
      data: deleted 
    });
  } catch (err: any) {
    next(err);
  };
};
