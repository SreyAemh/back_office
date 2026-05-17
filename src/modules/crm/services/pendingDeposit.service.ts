import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/utils/customError";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { CreateDepositInput, UpdateDepositSchemaType, } from "../dtos/validators/deposit.schema";
import { Deposit } from "../dtos/types/deposit.type";
import { 
  createPendingDepositRepository, 
  deletePendingDepositAndCaseRepository, 
  getAllPendingDepositRepository, 
  getPendingDepositsByAliasIdRepository, 
  getPendingDepositsByCaseIdRepository, 
  getPendingDepositsByIdRepository, 
  getPendingDepositsByUserIdRepository, 
  updatePendingDepositRepository 
} from "../repository/pendingDeposit.repository";

// -----------------------
// Create
// -----------------------
export const createPendingDepositService = async (data: CreateDepositInput, userId: string) => {
  try {
    return await createPendingDepositRepository(data, userId);
  } catch (err: any) {
    throw err;
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllPendingDepositService = async (
  page: number = 1,
  limit: number = 10,
  search: string = ''
) => {
  const result = await  getAllPendingDepositRepository(page, limit, search);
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
export const getPendingDepositByIdService = async (depositId: number) => {
  const deposit = await getPendingDepositsByIdRepository(depositId);

  if (!deposit) {
    throw new AppError("Deposit not found", HttpStatus.NOT_FOUND);
  }

  // format date fields safely
  return deposit
};

// -----------------------
// Updated
// -----------------------
export const updatePendingDepositService = async (
  data: UpdateDepositSchemaType[],
  userId: string
) => {
  try{
    const updated = await updatePendingDepositRepository(data, userId);

    if (!updated) {
      throw new AppError("Update deposit failed", HttpStatus.NOT_FOUND, "Deposit not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  }
};

// -----------------------
// Deleted
// -----------------------
export const deletePendingDepositAndCaseService = async (depositId: number) => {
  try{
    return await deletePendingDepositAndCaseRepository(depositId);
  } catch(err: any){
    throw err;
  }
};

// Get deposit by User ID
export const getPendingDepositsByUserIdService = async (userId: string) =>{
  try{
    const deposits = await getPendingDepositsByUserIdRepository(userId);
    if(!deposits) throw new AppError("Not found with user ID",HttpStatus.NOT_FOUND)
    return deposits;
  } catch(err: any){
    throw err;
  }
}

// Get deposit by Alias ID
export const getPendingDepositsByAliasIdService = async (aliasId: number) =>{
  try{
    const deposits = await getPendingDepositsByAliasIdRepository(aliasId);
    if(!deposits) throw new AppError("Not found with Alias ID", HttpStatus.NOT_FOUND)

    const formattedDeposits = deposits.map((d: Deposit) => ({
      ...d,
      deposited_at: d.deposited_at ? formatDateHour(new Date(d.deposited_at)) : null,
      created_at: d.created_at ? formatDateHour(new Date(d.created_at)) : null
    }));

    return formattedDeposits

  } catch(err: any){
    throw err;
  };
}

// -----------------------
// Get Detail By CaseId
// -----------------------
export const getPendingDepositByCaseIdService = async (depositId: number) => {
  try{
    const deposit = await getPendingDepositsByCaseIdRepository(depositId);

    // format date fields safely
    return deposit
  } catch(err: any){
    throw err;
  };
};
