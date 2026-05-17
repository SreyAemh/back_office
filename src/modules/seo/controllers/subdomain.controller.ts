import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreateSubdomainSchema } from "../dtos/validators/subdomain.schema";
import {
    createSubDomainService,
    deleteSubDomainService,
    getAllSubDomainService,
    getSubDomainByIdService,
    updatedSubDomainService
} from "../services/subdomain.service";

// -----------------------
// Create
// -----------------------
export const createSubDomainController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Create sub domain failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
            
        const parsed = CreateSubdomainSchema.safeParse(req.body);

        // ✅ Zod validation
        if (!parsed.success) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: parsed.error.issues.map(i => i.message).join(", "),
                errors: parsed.error.issues.map(i => ({
                    path: i.path.join("."),
                    message: i.message,
                })),
            });
        }

        const subDomainId = await createSubDomainService(parsed.data, userId);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Subdomain created successfully",
            data: { id: subDomainId },
        });

    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllSubDomainController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllSubDomainService(page, limit, search);

        const subdomain = { subdomain: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain retrieved successfully",
            data: subdomain,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Get By Id
// -----------------------
export const getSubDomainControllerById = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get sub domain by ID failed", HttpStatus.BAD_REQUEST, "Sub domain ID is required and must be a positive number");
        const subdomain = await getSubDomainByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Sub Domain retrieved successfully",
            data: subdomain
        })
    } catch (err: any){
        next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatedSubDomainController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update sub domain failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update sub domain failed", HttpStatus.BAD_REQUEST, "Sub domain ID is required and must be a positive number");

        const updatedData = req.body;
        const subdomain = await updatedSubDomainService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Sub Domain updated successfully",
            data: subdomain,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteSubDomainController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete sub domain failed", HttpStatus.BAD_REQUEST, "Sub domain ID is required and must be a positive number");

        await deleteSubDomainService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Sub Domain deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};