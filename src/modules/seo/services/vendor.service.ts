import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateVendor, UpdateVendor, Vendor} from "../dtos/types/vendor";
import {
    createVendorRepository,
    deleteVendorRepository,
    getAllVendorRepository,
    getVendorByIdRepository,
    updateVendorRepository
} from "../repository/vendor.repository";

// -----------------------
// Create
// -----------------------
export const createVendorService = async (newVendor: CreateVendor, userId: string) =>{
    return createVendorRepository(newVendor, userId)
}

// -----------------------
// Get All
// -----------------------
export const getAllVendorService = async (
    page: number = 1,
    limit: number = 10,
    search?: string
) => {
    const { data, total } = await getAllVendorRepository(page, limit, search);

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
export const getVendorByIdService = async (id: number): Promise<Vendor>=>{
    const vendor = await getVendorByIdRepository(id);
    if(!vendor) throw new AppError("Vendor not found", HttpStatus.BAD_REQUEST);
    return vendor;
}

// -----------------------
// Update
// -----------------------
export const updatedVendorService = async (
    id: number,
    updatedData: UpdateVendor,
    userId: string
): Promise<UpdateVendor> => {
    if (!id) throw new AppError("Vendor ID is required", HttpStatus.BAD_REQUEST);

    const updatedVendor = await updateVendorRepository(id, updatedData, userId);

    if (!updatedVendor) throw new AppError("Vendor not found", HttpStatus.BAD_REQUEST);

    return updatedVendor;
};

// -----------------------
// Delete
// -----------------------
export const deleteVendorService = async (id: number): Promise<void> => {
    await deleteVendorRepository(id);
};
