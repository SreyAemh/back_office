import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/utils/customError";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { Case, UpdateCase } from "../dtos/types/case.type";
import { CaseUpdateHandler, CreateCaseAssInput } from "../dtos/validators/case.schema";
import {
    createAndAssignCaseRepository, 
    deleteCaseRepository, 
    getCaseByIdRepository,
    getCasesByUserIdRepository, 
    getCasesRepository, 
    updateCaseHandlerRepository, 
    updateCaseRepository
} from "../repository/case.repository"

// -----------------------
// Get All
// -----------------------
export const getAllCasesService = async (
  page: number,
  limit: number,
  search?: any
) => {
  const result = await getCasesRepository(page, limit, search);

  return result;
};


// -----------------------
// Update
// -----------------------
export const updateCaseService = async (
  caseId: number,
  updatedCase: UpdateCase
) => {
  const result = await updateCaseRepository(caseId, updatedCase);

  if (result.affectedRows === 0) {
    throw new AppError("Case not found", HttpStatus.NOT_FOUND);
  }

  return { case_id: caseId, ...updatedCase };
}

export const updateCaseHandlerService = async (
  data: CaseUpdateHandler[]
) => {
  try{
    const updated = await updateCaseHandlerRepository(data);

    if (!updated) {
      throw new AppError("Update case handler failed", HttpStatus.NOT_FOUND, "Cases not found");
    };

    return updated;
  } catch(err: any){
    throw err;
  }
};

// -----------------------
// Delete
// -----------------------
export const deleteCaseService = async (caseId: number) =>{
    const result = await deleteCaseRepository(caseId);
    if(result.affectedRows=== 0){
        throw new AppError("Case not found",HttpStatus.NOT_FOUND);
    }
    return {case_id: caseId};
}

// -----------------------
// Create with assign case
// -----------------------
export const createAndAssignCaseService = async (input: CreateCaseAssInput) => {
  return await createAndAssignCaseRepository(input);
};

// -----------------------
// Get By Id
// -----------------------
export const getCaseByIdService = async(id: number) =>{
  const cases =  await getCaseByIdRepository(id);
  return cases
}

export const getCasesByUserIdService = async (
    userId: string
): Promise<any[]> => {
    return await getCasesByUserIdRepository(userId);
};
