import { Request } from 'express';
import { Role } from '../constants/role';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

/**
 * Safely extract authenticated user from request
 * @param req Express request object
 * @returns AuthUser or null if not present
 */
export const getUserFromRequest = (req: Request): AuthUser | null => {
  const user = (req as Request & { user?: AuthUser }).user;
  return user ?? null;
};

/**
 * Extract user ID from request
 * @param req Express request object
 * @returns string userId or null
 */
export const getUserIdFromRequest = (req: Request): string | null => {
  const user = getUserFromRequest(req);
  return user?.id ?? null;
};
