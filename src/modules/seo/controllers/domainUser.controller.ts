import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { ApiResponse } from "../../../core/types/api.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreateDomainUserSchema } from "../dtos/validators/domainUser";
import {
    createDomainUserService,
    deleteDomainUserService,
    getAllDomainUserService,
    getDomainUserByIdService,
    updateDomainUserService
} from "../services/domainUser.service";


// -----------------------
// Create
// -----------------------
export const createDomainUserController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = getUserIdFromRequest(req);
            if (!userId) 
                throw new AppError("Create domain user failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
            
        const parsed = CreateDomainUserSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: parsed.error.issues.map(i => i.message).join(", "),
                errors: parsed.error.issues.map(i => ({ path: i.path.join("."), message: i.message })),
            });
        }

        const domainUserId = await createDomainUserService(parsed.data, userId);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Domain user created successfully",
            data: { id: domainUserId },
        });
    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllDomainUserController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllDomainUserService(page, limit, search);

        const domain_user = { domain_user: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain users retrieved successfully",
            data: domain_user,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Get By Id
// -----------------------
export const getDomainUserControllerById = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get domain user by ID failed", HttpStatus.BAD_REQUEST, "Domain user ID is required and must be a positive number");

        const domainUser = await getDomainUserByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain User retrieved successfully",
            data: domainUser
        })
    } catch (err: any){
        next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatedDomainUserController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update domain user failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update domain user failed", HttpStatus.BAD_REQUEST, "Domain user ID is required and must be a positive number");

        const updatedData = req.body;
        const domainUser = await updateDomainUserService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain User updated successfully",
            data: domainUser,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainUserController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete domain user failed", HttpStatus.BAD_REQUEST, "Domain user ID is required and must be a positive number");

        await deleteDomainUserService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Domain user deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};
