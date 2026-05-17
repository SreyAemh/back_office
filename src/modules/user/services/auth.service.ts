import { tokenBlacklist } from "../../../core/utils/tokenBlacklist";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../../../core/auth/jwt";
import { deleteFileCallback } from "../../../core/utils/removeDiskStorageFiles";
import { LoginInput, RegisterInput } from "../dtos/validators/authSchema";
import { ProfileInputUpdate } from "../dtos/types/auth.type";
import { 
    changePasswordRepo, 
    comparePassword, 
    createUser, 
    findByEmail, 
    findById, 
    findByName,
    findByUsername, 
    updateProfileRepo 
} from "../repository/auth.repository";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

export interface AuthResponse {
  message: string;
  accessToken: string;
  refreshToken: string; 
}

// Register a new user
export const registerUser = async (userData: RegisterInput): Promise<AuthResponse> => {
  
  // Allow registration only for "user" role
  if (userData.role !== 'user') {
    throw new AppError('Registration is allowed only for role: user', HttpStatus.FORBIDDEN);
  }

  // Check if user already exists
  const existingEmail = await findByEmail(userData.email);
  const existingUsername = await findByUsername(userData.username);
  const existingName = await findByName(userData.name);

  if (existingEmail) {
    throw new AppError('User already exists with this email', HttpStatus.CONFLICT);
  }

  if (existingUsername) {
    throw new AppError('Username is already taken', HttpStatus.CONFLICT);
  }

  if (existingName) {
    throw new AppError('Name is already taken', HttpStatus.CONFLICT);
  }

  // Create new user
  const newUser = await createUser(userData);

  // Generate JWT Access token
  const accessToken = generateAccessToken({
    id: newUser.id,
    email: newUser.email,
    role: newUser.role
  });

  // Generate JWT Refresh token
  const refreshToken = generateRefreshToken({
    id: newUser.id,
    email: newUser.email,
    role: newUser.role
  });

  return {
    message: 'User registered successfully',
    accessToken,
    refreshToken
  };
};


// Login user
export const loginUser = async (loginData: LoginInput): Promise<AuthResponse> => {
    
  // Find user by email
  const user = await findByEmail(loginData.email);
  if (!user) {
    throw new AppError('Invalid email or password', HttpStatus.BAD_REQUEST);
  }
  // 2️⃣ Check if user is banned
  if (user.banned === 1) {
    throw new AppError("Your account is banned. Please contact support.", HttpStatus.FORBIDDEN);
  }
  // Check password
  const isPasswordValid = await comparePassword(loginData.email, loginData.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', HttpStatus.BAD_REQUEST);
  }

  // Generate JWT token
  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role
  });

  // Generate JWT Refresh token
  const refreshToken = generateRefreshToken({
    id: user.id,
    email: user.email,
    role: user.role
  });

  return {
    message: 'Login successfully',
    accessToken,
    refreshToken
  };
};

// Change Password 
export const changePasswordService = async (
  userId: string,
  oldPassword: string,
  newPassword: string
): Promise<void> => {
  const success = await changePasswordRepo(userId, oldPassword, newPassword);
  if (!success) {
    throw new AppError('Failed to update password', HttpStatus.BAD_REQUEST);
  }
};

// Logout 
export const logoutService = (accessToken: string, refreshToken: string) => {
  tokenBlacklist.add(accessToken);
  tokenBlacklist.add(refreshToken);
};

// Refresh token
export const refreshTokenService = async (refreshToken: string) => {
  try {
    const decoded = verifyRefreshToken(refreshToken);

    // Find user by id
    const user = await findById(decoded.id);
    if (!user) {
      throw new AppError('Invalid User ID', HttpStatus.BAD_REQUEST);
    }

    // Generate JWT Access token
    const accessToken = generateAccessToken({
      id: user.id,
      email: user.email,
      role: user.role
    });

    return {
      message: 'Refresh token successfully',
      accessToken
    };

  } catch (err: any) {
    // throw new AppError(`${err.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// Get user profile
export const getUserProfileService = async (userId: string) => {
  try {

    // Find user by id
    const user = await findById(userId);
    if (!user) {
      throw new AppError('Invalid User ID', HttpStatus.BAD_REQUEST);
    }

    // Remove the 'image' property
    delete user?.image;

    return {
      message: 'User retrieved successfully',
      user: {
        ...user,
          password: "Encrypted",
          created_at: user.created_at ? formatDateHour(user.created_at) : null,
          updated_at: user.updated_at ? formatDateHour(user.updated_at) : null
      }
    };

  } catch (err: any) {
    // throw new AppError(`${err.message}`, HttpStatus.BAD_REQUEST);
    throw err;
  }
};

// Get user profile image
export const getUserProfileImageService = async (userId: string) => {
  try {

    // Find user by id
    const user = await findById(userId);
    if (!user) {
      throw new AppError('Invalid User ID', HttpStatus.BAD_REQUEST);
    }

    if (!user.image) {
      user.image = '/public/images/TeamLogo.png'
    }
    
    return {
      message: 'User Image retrieved successfully',
      user: {
          image: user.image
      }
    };

  } catch (error: any) {
    // throw new AppError(`${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// Update user profile
export const updateUserProfileService = async (
  userId: string, 
  data: Omit<ProfileInputUpdate, "image"> & {image?: string | null | undefined}
) => {
  try {

    // Find user by id
    const user = await findById(userId);
    if (!user) {
      throw new AppError('Invalid User ID', HttpStatus.BAD_REQUEST);
    };

    const oldImage = user.image || ""

    const userUpdated = await updateProfileRepo(userId, data);

    if (!userUpdated) {
      throw new AppError('User update failed', HttpStatus.BAD_REQUEST);
    };

    if (data?.image && oldImage) {
      deleteFileCallback(oldImage)
    };
    
    return {
      message: 'User updated successfully',
      user: {
        ...userUpdated,
          password: "Encrypted",
          image: "Image Uploaded",
          created_at: userUpdated.created_at ? formatDateHour(userUpdated.created_at) : null,
          updated_at: userUpdated.updated_at ? formatDateHour(userUpdated.updated_at) : null
      }
    };

  } catch (error: any) {
    // throw new AppError(`${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};
