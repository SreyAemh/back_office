import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { isValidDateParams } from "../../../core/utils/dateFormat";
import { CreateDomainSchema } from "../dtos/validators/domain.schema";
import { UpdateDomain } from "../dtos/types/domain";
import {
  assignDomainService,
  createDomainService,
  deleteDomainService,
  getAllDomainService,
  getDomainByGroupUserService,
  getDomainByIdService,
  getDomainByUserIdService,
  removeUserFromDomainService,
  updatedDomainService,
} from "../services/domain.service";

// -----------------------
// Create
// -----------------------
export const createDomainController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create domain failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const parsed = CreateDomainSchema.safeParse(req.body);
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

    const newDomain = parsed.data;

    // Call service
    const insertId = await createDomainService(newDomain, userId);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Domain created successfully",
      data: { id: insertId },
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllDomainController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Domain fetch failed"

    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const handler =
      typeof req.query.handler === "string" ? req.query.handler : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getAllDomainService(page, limit, { handler, creator, startDate, endDate });

    const domain = { domain: result.data };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domain retrieved successfully",
      data: domain,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By Id
// -----------------------
export const getDomainByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get domain by ID failed", HttpStatus.BAD_REQUEST, "Domain ID is required and must be a positive number");

    const domain = await getDomainByIdService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domain retrieved successfully",
      data: domain,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updatedDomainController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update domain failed", HttpStatus.BAD_REQUEST, "Domain ID is required and must be a positive number");

    const updatedData: UpdateDomain = req.body;
    const userId = req.user?.id; // adjust according to your auth middleware
    if (!userId) 
      throw new AppError("Update domain failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedDomain = await updatedDomainService(id, updatedData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domain updated successfully",
      data: updatedDomain,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete domain failed", HttpStatus.BAD_REQUEST, "Domain ID is required and must be a positive number");

    await deleteDomainService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domain  deleted successfully",
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By Group user
// -----------------------
export const getDomainByGroupUserController = async (
  req: Request<{ userId: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = String(req.params.userId);
    const domains = await getDomainByGroupUserService(userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domains group by retrieved successfully",
      data: domains,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Assign to user
// -----------------------
export const assignDomainController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const domainId = Number(req.params.id);
    if (!domainId || domainId <= 0) 
      throw new AppError("Assign domain failed", HttpStatus.BAD_REQUEST, "Domain ID is required and must be a positive number");

    const { user_id } = req.body;
    const userId = user_id;

    const result = await assignDomainService(domainId, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domain assigned successfully",
      data: result,
    });
  } catch (error: any) {
    next(error);
  };
};

// -----------------------
// Get By ID Group user
// -----------------------
export const getDomainByUserIdController = async (
  req: Request<{ userId: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Domain fetch failed"

    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const handler =
      typeof req.query.handler === "string" ? req.query.handler : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    const userId = String(req.params.userId);
    const result = await getDomainByUserIdService(userId, page, limit, { handler, creator, startDate, endDate });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Domains by ID retrieved successfully",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete User From domain
// -----------------------
export const removeUserFromDomainController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete user from domain failed", HttpStatus.BAD_REQUEST, "Domain ID is required and must be a positive number");

    const removeUserFromDomain = await removeUserFromDomainService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Remove user from domain successfully",
      data: removeUserFromDomain,
    });
  } catch (err: any) {
    next(err);
  };
};
