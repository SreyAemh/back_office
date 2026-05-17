import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreatePageSchema } from "../dtos/validators/page.schema";
import { UpdatePage } from "../dtos/types/page";
import {
  assignPageToUserService,
  createPageService,
  deletePageService,
  getAllPageService,
  getPageByIdService,
  getPageByUserIdService,
  removeUserFromPageService,
  updatePageService,
} from "../services/page.service";


// -----------------------
// Create
// -----------------------
export const createPageController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // 1️⃣ Get user ID from token
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create page failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // 2️⃣ Validate request body
    const parsed = CreatePageSchema.safeParse(req.body);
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

    const newPage = parsed.data;

    // 3️⃣ Call service to insert page
    try {
      const insertId = await createPageService(newPage, userId);
      return res.status(HttpStatus.CREATED).json({
        success: true,
        message: "Page created successfully",
        data: { id: insertId },
      });
    } catch (err: any) {
      throw err;
    };
  } catch (err) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllPageController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;

    const result = await getAllPageService(page, limit, search);

    const pages = { pages: result.data };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Page retrieved successfully",
      data: pages,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Get By Id
// -----------------------
export const getPageByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get page by ID failed", HttpStatus.BAD_REQUEST, "Page ID is required and must be a positive number");

    const page = await getPageByIdService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Page retrieved successfully",
      data: page,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updatePageController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update page failed", HttpStatus.BAD_REQUEST, "Page ID is required and must be a positive number");

    const updatedData: UpdatePage = req.body;

    const updatedPage = await updatePageService(id, updatedData);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Page updated successfully",
      data: updatedPage,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deletePageController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete page failed", HttpStatus.BAD_REQUEST, "Page ID is required and must be a positive number");

    await deletePageService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Page  deleted successfully",
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Assign Page to user
// -----------------------
export const assignPageToUserController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const pageId = Number(req.params.id);
    if (!pageId || pageId <= 0) 
      throw new AppError("Assign page to user failed", HttpStatus.BAD_REQUEST, "Page ID is required and must be a positive number");

    const { user_id } = req.body;
    const userId = user_id;

    const result = await assignPageToUserService(pageId, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Page assigned successfully",
      data: result,
    });
  } catch (error: any) {
    next(error);
  };
};

// -----------------------
// Get by user ID
// -----------------------
export const getPageByUserIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = String(req.params.userId);
    const pages = await getPageByUserIdService(userId);
    const page = { pages: pages };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Pages by user ID successfully",
      data: page,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Remove user from pages
// -----------------------
export const removeUserFromPageController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Remove user from page failed", HttpStatus.BAD_REQUEST, "Page ID is required and must be a positive number");
    
    const page = await removeUserFromPageService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Remove user from page successfully",
      data: page,
    });
  } catch (err: any) {
    next(err);
  };
};
