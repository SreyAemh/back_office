import { AppError } from "../../../core/utils/customError";
import { HttpStatus } from "../../../core/http/httpStatus";
import { formatDateHour } from "../../../core/utils/dateFormat";
import { PaginateOptions, PaginationResult } from "../../../core/types/pagination.type";
import { AliasUpdate, AliasWithDetails , CallLogDetail} from "../dtos/types/alias";
import { CreateAlias, AliasResponse } from "../dtos/types/alias.type";
import { 
    createAliasRepository, 
    deleteAliasRepository, 
    getAllAliasRepository, 
    getAliasByIdRepository, 
    updateAliasRepository, 
    getCallLogs 
} from "../repository/alias.repository";

// -----------------------
// Create
// -----------------------
export const createAliasService = async (data: CreateAlias) => {
  // Call repository to insert alias + link latest contact points
  const aliasId = await createAliasRepository(data);

  // Return the alias data including generated ID
  return {
    id: aliasId,
    ...data,
  };
};

// -----------------------
// Get All
// -----------------------
export async function getAllAliasService(
  options: PaginateOptions
): Promise<PaginationResult<AliasResponse>> {
  const result = await getAllAliasRepository(options);

  const formattedData = result.data.map((us) => ({
    ...us,
    register_date: us.register_date
      ? formatDateHour(new Date(us.register_date))
      : null,
    last_call_at: us.last_call_at
      ? formatDateHour(new Date(us.last_call_at))
      : null,
    last_deposit: us.last_deposit,
    created_at: us.created_at ? formatDateHour(new Date(us.created_at)) : null,
    updated_at: us.updated_at ? formatDateHour(new Date(us.updated_at)) : null,
  }));

  return {
    ...result,
    data: formattedData,
  };
}

// -----------------------
// Update
// -----------------------
export const updateAliasService = async (id: number, data: AliasUpdate) => {
  const affectedRows = await updateAliasRepository(id, data);

  if (affectedRows === 0) return null; // alias not found

  return await getAliasByIdRepository(id); // return updated object
};

// -----------------------
// Get By ID
// -----------------------
export const getAliasByIdService = async (id: number) => {
  const rows = await getAliasByIdRepository(id);

  if (!rows || rows.length === 0) {
    throw new AppError("Alias not found", HttpStatus.NOT_FOUND);
  }

  const alias: AliasWithDetails = {
    alias: {
      alias_id: rows[0]?.alias_id,
      contact_id: rows[0]?.contact_id,
      alias: rows[0]?.alias,
      alias_status: rows[0]?.alias_status ?? null,
      life_cycle: rows[0]?.life_cycle ?? null,
      register_date: rows[0]?.register_date
        ? formatDateHour(new Date(rows[0].register_date))
        : null,
      line: rows[0]?.line ?? null,
      last_call_at: rows[0]?.last_call_at
        ? formatDateHour(new Date(rows[0].last_call_at))
        : null,
      last_call_status: rows[0]?.last_call_status ?? null,
      has_deposited: rows[0]?.has_deposited ?? false,
      last_deposit: rows[0]?.last_deposit,
      note: rows[0]?.note,
      freeze_count: rows[0]?.freeze_count,
      created_at: rows[0]?.created_at,
      updated_at: rows[0]?.updated_at,
      vip_status: rows[0]?.vip_status
        ? {
            id: rows[0]?.vip_status ?? 0,
            name: rows[0]?.vip_name ?? "",
          }
        : null,
      platform: rows[0]?.platform_id
        ? {
            platform_id: rows[0]?.platform_id,
            platform_name: rows[0]?.platform_name ?? "",
            type: {
              type_id: rows[0]?.type_id ?? 0,
              type_name: rows[0]?.type_name ?? "",
            },
          }
        : null,
    },
    call_logs: [],
  };

  // ---- Call logs ----
  const callLogRows = await getCallLogs(rows[0]?.alias_id);
  const callLogMap = new Map<number, CallLogDetail>();
  callLogRows.forEach((row: any) => {
    if (!row.call_id) return;

    if (!callLogMap.has(row.call_id)) {
      callLogMap.set(row.call_id, {
        call_id: row.call_id,
        id: row.user_id ?? 0,
        name: row.user_name ?? "",
        call_status: row.call_status ?? "no_answer",
        call_note: row.call_note,
        call_start_at: row.call_start_at,
        call_end_at: row.call_end_at,
        next_action_at: row.next_action_at
          ? formatDateHour(new Date(row.next_action_at))
          : null,
        point: row.cl_point_id
          ? {
              point_id: row.cp_cl_point_id,
              contact_id: row.cp_cl_contact_id,
              channel_code: row.cp_cl_channel_code,
              channel_name: row.cp_cl_channel_name,
            }
          : null,
      });
    }
  });

  alias.call_logs = Array.from(callLogMap.values());

  return alias;
};

// -----------------------
// Delete
// -----------------------
export const deleteAliasService = async (id: number): Promise<number> => {
  return await deleteAliasRepository(id); // now returns number
};
