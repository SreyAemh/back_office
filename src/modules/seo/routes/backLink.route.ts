import {Router} from "express";
import {
    assignBackLinkToUserController,
    createBackLinkController,
    deleteBackLinkController,
    getAllBackLinkController,
    getAllFailedBackLinkController,
    getBackLinkByDomainUserIdController,
    getBackLinkByIdController,
    getBackLinkByUserIdController,
    removeUserFromBackLinkController,
    updatedBackLinkController
} from "../controllers/backLink.controller";

const BackLinkRoute = Router()

BackLinkRoute.post("/", createBackLinkController);
BackLinkRoute.get("/", getAllBackLinkController);
BackLinkRoute.get("/failed-log", getAllFailedBackLinkController);
BackLinkRoute.get("/:id", getBackLinkByIdController);
BackLinkRoute.put("/:id", updatedBackLinkController);
BackLinkRoute.delete("/:id", deleteBackLinkController);
BackLinkRoute.patch("/assign/:id", assignBackLinkToUserController);
BackLinkRoute.get("/user/:userId", getBackLinkByUserIdController);
BackLinkRoute.patch("/delete/:id", removeUserFromBackLinkController);
BackLinkRoute.get("/domain/:userId", getBackLinkByDomainUserIdController);

export default BackLinkRoute