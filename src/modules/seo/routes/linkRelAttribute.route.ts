import {Router} from "express";
import {
    createLinkRelAttributeController,
    deleteLinkRelAttributeController,
    getAllLinkRelAttributeController,
    getLinkRelAttributeByIdController,
    updatedLinkRelAttributeController
} from "../controllers/linkRelAttribute.controller";

const linkRelAttributeRoute = Router()

linkRelAttributeRoute.post("/", createLinkRelAttributeController);
linkRelAttributeRoute.get("/", getAllLinkRelAttributeController);
linkRelAttributeRoute.get("/:id", getLinkRelAttributeByIdController);
linkRelAttributeRoute.put("/:id", updatedLinkRelAttributeController);
linkRelAttributeRoute.delete("/:id", deleteLinkRelAttributeController)

export default linkRelAttributeRoute