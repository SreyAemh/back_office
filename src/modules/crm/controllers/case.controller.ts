import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { findById } from "../../user/repository/auth.repository";
import { 
  ArrayOfCaseUpdateHandlerSchema,
  CaseUpdateHandler,
  caseUpdateHandlerSchema,
  createCaseAssSchema, 
  updateCaseSchema 
} from "../dtos/validators/case.schema";
import {
    createAndAssignCaseService, 
    deleteCaseService, 
    getAllCasesService, 
    getCaseByIdService,
    getCasesByUserIdService, 
    updateCaseHandlerService, 
    updateCaseService
} from "../services/case.service";

// -----------------------
// Get All
// -----------------------
export const getAllCasesController = async (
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
    const contactLine =
      typeof req.query.contactLine === "string" ? req.query.contactLine : undefined;
    const lastCallStatus =
      typeof req.query.lastCallStatus === "string" ? req.query.lastCallStatus : undefined;
    const assignedDate =
      typeof req.query.assignedDate === "string" ? req.query.assignedDate : undefined;
    const lastCall =
      typeof req.query.lastCall === "string" ? req.query.lastCall : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError("Article fetch failed", HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");
    
    const result = await getAllCasesService(page, limit, { platformId, staffName, userName, contactLine, lastCallStatus, assignedDate, lastCall });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Cases retrieved successfully",
      data: {
        cases: result.data,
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
export const updateCaseController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const caseId = Number(req.params.id);
    if (!caseId || caseId <= 0) 
      throw new AppError("Update case failed", HttpStatus.BAD_REQUEST, "Case ID is required and must be a positive number");

    const parsed = updateCaseSchema.safeParse(req.body);
    if (!parsed.success) throw parsed.error

    const updatedCase = await updateCaseService(caseId, parsed.data);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Case updated successfully",
      data: updatedCase,
    });

  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateHandlerController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    let data: CaseUpdateHandler[] = []
    
    // Check type of create (batch or individule) and validate
    if (req.body?.rows) {
      const validatedDataArray = ArrayOfCaseUpdateHandlerSchema.parse(req.body.rows);
      data = data.concat(validatedDataArray);
    } else {
      const validatedData = caseUpdateHandlerSchema.parse(req.body);
      data.push(validatedData);
    };

    const updatedCases = await updateCaseHandlerService(data);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Case updated successfully",
      data: updatedCases,
    });
  } catch (err: any) {
    next(err);
  };
};


// -----------------------
// Delete
// -----------------------
export const deleteCaseController = async (
  req: Request<{ id: string }>, 
  res: Response<ApiResponse<any>>, 
  next: NextFunction
) => {
  try {
    const caseId = Number(req.params.id);
    if (!caseId || caseId <= 0) 
      throw new AppError("Delete case failed", HttpStatus.BAD_REQUEST, "Case ID is required and must be a positive number");

    const deletedCase = await deleteCaseService(caseId);

    return res.status(HttpStatus.OK).json({ 
      success: true, 
      message: "Case deleted successfully", 
      data: deletedCase 
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Create with assigned
// -----------------------
export const createCaseAssController = async (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
) => {
  try {
    const input = createCaseAssSchema.parse(req.body);
    const caseId = await createAndAssignCaseService(input);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Case created and assigned successfully",
      data: { case_id: caseId },
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By ID
// -----------------------
export const getCaseByIdController = async(
  req:Request, 
  res:Response<ApiResponse<any>>, 
  next: NextFunction
)=>{
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get case by ID failed", HttpStatus.BAD_REQUEST, "Case ID is required and must be a positive number");

    const cases = await getCaseByIdService(id);
    if (!cases) {
      throw new AppError(
        "Get case by ID failed: Case not found", 
        HttpStatus.BAD_REQUEST, 
        "Case not found"
      );
    };

    return res.status(HttpStatus.OK).json({
      success:true,
      message:"Get case by id successfully",
      data:cases,
    });
  } catch(err: any) {
    next(err);
  };
};

export const getCasesByUserIdController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.params.userId;
        if (!userId) {
          throw new AppError(
            "Get case by user ID failed", 
            HttpStatus.BAD_REQUEST, 
            "User Id is required"
          );
        };
        
        const user = await findById(userId) 
        if (!user) {
          throw new AppError(
            "Get case by user ID failed: User not found", 
            HttpStatus.NOT_FOUND, 
            "User not found"
          );
        };
        const cases = await getCasesByUserIdService(userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Cases fetched successfully",
            data: cases,
        });
    } catch (err: any) {
      next(err);  
    };
};

