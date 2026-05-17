import {
  assignBackLinkToUserRepository,
  createBackLinkRepository,
  deleteBackLinkRepository,
  getAllBackLinkRepository,
  getAllFailedBackLinkRepository,
  getBackLinkByDomainUserIdRepository,
  getBackLinkByIdRepository,
  getBackLinkByUserIdRepository,
  removeUserFromBackLinkRepository,
  updateBackLinkRepository,
} from "../repository/backLink.repository";
import {
  BackLink,
  CreateBackLink,
  UpdateBackLink,
} from "../dtos/types/backLink";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createBackLinkService = async (
  newBackLink: CreateBackLink,
  userId: string
) => {
  return await createBackLinkRepository(newBackLink, userId);
};

// -----------------------
// Get All
// -----------------------
export const getAllBackLinkService = async (
  page: number = 1,
  limit: number = 10,
  search?: any
) => {
  const { data, total } = await getAllBackLinkRepository(page, limit, search);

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
export const getBackLinkByIdService = async (id: number): Promise<BackLink> => {
  const domain = await getBackLinkByIdRepository(id);
  if (!domain) throw new AppError("Back Link not found", HttpStatus.BAD_REQUEST);
  return domain;
};

// -----------------------
// Update
// -----------------------
export const updatedBackLinkService = async (
  id: number,
  updated: UpdateBackLink,
  userId: string
) => {
  const updatedBackLink = await updateBackLinkRepository(id, updated, userId);
  return updatedBackLink;
};
// -----------------------
// Delete
// -----------------------
export const deleteBackLinkService = async (id: number): Promise<void> => {
  await deleteBackLinkRepository(id);
};

// -----------------------
// Assign Back Link to User
// -----------------------
export const assignBackLinkToUserService = async (
  backlinkId: number,
  userId: string
) => {
  const assignBackLink = await assignBackLinkToUserRepository(
    backlinkId,
    userId
  );
  return assignBackLink;
};

// -----------------------
// Get By ID Group user
// -----------------------
export const getBackLinkByUserIdService = async (userId: string) => {
  const getBackLikByUserId = await getBackLinkByUserIdRepository(userId);
  return getBackLikByUserId;
};

// -----------------------
// Remove User from Back Link
// -----------------------
export const removeUserFromBackLinkService = async(id: number) =>{
    const removeUserFromBackLink = await removeUserFromBackLinkRepository(id);
    return removeUserFromBackLink;
}

// -----------------------
// Get By userID From domain
// -----------------------
export const getBackLinkByDomainUserIdService = async (
  userId: string,
  page: number = 1,
  limit: number = 10,
  search?: any
) =>{
  const { data, total } = await getBackLinkByDomainUserIdRepository(userId, page, limit, search);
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
// Get All Failed
// -----------------------
export const getAllFailedBackLinkService = async (
  page: number = 1,
  limit: number = 10,
  search?: string
) => {
  const { data, total } = await getAllFailedBackLinkRepository(page, limit, search);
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
