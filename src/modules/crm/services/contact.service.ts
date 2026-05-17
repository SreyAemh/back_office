import { AppError } from "../../../core/utils/customError";
import { HttpStatus } from "../../../core/http/httpStatus";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { 
    ContactCreate, 
    ContactWithDetails, 
    AliasWithDetails, 
    ContactPoint,
    ContactUpdate
} from "../dtos/types/contact.type";
import { 
    createContactRepository, 
    deleteContactRepository, 
    getAllContactsRepository, 
    getContactDetailByIdRepository, 
    getUserByAliasId, 
    updateContactRepository, 
    getContactPoints, 
    getAlias, 
    getContactEmail, 
    getAliasName,
    getCaseByAliasId 
} from "../repository/contact.repository";

// -----------------------
// Get All
// -----------------------
export const getAllContactsService = async (
  page: number = 1,
  limit: number = 10,
  search?: any
) => {
  try {
    const { rows, total } = await getAllContactsRepository(page, limit, search);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    const contacts = await Promise.all(
      rows.map(async (row: any) => ({
        id: row.id,
        contact_id: row.contact_id,
        tel: row.tel,
        full_name: row.full_name,
        contact_type: row.contact_type,
        register_date: row.register_date ? row.register_date : null,
        contact_line: row.contact_line,
        personal_note: row.personal_note,
        created_at: row.created_at ? row.created_at : null,
        updated_at: row.updated_at ? row.updated_at : null,
        dob: row.dob,
        alias: await getAliasName(row.contact_id), 
      }))
    );

    return {
      contacts,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      },
    };
  } catch (e: any) {
    // console.error("Error fetching contacts:", e);
    // throw new AppError("Contacts not found", HttpStatus.NOT_FOUND);
    throw e
  }
};

// -----------------------
// Detail
// -----------------------
export const getContactDetailService = async (contactId: number) => {
    const rows = await getContactDetailByIdRepository(contactId);

    if (!rows || rows.length === 0) {
        throw new AppError("Contact not found", HttpStatus.NOT_FOUND);
    }

    const contactType = rows[0]?.contact_type as "lead" | "customer";
    const email = await getContactEmail(rows[0]?.contact_id)
    const contact: ContactWithDetails = {
        contact: {
            email: email[0]?.value_raw ?? null,
            contact_id: rows[0]?.contact_id,
            full_name: rows[0]?.full_name,
            contact_line: rows[0]?.contact_line,
            personal_note: rows[0]?.personal_note ?? null,
            tel: rows[0]?.tel,
            contact_type: contactType,
        },
        alias: [],
        contact_points: [],
    };

    // ---- Alias + platform + User ----
    const aliasRows = await getAlias(rows[0]?.contact_id)
    if (contactType === "customer") {
        const aliasMap = new Map<number, AliasWithDetails>();
        for (const row of aliasRows) {
            if (!row.alias_id) return;

            if (!aliasMap.has(row.alias_id)) {
                const userList = await getUserByAliasId(row.alias_id);
                const caseList = await getCaseByAliasId(row.alias_id);

                aliasMap.set(row.alias_id, {
                    alias_id: row.alias_id,
                    alias: row.alias,
                    alias_status: row.alias_status ?? null,
                    life_cycle: row.life_cycle ?? null,
                    register_date: row.register_date ? formatDateHour(new Date(row.register_date)) : null,
                    line: row.line ?? null,
                    last_call_at: row.last_call_at ? formatDateHour(new Date(row.last_call_at)) : null,
                    last_call_status: row.last_call_status ?? null,
                    has_deposited: row.has_deposited ?? false,
                    last_deposit: row.last_deposit ? formatDateHour(new Date(row.last_deposit)) : null,
                    deposit_count: row.deposit_count ?? 0,
                    vip_status: row.vip_status
                      ? {
                          id: row.vip_status ?? 0,
                          name: row.vip_name ?? "",
                        }
                        : null,
                    platform: row.platform_id
                        ? {
                            platform_id: row.platform_id,
                            platform_name: row.platform_name ?? "",
                            type: {
                                type_id: row.type_id ?? 0,
                                type_name: row.type_name ?? "",
                            },
                        }
                        : null,
                    users: userList,
                    deposit_cases: caseList
                });
            }
        };
        contact.alias = Array.from(aliasMap.values());
    }

    // ---- Contact points ----
    const pointRows = await getContactPoints(rows[0]?.contact_id);
    const contactPointMap = new Map<number, ContactPoint>();
    pointRows.forEach((row: any) => {
        if (!row.point_id) return; // use point_id as key
        if (!contactPointMap.has(row.point_id)) {
            contactPointMap.set(row.point_id, {
                point_id: row.point_id,
                contact_id: row.contact_id,
                channel_code: row.channel_code ?? null,
                channel_name: row.channel_name,
                value_raw: row.value_raw ?? null,
                value_norm: row.value_norm ?? null,
                is_primary: row.is_primary ?? false,
                verify_at: row.verify_at ? formatDateHour(new Date(row.verify_at)) : null,
                created_at: row.created_at ? formatDateHour(new Date(row.created_at)) : null,
                updated_at: row.updated_at ? formatDateHour(new Date(row.updated_at)) : null,
                created_by: row.created_by?? null,
                updated_by: row.updated_by ?? null,
            });
        }
    });
    contact.contact_points = Array.from(contactPointMap.values());

    return contact;
};

// -----------------------
// Create
// -----------------------
export const createContactService = async (contact: ContactCreate) => {
  const newContactId = await createContactRepository(contact);

  return {
    id: newContactId
  };
};

// -----------------------
// Update
// -----------------------
export const updateContactService = async (id: number, contact: Partial<ContactUpdate>) =>{
  try {
    return updateContactRepository(id, {...contact});
  } catch (err: any) {
    throw err;
  }
}

// -----------------------
// Delete
// -----------------------
export const deleteContactService = async (id: number) =>{
  try {
    return deleteContactRepository(id);
  } catch (err: any) {
    throw err;
  }
}
