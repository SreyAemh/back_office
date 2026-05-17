import { Request, Response, NextFunction, RequestHandler } from 'express';
import { verifyToken, JwtPayload } from '../auth/jwt';
import { tokenBlacklist } from '../utils/tokenBlacklist';
import { AppError } from './errorHandler';
import { HttpStatus } from '../http/httpStatus';

// Correctly extend the Request interface
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(" ")[1]; // Bearer TOKEN

  if (!token) throw new AppError("Authenticate token failed: Access token required", HttpStatus.UNAUTHORIZED, "Access token required");

  if (tokenBlacklist.has(token)) {
    throw new AppError("Authenticate token failed: Token has been revoked", HttpStatus.UNAUTHORIZED, "Token has been revoked");
  }

  try {
    const decoded = verifyToken(token); // JwtPayload
    req.user = decoded; 
    next();
  } catch (error) {
    next(error);
  }
};
