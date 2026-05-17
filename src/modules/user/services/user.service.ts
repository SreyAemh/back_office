import { formatDateHour } from "../../../core/utils/dateFormat";
import { Role, userRolesList } from "../../../core/constants/role";
import { User, UserInput, UserInputUpdate } from "../dtos/types/auth.type";
import * as userRepository from '../repository/user.repository';
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createUserService = async (data: UserInput): Promise<User> => {
    // Check for existing name
    const existingName = await userRepository.findByName(data.name);
    if (existingName) {
        throw new AppError(`Name '${data.name}' is already taken.`, HttpStatus.BAD_REQUEST);
    }

    // Check for existing email
    const existingEmail = await userRepository.findByEmail(data.email);
    if (existingEmail) {
        throw new AppError(`Email '${data.email}' is already registered.`, HttpStatus.BAD_REQUEST);
    }

    // Check for existing username
    const existingUsername = await userRepository.findByUsername(data.username);
    if (existingUsername) {
        throw new AppError(`Username '${data.username}' is already taken.`, HttpStatus.BAD_REQUEST);
    }

    // Check for existing role
    if (!userRolesList.includes(data.role)) {
        throw new AppError(`Role '${data.role}' does not exist.`, HttpStatus.BAD_REQUEST);
    }

    // Create user
    return await userRepository.createUserRepository(data);
};

// -----------------------
// Get all
// -----------------------
export const getAllUsersService = async (
    page: number, 
    limit: number, 
    search?: string,
    role?: Role
) => {
  const result = await userRepository.getAllRepository(page, limit, search, role);

  // Format created_at and updated_at using formatDateHour
  const formattedData = result.data.map((user) => ({
    ...user,
    created_at: user.created_at ? formatDateHour(user.created_at) : null,
    updated_at: user.updated_at ? formatDateHour(user.updated_at) : null,
  }));

  return {
    data: formattedData,
    pagination: result.pagination,
  };
};

// -----------------------
// Updated
// -----------------------
export const updateUserService = async (id: string, data: Partial<UserInputUpdate>): Promise<User | null> => {
  return await userRepository.updateUserRepository(id, data);
};

// -----------------------
// Get by id
// -----------------------
export interface FormattedUser extends Omit<User, 'created_at' | 'updated_at'> {
  created_at: string | null;
  updated_at: string | null;
}

export const getUserByIdService = async (id: string): Promise<FormattedUser | null> => {
  const user = await userRepository.findById(id);
  if (!user) return null;

  const formattedUser: FormattedUser = {
    ...user,
    created_at: user.created_at ? formatDateHour(user.created_at) : null,
    updated_at: user.updated_at ? formatDateHour(user.updated_at) : null,
  };

  return formattedUser;
};

// -----------------------
// Delete
// -----------------------
export const deleteUserService = async (id: string): Promise<void> => {
  // 1️⃣ Check if user exists
  const user: User | null = await userRepository.findById(id);
  if (!user) {
    throw new AppError(`User with id ${id} not found`, HttpStatus.NOT_FOUND);
  }

  // 2️⃣ Delete user
  await userRepository.deleteUser(id);
};

// -----------------------
// Change Password 
// -----------------------
export const changePasswordService = async (
  userId: string,
  oldPassword: string,
  newPassword: string
): Promise<void> => {
  const success = await userRepository.changePasswordRepo(userId, oldPassword, newPassword);
  if (!success) {
    throw new AppError('Failed to update password', HttpStatus.BAD_REQUEST);
  }
};

// -----------------------
// Banned User
// -----------------------
export const banUserService = async (userId: string, reason?: string, expires?: string): Promise<User> => {
  return await userRepository.banUserRepository(userId, reason, expires);
};


// -----------------------
// Un Banned User
// -----------------------
export const unbanUserService = async (userId: string): Promise<User> => {
  return await userRepository.unbanUserRepository(userId);
};


// -----------------------
// List Banned User
// -----------------------
export const listBannedUsersService = async (
  page: number,
  limit: number,
  search?: string
): Promise<{ data: User[]; pagination: any }> => {
  const result = await userRepository.listBannedUsersRepository(page, limit, search);

  if (!result.data.length) {
    // return empty data with pagination info
    return {
      data: [],
      pagination: {
        total: 0,
        totalPages: 0,
        currentPage: page,
        limit,
        hasNext: false,
        hasPrevious: page > 1,
      },
    };
  }

  return result;
};
