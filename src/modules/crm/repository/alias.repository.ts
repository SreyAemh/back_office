import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { PaginateOptions, PaginationResult } from "../../../core/types/pagination.type";
import { paginate } from "../../../core/utils/pagination";
import { AliasUpdate } from "../dtos/types/alias";
import { CreateAlias, Alias } from "../dtos/types/alias.type";

// -----------------------
// Create
// -----------------------
export const createAliasRepository = async (
  newAlias: Omit<
    CreateAlias,
    "register_date" | "last_deposit" | "last_call_at"
  > & {
    register_date?: Date;
    last_call_at?: Date | null | undefined;
    last_deposit?: Date;
  }
) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  const now = new Date();

  try {
    // ✅ Check platform_id exists
    if (newAlias.platform_id !== undefined && newAlias.platform_id !== null) {
      const [platformCheck]: any = await connection.query(
        "SELECT platform_id FROM platforms WHERE platform_id = ?",
        [newAlias.platform_id]
      );
      if (!platformCheck || platformCheck.length === 0) {
        throw new AppError(
          `Platform with ID ${newAlias.platform_id} does not exist`, 
          HttpStatus.NOT_FOUND
        );
      }
    }

    // ✅ Check vip_status exists
    if (newAlias.vip_status !== undefined && newAlias.vip_status !== null) {
      const [vipStatus]: any = await connection.query(
        "SELECT id FROM vip_status WHERE id = ?",
        [newAlias.vip_status]
      );
      if (!vipStatus || vipStatus.length === 0) {
        throw new AppError(
          `VIP status with ID ${newAlias.vip_status} does not exist`, 
          HttpStatus.NOT_FOUND
        );
      }
    }

    // ✅ Check contact_id exists
    if (newAlias.contact_id !== undefined && newAlias.contact_id !== null) {
      const [contactCheck]: any = await connection.query(
        "SELECT contact_id FROM contacts WHERE contact_id = ?",
        [newAlias.contact_id]
      );
      if (!contactCheck || contactCheck.length === 0) {
        throw new AppError(
          `Contact with ID ${newAlias.contact_id} does not exist`, 
          HttpStatus.CONFLICT
        );
      }
    }

    // ✅ Insert alias
    const [aliasInsert]: any = await connection.query(
      `
      INSERT INTO alias 
        (
          contact_id, 
          platform_id, 
          alias, 
          alias_status, 
          life_cycle, 
          register_date, 
          line,
          last_call_at,
          last_call_status,
          has_deposited, 
          last_deposit, 
          vip_status,
          note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        newAlias.contact_id,
        newAlias.platform_id ?? null,
        newAlias.alias,
        newAlias.alias_status,
        newAlias.life_cycle,
        newAlias.register_date ?? now,
        newAlias.line ?? null,
        newAlias.last_call_at ?? null,
        newAlias.last_call_status ?? null,
        newAlias.has_deposited,
        newAlias.last_deposit ?? now,
        newAlias.vip_status ?? null,
        newAlias.note ?? null,
      ]
    );

    const aliasId = aliasInsert.insertId;

    // ✅ Step 1: find latest phone and email contact_point for that contact_id
    const [latestPoints]: any = await connection.query(
      `
        WITH
        latest_phone AS (
          SELECT point_id
          FROM contact_points
          WHERE UPPER(channel_code) = 'PH' AND contact_id = ?
          ORDER BY
            (verify_at IS NOT NULL) DESC,
            verify_at DESC,
            updated_at DESC,
            created_at DESC,
            point_id DESC
          LIMIT 1
        ),
        latest_email AS (
          SELECT point_id
          FROM contact_points
          WHERE UPPER(channel_code) = 'EMAIL' AND contact_id = ?
          ORDER BY
            (verify_at IS NOT NULL) DESC,
            verify_at DESC,
            updated_at DESC,
            created_at DESC,
            point_id DESC
          LIMIT 1
        )
        SELECT
          (SELECT point_id FROM latest_phone) AS phone_id,
          (SELECT point_id FROM latest_email) AS email_id;
      `,
      [newAlias.contact_id, newAlias.contact_id]
    );

    const phoneId = latestPoints[0]?.phone_id ?? null;
    const emailId = latestPoints[0]?.email_id ?? null;

    // ✅ Step 2: Insert into alias_contact_points (or alias_phone_assignment)
    await connection.query(
      `
      INSERT INTO alias_contact_points (alias_id, phone_id, email_id)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        phone_id = VALUES(phone_id),
        email_id = VALUES(email_id)
      `,
      [aliasId, phoneId, emailId]
    );

    // ✅ Step 3: Update alias to mark contact_point_check = 1
    await connection.query(
      `UPDATE alias SET contact_point_check = 1 WHERE alias_id = ?`,
      [aliasId]
    );

    // ✅ Commit transaction
    await connection.commit();

    return {
      alias_id: aliasId,
      phone_id: phoneId,
      email_id: emailId,
    };
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Get all
// -----------------------
export async function getAllAliasRepository(
  options: PaginateOptions
): Promise<PaginationResult<Alias>> {
  return paginate<Alias>("alias", {
    ...options,
    searchFields: ["alias", "alias_status", "life_cycle", "alias_status"],
    sortBy: "alias_id",
  });
}

// -----------------------
// Update
// -----------------------
export const updateAliasRepository = async (
  id: number,
  data: Partial<AliasUpdate>
): Promise<number> => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    // 1️⃣ Check if alias exists
    const [aliasCheck]: any = await connection.query(
      "SELECT alias_id FROM alias WHERE alias_id = ?",
      [id]
    );
    if (!aliasCheck || aliasCheck.length === 0) {
      throw new AppError(`Alias with ID ${id} does not exist`, HttpStatus.NOT_FOUND);
    }

    // 2️⃣ Check platform_id exists
    if (data.platform_id !== undefined && data.platform_id !== null) {
      const [platformCheck]: any = await connection.query(
        "SELECT platform_id FROM platforms WHERE platform_id = ?",
        [data.platform_id]
      );
      if (!platformCheck || platformCheck.length === 0) {
        throw new AppError(`Platform with ID ${data.platform_id} does not exist`, HttpStatus.NOT_FOUND);
      }
    }

    // 3️⃣ Check contact_id exists
    if (data.contact_id !== undefined && data.contact_id !== null) {
      const [contactCheck]: any = await connection.query(
        "SELECT contact_id FROM contacts WHERE contact_id = ?",
        [data.contact_id]
      );
      if (!contactCheck || contactCheck.length === 0) {
        throw new AppError(`Contact with ID ${data.contact_id} does not exist`, HttpStatus.NOT_FOUND);
      }
    }

    // 4️⃣ Check vip_status exists
    if (data.vip_status !== undefined && data.vip_status !== null) {
      const [vipCheck]: any = await connection.query(
        "SELECT id FROM vip_status WHERE id = ?",
        [data.vip_status]
      );
      if (!vipCheck || vipCheck.length === 0) {
        throw new AppError(`VIP status with ID ${data.vip_status} does not exist`, HttpStatus.NOT_FOUND);
      }
    }

    // 5️⃣ Prepare update fields
    const fields: string[] = [];
    const values: any[] = [];

    for (const key in data) {
      fields.push(`${key} = ?`);
      values.push((data as any)[key]);
    }

    if (fields.length === 0) return 0; // nothing to update

    values.push(id);

    // 6️⃣ Execute update
    const [result]: any = await connection.query(
      `UPDATE alias SET ${fields.join(", ")} WHERE alias_id = ?`,
      values
    );

    await connection.commit();
    return result.affectedRows;
  } catch (error: any) {
    await connection.rollback();

    // Catch foreign key errors
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(
        "Referenced platform, contact, or VIP status does not exist", HttpStatus.NOT_FOUND
      );
    }

    throw error;
  } finally {
    connection.release();
  }
};

// -----------------------
// Get by Id
// -----------------------
export const getAliasByIdRepository = async (id: number) => {
  const [rows]: any = await crmDb.query(
    `
        SELECT 
          a.alias_id,
          a.contact_id,
          a.alias,
          a.alias_status,
          a.life_cycle,
          a.register_date,
          a.line,
          a.last_call_at,
          a.last_call_status,
          a.has_deposited,
          a.last_deposit,
          a.note,
          a.freeze_count,
          a.created_at,
          a.updated_at,
          a.vip_status,
          a.platform_id,

          p.platform_name,
          p.type_id,
          
          pt.type_name,

          vs.name AS vip_name

        FROM alias a
          LEFT JOIN platforms p
            ON p.platform_id = a.platform_id
          LEFT JOIN platform_types pt
            ON pt.type_id = p.type_id
          LEFT JOIN vip_status vs
            ON vs.id = a.vip_status
        WHERE a.alias_id = ?
        ORDER BY a.register_date DESC
        `,
    [id]
  );
  return rows;
};

// -----------------------
// Delete
// -----------------------
export const deleteAliasRepository = async (id: number): Promise<number> => {
  const [result]: any = await crmDb.query(`DELETE FROM alias WHERE alias_id = ?`, [
    id,
  ]);
  return result.affectedRows; // returns number of rows deleted
};

// Get call logs for current alias
export const getCallLogs = async (aliasId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT 
      cl.call_id,
      cl.point_id AS cl_point_id,
      cl.alias_id AS cl_alias_id,
      cl.call_status,
      cl.call_note,
      cl.call_start_at,
      cl.call_end_at,
      cl.next_action_at,
      us.id AS user_id,
      us.name AS user_name,

      cp_cl.point_id AS cp_cl_point_id,
      cp_cl.contact_id AS cp_cl_contact_id,
      cp_cl.channel_code AS cp_cl_channel_code,
      cc_cl.channel_name AS cp_cl_channel_name

    FROM call_logs cl
      LEFT JOIN contact_points cp_cl
        ON cp_cl.point_id = cl.point_id
      LEFT JOIN contact_channels cc_cl  
        ON cc_cl.channel_code = cp_cl.channel_code
      LEFT JOIN user us 
        ON us.id = cl.user_id
    WHERE cl.alias_id = ?
    ORDER BY cl.call_start_at DESC
    `,
    [aliasId]
  );

  return rows;
};
