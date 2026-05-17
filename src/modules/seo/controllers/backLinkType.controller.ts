import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreateBackLinkTypeSchema } from "../dtos/validators/backLinkTypel.schema";
import {
    createBackLinkTypeService,
    deleteBackLinkTypeService,
    getAllBackLinkTypeService,
    getBackLinkTypeByIdService,
    updatedBackLinkTypeService
} from "../services/backLinkType.service";


// -----------------------
// Create
// -----------------------
export const createBackLinkTypeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Create back link type failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

        const parsed = CreateBackLinkTypeSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: parsed.error.issues.map(i => i.message).join(", "),
                errors: parsed.error.issues.map(i => ({ path: i.path.join("."), message: i.message })),
            });
        }

        const backLinkTypeId = await createBackLinkTypeService(parsed.data, userId);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Back Link created successfully",
            data: { id: backLinkTypeId },
        });
    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllBackLinkTypeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllBackLinkTypeService(page, limit, search);

        const backLinkType = { backLinkType: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Back Link Type retrieved successfully",
            data: backLinkType,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    }
};

// -----------------------
// Get By Id
// -----------------------
export const getBackLinkTypeByIdController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get back link type by ID failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

        const backLinkType = await getBackLinkTypeByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Back Link Type retrieved successfully",
            data: backLinkType
        })
    } catch (err: any){
        next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatedBackLinkTypeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update back link type failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update back link type failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

        const updatedData = req.body;
        const backLinkType = await updatedBackLinkTypeService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Back Link Type updated successfully",
            data: backLinkType,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteBackLinkTypeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete back link type failed", HttpStatus.BAD_REQUEST, "ID parameter is required and must be a positive number");

        await deleteBackLinkTypeService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Back Link Type deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};