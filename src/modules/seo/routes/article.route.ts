import { Router } from "express";
import {
  assignArticleToUserController,
  createArticleController,
  deleteArticleController,
  getAllArticleController,
  getArticleByDomainUserIdController,
  getArticleByIdController,
  getArticleByUserIdController,
  removeUserFromArticleController,
  updatedArticleController,
} from "../controllers/article.controller";

const articleRoute = Router();

articleRoute.post("/", createArticleController);
articleRoute.get("/", getAllArticleController);
articleRoute.get("/:id", getArticleByIdController);
articleRoute.put("/:id", updatedArticleController);
articleRoute.delete("/:id", deleteArticleController);
articleRoute.patch("/assign/:id", assignArticleToUserController);
articleRoute.get("/user/:userId", getArticleByUserIdController);
articleRoute.patch("/delete/:id", removeUserFromArticleController);
articleRoute.get("/domain/:userId", getArticleByDomainUserIdController);

export default articleRoute;
