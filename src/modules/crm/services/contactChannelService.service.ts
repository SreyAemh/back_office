import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/utils/customError";
import { 
    ContactChannelCreate, 
    ContactChannelUpdate 
} from "../dtos/validators/contactChannelSchema";
import { 
    createContactChannelRepository, 
    deleteContactChannelRepository, 
    getAllContactChannelsRepository, 
    getContactChannelByCodeRepository, 
    updateContactChannelRepository 
} from "../repository/contactChannelRepository";

// Create 
export const createContactChannelService = async (channel: ContactChannelCreate)=>{
    const exists = await getContactChannelByCodeRepository(channel.channel_code);
    if (exists) throw new AppError("Channel code already exists",HttpStatus.CONFLICT);
    
    return await createContactChannelRepository(channel);
}

// Get All
export const getAllContactChannelsService = async (
  page: number,
  limit: number,
  search?: string
) => {
  return await getAllContactChannelsRepository(page, limit, search);
};

// Get by code
export const getContactChannelByCodeService = async (code: string) =>{
    const channel = await getContactChannelByCodeRepository(code);
    if(!channel) {
        throw new AppError("Contact channel not found",HttpStatus.NOT_FOUND);
    }

    return channel;
}

// Update
export const updateContactChannelService = async (
    code: string,
    update: Partial<ContactChannelUpdate >
) =>{
    const channel = await getContactChannelByCodeRepository(code);
    if(!channel) throw new AppError("Contact channel not found", HttpStatus.NOT_FOUND);

    return await updateContactChannelRepository(code, update);
}

// Delete
export const deleteContactChannelService = async(code: string)=>{
    const channel = await getContactChannelByCodeRepository(code);
    if (!channel) throw new AppError("Contact channel not found",HttpStatus.NOT_FOUND);

    return await deleteContactChannelRepository(code);
}