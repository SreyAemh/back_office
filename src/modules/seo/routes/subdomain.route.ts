import {Router} from "express";
import {
    createSubDomainController,
    deleteSubDomainController,
    getAllSubDomainController,
    getSubDomainControllerById,
    updatedSubDomainController
} from "../controllers/subdomain.controller";

const subdomainRoute = Router()

subdomainRoute.post("/", createSubDomainController);
subdomainRoute.get("/", getAllSubDomainController);
subdomainRoute.get("/:id", getSubDomainControllerById);
subdomainRoute.put("/:id", updatedSubDomainController);
subdomainRoute.delete("/:id", deleteSubDomainController)

export default subdomainRoute