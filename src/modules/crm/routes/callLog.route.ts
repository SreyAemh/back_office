import { Router } from "express";
import { 
    createCallLogController, 
    deleteCallLogController, 
    getAllCallLogController, 
    getCallLogByIdController, 
    updateCallLogController 
} from "../controllers/callLog.controller";

const callLogRoute = Router();

callLogRoute.post("/", createCallLogController);
callLogRoute.get("/", getAllCallLogController);
callLogRoute.get("/:id", getCallLogByIdController);
callLogRoute.put("/:id", updateCallLogController);
callLogRoute.delete("/:id", deleteCallLogController);

export default callLogRoute;
