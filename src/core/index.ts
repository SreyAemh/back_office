import { Router } from "express";
import { authenticateToken } from "./middlewares/auth";
import { authorizeRoles } from "./middlewares/role.middleware";
import { Role } from "./constants/role";
import { getCronListRoute } from "./http/routes/cronInfo.route";
import { getServerHealthRoute } from "./http/routes/serverHealth.route";

const coreRouter = Router();

const roles = authorizeRoles(Role.ADMIN, Role.MANAGER);

coreRouter.use("/health", authenticateToken, roles, getServerHealthRoute);
coreRouter.use("/list-crontasks", authenticateToken, roles, getCronListRoute);

export default coreRouter;
