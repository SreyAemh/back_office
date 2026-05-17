import { Request,Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { UserDayOffPeriods } from "../dtos/types/userDayOffPeriods.type";
import { 
  ArrayOfPeriodIdSchema, 
  ArrayOfUserDayOffPeriodsSchema, 
  PeriodId, PeriodIdSchema, 
  UserDayOffPeriodsSchema 
} from "../dtos/validators/userDayOffPeriods.schema";
import { 
    createUserDayOffPeriodsService, 
    deleteUserDayOffPeriodsService, 
    getAllUserDayOffPeriodsByUserIdService, 
    getAllUserDayOffPeriodsService, 
    getUserDayOffPeriodsByIdService, 
    updateUserDayOffPeriodsService 
} from "../services/userDayOffPeriods.service";


// -----------------------
// Create
// -----------------------
export const createUserDayOffPeriodsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    let data: UserDayOffPeriods[] = []

    // Check type of create (batch or individule) and validate
    if (req.body?.data) {
      const validatedDataArray = ArrayOfUserDayOffPeriodsSchema.parse(req.body.data);
      data = data.concat(validatedDataArray);
    } else {
      const validatedData = UserDayOffPeriodsSchema.parse(req.body);
      data.push(validatedData);
    };

    // Call service to create User day off period
    const callLog = await createUserDayOffPeriodsService(data);

    // Return success response
    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "User day off period created successfully",
      data: callLog,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllUserDayOffPeriodsController = async (
  req: Request<{}, {}, {}, { page?: string; limit?: string; startDate?: string; endDate?: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "Page and limit must be positive integers.",
        data: null,
      });
    };

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: "Invalid date format for startDate or endDate.",
          data: null,
        });
      };

      if (start > end) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: "startDate cannot be after endDate.",
          data: null,
        });
      };
    };

    const result = await getAllUserDayOffPeriodsService(page, limit, startDate, endDate);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "User day off periods fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By ID
// -----------------------
export const getUserDayOffPeriodsByIdController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const periodId = Number(req.params.id);
    if (!periodId || periodId <= 0) 
      throw new AppError("Get user day off by ID failed", HttpStatus.BAD_REQUEST, "User day off ID is required and must be a positive number");

    const period = await getUserDayOffPeriodsByIdService(periodId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "User day off period fetched successfully",
      data: period,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateUserDayOffPeriodsController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const periodId = Number(req.params.id);
    if (!periodId || periodId <= 0) 
      throw new AppError("Update user day off failed", HttpStatus.BAD_REQUEST, "User day off ID is required and must be a positive number");

    const updateData = req.body;

    // Validate datetime fields
    const dateFields = ["start_date", "start_date"];
    for (const field of dateFields) {
      if (updateData[field] && isNaN(new Date(updateData[field]).getTime())) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: `Invalid datetime format for '${field}'. Please use YYYY-MM-DD HH:MM:SS or ISO string.`,
          data: null,
        });
      }
    }

    const result = await updateUserDayOffPeriodsService(periodId, updateData);

    if (!result) throw new AppError("User day off period ID not found", HttpStatus.NOT_FOUND)

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "User day off period updated successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteUserDayOffPeriodsController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    let data: PeriodId[] = []

    // Check type of delete (batch or individule) and validate
    if (req.body?.period_ids) {
      const validatedDataArray = ArrayOfPeriodIdSchema.parse(req.body.period_ids);
      data = data.concat(validatedDataArray);
    } else {
      const periodId = PeriodIdSchema.parse(Number(req.params.id));
      data.push(periodId);
    };

    const result = await deleteUserDayOffPeriodsService(data);
    if (!result) throw new AppError("ID not found", HttpStatus.NOT_FOUND);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "User day off period deleted successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get by user ID
// -----------------------
export const getAllUserDayOffPeriodsByUserIDController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const userId = req.params.userId || '';

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "Page and limit must be positive integers.",
        data: null,
      });
    };

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: "Invalid date format for startDate or endDate.",
          data: null,
        });
      };

      if (start > end) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: "startDate cannot be after endDate.",
          data: null,
        });
      };
    };

    const result = await getAllUserDayOffPeriodsByUserIdService(userId, page, limit, startDate, endDate);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "User day off periods fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {
    next(err);
  };
};
