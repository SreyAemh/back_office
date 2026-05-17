import { NextFunction, Request, Response } from 'express';
import { HttpStatus } from '../../../core/http/httpStatus';
import { ApiResponse } from '../../../core/types/api.type';
import { AppError } from '../../../core/middlewares/errorHandler';
import { getUserFromRequest, getUserIdFromRequest } from '../../../core/utils/getUserFromRequest';
import { formatDateHour } from '../../../core/utils/dateFormat';
import * as userService from "../services/user.service";

// -----------------------
// Create a new user
// -----------------------
export const createUserController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
    try {
        const newUser = await userService.createUserService(req.body);

        return res.status(HttpStatus.CREATED).json({
            success: true,
            message: 'User created successfully',
            data: newUser,
        });
    } catch (err: any) {
      next(err);
    };
};


// -----------------------
// Get all
// -----------------------
export const getAllUsersController = async (
    req: Request, 
    res: Response<ApiResponse<any>>, 
    next: NextFunction
) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = (req.query.search as string) || undefined;

    const userRole = getUserFromRequest(req)?.role;

    const result = await userService.getAllUsersService(page, limit, search, userRole);

    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Update
// -----------------------
export const updateUserController = async (
  req: Request, 
  res: Response<ApiResponse<any>>, 
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    
    // Type guard to check if id exists
    if (!id) {
      return res.status(HttpStatus.BAD_REQUEST).json({ 
        success: false, 
        message: 'User ID is required', 
        data: null 
      });
    }

    const updatedUser = await userService.updateUserService(id, req.body);
    
    if (!updatedUser) {
      return res.status(HttpStatus.NOT_FOUND).json({ 
        success: false, 
        message: 'User not found', 
        data: null 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'User updated successfully', 
      data: updatedUser 
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get by Id
// -----------------------
export const getUserByIdController = async (
    req: Request,
    res: Response<ApiResponse<any>>,
    next: NextFunction
) => {
  try {

    const { id } = req.params;
    
    // Type guard to check if id exists
    if (!id) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST)

    const user = await userService.getUserByIdService(id);

    if (!user) throw new AppError("User not found", HttpStatus.NOT_FOUND)

    return res.status(HttpStatus.OK).json({ 
      success: true, 
      message: 'User retrieved successfully', 
      data: user 
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Delete
// -----------------------
export const deleteUserController = async (
  req: Request,
  res: Response<ApiResponse<null>>,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    
    // Type guard to check if id exists
    if (!id) {
      return res.status(HttpStatus.BAD_REQUEST).json({ 
        success: false, 
        message: 'User ID is required', 
        data: null 
      });
    }

    await userService.deleteUserService(id);
    res.status(200).json({ 
        success: true, 
        message: 'User deleted successfully', 
        data: null
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Change password 
// -----------------------
export const changePasswordController = async (
    req: Request, 
    res: Response<ApiResponse<null>>,
    next: NextFunction
) => {
  try {
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Change password failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) 
      throw new AppError("Change password failed", HttpStatus.BAD_REQUEST, "Old and new password are required");

    await userService.changePasswordService(userId, oldPassword, newPassword);

    res.status(HttpStatus.OK).json({ 
        success: true, 
        message: 'Password updated successfully', 
        data: null });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Ban User
// -----------------------
export const banUserController = async (req: Request, res: Response<ApiResponse<any>>, next: NextFunction) => {
  try {
    const { userId, reason, expires } = req.body;
    if (!userId) return res.status(HttpStatus.BAD_REQUEST).json({
       success: false, 
       message: 'User ID is required', 
       data: null });

    const user = await userService.banUserService(userId, reason, expires);

    res.json({
      success: true,
      message: 'User banned successfully',
      data: {
        ...user,
        created_at: user.created_at ? formatDateHour(user.created_at) : null,
        updated_at: user.updated_at ? formatDateHour(user.updated_at) : null,
      },
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Un banned User
// -----------------------
export const unbanUserController = async (req: Request, res: Response<ApiResponse<any>>, next: NextFunction) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(HttpStatus.BAD_REQUEST).json({ success: false, message: 'User ID is required', data: null });

    const user = await userService.unbanUserService(userId);

    res.json({
      success: true,
      message: 'User unbanned successfully',
      data: {
        ...user,
        created_at: user.created_at ? formatDateHour(user.created_at) : null,
        updated_at: user.updated_at ? formatDateHour(user.updated_at) : null,
      },
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// List Banned Users
// -----------------------
export const listBannedUsersController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string | undefined;

    const result = await userService.listBannedUsersService(page, limit, search);

    const formatted = result.data.map(u => ({
      ...u,
      created_at: u.created_at ? formatDateHour(u.created_at) : null,
      updated_at: u.updated_at ? formatDateHour(u.updated_at) : null,
    }));

    res.json({
      success: true,
      message: 'Banned users retrieved successfully',
      data: formatted,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};
