import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../httpStatus";
import { AppError } from "../../utils/customError";
import { getUserFromRequest } from "../../utils/getUserFromRequest";
import { formatDateHour } from "../../utils/dateFormat";
import { Role } from "../../constants/role";


// -----------------------
// Get Server Health
// -----------------------
export const getServerHealthRoute = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
    try {

        // Get user from token
        const user = getUserFromRequest(req);
        if (!user) {
            // throw new AppError("Get server health failed", HttpStatus.UNAUTHORIZED, "Unauthorized");
            return res.status(HttpStatus.UNAUTHORIZED).json({
                message: "Get server health failed",
                errors: "Unauthorized"
            });
        };

        if (![Role.ADMIN, Role.MANAGER].includes(user.role)) {
            // throw new AppError("Get server health failed", HttpStatus.FORBIDDEN, "You don't have right to access this route");
            return res.status(HttpStatus.FORBIDDEN).json({
                message: "Get server health failed",
                errors: "You don't have right to access this route"
            });
        };

        return res.status(HttpStatus.OK).json({
            status: 'OK', 
            timestamp: formatDateHour(new Date()),
            message: 'Server is running',
        });
    } catch (err: any) {
        next(err);
    };
};
