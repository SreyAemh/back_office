import { Router } from "express";
import { authorizeRoles } from "../../../core/middlewares/role.middleware";
import { Role } from "../../../core/constants/role";
import { 
    createContactController, 
    deleteContactController, 
    getAllContactsController, 
    getContactDetailController, 
    updateContactController 
} from "../controllers/contact.controller";

const contactRoute = Router();

const authorize = authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.TELESALES);

contactRoute.post("/",authorize, createContactController);
contactRoute.put("/:id",authorize, updateContactController);
contactRoute.delete("/:id",authorize, deleteContactController);
contactRoute.get("/",authorize, getAllContactsController);
contactRoute.get("/:contactId",authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.TELESALES, Role.EXEC), getContactDetailController);

export default contactRoute;
