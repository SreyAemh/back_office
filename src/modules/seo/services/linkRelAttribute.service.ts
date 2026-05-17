import {
    createLinkRelAttributeRepository,
    deleteLinkRelAttributeRepository,
    getAllLinkRelAttributeRepository,
    getLinkRelAttributeByIdRepository,
    updateLinkRelAttributeRepository
} from "../repository/linkRelAttribute.repository";
import {CreateLinkResAttribute, LinkResAttribute, UpdateLinkResAttribute} from "../dtos/types/linkRel_attributes";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createLinkRelAttributeService = async (newSubLinkRelAttribute: CreateLinkResAttribute, userId: string) =>{
    return createLinkRelAttributeRepository(newSubLinkRelAttribute, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllLinkRelAttributeService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllLinkRelAttributeRepository(page, limit, search);

    const totalPages = Math.ceil(total / limit);

    return {
        data,
        pagination: {
            total,
            totalPages,
            currentPage: page,
            limit,
            hasNext: page < totalPages,
            hasPrevious: page > 1,
        },
    };
};

// -----------------------
// Get by Id
// -----------------------
export const getLinkRelAttributeByIdService = async (id: number): Promise<LinkResAttribute>=>{
    const  linkRelAttribute = await getLinkRelAttributeByIdRepository(id);
    if(!linkRelAttribute) throw new AppError("Link Rel Attribute not found", HttpStatus.BAD_REQUEST);
    return linkRelAttribute;
}

// -----------------------
// Update
// -----------------------
export const updatedLinkRelAttributeService = async (
    id: number,
    updatedData: UpdateLinkResAttribute,
    userId: string
): Promise<UpdateLinkResAttribute> => {
    if (!id) throw new AppError("Link Rel Attribute ID is required", HttpStatus.BAD_REQUEST);

    const updatedLinkRelAttribute = await updateLinkRelAttributeRepository(id, updatedData, userId);

    if (!updatedLinkRelAttribute) throw new AppError("Link Rel Attribute not found", HttpStatus.BAD_REQUEST);

    return updatedLinkRelAttribute;
};

// -----------------------
// Delete
// -----------------------
export const deleteLinkRelAttributeService = async (id: number): Promise<void> => {
    await deleteLinkRelAttributeRepository(id);
};
