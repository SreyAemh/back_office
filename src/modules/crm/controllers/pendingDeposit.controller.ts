import { Request,Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { AppError } from "../../../core/utils/customError";
import { 
  ArrayOfUpdateDepositSchema,
  createDepositSchema, 
  updateDepositSchema,
  UpdateDepositSchemaType
} from "../dtos/validators/deposit.schema";
import { 
  createPendingDepositService, 
  deletePendingDepositAndCaseService, 
  getAllPendingDepositService, 
  getPendingDepositByCaseIdService, 
  getPendingDepositByIdService, 
  getPendingDepositsByAliasIdService, 
  getPendingDepositsByUserIdService, 
  updatePendingDepositService 
} from "../services/pendingDeposit.service";

// -----------------------
// Create
// -----------------------
export const createPendingDepositController = async (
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
      throw new AppError("Create pending deposit failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // Call service
    const depositResult = await createPendingDepositService(parsed, userId);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Deposit created successfully",
      data: depositResult,
    });
  } catch (err: any) {
    next(err);
  }
};


// -----------------------
// Get All
// -----------------------
export const getAllPendingDepositController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = (req.query.search as string) || '';
    
    const result = await getAllPendingDepositService(page, limit, search);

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
  }
};

// -----------------------
// Update
// -----------------------
export const updatePendingDepositController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    let data: UpdateDepositSchemaType[] = []
    
    // Check type of create (batch or individule) and validate
    if (req.body?.data) {
      const validatedDataArray = ArrayOfUpdateDepositSchema.parse(req.body.data);
      data = data.concat(validatedDataArray);
    } else {
      const validatedData = updateDepositSchema.parse(req.body);
      data.push(validatedData);
    };

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId)
      throw new AppError("Update pending deposit failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedDeposit = await updatePendingDepositService(data, userId);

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
export const deletePendingDepositAndCaseController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const depositId = Number(req.params.id);
    if (!depositId || depositId <= 0) 
      throw new AppError("Delete pending deposit by case ID failed", HttpStatus.BAD_REQUEST, "Pending deposit ID is required and must be a positive number");

    const deletedDeposit = await deletePendingDepositAndCaseService(depositId);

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
export const getPendingDepositsByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const depositId = Number(req.params.depositId);
    if (!depositId || depositId <= 0) 
      throw new AppError("Get pending deposit by ID failed", HttpStatus.BAD_REQUEST, "Pending deposit ID is required and must be a positive number");

    const deposit = await getPendingDepositByIdService(depositId);

    if (deposit.length === 0) 
      throw new AppError("Failed to get pending deposits", HttpStatus.NOT_FOUND, `No deposits found with ID ${depositId}`);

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
export const getPendingDepositsByUserIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = req.params.userId;
    if (!userId) 
      throw new AppError("Failed to get pending deposits", HttpStatus.BAD_REQUEST, "Id parameter is required");

    // Fetch deposits for the user from the service
    const deposits = await getPendingDepositsByUserIdService(userId);

    // If no deposits found, return a "not found" message
    if (deposits.length === 0) 
      throw new AppError("Failed to get deposits", HttpStatus.NOT_FOUND, `No deposits found for user with ID ${userId}`);

    // Return the deposits as response
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposits retrieved for the user",
      data: deposits,
    });
  } catch (err: any) {
    next(err); // Forward errors to the global error handler
  };
};

// -----------------------
// Get By Alias ID
// -----------------------
export const getPendingDepositsByAliasIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const aliasId = Number(req.params.aliasId);
    if (!aliasId || aliasId <= 0) 
      throw new AppError("Get pending deposit by alias ID failed", HttpStatus.BAD_REQUEST, "Alias ID is required and must be a positive number");

    // Fetch deposits for the alias from the service
    const deposits = await getPendingDepositsByAliasIdService(aliasId);

    // If no deposits found, return a "not found" message
    if (deposits.length === 0) 
      throw new AppError("Failed to get deposits", HttpStatus.NOT_FOUND, `No deposits found for Alias with ID ${aliasId}`);

    // Return the deposits as response
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposits retrieved for the Alias",
      data: deposits,
    });
  } catch (err: any) {
    next(err); // Forward errors to the global error handler
  };
};

// -----------------------
// Get By Case ID
// -----------------------
export const getPendingDepositsByCaseIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const caseId = Number(req.params.caseId);
    if (!caseId || caseId <= 0) 
      throw new AppError("Get pending deposit by case ID failed", HttpStatus.BAD_REQUEST, "Case ID is required and must be a positive number");

    const deposit = await getPendingDepositByCaseIdService(caseId);

    if (deposit.length === 0) 
      throw new AppError("Failed to get pending deposits", HttpStatus.NOT_FOUND, `No deposits found for case with ID ${caseId}`);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deposit retrieved successfully",
      data: deposit,
    });
  } catch (err: any) {
    next(err);
  };
};
