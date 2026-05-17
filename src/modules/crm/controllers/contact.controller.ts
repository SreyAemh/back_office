import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { httpLogger, logger } from "../../../core/utils/logger";
import { HttpStatus } from "../../../core/http/httpStatus";
import { ApiResponse } from "../../../core/types/api.type";
import { ContactWithDetails } from "../dtos/types/contact.type";
import { ContactCreateSchema, ContactUpdateSchema } from "../dtos/validators/contact.schema";
import { 
    createContactService, 
    deleteContactService, 
    getAllContactsService, 
    getContactDetailService, 
    updateContactService 
} from "../services/contact.service";
import { AppError } from "../../../core/middlewares/errorHandler";

// -----------------------
// Get All
// -----------------------
export const getAllContactsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const platformId =
      typeof req.query.platformId === "string" ? parseInt(req.query.platformId) : undefined;
    const name =
      typeof req.query.name === "string" ? req.query.name : undefined;
    const userName =
      typeof req.query.userName === "string" ? req.query.userName : undefined;
    const tel =
      typeof req.query.tel === "string" ? req.query.tel : undefined;
    const type =
      typeof req.query.type === "string" ? req.query.type : undefined;
    const registerDate =
      typeof req.query.registerDate === "string" ? req.query.registerDate : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError("Article fetch failed", HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    const result = await getAllContactsService(page, limit, { platformId, name, userName, tel, type, registerDate });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contacts fetched successfully",
      data: result,
    });
  } catch (err: any) {    
    next(err);
  };
};

// -----------------------
// Get Detail
// -----------------------
export const getContactDetailController = async (
  req: Request<{ contactId: string }>,
  res: Response<ApiResponse<ContactWithDetails | null>>,
  next: NextFunction
) => {
  try {
    const contactId = Number(req.params.contactId);

    const contactDetail = await getContactDetailService(contactId);
    if (!contactDetail) {
      throw new AppError(
        "Get contact detail failed: Contact not found", 
        HttpStatus.NOT_FOUND, 
        "Contact not found"
      );
    };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact detail fetched successfully",
      data: contactDetail,
    });
  } catch (err: any) {
    next(err);
  };
};


// -----------------------
// Create
// -----------------------
export const createContactController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    // Validate and transform input with Zod
    const parsed = ContactCreateSchema.parse(req.body);

    // Call service to create contact
    const newContact = await createContactService(parsed);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Contact created successfully",
      data: newContact,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateContactController = async (
  req:Request<{id: string}>,
  res: Response<ApiResponse<any>>, 
  next: NextFunction
) =>{
  try{
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update contact failed", HttpStatus.BAD_REQUEST, "Contact ID is required and must be a positive number");

    // Validate input with Zod
    const parsed = ContactUpdateSchema.parse(req.body);
    const updated = await updateContactService(id, parsed);
    if(!updated)  {
      throw new AppError(
        "Update contact failed: Contact not found", 
        HttpStatus.NOT_FOUND, 
        "Contact not found"
      );
    };

    return res.status(HttpStatus.OK).json({
      success: true, 
      message:"Contact updated successfully",
      data: updated
    });
  } catch(err: any) {
    next(err);
  };
}

// -----------------------
// Delete
// -----------------------
export const deleteContactController = async(
  req: Request, 
  res:Response<ApiResponse<any>>, 
  next: NextFunction
) =>{
  try{
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete contact failed", HttpStatus.BAD_REQUEST, "Contact ID is required and must be a positive number");
  
    const deleted = await deleteContactService(id);
    if(!deleted) {
      throw new AppError(
        "Delete contact failed: Contact not found", 
        HttpStatus.NOT_FOUND, 
        "Contact not found"
      );
    };

    return res.status(HttpStatus.OK).json({
      success: true, 
      message:"Contact deleted successfully",
      data: null
    });
  } catch(err: any){
    next(err);
  };
}; 
