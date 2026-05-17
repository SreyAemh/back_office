import {Router} from "express";
import {
    createVendorController,
    deleteVendorController,
    getAllVendorController,
    getVendorByIdController,
    updatedVendorController
} from "../controllers/vendor.controller";

const vendorRoute = Router()

vendorRoute.post("/", createVendorController);
vendorRoute.get("/", getAllVendorController);
vendorRoute.get("/:id", getVendorByIdController);
vendorRoute.put("/:id", updatedVendorController);
vendorRoute.delete("/:id", deleteVendorController)

export default vendorRoute