import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { CreateDomainEmailSchema } from "../dtos/validators/domainEmail.schema";
import {
    createDomainEmailService,
    deleteDomainEmailService,
    getAllDomainEmailService,
    getDomainEmailByIdService,
    updateDomainEmailService
} from "../services/domainEmail.service";

// -----------------------
// Create
// -----------------------
export const createDomainEmailController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = getUserIdFromRequest(req);
            if (!userId) 
                throw new AppError("Create domain email failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
            
        const parsed = CreateDomainEmailSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: parsed.error.issues.map(i => i.message).join(", "),
                errors: parsed.error.issues.map(i => ({ path: i.path.join("."), message: i.message })),
            });
        }

        const domainEmailId = await createDomainEmailService(parsed.data, userId);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Domain Email created successfully",
            data: { id: domainEmailId },
        });
    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllDomainEmailController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllDomainEmailService(page, limit, search);

        const domain_email = { domain_email: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain Email retrieved successfully",
            data: domain_email,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Get By Id
// -----------------------
export const getDomainEmailControllerById = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get domain email by ID failed", HttpStatus.BAD_REQUEST, "Domain email ID is required and must be a positive number");
        
        const domainEmail = await getDomainEmailByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain Email retrieved successfully",
            data: domainEmail
        })
    } catch (err: any){
        next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatedDomainEmailController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update domain email failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update domain email failed", HttpStatus.BAD_REQUEST, "Domain email ID is required and must be a positive number");

        const updatedData = req.body;

        const domainEmailUpdated = await updateDomainEmailService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain Email updated successfully",
            data: domainEmailUpdated,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainEmailController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete domain email failed", HttpStatus.BAD_REQUEST, "Domain email ID is required and must be a positive number");

        await deleteDomainEmailService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain Email deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};
