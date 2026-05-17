import { ResultSetHeader } from "mysql2";
import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { UserDayOffPeriods } from "../dtos/types/userDayOffPeriods.type";
import { PeriodId } from "../dtos/validators/userDayOffPeriods.schema";

// -----------------------
// Create
// -----------------------
export const createUserDayOffPeriodsRepository = async (
  newPeriods: Omit<UserDayOffPeriods, "period_id">[]
) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const uniqueUsers = [...new Set(newPeriods.map(user => user.user_id))];

    // Validate user_id
    const [users]: any = await connection.query(
      `SELECT id FROM user WHERE id IN (?)`,
      [uniqueUsers]
    );

    if (users.length === 0 || users.length != uniqueUsers.length) {
      throw new AppError("Invalid user_id", HttpStatus.BAD_REQUEST);
    }

    // Insert 
    const [insertResult]: any = await connection.query(
      `
        INSERT INTO user_daysoff_periods (
          user_id, 
          start_date, 
          end_date
        )
        VALUES 
          ${newPeriods.map(() => "(?, ?, ?)").join(',')}
      `,
      newPeriods.flatMap(obj => Object.values(obj))
    );

    await connection.commit();

    const insertedIds: number[] = [];

    // Generate the range of IDs
    for (let i = 0; i < insertResult.affectedRows; i++) {
      insertedIds.push(insertResult.insertId + i);
    }

    const periods = newPeriods.map((periodData, index) => {
      const insertedId = insertedIds[index];

      // Combine the new property 'period_id' with all properties of the original object
      return {
        period_id: insertedId,
        ...periodData,
      };
    });

    return periods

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
export const getAllUserDayOffPeriodsRepository = async (
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
    const offset = (page - 1) * limit;

  let whereParts: string[] = [];
  let queryParams: any[] = [];

  // Add date filter only if provided
  if (startDate && endDate) {
    whereParts.push(`start_date >= ? AND end_date <= ?`);
    queryParams.push(new Date(startDate), new Date(endDate));
  } else if (startDate) {
    whereParts.push(`start_date >= ?`);
    queryParams.push(new Date(startDate));
  } else if (endDate) {
    whereParts.push(`end_date <= ?`);
    queryParams.push(new Date(endDate));
  }

  const whereQuery = whereParts.length > 0 ? `WHERE ${whereParts.join(" AND ")}` : "";

  // Total count
  const [countResult]: any = await crmDb.query(
    `SELECT COUNT(period_id) as total FROM user_daysoff_periods ${whereQuery}`,
    queryParams
  );
  const total = countResult[0]?.total ?? 0;

  // Paginated data
  const [rows]: any = await crmDb.query(
    `SELECT * FROM user_daysoff_periods ${whereQuery} ORDER BY start_date LIMIT ? OFFSET ?`,
    [...queryParams, limit, offset]
  );

  return { rows, total, page, limit };
};

//------------------------------
// Get By ID
// -------------------------------
export const getUserDayOffPeriodsByIdRepository = async (periodId: number) => {
  try {
    const [rows]: any = await crmDb.query(
      `
        SELECT 
          udp.period_id,
          udp.user_id, 
          u.name as user_name,
          udp.start_date, 
          udp.end_date
        FROM user_daysoff_periods udp
          LEFT JOIN user u 
            ON udp.user_id = u.id
        WHERE udp.period_id = ?
      `,
      [periodId]
    );

    return rows;

  } catch (err) {
    throw err;
  }
};

// -------------------------------
// Update
// -------------------------------
export const updateUserDayOffPeriodsRepository = async (
  periodId: number,
  updatedPeriod: Omit<UserDayOffPeriods, "period_id">
) => {
  try {
    const fields = Object.keys(updatedPeriod);
    if (fields.length === 0) return null;

    const values = Object.values(updatedPeriod).map(val => {
      if (val instanceof Date) return val; // already Date object

      // convert ISO string to MySQL datetime format
      if (typeof val === "string" && !isNaN(Date.parse(val))) {
        return new Date(val).toISOString().slice(0, 19).replace("T", " ");
      }
      return val;
    });

    const setClause = fields.map(f => `${f} = ?`).join(", ");

    const [result] = await crmDb.query<ResultSetHeader>(
      `UPDATE user_daysoff_periods SET ${setClause} WHERE period_id = ?`,
      [...values, periodId]
    );

    return result.affectedRows > 0;
  } catch (err: any) {
    throw err;
  };
};

// -------------------------------
// Delete
// -------------------------------
export const deleteUserDayOffPeriodsRepository = async (periodIds: PeriodId[]) => {
  const [result] = await crmDb.query<ResultSetHeader>(
    `DELETE FROM user_daysoff_periods WHERE period_id IN (?)`,
    [periodIds]
  );
  return result.affectedRows > 0;
};

// -----------------------
//  Get All by user ID
// -----------------------
export const getAllUserDayOffPeriodsByUserIdRepository = async (
  userId: string,
  page: number = 1,
  limit: number = 10,
  startDate?: string,
  endDate?: string
) => {
    const offset = (page - 1) * limit;

  let whereParts: string[] = [];
  let queryParams: any[] = [];

  // Add date filter only if provided
  if (startDate && endDate) {
    whereParts.push(`start_date >= ? AND end_date <= ?`);
    queryParams.push(new Date(startDate), new Date(endDate));
  } else if (startDate) {
    whereParts.push(`start_date >= ?`);
    queryParams.push(new Date(startDate));
  } else if (endDate) {
    whereParts.push(`end_date <= ?`);
    queryParams.push(new Date(endDate));
  }

  whereParts.push(`user_id = ?`);
  queryParams.push(userId);

  const whereQuery = whereParts.length > 0 ? `WHERE ${whereParts.join(" AND ")}` : "";

  // Total count
  const [countResult]: any = await crmDb.query(
    `SELECT COUNT(period_id) as total FROM user_daysoff_periods ${whereQuery}`,
    queryParams
  );
  const total = countResult[0]?.total ?? 0;

  // Paginated data
  const [rows]: any = await crmDb.query(
    `SELECT * FROM user_daysoff_periods ${whereQuery} ORDER BY start_date LIMIT ? OFFSET ?`,
    [...queryParams, limit, offset]
  );

  return { rows, total, page, limit };
};
