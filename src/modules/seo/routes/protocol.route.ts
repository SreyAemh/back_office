import {Router} from "express";
import {
    createProtocolController,
    deleteProtocolController,
    getAllProtocolController,
    getProtocolByIdController,
    updatedProtocolController
} from "../controllers/protocol.controller";

const protocolRoute = Router()

protocolRoute.post("/", createProtocolController);
protocolRoute.get("/", getAllProtocolController);
protocolRoute.get("/:id", getProtocolByIdController);
protocolRoute.put("/:id", updatedProtocolController);
protocolRoute.delete("/:id", deleteProtocolController)

export default protocolRoute