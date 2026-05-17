import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreateLinkRelAttributeSchema } from "../dtos/validators/linkRelAttribue.schema";
import {
    createLinkRelAttributeService,
    deleteLinkRelAttributeService,
    getAllLinkRelAttributeService,
    getLinkRelAttributeByIdService,
    updatedLinkRelAttributeService
} from "../services/linkRelAttribute.service";


// -----------------------
// Create
// -----------------------
export const createLinkRelAttributeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Create link rel attribute failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const parsed = CreateLinkRelAttributeSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: parsed.error.issues.map(i => i.message).join(", "),
                errors: parsed.error.issues.map(i => ({ path: i.path.join("."), message: i.message })),
            });
        }

        const linkRelAttribute = await createLinkRelAttributeService(parsed.data, userId);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: "Link Rel Attribute created successfully",
            data: { id: linkRelAttribute },
        });
    } catch (error: any) {
        next(error);
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllLinkRelAttributeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === "string" ? req.query.search : undefined;

        const result = await getAllLinkRelAttributeService(page, limit, search);

        const linkRelAttribute = { link_rel_attribute: result.data };

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Link Rel Attribute retrieved successfully",
            data: linkRelAttribute,
            pagination: result.pagination,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Get By Id
// -----------------------
export const getLinkRelAttributeByIdController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Get link rel attribute by ID failed", HttpStatus.BAD_REQUEST, "Link rel attribute ID is required and must be a positive number");

        const linkRelAttribute = await getLinkRelAttributeByIdService(id);
        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Link Rel Attribute retrieved successfully",
            data: linkRelAttribute
        })
    } catch (err: any){
        next(err);
    };
};

// -----------------------
// Update
// -----------------------
export const updatedLinkRelAttributeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
)=>{
    try {
        const userId = req.user?.id; // adjust according to your auth middleware
        if (!userId) 
            throw new AppError("Update link rel attribute failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
        
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Update link rel attribute failed", HttpStatus.BAD_REQUEST, "Link rel attribute ID is required and must be a positive number");

        const updatedData = req.body;
        const linkResAttribute = await updatedLinkRelAttributeService(id, updatedData, userId);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Link Rel Attribute updated successfully",
            data: linkResAttribute,
        });
    } catch (err: any) {
        next(err);
    };
};

// -----------------------
// Delete
// -----------------------
export const deleteLinkRelAttributeController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        if (!id || id <= 0) 
            throw new AppError("Delete link rel attribute failed", HttpStatus.BAD_REQUEST, "Link rel attribute ID is required and must be a positive number");

        await deleteLinkRelAttributeService(id);

        return res.status(HttpStatus.OK).json({
            success: true,
            message: "Link Rel Attribute deleted successfully",
        });
    } catch (err: any) {
        next(err);
    };
};
