import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { isValidDateParams } from "../../../core/utils/dateFormat";
import {
  assignAuditToUserService,
  createAuditService,
  deleteAuditService,
  getAllAuditService,
  getAuditByIdService,
  getAuditByUserIdService,
  removeUserFromAuditService,
  updatedAuditService,
} from "../services/audit.service";
import { CreateAuditSchema } from "../dtos/validators/audit.schema";
import { UpdateAudit } from "../dtos/types/audit";

// -----------------------
// Create
// -----------------------
export const createAuditController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create audit failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const parsed = CreateAuditSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(", "),
        errors: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      });
    }

    const newAudit = parsed.data;

    const insertId = await createAuditService(newAudit, userId);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Audit created successfully",
      data: { id: insertId },
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllAuditController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Audit fetch failed"

    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const domainName =
      typeof req.query.domainName === "string" ? req.query.domainName : undefined;
    const handler =
      typeof req.query.handler === "string" ? req.query.handler : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getAllAuditService(page, limit, { domainName, handler, creator, startDate, endDate });

    const audit = { audits: result.data };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Audit retrieved successfully",
      data: audit,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Get By Id
// -----------------------
export const getAuditByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get audit by ID failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");
    
    const audit = await getAuditByIdService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Audit retrieved successfully",
      data: audit,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updatedAuditController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update audit failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const updatedData: UpdateAudit = req.body;
    const userId = req.user?.id; // adjust according to your auth middleware
    if (!userId) 
      throw new AppError("Update audit failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedAudit = await updatedAuditService(id, updatedData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Audit updated successfully",
      data: updatedAudit,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteAuditController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete audit failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    await deleteAuditService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Audit deleted successfully",
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Assign Audit to User
// -----------------------
export const assignAuditToUserController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const auditId = Number(req.params.id);
    if (!auditId || auditId <= 0) 
      throw new AppError("Assign audit to user failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");
    const { user_id } = req.body;
    const userId = user_id;

    const result = await assignAuditToUserService(auditId, userId);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Audit assigned successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Get audit Group By User ID
// -----------------------
export const getAuditByUserIdController = async (
  req: Request<{ userId: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = String(req.params.userId);
    const audit = await getAuditByUserIdService(userId);

    const audits = { audits: audit };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Audit by user ID successfully",
      data: audits,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete User From Audit
// -----------------------
export const removeUserFromAuditController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Remove user from audit failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const removeUserFromAudit = await removeUserFromAuditService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Remove user from audit successfully",
      data: removeUserFromAudit,
    });
  } catch (err: any) {
    next(err);
  };
};
