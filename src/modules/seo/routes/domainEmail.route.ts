import {Router} from "express";
import {
    createDomainEmailController,
    deleteDomainEmailController,
    getAllDomainEmailController,
    getDomainEmailControllerById,
    updatedDomainEmailController
} from "../controllers/domainEmail.controller";

const domainEmailRoute = Router()

domainEmailRoute.post("/", createDomainEmailController);
domainEmailRoute.get("/", getAllDomainEmailController);
domainEmailRoute.get("/:id", getDomainEmailControllerById);
domainEmailRoute.put("/:id", updatedDomainEmailController);
domainEmailRoute.delete("/:id", deleteDomainEmailController)

export default domainEmailRoute