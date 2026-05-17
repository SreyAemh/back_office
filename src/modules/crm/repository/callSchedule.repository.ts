import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { baseUpdate } from "../../../core/utils/baseRepository";
import { CallScheduleCreate } from "../dtos/types/callSchedule.type";
import { CallScheduleUpdateSchema } from "../dtos/validators/callSchedule.schema";

// -----------------------
// Create
// -----------------------
export const createScheduleRepository = async (
  newCallSchedule: CallScheduleCreate,
  staffId: string
) => {
  try {
    const [result]: any = await crmDb.query(
      `
        UPDATE call_logs
        SET next_action_at = ?, next_action_by = ?
        WHERE call_id = ?
      `,
      [
        newCallSchedule.next_action_at,
        staffId,
        newCallSchedule.call_id,
      ]
    );

    return {
      call_id: newCallSchedule.call_id,
      next_action_at: newCallSchedule.next_action_at,
      next_action_by: staffId,
    };
  } catch (err) {
    throw err;
  }
};

// -----------------------
//  Get All
// -----------------------
export const getAllCallScheduleRepository = async (
  page: number = 1,
  limit: number = 10,
  search: string = ""
) => {
  const offset = (page - 1) * limit;

  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();
    let whereClause = "WHERE cl.next_action_by IS NOT NULL";
    let params: any[] = [];

    if (search && search.trim() !== "") {
      whereClause = ` AND
        (WHERE cl.call_status LIKE ?
        OR cl.call_note LIKE ?
        OR u.name LIKE ?)
      `;
      const likeSearch = `%${search}%`;
      params.push(likeSearch, likeSearch, likeSearch);
    }

    // total count
    const [countRows]: any = await connection.query(
      `
        SELECT COUNT(cl.call_id) as total
        FROM call_logs cl
        LEFT JOIN user u ON cl.user_id = u.id
        ${whereClause}
      `,
      params
    );

    const total = countRows[0].total;

    // fetch rows
    const [rows]: any = await connection.query(
      `
        SELECT 
          cl.call_id, 
          cl.call_status,
          cl.call_end_at, 
          cl.next_action_at,
          cl.next_action_status,
          a.alias,
          u.name as staff_name
        FROM call_logs cl
        LEFT JOIN user u ON cl.next_action_by = u.id
        LEFT JOIN alias a ON cl.alias_id = a.alias_id
        ${whereClause}
        ORDER BY cl.call_id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );
    await connection.commit();
    return {
      call_schedules: rows,
      pagination: {
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        limit,
        hasNext: page * limit < total,
        hasPrevious: page > 1,
      },
    };
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

//------------------------------
// Get By ID
// -------------------------------
export const getCallScheduleByIdRepository = async (callId: number) => {
  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();

    const [rows]: any = await connection.query(
      `
        SELECT 
          cl.call_id,  
          cl.user_id, 
          cl.call_status,
          cl.call_end_at, 
          cl.call_end_at, 
          cl.next_action_at,
          a.alias,
          u.name as staff_name
        FROM call_logs cl
        LEFT JOIN user u ON cl.user_id = u.id
        LEFT JOIN alias a ON cl.alias_id = a.alias_id
        WHERE cl.call_id = ?
        AND cl.next_action_by IS NOT NULL
      `,
      [callId]
    );

    if (rows.length === 0) {
      throw new AppError("Call schedule not found", HttpStatus.NOT_FOUND);
    }

    await connection.commit();
    return rows[0];
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// -------------------------------
// Update
// -------------------------------
export const updateCallScheduleRepository = async (
  callId: number,
  next_action_at: string | Date,
  userId: string
) => {
  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();

    // Update the call_logs row
    await connection.query(
      `UPDATE call_logs
       SET next_action_at = ?, updated_by = ?
       WHERE call_id = ?
      `,
      [next_action_at, userId, callId]
    );

    // Fetch the updated row
    const [rows]: any = await connection.query(
      `SELECT * FROM call_logs WHERE call_id = ?`,
      [callId]
    );

    await connection.commit();
    return rows[0];
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// -------------------------------
// Delete
// -------------------------------
export const deleteCallScheduleRepository = async (callId: number) => {
  const connection = await crmDb.getConnection();
  try {
    await connection.beginTransaction();

    const [result]: any = await connection.query(
      `UPDATE call_logs 
       SET next_action_at = NULL, next_action_by = NULL
       WHERE call_id = ?`,
      [callId]
    );

    if (result.affectedRows === 0) {
      throw new AppError("Call log not found", HttpStatus.NOT_FOUND);
    }

    // Optionally, return the updated row
    const [rows]: any = await connection.query(
      `SELECT * FROM call_logs WHERE call_id = ?`,
      [callId]
    );

    await connection.commit();
    return rows[0]; // return the updated row
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// -----------------------
// Update
// -----------------------
export const updateBatchCallScheduleRepository = async (
  callScheduleToUpdate: CallScheduleUpdateSchema[],
  userId: string
) => {
  const failedMessage = "Update deposit failed";
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    // Transform array of objects into object of arrays
    type ObjectOfArrays = {
      [K in keyof CallScheduleUpdateSchema]: Array<CallScheduleUpdateSchema[K]>;
    };

    const transformedObject = callScheduleToUpdate.reduce((acc, currentItem) => {
      // Iterate over the keys of the current item
      (Object.keys(currentItem) as Array<keyof CallScheduleUpdateSchema>).forEach(key => {
        // Ensure the accumulator has an array initialized for this key
        if (!acc[key]) {
          acc[key] = [];
        }
        // Push the current item's value into the corresponding array
        if (currentItem[key] !== undefined) {
            key === 'call_id' ? acc[key].push(currentItem[key]) : acc[key].push(currentItem[key] as any); 
        }
      });
      return acc;
    }, {} as ObjectOfArrays);

    if (!transformedObject.call_id?.length) 
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid call_id");

    const callIds = [...new Set(transformedObject.call_id)];

    // Check if deposit exists
    const [depositRows]: any = await connection.query(
      `SELECT * FROM call_logs WHERE call_id IN (?)`,
      [callIds]
    );

    if (depositRows.length === 0 || depositRows.length != callIds.length)
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid call_id");

    let result: CallScheduleUpdateSchema[] = [];

    for (const data of callScheduleToUpdate) {

      // Build dynamic update
      const fields: string[] = Object.keys(data) as Array<keyof CallScheduleUpdateSchema>;;
      const values: any[] = Object.values(data);

      fields.push('updated_by');
      values.push(userId);

      const updated = await baseUpdate("call_logs", data.call_id, fields, values, connection, "call_id");
      result.push(updated);
    };

    await connection.commit();

    return result;
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};
