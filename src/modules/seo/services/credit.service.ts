import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { AuthUser } from "../../../core/utils/getUserFromRequest";
import { 
  CreateCreditsBalance, 
  UpdateBatchUsersCredits, 
  UpdateCreditsBalance, 
  UpdateDefaultLimit, 
  UpdateUsersCredits 
} from "../dtos/validators/credits.schema";
import {  
  getAllDefaultLimitRepository,
  updateDefaultLimitRepository, 
} from "../repository/credits/credit.repository";
import { 
  createCreditsBalanceRepository, 
  deleteCreditsBalanceRepository, 
  getAllCreditsBalanceRepository, 
  updateCreditsBalanceRepository 
} from "../repository/credits/creditBalance.repository";
import { 
  getRealTimeReportCreditsRepository
} from "../repository/credits/creditRealTime.repository";
import { 
  getAllUserCreditsRepository, 
  updateBatchUsersCreditsRepository, 
  updateUsersCreditsRepository 
} from "../repository/credits/usersCredits.repository";


// -----------------------
// Create Credit Balance
// -----------------------
export const createCreditsBalanceService = async (data: CreateCreditsBalance, userId: string) => {
  try {
    return await createCreditsBalanceRepository(data, userId);
  } catch (err: any) {
    throw err;
  }
};

// -----------------------
// Update Credit Balance
// -----------------------
export const updateCreditsBalanceService = async (
    creditBalanceId: number,
    data: UpdateCreditsBalance,
    userId: string
) => {
  try{
    const updated = await updateCreditsBalanceRepository(creditBalanceId, data, userId);

    if (!updated) {
      throw new AppError("Update Credit Balance failed", HttpStatus.NOT_FOUND, "Credit Balance not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  }
};

// -----------------------
// Update Default Limit
// -----------------------
export const updateDefaultLimitService = async (
    creditBalanceId: number,
    data: UpdateDefaultLimit,
    userId: string
) => {
  try{
    const updated = await updateDefaultLimitRepository(creditBalanceId, data, userId);

    if (!updated) {
      throw new AppError("Update Default Limit failed", HttpStatus.NOT_FOUND, "Default Limit not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  }
};

// -----------------------
// Update Users Credits
// -----------------------
export const updateUsersCreditsService = async (
    usersCreditsId: number,
    usersCreditsToUpdate: UpdateUsersCredits,
    userId: string
) => {
  try{
    const updated = await updateUsersCreditsRepository(usersCreditsId, usersCreditsToUpdate, userId);

    if (!updated) {
      throw new AppError("Update Users Credits failed", HttpStatus.NOT_FOUND, "Users Credits not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  }
};

// ---------------------------
// Update Batch Users Credits
// ---------------------------
export const updateBatchUsersCreditsService = async (
    usersCreditsToUpdate: UpdateBatchUsersCredits[],
    userId: string,
) => {
  try{
    const updated = await updateBatchUsersCreditsRepository(usersCreditsToUpdate, userId);

    if (!updated) {
      throw new AppError("Update Users Credits failed", HttpStatus.NOT_FOUND, "Users Credits not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  }
};

// -----------------------
// Get Credit Report
// -----------------------
export const getReportCreditsService = async (
  user: AuthUser,
  page: number = 1,
  limit: number = 10,
  search?: any,
) => {
  try {
    const { data, total } = await getRealTimeReportCreditsRepository(user, page, limit, search);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      data,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (e) {
    throw e;
  }
};

// -----------------------
// Get All Credit Balance
// -----------------------
export const getAllCreditsBalanceService = async (
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
  try {
    const { data, total } = await getAllCreditsBalanceRepository(page, limit, startDate, endDate);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      data,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (e) {
    throw e;
  }
};

// -----------------------
// Get All Default Limit
// -----------------------
export const getAllDefaultLimitService = async (
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
  try {
    const { data, total } = await getAllDefaultLimitRepository(page, limit, startDate, endDate);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      data,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (e) {
    throw e;
  }
};

// -----------------------
// Get All User Credits
// -----------------------
export const getAllUserCreditsService = async (
  user: AuthUser,
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
  try {
    const { data, total } = await getAllUserCreditsRepository(user, page, limit, startDate, endDate);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      data,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (e) {
    throw e;
  }
};

// -----------------------
// Delete Credits Balance
// -----------------------
export const deleteCreditsBalanceService = async (creditsBalanceId: number) => {
  try{
    return await deleteCreditsBalanceRepository(creditsBalanceId);
  } catch(err: any){
    throw err;
  }
};
