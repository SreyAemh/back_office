import {Router} from "express";
import {
    assignPageToUserController,
    createPageController,
    deletePageController,
    getAllPageController,
    getPageByIdController,
    getPageByUserIdController,
    removeUserFromPageController,
    updatePageController
} from "../controllers/page.controller";

const pageRoute = Router()

pageRoute.post("/", createPageController);
pageRoute.get("/", getAllPageController);
pageRoute.get("/:id", getPageByIdController);
pageRoute.put("/:id", updatePageController);
pageRoute.delete("/:id", deletePageController);
pageRoute.patch("/assign/:id", assignPageToUserController);
pageRoute.get("/user/:userId", getPageByUserIdController);
pageRoute.patch("/delete/:id", removeUserFromPageController);

export default pageRoute