import { Request,Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { isValidUserId } from "../../../core/utils/validators";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { 
    createDepositSchema, 
    updateDepositSchema
} from "../dtos/validators/deposit.schema";
import {
    createDepositService,
    deleteDepositAndCaseService,
    getAllDepositService,
    getDepositByCaseIdService,
    getDepositByIdService,
    getDepositsByAliasIdService,
    getDepositsByUserIdService,
    updateDepositService,
} from "../services/deposit.service";

// -----------------------
// Create
// -----------------------
export const createDepositController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Validate request body
    const parsed = createDepositSchema.parse(req.body);

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create deposit failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // Call service
    const depositResult = await createDepositService(parsed, userId);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Deposit created successfully",
      data: depositResult,
    });
  } catch (err: any) {
    next(err);
  };
};


// -----------------------
// Get All
// -----------------------
export const getAllDepositController = async (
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

    const result = await getAllDepositService(page, limit, { platformId, staffName, userName });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposits fetched successfully",
      data: {
        deposits: result.data
      },
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateDepositController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const depositId = Number(req.params.id);
    if (!depositId || depositId <= 0) 
      throw new AppError("Update deposit failed", HttpStatus.BAD_REQUEST, "Deposit ID is required and must be a positive number");

    const parsed = updateDepositSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const updatedDeposit = await updateDepositService(depositId, parsed.data);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposit updated successfully",
      data: updatedDeposit,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteDepositAndCaseController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const depositId = Number(req.params.id);
    if (!depositId || depositId <= 0) 
      throw new AppError("Delete deposit failed", HttpStatus.BAD_REQUEST, "Deposit ID is required and must be a positive number");

    const deletedDeposit = await deleteDepositAndCaseService(depositId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposit deleted successfully",
      data: deletedDeposit,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By ID
// -----------------------
export const getDepositsByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const depositId = Number(req.params.depositId);
    if (!depositId || depositId <= 0) 
      throw new AppError("Get deposit by ID failed", HttpStatus.BAD_REQUEST, "Deposit ID is required and must be a positive number");

    const deposit = await getDepositByIdService(depositId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposit retrieved successfully",
      data: deposit,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By User ID
// -----------------------
export const getDepositsByUserIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = req.params.userId;

    // Check if userId is provided
    if (!userId) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "userId parameter is required",
      });
    }

    // Validate userId format
    if (!isValidUserId(userId)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "Invalid userId format. Must be an alphanumeric string.",
      });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const platformId =
      typeof req.query.platformId === "string" ? parseInt(req.query.platformId) : undefined;
    const userName =
      typeof req.query.userName === "string" ? req.query.userName : undefined;

    // Fetch deposits for the user from the service
    const deposits = await getDepositsByUserIdService(userId, page, limit, { platformId, userName });

    // Return the deposits as response
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposits retrieved for the user",
      data: deposits.data,
      pagination: deposits.pagination
    });
  } catch (err: any) {
    next(err); // Forward errors to the global error handler
  };
};

// -----------------------
// Get By Alias ID
// -----------------------
export const getDepositsByAliasIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const aliasId = Number(req.params.aliasId);
    if (!aliasId || aliasId <= 0) 
      throw new AppError("Get deposit by alias ID failed", HttpStatus.BAD_REQUEST, "Alias ID is required and must be a positive number");

    // Fetch deposits for the alias from the service
    const deposits = await getDepositsByAliasIdService(aliasId);

    // If no deposits found, return a "not found" message
    if (deposits.length === 0) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: `No deposits found for Alias with ID ${aliasId}`,
      });
    }

    // Return the deposits as response
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposits retrieved for the Alias",
      data: deposits,
    });
  } catch (err: any) {
    next(err); // Forward errors to the global error handler
  }
};

// -----------------------
// Get By Case ID
// -----------------------
export const getDepositsByCaseIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const caseId = Number(req.params.caseId);
    if (!caseId || caseId <= 0) 
      throw new AppError("Get deposit by case ID failed", HttpStatus.BAD_REQUEST, "Case ID is required and must be a positive number");

    const deposit = await getDepositByCaseIdService(caseId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposit retrieved successfully",
      data: deposit,
    });
  } catch (err: any) {
    next(err);
  };
};
