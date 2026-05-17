import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { Role } from '../constants/role';
import { AppError } from '../middlewares/errorHandler';
import { HttpStatus } from '../http/httpStatus';

const ACCESS_TOKEN_SECRET: Secret = process.env.ACCESS_TOKEN_SECRET!;
const REFRESH_TOKEN_SECRET: Secret = process.env.REFRESH_TOKEN_SECRET!;

// 7 days in seconds
// const JWT_EXPIRE = Number(process.env.ACCESS_TOKEN_EXPIRES_IN) || 7 * 24 * 60 * 60;
const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN!;
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN!;

export interface JwtPayload {
  id: string;
  email: string,
  role: Role;
  permissions?: string[];
}

export const generateAccessToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: `${Number(ACCESS_TOKEN_EXPIRES_IN)}Mins`, 
  };
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, options);
};

export const generateRefreshToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: `${Number(REFRESH_TOKEN_EXPIRES_IN)}Days`,
  };
  return jwt.sign({"id": payload.id}, REFRESH_TOKEN_SECRET, options);
};

export const verifyToken = (token: string): JwtPayload => {
  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);
    return decoded as JwtPayload;
  } catch {
    throw new AppError('Generate refresh token failed: Invalid or expired token', HttpStatus.UNAUTHORIZED, 'Invalid or expired token');
  };
};

export const verifyRefreshToken = (refreshToken: string): JwtPayload => {
  try {
    const decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
    return decoded as JwtPayload;
  } catch {
    throw new AppError('Verify refresh token failed: Invalid or expired refresh token', HttpStatus.UNAUTHORIZED, 'Invalid or expired refresh token');
  };
};
