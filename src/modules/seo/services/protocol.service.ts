import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateProtocol, Protocol, UpdateProtocol} from "../dtos/types/protocol";
import {
    createProtocolRepository,
    deleteProtocolRepository,
    getAllProtocolRepository,
    getProtocolByIdRepository,
    updateProtocolRepository
} from "../repository/protocol.repository";

// -----------------------
// Create
// -----------------------
export const createProtocolService = async (newSubProtocol: CreateProtocol, userId: string) =>{
    return createProtocolRepository(newSubProtocol, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllProtocolService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllProtocolRepository(page, limit, search);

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
export const getProtocolByIdService = async (id: number): Promise<Protocol>=>{
    const protocol = await getProtocolByIdRepository(id);
    if(!protocol) throw new AppError("Protocol not found", HttpStatus.BAD_REQUEST);
    return protocol;
}

// -----------------------
// Update
// -----------------------
export const updatedProtocolService = async (
    id: number,
    updatedData: UpdateProtocol,
    userId: string
): Promise<UpdateProtocol> => {
    if (!id) throw new AppError("Protocol ID is required", HttpStatus.BAD_REQUEST);

    const updatedProtocol = await updateProtocolRepository(id, updatedData, userId);

    if (!updatedProtocol) throw new AppError("Protocol not found", HttpStatus.BAD_REQUEST);

    return updatedProtocol;
};

// -----------------------
// Delete
// -----------------------
export const deleteProtocolService = async (id: number): Promise<void> => {
    await deleteProtocolRepository(id);
};
