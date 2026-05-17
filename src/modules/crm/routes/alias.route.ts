import { Router } from "express";
import { 
    createAliasController, 
    deleteAliasController, 
    getAllAliasController, 
    getAliasByIdController, 
    updateAliasController 
} from "../controllers/alias.controller";

const aliasRoute = Router();

aliasRoute.post("/", createAliasController);
aliasRoute.get("/", getAllAliasController);
aliasRoute.put("/:id", updateAliasController);
aliasRoute.get("/:id", getAliasByIdController);
aliasRoute.delete("/:id", deleteAliasController);

export default aliasRoute;
