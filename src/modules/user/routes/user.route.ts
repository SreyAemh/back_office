import { Router } from "express";
import { authenticateToken } from "../../../core/middlewares/auth";
import { Role } from "../../../core/constants/role";
import { authorizeRoles } from "../../../core/middlewares/role.middleware";
import { 
    banUserController, 
    changePasswordController, 
    createUserController, 
    deleteUserController, 
    getAllUsersController, 
    getUserByIdController, 
    listBannedUsersController, 
    unbanUserController, 
    updateUserController 
} from "../controllers/user.controller";

const userRoute = Router();

const role = authorizeRoles(Role.ADMIN, Role.MANAGER)
const roleExtra = authorizeRoles(Role.ADMIN, Role.MANAGER, Role.LEAD_SEO, Role.LEAD_TELESALES, Role.LEAD_CRM)

userRoute.post("/", role, createUserController);
userRoute.get("/", roleExtra, getAllUsersController );
userRoute.put("/:id", role, updateUserController);
userRoute.get("/:id", role, getUserByIdController);
userRoute.delete("/:id", role, deleteUserController);
userRoute.post("/change-password", role, changePasswordController);
userRoute.get("/banned", role, listBannedUsersController);
userRoute.put("/banned/:id", role, banUserController);
userRoute.put("/un-banned/:id", role, unbanUserController);


export default userRoute;
