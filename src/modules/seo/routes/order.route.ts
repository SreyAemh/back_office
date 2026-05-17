import {Router} from "express";
import { authorizeRoles } from "../../../core/middlewares/role.middleware";
import { Role } from "../../../core/constants/role";
import { 
    approveOrderStatusController,
    createOrderController, 
    deleteOrderController, 
    getAllOrderByRequesterIDController, 
    getAllOrderController,
    getOrderByIdController, 
    updateOrderController, 
    updateQualityStatusController
} from "../controllers/order.controller";

const orderRoute = Router();

const role = authorizeRoles(Role.MANAGER, Role.ADMIN, Role.EXEC_SEO, Role.LEAD_DEV);

orderRoute.post("/", role, createOrderController);
orderRoute.get("/", getAllOrderController);
orderRoute.get("/:id", getOrderByIdController);
orderRoute.put("/:id", updateOrderController);
orderRoute.patch("/status/:id", approveOrderStatusController);
orderRoute.delete("/:id", deleteOrderController);
orderRoute.get("/requester/:requesterId", getAllOrderByRequesterIDController);
orderRoute.patch("/quality-status/:id", updateQualityStatusController);

export default orderRoute
