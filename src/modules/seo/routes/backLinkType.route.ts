import {Router} from "express";
import {
    createBackLinkTypeController,
    deleteBackLinkTypeController,
    getAllBackLinkTypeController,
    getBackLinkTypeByIdController,
    updatedBackLinkTypeController
} from "../controllers/backLinkType.controller";

const backLinkTypeRoute = Router()

backLinkTypeRoute.post("/", createBackLinkTypeController);
backLinkTypeRoute.get("/", getAllBackLinkTypeController);
backLinkTypeRoute.get("/:id", getBackLinkTypeByIdController);
backLinkTypeRoute.put("/:id", updatedBackLinkTypeController);
backLinkTypeRoute.delete("/:id", deleteBackLinkTypeController)

export default backLinkTypeRoute