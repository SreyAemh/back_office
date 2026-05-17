import { ApiResponse } from "../../../core/types/api.type";
import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreateVendorSchema } from "../dtos/validators/vendor.schema";
import {
    createVendorService,
    deleteVendorService,
    getAllVendorService,
    getVendorByIdService,
    updatedVendorService
} from "../services/vendor.service";


// -----------------------
// Create
// -----------------------
export const createVendorController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Create vendor failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
            
        // ✅ Validate request body
        const parsed = CreateVendorSchema.safeParse(req.body);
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

        // ✅ Create vendor using service
        const insertId = await createVendorService(parsed.data, userId);

        // ✅ Return success
        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Vendor created successfully",
            data: { id: insertId },
        });
    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllVendorController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllVendorService(page, limit, search);

        const vendorId = { vendor: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Vendor retrieved successfully",
            data: vendorId,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Get By Id
// -----------------------
export const getVendorByIdController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get vendor failed", HttpStatus.BAD_REQUEST, "Vendor ID is required and must be a positive number");

        const vendor = await getVendorByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Vendor retrieved successfully",
            data: vendor
        })
    } catch (err: any){
        next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatedVendorController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update vendor failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update vendor failed", HttpStatus.BAD_REQUEST, "Vendor ID is required and must be a positive number");

        const updatedData = req.body;
        const vendor = await updatedVendorService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Vendor  updated successfully",
            data: vendor,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteVendorController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete vendor failed", HttpStatus.BAD_REQUEST, "Vendor ID is required and must be a positive number");

        await deleteVendorService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Vendor deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};
