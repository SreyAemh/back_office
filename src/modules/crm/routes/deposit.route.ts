import { Router } from "express";
import { 
    // createDepositController, 
    // deleteDepositAndCaseController, 
    getAllDepositController, 
    getDepositsByAliasIdController, 
    getDepositsByCaseIdController, 
    getDepositsByIdController, 
    getDepositsByUserIdController, 
    // updateDepositController 
} from "../controllers/deposit.controller";

const depositRoute = Router();

// depositRoute.post("/", createDepositController);
// depositRoute.put("/:id", updateDepositController);
// depositRoute.delete("/:id", deleteDepositAndCaseController);

// approved deposit
depositRoute.get("/", getAllDepositController);
depositRoute.get("/:depositId", getDepositsByIdController);
depositRoute.get("/user/:userId", getDepositsByUserIdController);
depositRoute.get("/alias/:aliasId", getDepositsByAliasIdController);
depositRoute.get("/case/:caseId", getDepositsByCaseIdController);

export default depositRoute;
