import { Router } from "express";
import { 
    createCallScheduleController, 
    deleteCallScheduleController, 
    getAllCallScheduleController, 
    getCallScheduleByIdController, 
    updateBatchCallScheduleController, 
    updateCallScheduleController
} from "../controllers/callSchedule.controller";

const callScheduleRoute = Router();

callScheduleRoute.patch("/", createCallScheduleController);
callScheduleRoute.get("/", getAllCallScheduleController);
callScheduleRoute.get("/:id", getCallScheduleByIdController);
callScheduleRoute.put("/:id", updateCallScheduleController);
callScheduleRoute.patch("/delete/:id", deleteCallScheduleController);
callScheduleRoute.put("/batch/update", updateBatchCallScheduleController);

export default callScheduleRoute;
