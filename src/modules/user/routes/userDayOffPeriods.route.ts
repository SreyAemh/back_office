import { Router } from "express";
import { 
    createUserDayOffPeriodsController, 
    deleteUserDayOffPeriodsController, 
    getAllUserDayOffPeriodsByUserIDController, 
    getAllUserDayOffPeriodsController, 
    getUserDayOffPeriodsByIdController, 
    updateUserDayOffPeriodsController 
} from "../controllers/userDayOffPeriods.controller";

const userDayOffPeriodsRoute = Router();

userDayOffPeriodsRoute.post("/", createUserDayOffPeriodsController);
userDayOffPeriodsRoute.get("/", getAllUserDayOffPeriodsController);
userDayOffPeriodsRoute.get("/:id", getUserDayOffPeriodsByIdController);
userDayOffPeriodsRoute.put("/:id", updateUserDayOffPeriodsController);
userDayOffPeriodsRoute.delete("/:id", deleteUserDayOffPeriodsController);
userDayOffPeriodsRoute.get("/user/:userId", getAllUserDayOffPeriodsByUserIDController);
userDayOffPeriodsRoute.delete("/", deleteUserDayOffPeriodsController);

export default userDayOffPeriodsRoute;
