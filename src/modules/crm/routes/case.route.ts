import { Router } from "express";
import {
    createCaseAssController,  
    deleteCaseController, 
    getAllCasesController, 
    getCaseByIdController,
    getCasesByUserIdController, 
    updateCaseController,
    updateHandlerController
} from "../controllers/case.controller";

const caseRoute = Router();

caseRoute.post("/ass", createCaseAssController);
caseRoute.get("/", getAllCasesController);
caseRoute.get("/:id", getCaseByIdController);
caseRoute.put("/:id", updateCaseController);
caseRoute.delete("/:id", deleteCaseController);
caseRoute.get("/user/:userId",  getCasesByUserIdController);
caseRoute.put("/upload-handler/batch", updateHandlerController);

export default caseRoute;
