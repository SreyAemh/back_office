import { Request,Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { CallLogCreateSchema } from "../dtos/validators/callLog.schema";
import { 
    createCallLogService, 
    deleteCallLogService, 
    getAllCallLogService, 
    getCallLogByIdService, 
    updateCallLogService 
} from "../services/callLog.service";

// -----------------------
// Create
// -----------------------

export const createCallLogController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Get userId from token
    const userId = getUserIdFromRequest(req);

    // 1️⃣ Check if the user is authenticated
    if (!userId)
      throw new AppError("Create call log failed", HttpStatus.UNAUTHORIZED, "Unauthorized");


    // 2️⃣ Validate request body
    const validatedData = CallLogCreateSchema.parse(req.body);

    // 3️⃣ Call service to create the call log
    const callLog = await createCallLogService(validatedData, userId);

    // 4️⃣ Return success response
    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Call log created successfully",
      data: callLog,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All with Pagination + Search
// -----------------------
export const getAllCallLogController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const platformId =
      typeof req.query.platformId === "string" ? parseInt(req.query.platformId) : undefined;
    const staffName =
      typeof req.query.staffName === "string" ? req.query.staffName : undefined;
    const userName =
      typeof req.query.userName === "string" ? req.query.userName : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError("Article fetch failed", HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    const result = await getAllCallLogService(page, limit, { platformId, staffName, userName });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call logs fetched successfully",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By ID
// -----------------------
export const getCallLogByIdController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const callId = Number(req.params.id);
    if (!callId || callId <= 0) 
      throw new AppError("Get call log by ID failed", HttpStatus.BAD_REQUEST, "Call log ID is required and must be a positive number");

    const callLog = await getCallLogByIdService(callId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call log fetched successfully",
      data: callLog,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateCallLogController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Update call log failed";
    const callId = Number(req.params.id);
    if (!callId || callId <= 0) 
      throw new AppError(
        `${failedMessage}`, 
        HttpStatus.BAD_REQUEST, 
        "Call log ID is required and must be a positive number"
      );

    const updateData = req.body;

    // ✅ Validate datetime fields
    const dateFields = ["call_start_at", "call_end_at", "next_action_at"];
    for (const field of dateFields) {
      if (updateData[field] && isNaN(new Date(updateData[field]).getTime())) 
        throw new AppError(
          `${failedMessage}: Invalid datetime format`, 
          HttpStatus.BAD_REQUEST, 
          `Invalid datetime format for '${field}'. Please use YYYY-MM-DD HH:MM:SS or ISO string.`
        );
    };

    // ✅ Optional: validate call_status if you have an ENUM
    const allowedStatuses = ["pending","in-progress","completed","no_answer"];
    if (updateData.call_status && !allowedStatuses.includes(updateData.call_status)) 
      throw new AppError(
        `${failedMessage}: Invalid call status`, 
        HttpStatus.BAD_REQUEST, 
        `Invalid call_status. Allowed values: ${allowedStatuses.join(", ")}`
      );

    const result = await updateCallLogService(callId, updateData);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call log updated successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteCallLogController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const callId = Number(req.params.id);
    if (!callId || callId <= 0) 
      throw new AppError("Delete call log failed", HttpStatus.BAD_REQUEST, "Call log ID is required and must be a positive number");

    const result = await deleteCallLogService(callId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Call log deleted successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};
