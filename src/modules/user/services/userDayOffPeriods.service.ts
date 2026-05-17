import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { UserDayOffPeriods } from "../dtos/types/userDayOffPeriods.type";
import { PeriodId } from "../dtos/validators/userDayOffPeriods.schema";
import { 
  createUserDayOffPeriodsRepository, 
  deleteUserDayOffPeriodsRepository, 
  getAllUserDayOffPeriodsByUserIdRepository, 
  getAllUserDayOffPeriodsRepository, 
  getUserDayOffPeriodsByIdRepository, 
  updateUserDayOffPeriodsRepository 
} from "../repository/userDayOffPeriods.repository";

// -----------------------
// Create
// -----------------------
export const createUserDayOffPeriodsService = async (
  newPeriod: Omit<UserDayOffPeriods, "period_id">[]
) => {
  // Business rules (if needed) can go here
  return await createUserDayOffPeriodsRepository(newPeriod);
};

// -----------------------
// Get all
// -----------------------
export const getAllUserDayOffPeriodsService = async (
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
  try {
    const { rows, total } = await getAllUserDayOffPeriodsRepository(page, limit, startDate, endDate);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    const periods = await Promise.all(
      rows.map(async (row: any) => ({
        period_id: row.period_id,
        user_id: row.user_id,
        start_date: row.start_date ? formatDateHour(new Date(row.start_date)) : null,
        end_date: row.end_date ? formatDateHour(new Date(row.end_date)) : null,
      }))
    );

    return {
      data: { periods: periods },
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (err) {
    // throw new AppError("User day off periods not found", HttpStatus.BAD_REQUEST);
    throw err;
  };
};

// -----------------------
// Get by ID
// -----------------------
export const getUserDayOffPeriodsByIdService = async (periodId: number) => {
  return await getUserDayOffPeriodsByIdRepository(periodId);
};

// -----------------------
// Update
// -----------------------
export const updateUserDayOffPeriodsService = async (
  periodId: number,
  updateData: any
) => {
  
  return await updateUserDayOffPeriodsRepository(periodId, updateData);
};

// -----------------------
// Delete
// -----------------------
export const deleteUserDayOffPeriodsService = async (periodIds: PeriodId[]) => {
  return await deleteUserDayOffPeriodsRepository(periodIds);
};

// -----------------------
// Get all by user ID
// -----------------------
export const getAllUserDayOffPeriodsByUserIdService = async (
  userId: string,
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
  try {
    const { rows, total } = await getAllUserDayOffPeriodsByUserIdRepository(userId, page, limit, startDate, endDate);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    const periods = await Promise.all(
      rows.map(async (row: any) => ({
        period_id: row.period_id,
        user_id: row.user_id,
        start_date: row.start_date ? formatDateHour(new Date(row.start_date)) : null,
        end_date: row.end_date ? formatDateHour(new Date(row.end_date)) : null,
      }))
    );

    return {
      data: { periods: periods },
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (err) {
    // throw new AppError("User day off periods not found", HttpStatus.BAD_REQUEST);
    throw err;
  };
};
