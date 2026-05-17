import {Router} from "express";
import {
    createDomainUserController,
    deleteDomainUserController,
    getAllDomainUserController,
    getDomainUserControllerById,
    updatedDomainUserController
} from "../controllers/domainUser.controller";

const domainUserRoute = Router()

domainUserRoute.post("/", createDomainUserController);
domainUserRoute.get("/", getAllDomainUserController);
domainUserRoute.get("/:id", getDomainUserControllerById);
domainUserRoute.put("/:id", updatedDomainUserController);
domainUserRoute.delete("/:id", deleteDomainUserController)

export default domainUserRoute