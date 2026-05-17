import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/utils/customError";
import { getUserFromRequest, getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { isValidDateParams } from "../../../core/utils/dateFormat";
import { runCreateCreditsRecords } from "../tasks/createUserCreditsTask";
import { 
  createCreditsBalanceService, 
  deleteCreditsBalanceService, 
  getAllCreditsBalanceService, 
  getAllDefaultLimitService, 
  getAllUserCreditsService, 
  getReportCreditsService, 
  updateBatchUsersCreditsService, 
  updateCreditsBalanceService, 
  updateDefaultLimitService, 
  updateUsersCreditsService 
} from "../services/credit.service";
import { 
  ArrayOfUpdateUsersCreditsSchema,
  createCreditsBalanceSchema, 
  UpdateBatchUsersCredits, 
  updateBatchUsersCreditsSchema, 
  updateCreditsBalanceSchema, 
  updateDefaultLimitSchema, 
  updateUsersCreditsSchema 
} from "../dtos/validators/credits.schema";


// -----------------------
// Create Credits Balance
// -----------------------
export const createCreditsBalanceController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Validate request body
    const parsed = createCreditsBalanceSchema.parse(req.body);

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Create credit balance failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // Call service
    const creditsBalanceResult = await createCreditsBalanceService(parsed, userId);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Credits Balance created successfully",
      data: creditsBalanceResult,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Update Credits Balance
// -----------------------
export const updateCreditsBalanceController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const creditsBalanceId = Number(req.params.id);
    if(!creditsBalanceId || creditsBalanceId <= 0) 
      throw new AppError("Credit Balance update Failed", HttpStatus.BAD_REQUEST, "Invalid credits balanceId ID");

    const validatedData = updateCreditsBalanceSchema.parse(req.body);

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Credit Balance update Failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedCreditBalance = await updateCreditsBalanceService(creditsBalanceId, validatedData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Credit Balance updated successfully",
      data: updatedCreditBalance,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update Users Credits
// -----------------------
export const updateUsersCreditsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const usersCreditId = Number(req.params.id);
    if(!usersCreditId || usersCreditId <= 0) 
      throw new AppError("Update user credit failed", HttpStatus.BAD_REQUEST, "Invalid user credit ID");

    const validatedData = updateUsersCreditsSchema.parse(req.body);

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Users Credits update Failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedUsersCredits = await updateUsersCreditsService(usersCreditId, validatedData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Users Credits updated successfully",
      data: updatedUsersCredits,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update Batch Users Credits
// -----------------------
export const updateBatchUsersCreditsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Users Credits update Failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
    
    let data: UpdateBatchUsersCredits[] = [];

    // Check type of create (batch or individule) and validate
    if (req.body?.data) {
      const validatedDataArray = ArrayOfUpdateUsersCreditsSchema.parse(req.body.data);
      data = data.concat(validatedDataArray);
    } else {
      const validatedData = updateBatchUsersCreditsSchema.parse(req.body);
      data.push(validatedData);
    };

    if (data.length === 0) throw new AppError("Users Credits update Failed", HttpStatus.UNAUTHORIZED, "Nothing to update");

    const updatedUsersCredits = await updateBatchUsersCreditsService(data, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Users Credits updated successfully",
      data: updatedUsersCredits,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete Credits Balance
// -----------------------
export const deleteCreditsBalanceController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const creditBalanceId = Number(req.params.id);
    if (!creditBalanceId || creditBalanceId <= 0) 
      throw new AppError("Delete credit balance failed", HttpStatus.BAD_REQUEST, "Credit balance ID is required and must be a positive number");

    const deletedCreditBalance = await deleteCreditsBalanceService(creditBalanceId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Credit balance deleted successfully",
      data: deletedCreditBalance,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get Report Credits
// -----------------------
export const getReportCreditsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    const user = getUserFromRequest(req);
    if (!user) throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED);

    const failedMessage = "Report Credits fetch failed"
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const excludeStaff = req.query?.exclude_staff ? JSON.parse(req.query?.exclude_staff as string) : [];

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getReportCreditsService(user, page, limit, { startDate, endDate, excludeStaff });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Report Credits fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {    
    next(err);
  }
};

// -----------------------
// Get All Credits Balance
// -----------------------
export const getAllCreditsBalanceController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED);

    const failedMessage = "Credits Balance fetch failed"
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    if (startDate || endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start.getTime())) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid date format for startDate");

        if (isNaN(end.getTime())) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid date format for endDate");

        if ((startDate && endDate) && (startDate > endDate)) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "startDate cannot be after endDate.");
    };

    const result = await getAllCreditsBalanceService(page, limit, startDate, endDate);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Credits Balance fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {      
    next(err);
  }
};

// -----------------------
// Get All Default Limit
// -----------------------
export const getAllDefaultLimitController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED);

    const failedMessage = "Default credit limit fetch failed"
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    if (startDate || endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start.getTime())) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid date format for startDate");

        if (isNaN(end.getTime())) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid date format for endDate");

        if ((startDate && endDate) && (startDate > endDate)) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "startDate cannot be after endDate.");
    };

    const result = await getAllDefaultLimitService(page, limit, startDate, endDate);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Default credit limit fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {    
    next(err);
  }
};

// -----------------------
// Update Default Limit
// -----------------------
export const updateDefaultLimitController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Update default limit failed";
    const defaultLimitId = Number(req.params.id);
    if (!defaultLimitId || defaultLimitId <= 0) 
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Default limit ID is required and must be a positive number");

    const validatedData = updateDefaultLimitSchema.parse(req.body);

    // Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedDefaultLimit = await updateDefaultLimitService(defaultLimitId, validatedData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Default limit updated successfully",
      data: updatedDefaultLimit,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All User Credits
// -----------------------
export const getAllUserCreditsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    const user = getUserFromRequest(req);
    if (!user) throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED);

    const failedMessage = "User Credits fetch failed"
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    if (startDate || endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start.getTime())) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid date format for startDate");

        if (isNaN(end.getTime())) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid date format for endDate");

        if ((startDate && endDate) && (startDate > endDate)) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "startDate cannot be after endDate.");
    };

    const result = await getAllUserCreditsService(user, page, limit, startDate, endDate);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "User Credits fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {      
    next(err);
  };
};

// -----------------------------------
// Run Create Credits Records
// -----------------------------------
export const manualRunCreateCreditsRecordsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Run create credits records failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    await runCreateCreditsRecords(userId);

    return res.status(HttpStatus.OK).json({
        success: true,
        message: "Run create credits records successfully",
        data: null
    });
  } catch (err: any) {
    next(err);
  };
};
