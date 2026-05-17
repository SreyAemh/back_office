import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreateProtocolSchema } from "../dtos/validators/protocol.schema";
import {
    createProtocolService,
    deleteProtocolService,
    getAllProtocolService,
    getProtocolByIdService,
    updatedProtocolService
} from "../services/protocol.service";


// -----------------------
// Create
// -----------------------
export const createProtocolController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Create protocol failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
            
        const parsed = CreateProtocolSchema.safeParse(req.body);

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

        const protocolId = await createProtocolService(parsed.data, userId);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Protocol created successfully",
            data: { id: protocolId },
        });

    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllProtocolController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllProtocolService(page, limit, search);

        const protocol = { protocol: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Protocol retrieved successfully",
            data: protocol,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Get By Id
// -----------------------
export const getProtocolByIdController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get protocol by ID failed", HttpStatus.BAD_REQUEST, "Protocol ID is required and must be a positive number");

        const protocol = await getProtocolByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Protocol retrieved successfully",
            data: protocol
        })
    } catch (err: any){
        next(err)
    };
};

// -----------------------
// Update
// -----------------------
export const updatedProtocolController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update protocol failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update protocol failed", HttpStatus.BAD_REQUEST, "Protocol ID is required and must be a positive number");

        const updatedData = req.body;
        const protocol = await updatedProtocolService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Protocol  updated successfully",
            data: protocol,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteProtocolController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete protocol failed", HttpStatus.BAD_REQUEST, "Protocol ID is required and must be a positive number");
        await deleteProtocolService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Protocol deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};
