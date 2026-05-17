import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { baseFindById, baseUpdate } from "../../../core/utils/baseRepository";
import { ContactPointUpdate } from "../dtos/types/contactPoint.type";
import { CreateContactPointInput } from "../dtos/validators/contactPoint.schema";

// -----------------------
// Create contact point
// -----------------------
export const createContactPointRepository = async (
  input: CreateContactPointInput & { created_by: string; updated_by: string }
) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    // 1. Validate contact
    const [contactRows]: any = await connection.query(
      `SELECT contact_id FROM contacts WHERE contact_id = ?`,
      [input.contact_id]
    );
    if (!contactRows.length) throw new AppError("Contact not found", HttpStatus.NOT_FOUND);

    // 2. Validate channel_code
    const [channelRows]: any = await connection.query(
      `SELECT channel_code FROM contact_channels WHERE channel_code = ?`,
      [input.channel_code]
    );
    if (!channelRows.length) throw new AppError(`Invalid channel_code: ${input.channel_code}`, HttpStatus.BAD_REQUEST);

    // 3. Insert contact point
    const [result]: any = await connection.query(
      `INSERT INTO contact_points 
        (contact_id, channel_code, value_raw, value_norm, is_primary, verify_at, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), ?, ?)`,
      [
        input.contact_id,
        input.channel_code,
        input.value_raw,
        input.value_norm,
        input.is_primary ? 1 : 0,
        input.verify_at ?? null,
        input.created_by,
        input.updated_by,
      ]
    );

    if (input.is_primary && input.channel_code === 'PH') {
      const value = input.value_norm ? input.value_norm : input.value_raw;
      baseUpdate('contacts', input.contact_id, ['tel'], [value], connection, 'contact_id')
    };

    await connection.commit();

    return {
      point_id: result.insertId,
      ...input,
      is_primary: input.is_primary ? 1 : 0,
    };
  } catch (err: any) {
    await connection.rollback();

    if (err.code === "ER_DUP_ENTRY") {
      throw new AppError(
        `Duplicate entry '${input.channel_code}-${input.value_norm}' for key 'contact_points.uq_contact_point'`, 
        HttpStatus.CONFLICT
      );
    }

    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Get All contact points
// -----------------------
export const getAllContactPointRepository = async (
  page: number = 1,
  limit: number = 10,
  search: string = ''
) => {
  const offset = (page - 1) * limit;
  const queryParams: any[] = [];

  let whereClause = '';
  if (search) {
    whereClause = `WHERE cp.channel_code LIKE ? OR cp.value_raw LIKE ? OR cp.value_norm LIKE ?`;
    const searchParam = `%${search}%`;
    queryParams.push(searchParam, searchParam, searchParam);
  }

  // 1️⃣ Fetch paginated data with user info
  const [rows]: any = await crmDb.query(
    `
      SELECT 
        cp.point_id,
        cp.contact_id,
        cp.channel_code,
        cp.value_raw,
        cp.value_norm,
        cp.is_primary,
        cp.verify_at,
        cp.created_at,
        cp.updated_at,
        u_created.name AS created_by_name,
        u_created.role AS created_by_role,
        u_updated.name AS updated_by_name,
        u_updated.role AS updated_by_role
      FROM contact_points cp
      LEFT JOIN user u_created ON cp.created_by = u_created.id
      LEFT JOIN user u_updated ON cp.updated_by = u_updated.id
      ${whereClause}
      ORDER BY cp.created_at DESC
      LIMIT ? OFFSET ?
    `,
    [...queryParams, limit, offset]
  );

  // 2️⃣ Get total count for pagination
  const [countRows]: any = await crmDb.query(
    `SELECT COUNT(cp.point_id) as total FROM contact_points cp ${whereClause}`,
    queryParams
  );

  const total = countRows[0].total;
  const totalPages = Math.ceil(total / limit);

  return {
    data: rows,
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
};


// -----------------------
// Update
// -----------------------
export const updateContactPointRepository = async (
  contactPointId: number,
  updatedData: ContactPointUpdate & { updated_by: string }
) => {
  const fields: string[] = [];
  const values: any[] = [];

  // 1. Validate contact_id exists (if provided)
  if (updatedData.contact_id !== undefined) {
    const [contactRows]: any = await crmDb.query(
      `SELECT contact_id FROM contacts WHERE contact_id = ?`,
      [updatedData.contact_id]
    );
    if (!contactRows.length) {
      throw new AppError("Contact not found", HttpStatus.NOT_FOUND);
    }
  }

  // 2. Validate channel_code exists (if provided)
  if (updatedData.channel_code !== undefined) {
    const [channelRows]: any = await crmDb.query(
      `SELECT channel_code FROM contact_channels WHERE channel_code = ?`,
      [updatedData.channel_code]
    );
    if (!channelRows.length) {
      throw new AppError(`Invalid channel_code: ${updatedData.channel_code}`, HttpStatus.BAD_REQUEST);
    }
  }

  // 3. Build dynamic SET clause
  for (const key in updatedData) {
    const k = key as keyof ContactPointUpdate;
    if (updatedData[k] !== undefined && k !== "updated_by") {
      fields.push(`${k} = ?`);
      values.push(updatedData[k]);
    }
  }

  if (fields.length === 0) {
    throw new AppError("No fields provided to update", HttpStatus.BAD_REQUEST);
  }

  // Always set updated_at and updated_by
  fields.push(`updated_at = NOW()`);
  fields.push(`updated_by = ?`);
  values.push(updatedData.updated_by);

  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [result]: any = await connection.query(
      `UPDATE contact_points SET ${fields.join(", ")} WHERE point_id = ?`,
      [...values, contactPointId]
    );

    if (updatedData.value_norm || updatedData.value_raw || updatedData.is_primary) {
      const point = await baseFindById('contact_points', contactPointId, 
        ['contact_id', 'is_primary', 'channel_code', 'value_norm', 'value_raw'], connection, 'point_id');
      const value = updatedData.value_norm || updatedData.value_raw || point.value_norm || point.value_raw;
      if (point.is_primary && point.channel_code === 'PH') {
        baseUpdate('contacts', point.contact_id, ['tel'], [value], connection, 'contact_id');
      };
    };

    await connection.commit();
    return result;

  } catch (err: any) {
    await connection.rollback();

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(`Invalid foreign key value: ${err.sqlMessage}`, HttpStatus.NOT_FOUND);
    }
    
    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Delete
// -----------------------
export const deleteContactPointRepository = async (pointId: number) => {
  const [result]: any = await crmDb.query(
    `DELETE FROM contact_points WHERE point_id = ?`,
    [pointId]
  );

  // Check if any row was deleted
  if (result.affectedRows === 0) {
    throw new AppError("Contact point not found", HttpStatus.NOT_FOUND);
  }

  return {
    point_id: pointId,
  };
}

// -----------------------
// Get By Id
// -----------------------
export const getContactPointByIdRepository = async (contact_id: number) => {
  const [rows]: any = await crmDb.query(
    `SELECT * FROM contact_points WHERE contact_id = ?`,
    [contact_id]
  );
  return rows.length > 0 ? rows[0] : null;
};