import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { AppError } from "../../../core/middlewares/errorHandler";
import { ArrayOfCallScheduleUpdateSchema, CallScheduleCreateSchema, CallScheduleUpdateSchema } from "../dtos/validators/callSchedule.schema";
import {
  createCallScheduleService,
  deleteCallScheduleService,
  getAllCallScheduleService,
  getCallScheduleByIdService,
  updateBatchCallScheduleService,
  updateCallScheduleService,
} from "../services/callSchedule.service";

// -----------------------
// Create
// -----------------------
export const createCallScheduleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // Get userId from token
    const userId = getUserIdFromRequest(req);

    // 1️⃣ Check if the user is authenticated
    if (!userId)
      throw new AppError("Create call schedule failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // 2️⃣ Validate request body
    const validatedData = CallScheduleCreateSchema.parse(req.body);

    // 3️⃣ Call service to create the call log
    const callSchedule = await createCallScheduleService(validatedData, userId);

    // 4️⃣ Return success response
    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Call schedule created successfully",
      data: callSchedule,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Get All with Pagination + Search
// -----------------------
export const getAllCallScheduleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = (req.query.search as string) || "";

    const result = await getAllCallScheduleService(page, limit, search);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call schedule fetched successfully",
      data: result.call_schedules,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By ID
// -----------------------
export const getCallScheduleByIdController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId)
      throw new AppError("Get call schedule by ID failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const callId = Number(req.params.id);
    if (!callId || callId <= 0) 
      throw new AppError("Get call schedule by ID failed", HttpStatus.BAD_REQUEST, "Call ID is required and must be a positive number");

    const callSchedule = await getCallScheduleByIdService(callId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call schedule fetched successfully",
      data: callSchedule,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateCallScheduleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId)
      throw new AppError("Update call schedule failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const callId = Number(req.params.id);
    if (!callId || callId <= 0) 
      throw new AppError("Update call schedule failed", HttpStatus.BAD_REQUEST, "Call ID is required and must be a positive number");

    const updateData = req.body;

    const result = await updateCallScheduleService(callId, updateData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call schedule updated successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Delete
// -----------------------
export const deleteCallScheduleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId)
      throw new AppError("Delete call schedule failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const callId = Number(req.params.id);
    if (!callId || callId <= 0) 
      throw new AppError("Delete call schedule failed", HttpStatus.BAD_REQUEST, "Call ID is required and must be a positive number");

    const result = await deleteCallScheduleService(callId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call schedule deleted successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateBatchCallScheduleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    let data: CallScheduleUpdateSchema[] = []
    
    // Check type of create (batch or individule) and validate
    if (req.body?.data) {
      const validatedDataArray = ArrayOfCallScheduleUpdateSchema.parse(req.body.data);
      data = data.concat(validatedDataArray);
    } else {
      const validatedData = CallScheduleUpdateSchema.parse(req.body);
      data.push(validatedData);
    };

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId)
      throw new AppError("Update call schedule failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedDeposit = await updateBatchCallScheduleService(data, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Update call schedule successfully",
      data: updatedDeposit,
    });
  } catch (err: any) {
    next(err);
  };
};
