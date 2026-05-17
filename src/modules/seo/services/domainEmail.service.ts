import {
    createDomainEmailRepository,
    deleteDomainEmailRepository,
    getAllDomainEmailRepository,
    getDomainEmailByIdRepository,
    updateDomainEmailRepository
} from "../repository/domainEmail.repository";
import {DomainEmail, DomainEmailCreate, DomainEmailUpdated} from "../dtos/types/domain_email";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createDomainEmailService = async (newDomainEmail: DomainEmailCreate, userId: string) =>{
    return createDomainEmailRepository(newDomainEmail, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllDomainEmailService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllDomainEmailRepository(page, limit, search);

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
export const getDomainEmailByIdService = async (id: number): Promise<DomainEmail>=>{
    const domainEmail = await getDomainEmailByIdRepository(id);
    if(!domainEmail) throw new AppError("Domain Email not found", HttpStatus.BAD_REQUEST);
    return domainEmail;
}

// -----------------------
// Update
// -----------------------
export const updateDomainEmailService = async (
    id: number,
    updatedData: DomainEmailUpdated,
    userId: string
): Promise<DomainEmailUpdated> => {
    if (!id) throw new AppError("Domain Email ID is required", HttpStatus.BAD_REQUEST);

    const updatedEmail = await updateDomainEmailRepository(id, updatedData, userId);
    if (!updatedEmail) throw new AppError("Domain Email not found", HttpStatus.BAD_REQUEST);

    return updatedEmail;
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainEmailService = async (id: number): Promise<void> => {
    await deleteDomainEmailRepository(id);
};
