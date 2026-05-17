import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {DomainUser, DomainUserCreate, DomainUserUpdated} from "../dtos/types/domain_user";
import {
    createDomainUserRepository,
    deleteDomainUserRepository,
    getAllDomainUserRepository,
    getDomainUserByIdRepository,
    updateDomainUserRepository
} from "../repository/domainUser.repository";

// -----------------------
// Create
// -----------------------
export const createDomainUserService = async (newDomainUser: DomainUserCreate, userId: string) =>{
    return createDomainUserRepository(newDomainUser, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllDomainUserService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllDomainUserRepository(page, limit, search);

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
export const getDomainUserByIdService = async (id: number): Promise<DomainUser>=>{
    const domainUser = await getDomainUserByIdRepository(id);
    if(!domainUser) throw new AppError("Domain User not found", HttpStatus.BAD_REQUEST);
    return domainUser;
}

// -----------------------
// Update
// -----------------------
export const updateDomainUserService = async (
    id: number,
    updatedData: DomainUserUpdated,
    userId: string
): Promise<DomainUserUpdated> => {
    if (!id) throw new AppError("Domain user ID is required", HttpStatus.BAD_REQUEST);

    const updatedUser = await updateDomainUserRepository(id, updatedData, userId);

    if (!updatedUser) throw new AppError("Domain user not found", HttpStatus.BAD_REQUEST);

    return updatedUser;
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainUserService = async (id: number): Promise<void> => {
    await deleteDomainUserRepository(id);
};
