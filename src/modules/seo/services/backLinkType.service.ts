import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {BackLinkType, CreateBackLinkType, UpdateBackLinkType} from "../dtos/types/backLinkType";
import {
    createBackLinkTypeRepository,
    deleteBackLinkTypeRepository,
    getAllBackLinkTypeRepository,
    getBackLinkTypeByIdRepository,
    updateBackLinkTypeRepository
} from "../repository/backLinkType.repository";

// -----------------------
// Create
// -----------------------
export const createBackLinkTypeService = async (newSBackLinkType: CreateBackLinkType, userId: string) =>{
    return createBackLinkTypeRepository(newSBackLinkType, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllBackLinkTypeService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllBackLinkTypeRepository(page, limit, search);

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
export const getBackLinkTypeByIdService = async (id: number): Promise<BackLinkType>=>{
    const backLinkType = await getBackLinkTypeByIdRepository(id);
    if(!backLinkType) throw new AppError("Protocol not found", HttpStatus.BAD_REQUEST);
    return backLinkType;
}

// -----------------------
// Update
// -----------------------
export const updatedBackLinkTypeService = async (
    id: number,
    updatedData: UpdateBackLinkType,
    userId: string
): Promise<UpdateBackLinkType> => {
    if (!id) throw new AppError("Protocol ID is required", HttpStatus.BAD_REQUEST);

    const updatedBackLinkType = await updateBackLinkTypeRepository(id, updatedData, userId);

    if (!updatedBackLinkType) throw new AppError("Protocol not found", HttpStatus.BAD_REQUEST);

    return updatedBackLinkType;
};

// -----------------------
// Delete
// -----------------------
export const deleteBackLinkTypeService = async (id: number): Promise<void> => {
    await deleteBackLinkTypeRepository(id);
};
