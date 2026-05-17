import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { isValidDateParams } from "../../../core/utils/dateFormat";
import {
  assignBackLinkToUserService,
  createBackLinkService,
  deleteBackLinkService,
  getAllBackLinkService,
  getAllFailedBackLinkService,
  getBackLinkByDomainUserIdService,
  getBackLinkByIdService,
  getBackLinkByUserIdService,
  removeUserFromBackLinkService,
  updatedBackLinkService,
} from "../services/backLink.service";
import { CreateBackLinkSchema } from "../dtos/validators/backLink.schema";
import { UpdateBackLink } from "../dtos/types/backLink";

// -----------------------
// Create
// -----------------------
export const createBackLinkController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create back link failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const parsed = CreateBackLinkSchema.safeParse(req.body);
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

    const newBackLink = parsed.data;

    // Call service
    const insertId = await createBackLinkService(newBackLink, userId);

    if (insertId.haveNewBackLinkLog) {
      req.io.emit('backLinkLogUpdate', { action: 'INSERT', message: `Backlink log record updated!` });
    };

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Back Link created successfully",
      data: { id: insertId },
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllBackLinkController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Back Link fetch failed"

    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const domainName =
      typeof req.query.domainName === "string" ? req.query.domainName : undefined;
    const sourceUrl =
      typeof req.query.sourceUrl === "string" ? req.query.sourceUrl : undefined;
    const handler =
      typeof req.query.handler === "string" ? req.query.handler : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getAllBackLinkService(page, limit, { sourceUrl, domainName, handler, creator, startDate, endDate });

    const backlink = { backlink: result.data };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Back Link retrieved successfully",
      data: backlink,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By Id
// -----------------------
export const getBackLinkByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get back link by ID failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");
    const domain = await getBackLinkByIdService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Back Link retrieved successfully",
      data: domain,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updatedBackLinkController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update back link failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const updatedData: UpdateBackLink = req.body;
    const userId = req.user?.id; // adjust according to your auth middleware
    if (!userId) 
      throw new AppError("Update back link failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedDomain = await updatedBackLinkService(id, updatedData, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Back Link updated successfully",
      data: updatedDomain,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteBackLinkController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete back link failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    await deleteBackLinkService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Back Link deleted successfully",
    });
  } catch (err: any) {
    next(err);
  }
};
// -----------------------
// Assign Back Link to User
// -----------------------
export const assignBackLinkToUserController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const backlinkId = Number(req.params.id);
    if (!backlinkId || backlinkId <= 0) 
      throw new AppError("Assign back link to user failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const { user_id } = req.body;
    const userId = user_id;

    const result = await assignBackLinkToUserService(backlinkId, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Backlink assigned successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By ID Group user
// -----------------------
export const getBackLinkByUserIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = String(req.params.userId);
    const backLink = await getBackLinkByUserIdService(userId);
    const backLinks = { backLinks: backLink };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Backlink by user ID successfully",
      data: backLinks,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Remove User from Back Link
// -----------------------

export const removeUserFromBackLinkController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Remove user from back link failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");
    
    const backLink = await removeUserFromBackLinkService(id);
    
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Remove user from backlink successfully",
      data: backLink,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By userID From domain
// -----------------------
export const getBackLinkByDomainUserIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Back Link fetch failed"
    const userId = String(req.params.userId);
    
    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const domainName =
      typeof req.query.domainName === "string" ? req.query.domainName : undefined;
    const sourceUrl =
      typeof req.query.sourceUrl === "string" ? req.query.sourceUrl : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getBackLinkByDomainUserIdService(userId, page, limit, { sourceUrl, domainName, creator, startDate, endDate });
    
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Back link with domain user ID successfully",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All Failed
// -----------------------
export const getAllFailedBackLinkController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = typeof req.query.search === "string" ? req.query.search : undefined;

    const result = await getAllFailedBackLinkService(page, limit, search);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Failed backlinks retrieved successfully",
      data: { backlink: result.data },
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  }
};