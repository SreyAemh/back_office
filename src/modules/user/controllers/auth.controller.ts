import path from "path";
import { NextFunction, Request, Response } from 'express';
import { HttpStatus } from '../../../core/http/httpStatus';
import { JwtPayload } from '../../../core/auth/jwt';
import { ApiResponse } from '../../../core/types/api.type';
import { AppError } from '../../../core/middlewares/errorHandler';
import { Role } from '../../../core/constants/role';
import { LoginInput, profileUpdateSchema, RegisterInput } from '../dtos/validators/authSchema';
import { ProfileInputUpdate, UserResponse } from '../dtos/types/auth.type';
import { 
    changePasswordService, 
    getUserProfileImageService, 
    getUserProfileService, 
    loginUser, 
    logoutService, 
    refreshTokenService, 
    registerUser, 
    updateUserProfileService  
} from '../services/auth.service';


// Register
export const register = async (req: Request, res: Response<ApiResponse>): Promise<void> => {
  try {
    const userData: RegisterInput = req.body;
    const result = await registerUser(userData);

    res.status(HttpStatus.CREATED).json({
      success: true,
      message: result.message,
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken
      } 
    });
  } catch (error: any) {
    throw error;
  };
};

// Login 
export const login = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const loginData: LoginInput = req.body;
    const result = await loginUser(loginData);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: result.message,
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken
      },
    });
  } catch (error: any) {
    next(error);
  };
};

// Change password 
export const changePassword = async (req: Request, res: Response<ApiResponse>, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { id: string; email: string; role: Role } }).user;
    const userId = user?.id;

    if (!userId) 
      throw new AppError("Change password failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) return res.status(HttpStatus.BAD_REQUEST).json({ success: false, message: 'Old and new password are required' });

    await changePasswordService(userId, oldPassword, newPassword);
    res.status(HttpStatus.OK).json({ success: true, message: 'Password updated successfully' });
  } catch (error: any) {
    next(error);
  };
};

// Logout
export const logoutController = (req: Request, res: Response<ApiResponse>) => {

  // Use type assertion to include user info
  const user = (req as Request & { user?: JwtPayload }).user;

  const authHeader = req.headers.authorization;
  const accessToken = authHeader?.split(' ')[1] || '';
  const refreshToken = req.body?.refreshToken || '';

  if (!refreshToken) return res.status(HttpStatus.BAD_REQUEST).json({ success: false, message: "Refresh token is required" });

  if (accessToken && refreshToken) logoutService(accessToken, refreshToken);

  res.status(HttpStatus.OK).json({ success: true, message: 'Logged out successfully' });
};

export const refreshTokenController = async (req: Request, res: Response<ApiResponse>, next: NextFunction) => {
  try {
  const token = req.body?.refreshToken;
  if (!token) return res.status(HttpStatus.BAD_REQUEST).json({ success: false, message: "No refresh token provided" });

  const result = await refreshTokenService(token);

  return res.status(HttpStatus.OK).json({
    success: true,
    message: result.message,
    data: {
      accessToken: result.accessToken
    }
  });
  } catch (error: any) {
    next(error);
  };
};

// Get user profile
export const getUserProfileController = async (req: Request, res: Response<ApiResponse<{user: UserResponse}>>, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { id: string; email: string; role: Role } }).user;
    const userId = user?.id;

    if (!userId) 
      throw new AppError("Get user profile failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const result = await getUserProfileService(userId);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: result.message,
      data: {
        user: result.user
      }
      
    });
  } catch (error: any) {
    next(error);
  };
};

// Get user profile image
export const getUserProfileImageController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { id: string; email: string; role: Role } }).user;
    const userId = user?.id;

    if (!userId) 
      throw new AppError("Get user profile image failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const result = await getUserProfileImageService(userId);

    const imagePath = path.join(__dirname, `../../../../`, result.user.image); // full path to file

    return res.sendFile(imagePath);

  } catch (error: any) {
    next(error);
  };
};

// Update user profile
export const updateUserProfileController = async (req: Request, res: Response<ApiResponse<{user: UserResponse}>>, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { id: string; email: string; role: Role } }).user;
    const userId = user?.id;

    if (!userId) 
      throw new AppError("Update user profile failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const validateResult = profileUpdateSchema.safeParse(req.body);
    if (!validateResult.success) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: "Validation failed",
        errors: validateResult.error.flatten().fieldErrors,
      });
    }

    let data:Omit<ProfileInputUpdate, "image"> & {image?: string | null | undefined} = {...validateResult.data, image: null}

    // Handle uploaded file
    if (req.file) {
      data.image = req.file.path
    }

    const result = await updateUserProfileService(userId, data);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: result.message,
      data: {
        user: result.user
      }
    });
  } catch (error: any) {
    next(error);
  };
};
