import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { 
    getAllVipStatusService, 
    getVipStatusByIdService 
} from "../services/vipStatus.service";
import { AppError } from "../../../core/middlewares/errorHandler";

// -----------------------
// Get All
// -----------------------
export const getAllVipStatusController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = (req.query.search as string) || undefined;

    const result = await getAllVipStatusService(page, limit, search);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Vip Status retrieved successfully",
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
export const getVipStatusByIdController = async (
    req: Request, 
    res: Response<ApiResponse<any>>, 
    next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get VIP status by ID failed", HttpStatus.BAD_REQUEST, "VIP status ID is required and must be a positive number");

    const vipStatus = await getVipStatusByIdService(id);

    return res.status(HttpStatus.OK).json({ 
      success: true, 
      message: "Vip Status retrieved", 
      data: vipStatus 
    });
  } catch (err: any) {
    next(err);
  };
};
