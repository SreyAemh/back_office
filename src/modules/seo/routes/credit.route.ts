import { Router } from "express";
import { Role } from "../../../core/constants/role";
import { authorizeRoles } from "../../../core/middlewares/role.middleware";
import { 
    createCreditsBalanceController,
    // deleteCreditsBalanceController,
    getAllCreditsBalanceController, 
    getAllDefaultLimitController, 
    getAllUserCreditsController, 
    getReportCreditsController, 
    manualRunCreateCreditsRecordsController, 
    updateBatchUsersCreditsController, 
    // updateCreditsBalanceController,
    updateDefaultLimitController,
    updateUsersCreditsController
} from "../controllers/credit.controller";

const creditRoute = Router();

const getRole = authorizeRoles(Role.MANAGER, Role.ADMIN, Role.LEAD_SEO, Role.LEAD_DEV)
const updateRole = authorizeRoles(Role.MANAGER, Role.ADMIN, Role.LEAD_SEO, Role.LEAD_DEV)

creditRoute.get("/report", getReportCreditsController);
creditRoute.get("/credit-balance", getRole, getAllCreditsBalanceController);
creditRoute.get("/default-limit", getRole, getAllDefaultLimitController);
creditRoute.get("/user-credit", getRole, getAllUserCreditsController);
creditRoute.post("/manual-create-credits", updateRole, manualRunCreateCreditsRecordsController);
creditRoute.post("/credit-balance", updateRole, createCreditsBalanceController);
// creditRoute.put("/credit-balance/:id", updateRole, updateCreditsBalanceController); // Not allow to update as we will use this as log history of credits
// creditRoute.delete("/credit-balance/:id", updateRole, deleteCreditsBalanceController); // Not allow to delete as we will use this as log history of credits
creditRoute.put("/default-limit/:id", updateRole, updateDefaultLimitController);
creditRoute.put("/user-credit/:id", updateRole, updateUsersCreditsController);
creditRoute.put("/user-credit/batch/update", updateRole, updateBatchUsersCreditsController);

export default creditRoute
