import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CallScheduleCreate } from "../dtos/types/callSchedule.type";
import { CallScheduleUpdateSchema } from "../dtos/validators/callSchedule.schema";
import {
  createScheduleRepository,
  deleteCallScheduleRepository,
  getAllCallScheduleRepository,
  getCallScheduleByIdRepository,
  updateBatchCallScheduleRepository,
  updateCallScheduleRepository,
} from "../repository/callSchedule.repository";

// -----------------------
// Create
// -----------------------
export const createCallScheduleService = async (
  newCallSchedule: CallScheduleCreate,
  staffId: string
) => {
  return await createScheduleRepository(newCallSchedule, staffId);
};

// -----------------------
// Get all
// -----------------------
export const getAllCallScheduleService = async (
  page: number,
  limit: number,
  search: string
) => {
  return await getAllCallScheduleRepository(page, limit, search);
};

// -----------------------
// Get by ID
// -----------------------
export const getCallScheduleByIdService = async (callId: number) => {
  return await getCallScheduleByIdRepository(callId);
};

// -----------------------
// Update
// -----------------------
export const updateCallScheduleService = async (
  callId: number,
  updateData: { next_action_at: string | Date },
  userId: string
) => {
  const { next_action_at } = updateData;
  if (!next_action_at) {
    throw new Error("next_action_at is required");
  }
  return await updateCallScheduleRepository(callId, next_action_at, userId);
};

// -----------------------
// Delete
// -----------------------
export const deleteCallScheduleService = async (callId: number) => {
  return await deleteCallScheduleRepository(callId);
};

// -----------------------
// Updated Batch
// -----------------------
export const updateBatchCallScheduleService = async (
  data: CallScheduleUpdateSchema[],
  userId: string
) => {
  try{
    const updated = await updateBatchCallScheduleRepository(data, userId);

    if (!updated) {
      throw new AppError("Update call schedule failed", HttpStatus.NOT_FOUND, "Schedule call not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  };
};
