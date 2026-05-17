
import { HttpStatus } from "../../../core/http/httpStatus";
import { PaginateOptions, PaginationResult } from "../../../core/types/pagination.type";
import { AppError } from "../../../core/utils/customError";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { CreateContactPointInput } from "../dtos/validators/contactPoint.schema";
import { 
    ContactPoint, 
    ContactPointResponse, 
    ContactPointUpdate 
} from "../dtos/types/contactPoint.type";
import { 
    createContactPointRepository, 
    deleteContactPointRepository, 
    getAllContactPointRepository, 
    getContactPointByIdRepository, 
    updateContactPointRepository 
} from "../repository/contactPoint.repository";


// -----------------------
// Create
// -----------------------
export const createContactPointService = async (
  input: CreateContactPointInput & { created_by: string; updated_by: string }
) => {
  return await createContactPointRepository(input);
};


// -----------------------
// Get All
// -----------------------
export async function getAllContactPointService(
  options: PaginateOptions & { sortBy?: string; sortOrder?: "ASC" | "DESC" }
): Promise<PaginationResult<ContactPointResponse>> {
  const { page = 1, limit = 10, search = '' } = options;
  const result = await getAllContactPointRepository(page, limit, search);

  const formattedData = result.data.map((cp: ContactPointResponse) => ({
    ...cp,
    verify_at: cp.verify_at ? formatDateHour(new Date(cp.verify_at)) : null,
    created_at: cp.created_at ? formatDateHour(new Date(cp.created_at)) : null,
    updated_at: cp.updated_at ? formatDateHour(new Date(cp.updated_at)) : null,
  }));


  return {
    ...result,
    data: formattedData,
  };
}


// -----------------------
// Update
// -----------------------
export const updateContactPointService = async (
  contactPointId: number,
  updatedData: ContactPointUpdate & { updated_by: string }
) => {
  try {
    const result = await updateContactPointRepository(contactPointId, updatedData);

    if (result.affectedRows === 0) {
      throw new AppError("Contact point not found", HttpStatus.NOT_FOUND);
    }

    return { point_id: contactPointId, ...updatedData };
  } catch (err: any) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(
        `Invalid foreign key value: ${err.sqlMessage}`,
        HttpStatus.BAD_REQUEST
      );
    }

    if (err.code === "ER_DUP_ENTRY") {
      throw new AppError(
        `Duplicate entry: ${err.sqlMessage}`,
        HttpStatus.BAD_REQUEST
      );
    }

    throw err;
  }
};

// -----------------------
// Delete
// -----------------------
export const deleteContactPointService = async (PointId: number) => {
  const result = await deleteContactPointRepository(PointId);
  return result;
};

// -----------------------
// Get by ID
// -----------------------
export const getContactPointByIdService = async (PointId: number) => {
  const contactPoint = await getContactPointByIdRepository(PointId);
  return contactPoint;
};