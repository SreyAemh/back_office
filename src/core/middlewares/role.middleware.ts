// middlewares/role.middleware.ts
import {Request, Response, NextFunction } from "express";
import { AppError } from "./errorHandler";
import { HttpStatus } from "../http/httpStatus";

export const authorizeRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED, "Unauthorized user credential");
    if (!roles.includes(req.user.role)) {
      throw new AppError("Forbidden", HttpStatus.FORBIDDEN, "This role doesn't allow to access this route");
    };
    next();
  };
};

export const authorizePermissions = (...permissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED, "Unauthorized user credential");

    const userPermissions = req.user.permissions || [];
    const hasPermission = permissions.every(p => userPermissions.includes(p));

    if (!hasPermission) {
      throw new AppError("Forbidden", HttpStatus.FORBIDDEN, "This user doesn't have permission to access");
    };

    next();
  };
};
