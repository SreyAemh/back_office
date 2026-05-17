import { Router } from "express";
import { authenticateToken } from "../../core/middlewares/auth";
import authRoute from "./routes/auth.route";
import userRoute from "./routes/user.route";
import userDayOffPeriodsRoute from "./routes/userDayOffPeriods.route";

const userRouter = Router();

userRouter.use("/auth", authRoute);
userRouter.use("/user", authenticateToken, userRoute);
userRouter.use("/user-dayoff", authenticateToken, userDayOffPeriodsRoute);

export const basePath = '/user';
export const router = userRouter;
