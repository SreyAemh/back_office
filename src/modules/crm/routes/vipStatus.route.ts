import { Router } from "express";
import { 
    getAllVipStatusController, 
    getVipStatusByIdController 
} from "../controllers/vipStatus.controller";

const vipStatusRoute = Router();

vipStatusRoute.get("/", getAllVipStatusController);
vipStatusRoute.get("/:id", getVipStatusByIdController);

export default vipStatusRoute;
