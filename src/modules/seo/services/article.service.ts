import {
  assignArticleToUserRepository,
  createArticleRepository,
  deleteArticleRepository,
  getAllArticleRepository,
  getArticleByDomainUserIdRepository,
  getArticleByIdRepository,
  getArticleByUserIdRepository,
  removeUserFromArticleRepository,
  updateArticleRepository,
} from "../repository/article.repository";
import { Article, CreateArticle, UpdateArticle } from "../dtos/types/articles";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createArticleService = async (
  newArticle: CreateArticle,
  userId: string
) => {
  return await createArticleRepository(newArticle, userId);
};

// -----------------------
// Get All
// -----------------------
export const getAllArticleService = async (
  page: number = 1,
  limit: number = 10,
  search?: any
) => {
  const { data, total } = await getAllArticleRepository(page, limit, search);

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
export const getArticleByIdService = async (id: number): Promise<Article> => {
  const domain = await getArticleByIdRepository(id);
  if (!domain) throw new AppError("Domain not found", HttpStatus.NOT_FOUND);
  return domain;
};

// -----------------------
// Update
// -----------------------
export const updatedArticleService = async (
  id: number,
  updated: UpdateArticle,
  userId: string
) => {
  const updatedArticle = await updateArticleRepository(id, updated, userId);
  return updatedArticle;
};
// -----------------------
// Delete
// -----------------------
export const deleteArticleService = async (id: number): Promise<void> => {
  await deleteArticleRepository(id);
};

// -----------------------
// Assign Article to User
// -----------------------
export const assignArticleToUserService = async (
  articleId: number,
  userId: string
) => {
  return assignArticleToUserRepository(articleId, userId);
};

// -----------------------
// Get article Group By User ID
// -----------------------
export const getArticleByUserIdService = async (userId: string) => {
  const getArticleByUserId = await getArticleByUserIdRepository(userId);
  return getArticleByUserId;
};

// -----------------------
// Delete User From Article
// -----------------------
export const removeUserFromArticleService = async (id: number) => {
  const removeUserFromArticle = await removeUserFromArticleRepository(id);
  return removeUserFromArticle;
};


export const getArticleByDomainUserIdService = async (
  userId: string,
  page: number = 1,
  limit: number = 10,
  search?: any,
) =>{
  const { data, total } = await getArticleByDomainUserIdRepository(userId, page, limit, search);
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
