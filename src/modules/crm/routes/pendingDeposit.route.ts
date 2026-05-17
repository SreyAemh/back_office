import { Router } from "express";
import { 
    createPendingDepositController, 
    deletePendingDepositAndCaseController, 
    getAllPendingDepositController, 
    getPendingDepositsByAliasIdController, 
    getPendingDepositsByCaseIdController, 
    getPendingDepositsByIdController, 
    getPendingDepositsByUserIdController, 
    updatePendingDepositController 
} from "../controllers/pendingDeposit.controller";

const pendingDepositRoute = Router();

pendingDepositRoute.post("/", createPendingDepositController);
pendingDepositRoute.put("/", updatePendingDepositController);
pendingDepositRoute.delete("/:id", deletePendingDepositAndCaseController);

pendingDepositRoute.get("/pending/user/:userId", getPendingDepositsByUserIdController);
pendingDepositRoute.get("/pending/alias/:aliasId", getPendingDepositsByAliasIdController);
pendingDepositRoute.get("/pending/case/:caseId", getPendingDepositsByCaseIdController);
pendingDepositRoute.get("/pending/get", getAllPendingDepositController);
pendingDepositRoute.get("/pending/:depositId", getPendingDepositsByIdController);

export default pendingDepositRoute;
