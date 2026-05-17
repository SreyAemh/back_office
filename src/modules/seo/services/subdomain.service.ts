import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateSubdomain, Subdomain, UpdateSubdomain} from "../dtos/types/subdomain";
import {
    createSubDomainRepository,
    deleteSubDomainRepository,
    getAllSubDomainRepository,
    getSubDomainByIdRepository,
    updateSubDomainRepository
} from "../repository/subdomain.repository";

// -----------------------
// Create
// -----------------------
export const createSubDomainService = async (newSubDomain: CreateSubdomain, userId: string) =>{
    return createSubDomainRepository(newSubDomain, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllSubDomainService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllSubDomainRepository(page, limit, search);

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
export const getSubDomainByIdService = async (id: number): Promise<Subdomain>=>{
    const Subdomain = await getSubDomainByIdRepository(id);
    if(!Subdomain) throw new AppError("Sub Domain not found", HttpStatus.BAD_REQUEST);
    return Subdomain;
}

// -----------------------
// Update
// -----------------------
export const updatedSubDomainService = async (
    id: number,
    updatedData: UpdateSubdomain,
    userId: string
): Promise<UpdateSubdomain> => {
    if (!id) throw new AppError("Sub Domain ID is required", HttpStatus.BAD_REQUEST);

    const updatedSubDomain = await updateSubDomainRepository(id, updatedData, userId);

    if (!updatedSubDomain) throw new AppError("Sub Domain not found", HttpStatus.BAD_REQUEST);

    return updatedSubDomain;
};

// -----------------------
// Delete
// -----------------------
export const deleteSubDomainService = async (id: number): Promise<void> => {
    await deleteSubDomainRepository(id);
};
