import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/utils/customError";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { CreateDepositInput, UpdateDepositSchemaType, } from "../dtos/validators/deposit.schema";
import { Deposit } from "../dtos/types/deposit.type";
import { 
    createDepositRepository, 
    deleteDepositAndCaseRepository, 
    getAllDepositRepository,  
    getDepositsByAliasIdRepository,  
    getDepositsByCaseIdRepository, 
    getDepositsByIdRepository, 
    getDepositsByUserIdRepository,  
    updateDepositRepository
} from "../repository/deposit.repository";

// -----------------------
// Create
// -----------------------
export const createDepositService = async (data: CreateDepositInput, userId: string) => {
  try {
    return await createDepositRepository(data, userId);
  } catch (err: any) {
    throw err;
    // throw new AppError(err.message || 'Failed to create deposit', HttpStatus.BAD_REQUEST);
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllDepositService = async (
  page: number = 1,
  limit: number = 10,
  search: any
) => {
  const result = await  getAllDepositRepository(page, limit, search);
  const formattedData = result.data.map((d: Deposit)=>({
    ...d,
    deposited_at: d.deposited_at ? formatDateHour(new Date(d.deposited_at)): null,
    created_at: d.created_at ? formatDateHour(new Date(d.created_at)): null
  }))

  return {
    ...result,
    data: formattedData,
  }
};

// -----------------------
// Get Detail
// -----------------------
export const getDepositByIdService = async (depositId: number) => {
  const deposit = await getDepositsByIdRepository(depositId);

  if (!deposit) {
    throw new AppError("Deposit not found", HttpStatus.NOT_FOUND);
  }

  // format date fields safely
  return deposit
};

// -----------------------
// Updated
// -----------------------
export const updateDepositService = async (
  depositId: number,
  data: UpdateDepositSchemaType
) => {
  const updated = await updateDepositRepository(depositId, data);

  if (!updated) {
    throw new AppError("Deposit not found", HttpStatus.NOT_FOUND);
  }

  return updated;
};

// -----------------------
// Deleted
// -----------------------
export const deleteDepositAndCaseService = async (depositId: number) => {
  return await deleteDepositAndCaseRepository(depositId);
};

// Get deposit by User ID
export const getDepositsByUserIdService = async (
  userId: string,
  page: number,
  limit: number,
  search?: any
) =>{
  try{
    const deposits = await getDepositsByUserIdRepository(userId, page, limit, search);
    if(!deposits) throw new AppError("Not found with user ID",HttpStatus.NOT_FOUND)
    return deposits;
  } catch(err: any){
    // throw new AppError(`Failed to retrieve deposits for user: ${err.message}`, HttpStatus.BAD_REQUEST);
    throw err;
  }
}

// Get deposit by Alias ID
export const getDepositsByAliasIdService = async (aliasId: number) =>{
  try{
    const deposits = await getDepositsByAliasIdRepository(aliasId);
    if(!deposits) throw new AppError("Not found with Alias ID",HttpStatus.NOT_FOUND)

    const formattedDeposits = deposits.map((d: Deposit) => ({
      ...d,
      deposited_at: d.deposited_at ? formatDateHour(new Date(d.deposited_at)) : null,
      created_at: d.created_at ? formatDateHour(new Date(d.created_at)) : null
    }));

    return formattedDeposits

  } catch(err: any){
    // throw new AppError(`Failed to retrieve deposits for user: ${err.message}`, HttpStatus.INTERNAL_SERVER_ERROR)
    throw err;
  }
}

// -----------------------
// Get Detail By CaseId
// -----------------------
export const getDepositByCaseIdService = async (depositId: number) => {
  const deposit = await getDepositsByCaseIdRepository(depositId);

  if (!deposit) {
    throw new AppError("Deposit not found", HttpStatus.NOT_FOUND);
  }

  // format date fields safely
  return deposit
};
