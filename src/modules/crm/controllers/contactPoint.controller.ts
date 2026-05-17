import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/utils/customError";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { 
    ContactPointUpdate, 
    contactPointUpdateSchema, 
    createContactPointSchema 
} from "../dtos/validators/contactPoint.schema";
import { 
    createContactPointService, 
    deleteContactPointService, 
    getAllContactPointService, 
    updateContactPointService 
} from "../services/contactPoint.service";

// -----------------------
// Create
// -----------------------
export const createContactPointController = async (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
) => {
  try {
    // 1. Validate only user input
    const input = createContactPointSchema.parse(req.body);

    // 2. Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create contact point failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // 3. Call service with userId injected
    const newPoint = await createContactPointService({
      ...input,
      created_by: userId,
      updated_by: userId,
    });

    // 4. Return success response
    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Contact point created successfully",
      data: newPoint,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllContactPointController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) =>{
  try{
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string | undefined;
    const sortBy = (req.query.sortBy as string)|| "created_at";
    const sortOrder = (req.query.sortOrder as "ASC" | "DESC") ||  "DESC";

    const result = await getAllContactPointService({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact point retrieved successfully",
      data: {
        contact_points: result.data,
      },
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update contact point
// -----------------------
export const updateContactPointController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const pointId = Number(req.params.id);
    if (!pointId || pointId <= 0) 
      throw new AppError("Update contact point failed", HttpStatus.BAD_REQUEST, "Contact point ID is required and must be a positive number");

    // 1. Validate input using Zod
    const parsedResult = contactPointUpdateSchema.safeParse(req.body);
    if (!parsedResult.success) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "Validation failed",
        errors: parsedResult.error.flatten(),
      });
    }

    const parsed: ContactPointUpdate = parsedResult.data;

    // 2️⃣ Get userId from token
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Update contact point failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // 3. Call service with updated_by injected
    const updated = await updateContactPointService(pointId, {
      ...parsed,
      updated_by: userId,
    });

    // 4. Return success response
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact point updated successfully",
      data: updated,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete contact point
// -----------------------
export const deleteContactPointController = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const pointId = Number(req.params.id);
    if (!pointId || pointId <= 0) 
      throw new AppError("Delete contact point failed", HttpStatus.BAD_REQUEST, "Contact point ID is required and must be a positive number");

    const deleted = await deleteContactPointService(pointId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact point deleted successfully",
      data: deleted, // contains { point_id, affectedRows }
    });
  } catch (err: any) {
    next(err);
  };
};