import { crmDb } from "../../../core/db/db";
import { VipStatusType } from "../dtos/types/vipStatus.type";

// -----------------------
// Get All
// -----------------------
export const getAllVipStatusRepository = async (
  page: number,
  limit: number,
  search?: string
): Promise<{ data: VipStatusType[]; total: number }> => {
  const offset = (page - 1) * limit;

  let baseQuery = `FROM vip_status WHERE 1=1`;
  const params: any[] = [];

  if (search) {
    baseQuery += ` AND name LIKE ? `;
    params.push(`%${search}%`);
  }

  // Get total count
  const [countRows]: any = await crmDb.query(`SELECT COUNT(id) as total ${baseQuery}`, params);
  const total = countRows[0].total;

  // Get paginated data in DESC order
  const [rows]: any = await crmDb.query(
    `SELECT * ${baseQuery} ORDER BY name DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return { data: rows, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getVipStatusByIdRepository = async (id: number): Promise<VipStatusType | null> => {
  const [rows]: any = await crmDb.query(`SELECT * FROM vip_status WHERE id = ? LIMIT 1`, [id]);
  return rows.length ? rows[0] : null;
};
