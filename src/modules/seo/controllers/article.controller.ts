import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { isValidDateParams } from "../../../core/utils/dateFormat";
import {
  assignArticleToUserService,
  createArticleService,
  deleteArticleService,
  getAllArticleService,
  getArticleByDomainUserIdService,
  getArticleByIdService,
  getArticleByUserIdService,
  removeUserFromArticleService,
  updatedArticleService,
} from "../services/article.service";
import { CreateArticlesSchema } from "../dtos/validators/article.schema";
import { UpdateArticle } from "../dtos/types/articles";

// -----------------------
// Create
// -----------------------
export const createArticleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create article failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const parsed = CreateArticlesSchema.safeParse(req.body);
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

    const newArticle = parsed.data;

    // Call repository/service
    const insertId = await createArticleService(newArticle, userId);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Article created successfully",
      data: { id: insertId },
    });
  } catch (err: any) {
    if (err.message?.includes("already exists")) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: err.message,
      });
    }

    if (err.message?.includes("Invalid foreign key")) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: err.message,
      });
    }

    next(err);
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllArticleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Article fetch failed"

    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const articleName =
      typeof req.query.articleName === "string" ? req.query.articleName : undefined;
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

    const result = await getAllArticleService(page, limit, { articleName, domainName, handler, creator, startDate, endDate });

    const article = { article: result.data };

    return res.json({
      success: true,
      message: "Article retrieved successfully",
      data: article,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By Id
// -----------------------
export const getArticleByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get article by ID failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const article = await getArticleByIdService(id);
    return res.json({
      success: true,
      message: "Article retrieved successfully",
      data: article,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updatedArticleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update article failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const updatedData: UpdateArticle = req.body;
    const userId = req.user?.id; // adjust according to your auth middleware
    if (!userId) 
      throw new AppError("Update article failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const updatedArticle = await updatedArticleService(id, updatedData, userId);

    return res.json({
      success: true,
      message: "Article updated successfully",
      data: updatedArticle,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteArticleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete article failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    await deleteArticleService(id);

    return res.json({
      success: true,
      message: "Article deleted successfully",
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Assign Article to User
// -----------------------
export const assignArticleToUserController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const articleId = Number(req.params.id);
    if (!articleId || articleId <= 0) 
      throw new AppError("Assign article to user failed", HttpStatus.BAD_REQUEST, "article ID must be a positive number");

    const { user_id } = req.body;
    const userId = user_id;

    const result = await assignArticleToUserService(articleId, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Article assigned successfully",
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get article Group By User ID
// -----------------------
export const getArticleByUserIdController = async (
  req: Request<{ userId: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const userId = String(req.params.userId);
    const article = await getArticleByUserIdService(userId);

    const articles = {articles: article}

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Article by user ID successfully",
      data: articles,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete User From Article
// -----------------------
export const removeUserFromArticleController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Remove user from article failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

    const removeUserFromArticle = await removeUserFromArticleService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Remove user from article successfully",
      data: removeUserFromArticle,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By userID From domain
// -----------------------
export const getArticleByDomainUserIdController = async (
  req: Request<{ userId: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Article fetch failed"
    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const articleName =
      typeof req.query.articleName === "string" ? req.query.articleName : undefined;
    const domainName =
      typeof req.query.domainName === "string" ? req.query.domainName : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);
    
    const userId = String(req.params.userId);
    const articles = await getArticleByDomainUserIdService(userId, page, limit, { articleName, domainName, creator, startDate, endDate });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Article by Domain user ID successfully",
      data: articles.data,
      pagination: articles.pagination,
    });
  } catch (err: any) {
    next(err);
  }
};