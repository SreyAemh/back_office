import {
    assignAuditToUserRepository,
    createAuditRepository,
    deleteAuditRepository,
    getAllAuditRepository,
    getAuditByIdRepository,
    getAuditByUserIdRepository,
    removeUserFromAuditRepository,
    updateAuditRepository
} from "../repository/audit.repository";
import {Audit, CreateAudit, UpdateAudit} from "../dtos/types/audit";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createAuditService = async (newAudit: CreateAudit, userId: string) => {
    return await createAuditRepository(newAudit, userId);
};

// -----------------------
// Get All
// -----------------------
export const getAllAuditService = async (
    page: number = 1,
    limit: number = 10,
    search?: any
) => {
    const { data, total } = await getAllAuditRepository(page, limit, search);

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
export const getAuditByIdService = async (id: number): Promise<Audit>=>{
    const audit = await getAuditByIdRepository(id);
    if(!audit) throw new AppError("Audit not found", HttpStatus.BAD_REQUEST);
    return audit;
}

// -----------------------
// Update
// -----------------------
export const updatedAuditService = async (
    id: number,
    updated: UpdateAudit,
    userId: string
) => {
    const updatedAudit = await updateAuditRepository(id, updated, userId);
    return updatedAudit;
};
// -----------------------
// Delete
// -----------------------
export const deleteAuditService = async (id: number): Promise<void> => {
    await deleteAuditRepository(id);
};

// -----------------------
// Assign Audit to User
// -----------------------
export const assignAuditToUserService = async (auditId: number, userId: string) =>{
    const assignAuditToUser = await assignAuditToUserRepository(auditId, userId);
    return assignAuditToUser;
}

// -----------------------
// Get audit Group By User ID
// -----------------------
export const getAuditByUserIdService = async (userId: string) => {
    const getAuditByUserId = await getAuditByUserIdRepository(userId);
    return getAuditByUserId;
}

// -----------------------
// Delete User From Audit
// -----------------------
export const removeUserFromAuditService = async (id: number) =>{
    const removeUserFromAudit = await removeUserFromAuditRepository(id);
    return removeUserFromAudit;
}