import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { 
    createAliasSchema, 
    updateAliasSchema 
} from "../dtos/validators/alias.schema";
import { 
    createAliasService, 
    deleteAliasService, 
    getAllAliasService, 
    getAliasByIdService, 
    updateAliasService 
} from "../services/alias.service";

// -----------------------
// Create
// -----------------------
export const createAliasController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // ✅ Validate request body
    const validatedData = createAliasSchema.parse(req.body);

    // ✅ Call service to create alias
    const createdAlias = await createAliasService(validatedData);

    // ✅ Return success response
    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Alias created successfully",
      data: createdAlias,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllAliasController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.params.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string | undefined;
    const sortBy = (req.query.sortBy as string) || "register_date";
    const sortOrder = (req.query.sortOrder as "ASC" | "DESC") || "DESC";

    const result = await getAllAliasService({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Alias retrieved successfully",
      data: {
        alias: result.data,
      },
      pagination: result.pagination,
    });
  } catch (error: any) {
    next(error);
  };
};

// -----------------------
// Update
// -----------------------
export const updateAliasController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update alias failed", HttpStatus.BAD_REQUEST, "Alias ID is required and must be a positive number");

    // Validate request body
    const validatedData = updateAliasSchema.parse(req.body);

    // Call service to update
    const updatedAlias = await updateAliasService(id, validatedData);

    if (!updatedAlias) {
      throw new AppError(
        "Update alias failed: Alias not found", 
        HttpStatus.NOT_FOUND, 
        "Alias not found"
      );
    };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Updated successfully",
      data: updatedAlias,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get by ID
// -----------------------
export const getAliasByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError(
        "Get alias failed", 
        HttpStatus.BAD_REQUEST, 
        "Alias ID is required and must be a positive number"
      );

    const alias = await getAliasByIdService(id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Alias retrieved successfully",
      data: alias,
    });
  } catch(err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteAliasController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Delete alias failed";
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError(
        "Delete alias failed", 
        HttpStatus.BAD_REQUEST, 
        "Alias ID is required and must be a positive number"
      );

    const deletedRows = await deleteAliasService(id);

    if (deletedRows === 0) throw new AppError(`${failedMessage}: Alias not found`, HttpStatus.BAD_REQUEST, "Alias not found")
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Deleted successfully",
      data: null
    });
  } catch (err: any) {
    next(err);
  };
};
