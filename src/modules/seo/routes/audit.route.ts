import {Router} from "express";
import {
    assignAuditToUserController,
    createAuditController,
    deleteAuditController,
    getAllAuditController,
    getAuditByIdController,
    getAuditByUserIdController,
    removeUserFromAuditController,
    updatedAuditController
} from "../controllers/audit.controller";

const auditRoute = Router()

auditRoute.post("/", createAuditController);
auditRoute.get("/", getAllAuditController);
auditRoute.get("/:id", getAuditByIdController);
auditRoute.put("/:id", updatedAuditController);
auditRoute.delete("/:id", deleteAuditController);
auditRoute.patch("/assign/:id", assignAuditToUserController);
auditRoute.get("/user/:userId", getAuditByUserIdController);
auditRoute.patch("/delete/:id", removeUserFromAuditController);

export default auditRoute
