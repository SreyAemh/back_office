import {Router} from "express";
import {
    assignDomainController,
    createDomainController,
    deleteDomainController,
    getAllDomainController,
    getDomainByGroupUserController,
    getDomainByIdController,
    getDomainByUserIdController,
    removeUserFromDomainController,
    updatedDomainController
} from "../controllers/domain.controller";

const domainRoute = Router();

domainRoute.post("/", createDomainController);
domainRoute.get("/", getAllDomainController);
domainRoute.get("/:id", getDomainByIdController);
domainRoute.put("/:id", updatedDomainController);
domainRoute.delete("/:id", deleteDomainController);
domainRoute.get("/detail/:userId",getDomainByGroupUserController);
domainRoute.patch("/assign/:id", assignDomainController);
domainRoute.get("/user/:userId",getDomainByUserIdController);
domainRoute.patch("/delete/:id", removeUserFromDomainController);

export default domainRoute
