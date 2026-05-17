import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { VipStatusType } from "../dtos/types/vipStatus.type";
import {  
    getAllVipStatusRepository, 
    getVipStatusByIdRepository
} from "../repository/vipStatus.repository";

// -----------------------
// Get All
// -----------------------
export const getAllVipStatusService = async (
  page = 1,
  limit = 10,
  search?: string
) => {
  const { data, total } = await getAllVipStatusRepository(page, limit, search);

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
export const getVipStatusByIdService = async (id: number): Promise<VipStatusType> => {
  const vipStatus = await getVipStatusByIdRepository(id);
  if (!vipStatus) throw new AppError("vip Status not found", HttpStatus.NOT_FOUND);
  return vipStatus;
};
