import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreatePage, Page, UpdatePage } from "../dtos/types/page";
import {
  assignPageToUserRepository,
  createPageRepository,
  deletePageRepository,
  getAllPageRepository,
  getPageByIdRepository,
  getPageByUserIdRepository,
  removeUserFromPageRepository,
  updatePageRepository,
} from "../repository/page.repository";

// -----------------------
// Create
// -----------------------
export const createPageService = async (
  newPage: CreatePage,
  userId: string
): Promise<number> => {
  return await createPageRepository(newPage, userId);
};

// -----------------------
// Get All
// -----------------------
export const getAllPageService = async (
  page: number = 1,
  limit: number = 10,
  search?: string
) => {
  const { data, total } = await getAllPageRepository(page, limit, search);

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
export const getPageByIdService = async (id: number): Promise<Page> => {
  const page = await getPageByIdRepository(id);
  if (!page) throw new AppError("Page not found", HttpStatus.BAD_REQUEST);
  return page;
};

// -----------------------
// Update
// -----------------------
export const updatePageService = async (id: number, updated: UpdatePage) => {
  const updatedPage = await updatePageRepository(id, updated);
  return updatedPage;
};

// -----------------------
// Delete
// -----------------------
export const deletePageService = async (id: number): Promise<void> => {
  await deletePageRepository(id);
};

// -----------------------
// Assign Page to user
// -----------------------
export const assignPageToUserService = async (
  pageId: number,
  userId: string
) => {
  return await assignPageToUserRepository(pageId, userId);
};

// -----------------------
// Get by user ID
// -----------------------
export const getPageByUserIdService = async (userId: string) => {
  return await getPageByUserIdRepository(userId);
};

// -----------------------
// Remove user from pages
// -----------------------
export const removeUserFromPageService = async (id: number) => {
  return removeUserFromPageRepository(id);
};
