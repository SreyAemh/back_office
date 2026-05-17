import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getWhereQuery } from "../../../core/utils/baseRepository";
import { CallLogCreate } from "../dtos/types/callLog.type";

// -----------------------
// Create
// -----------------------
export const createCallLogRepository = async (
  newCallLog: Omit<CallLogCreate, "user_id">,
  staffId: string
) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    // 1️⃣ Validate alias_id
    const [contact]: any = await connection.query(
      "SELECT alias_id FROM alias WHERE alias_id = ?",
      [newCallLog.alias_id]
    );
    if (contact.length === 0) {
      throw new AppError("Invalid alias_id: not found in contacts", HttpStatus.BAD_REQUEST);
    }

    // 2️⃣ Validate point_id
    const [point]: any = await connection.query(
      "SELECT point_id FROM contact_points WHERE point_id = ?",
      [newCallLog.point_id]
    );
    if (point.length === 0) {
      throw new AppError("Invalid point_id: not found in contact_points", HttpStatus.BAD_REQUEST);
    }

    // 3️⃣ Insert log
    const [result]: any = await connection.query(
      `INSERT INTO call_logs
        (alias_id, point_id, user_id, call_status, call_note, call_start_at, call_end_at, next_action_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newCallLog.alias_id,
        newCallLog.point_id,
        staffId, // ✅ from session
        newCallLog.call_status,
        newCallLog.call_note,
        newCallLog.call_start_at,
        newCallLog.call_end_at,
        newCallLog.next_action_at,
      ]
    );

    await connection.commit();

    return {
      call_id: result.insertId,
      user_id: staffId,
      ...newCallLog,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
//  Get All
// -----------------------
export const getAllCallLogRepository = async (
  page: number = 1,
  limit: number = 10,
  search?: any
) => {
  const offset = (page - 1) * limit;
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    const searchFields =  [];
    const searchValues = [];

    if (search?.platformId) {
      searchFields.push({ field: 'a.platform_id', cond: '=' });
      searchValues.push(search?.platformId);
    };

    if (search?.staffName) {
      searchFields.push({ field: 'u.name', cond: 'LIKE' });
      searchValues.push(search?.staffName);
    };

    if (search?.userName) {
      searchFields.push({ field: 'a.alias', cond: 'LIKE' });
      searchValues.push(search?.userName);
    };

    const whereCondition = getWhereQuery({ 
      checkFields: searchFields,
      valueOfFields: searchValues
    });

    const where = whereCondition.whereQuery ? `WHERE` : ``;

    // total count
    const [countRows]: any = await connection.query(
      `
        SELECT COUNT(cl.call_id) as total
        FROM call_logs cl
        LEFT JOIN user u ON u.id = cl.user_id
        LEFT JOIN alias a ON a.alias_id = cl.alias_id
        ${where} ${whereCondition.whereQuery}
      `,
      whereCondition.queryParams
    );

    const total = countRows[0].total;

    // fetch rows
    const [rows]: any = await connection.query(
      `
        SELECT 
          cl.call_id, 
          cl.alias_id, 
          a.alias,
          cl.point_id, 
          cl.user_id, 
          u.name as staff_name,
          cl.call_status,
          cl.call_note, 
          cl.call_start_at, 
          cl.call_end_at, 
          cl.next_action_at
        FROM call_logs cl
        LEFT JOIN user u ON cl.user_id = u.id
        LEFT JOIN alias a ON a.alias_id = cl.alias_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY cl.call_id DESC
        LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    await connection.commit();
    return {
      data: rows,
      pagination: {
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        limit,
        hasNext: page * limit < total,
        hasPrevious: page > 1,
      },
    };

  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

//------------------------------
// Get By ID
// -------------------------------
export const getCallLogByIdRepository = async (callId: number) => {
  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();
    const [rows]: any = await connection.query(
      `
        SELECT 
          cl.call_id, 
          cl.alias_id, 
          cl.point_id, 
          cl.user_id, 
          cl.call_status,
          cl.call_note, 
          cl.call_start_at, 
          cl.call_end_at, 
          cl.next_action_at,
          u.name as staff_name
        FROM call_logs cl
          LEFT JOIN user u 
            ON cl.user_id = u.id
        WHERE cl.call_id = ?
      `,
      [callId]
    );

    if (rows.length === 0) {
      throw new AppError("Call log not found", HttpStatus.NOT_FOUND);
    }
    await connection.commit();
    return rows[0];
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

// -------------------------------
// Update
// -------------------------------
export const updateCallLogRepository = async (
  callId: number,
  updatedCall: Partial<{
    call_status: string;
    call_note: string;
    call_start_at: string | Date;
    call_end_at: string | Date;
    next_action_at: string | Date;
  }>
) => {
  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();
    const fields: string[] = [];
    const values: any[] = [];

    for (const key in updatedCall) {
      const value = updatedCall[key as keyof typeof updatedCall];
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      throw new AppError("No fields provided to update", HttpStatus.BAD_REQUEST);
    }

    const [result]: any = await connection.query(
      `UPDATE call_logs SET ${fields.join(", ")} WHERE call_id = ?`,
      [...values, callId]
    );

    if (result.affectedRows === 0) {
      throw new AppError("Call log not found", HttpStatus.NOT_FOUND);
    }

    // Return updated object
    const [updatedRows]: any = await connection.query(
      `
        SELECT 
          cl.call_id, 
          cl.alias_id, 
          cl.point_id, 
          cl.user_id, 
          cl.call_status,
          cl.call_note, 
          cl.call_start_at, 
          cl.call_end_at, 
          cl.next_action_at,
          u.name as staff_name
        FROM call_logs cl
          LEFT JOIN user u 
            ON cl.user_id = u.id
        WHERE cl.call_id = ?
      `,
      [callId]
    );
    await connection.commit();
    return updatedRows[0];
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};
// -------------------------------
// Delete
// -------------------------------
export const deleteCallLogRepository = async (callId: number) => {
  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();
    const [result]: any = await connection.query(
      "DELETE FROM call_logs WHERE call_id = ?",
      [callId]
    );

    if (result.affectedRows === 0) {
      throw new AppError("Call log not found", HttpStatus.NOT_FOUND);
    }

    return 
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};
