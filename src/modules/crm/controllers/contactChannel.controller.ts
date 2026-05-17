import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { HttpStatus } from "../../../core/http/httpStatus";
import { 
    contactChannelSchema, 
    updateContactChannelSchema 
} from "../dtos/validators/contactChannelSchema";
import { 
    createContactChannelService, 
    deleteContactChannelService, 
    getAllContactChannelsService, 
    getContactChannelByCodeService, 
    updateContactChannelService 
} from "../services/contactChannelService.service";


// Create
export const createContactChannelController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const parsed = contactChannelSchema.parse(req.body);
    const created = await createContactChannelService(parsed);

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Contact channel created successfully",
      data: created,
    });
  } catch (err: any) {
    next(err);
  };
};

// Gat all
export const getAllContactChannelsController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.max(Number(req.query.limit) || 10, 1);
    const search = (req.query.search as string) || undefined;

    const result = await getAllContactChannelsService(page, limit, search);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact channels fetched successfully",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// Get by code
export const getContactChannelByCodeController = async(
    req: Request<{code: string}>,
    res:Response<ApiResponse<any>>,
    next:NextFunction
)=>{
    try{
      const {code} = req.params;
      const channel = await getContactChannelByCodeService(code)
      
      return res.status(HttpStatus.OK).json({
          success:true,
          message:"Fetch contact channel by code successfully",
          data:channel
      });
    } catch (err: any) {
      next(err);
    };
};

// Update 
export const updateContactChannelController = async (
  req: Request<{ code: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const { code } = req.params;
    const parsed = updateContactChannelSchema.partial().parse(req.body);
    const updated = await updateContactChannelService(code, parsed);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact channel updated successfully",
      data: updated,
    });
  } catch (err: any) {
    next(err);
  };
};

// Delete
export const deleteContactChannelController = async (
  req: Request<{ code: string }>,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const { code } = req.params;
    const deleted = await deleteContactChannelService(code);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Contact channel deleted successfully",
      data: deleted,
    });
  } catch (err: any) {
    next(err);
  };
};
