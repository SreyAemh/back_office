import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { baseUpdate, getWhereQuery } from "../../../core/utils/baseRepository";
import { CreateDepositInput, UpdateDepositSchemaType } from "../dtos/validators/deposit.schema";

// -----------------------
// Create
// -----------------------
export const createDepositRepository = async (data: CreateDepositInput, userId: string) => {
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    // Insert into deposits
    const [depositResult]: any = await connection.query(
      `
      INSERT INTO deposits (
        alias_id, 
        user_id, 
        amount, 
        currency, 
        transaction_code, 
        status, 
        deposit_case_id,
        deposited_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.alias_id,
        userId,
        data.amount,
        data.currency,
        data.transaction_code,
        data.status,
        data.deposit_case_id,
        data.deposited_at || new Date()
      ]
    );

    const newDepositId = depositResult.insertId;

    // If deposit_case_id exists → log + update deposit case
    if (data.deposit_case_id) {
      await connection.query(
        `INSERT INTO deposit_case_deposits_log (deposit_case_id, deposit_id)
         VALUES (?, ?)`,
        [data.deposit_case_id, newDepositId]
      );

    }

    await connection.commit();

    return {
      success: true,
      message: 'Deposit created successfully',
      deposit_id: newDepositId,
      ...data,
    };
  } catch (err: any) {
    await connection.rollback();

    if (err.code === 'ER_DUP_ENTRY' || err.sqlState === '23000') {
      throw new AppError(`A deposit with transaction_code '${data.transaction_code}' already exists`, HttpStatus.CONFLICT);
    }

    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllDepositRepository = async (
  page: number = 1,
  limit: number = 10,
  search: any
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

    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          a.alias,
          d.user_id,
          u.name as staf_name,
          d.amount,
          d.currency,
          d.deposited_at,
          d.deposit_date,
          d.transaction_code,
          d.deposit_case_id,
          d.created_at
        FROM deposits d
        LEFT JOIN user u ON u.id = d.user_id
        LEFT JOIN alias a ON a.alias_id = d.alias_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY d.deposited_at DESC
        LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    // Total count for pagination
    const [countRows]: any = await connection.query(
      `
        SELECT COUNT(d.deposit_id) as total 
        FROM deposits d
        LEFT JOIN user u ON u.id = d.user_id
        LEFT JOIN alias a ON a.alias_id = d.alias_id
        ${where} ${whereCondition.whereQuery}
      `,
      whereCondition.queryParams
    );

    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    await connection.commit();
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
export const updateDepositRepository = async (
  depositId: number,
  data: UpdateDepositSchemaType
) => {
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    // Check if deposit exists
    const [depositRows]: any = await connection.query(
      `SELECT * FROM deposits WHERE deposit_id = ? LIMIT 1`,
      [depositId]
    );
    if (!depositRows.length) throw new AppError(`Deposit with id ${depositId} not found`, HttpStatus.NOT_FOUND);
    const depositData = depositRows[0];

    // Build dynamic update
    const fields: string[] = Object.keys(data) as Array<keyof UpdateDepositSchemaType>;;
    const values: any[] = Object.values(data);

    const updated = await baseUpdate("deposits", depositId, fields, values, connection, "deposit_id");

    // Optionally update deposit_case_deposits_log if deposit_case_id changed
    if (data.deposit_case_id !== undefined && depositData.deposit_case_id !== data.deposit_case_id) {
      // Delete old log if exists
      if (depositData.deposit_case_id) {
        await connection.query(
          `DELETE FROM deposit_case_deposits_log WHERE deposit_id = ? AND deposit_case_id = ?`,
          [depositId, depositData.deposit_case_id]
        );
      }
      // Insert new log if new deposit_case_id is provided
      if (data.deposit_case_id !== null) {
        await connection.query(
          `INSERT INTO deposit_case_deposits_log (deposit_case_id, deposit_id)
           VALUES (?, ?)`,
          [data.deposit_case_id, depositId]
        );
      }
    }

    await connection.commit();

    return updated;
  } catch (err: any) {
    await connection.rollback();

    if (err.code === "ER_DUP_ENTRY" || err.sqlState === "23000") {
      throw new AppError(`A deposit with the same transaction_code already exists`, HttpStatus.CONFLICT);
    }

    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Delete
// -----------------------
export const deleteDepositAndCaseRepository = async (depositId: number) => {
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Get deposit details before deletion
    const [depositRows]: any = await connection.query(
      `SELECT deposit_case_id, deposited_at, amount, currency FROM deposits WHERE deposit_id = ? LIMIT 1`,
      [depositId]
    );
    if (!depositRows.length) throw new AppError(`Deposit with id ${depositId} not found`, HttpStatus.NOT_FOUND);
    const depositData = depositRows[0];

    // 2. Delete the deposit from the deposits table
    const [deleteResult]: any = await connection.query(
      `DELETE FROM deposits WHERE deposit_id = ?`,
      [depositId]
    );

    if (deleteResult.affectedRows === 0) {
      throw new AppError(`Failed to delete deposit with id ${depositId}`, HttpStatus.BAD_REQUEST);
    }

    await connection.commit();

    return {
      message: `Deposit with id ${depositId} deleted successfully`,
      deleted_deposit: depositData,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

// Get deposit by Case ID
/**
 * Get all deposit records related to a specific deposit_case_id
 * @param depositCaseId number
 * @returns Promise<any[]>
 */
export const getDepositsByCaseIdRepository = async (depositCaseId: number) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();
  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          d.user_id,
          d.amount,
          d.currency,
          d.transaction_code,
          d.status,
          d.deposited_at,
          d.deposit_date,
          d.created_at,
          d.deposit_case_id,
          u.name AS user_name,
          a.alias AS alias_name,
          a.register_date,
          a.has_deposited,
          a.last_deposit
        FROM deposits d
        LEFT JOIN user u ON d.user_id = u.id
        LEFT JOIN alias a ON d.alias_id = a.alias_id
        LEFT JOIN deposit_cases dc ON dc.id = d.deposit_case_id
        WHERE d.deposit_case_id = ?
      `,
      [depositCaseId]
    );

    await connection.commit();
    return rows; // all deposits related to deposit_case_id
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Get deposit by User ID
export const getDepositsByUserIdRepository = async (
  userId: string,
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

    searchFields.push({ field: 'd.user_id', cond: '=' });
    searchValues.push(userId);

    if (search?.platformId) {
      searchFields.push({ field: 'a.platform_id', cond: '=' });
      searchValues.push(search?.platformId);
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

    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          a.alias,
          d.user_id,
          u.name as staf_name,
          d.amount,
          d.currency,
          d.deposited_at,
          d.deposit_date,
          d.transaction_code,
          d.deposit_case_id,
          d.created_at
        FROM deposits d
        LEFT JOIN user u ON u.id = d.user_id
        LEFT JOIN alias a ON a.alias_id = d.alias_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY d.deposited_at DESC
        LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    // Total count for pagination
    const [countRows]: any = await connection.query(
      `
        SELECT COUNT(d.deposit_id) as total 
        FROM deposits d
        LEFT JOIN user u ON u.id = d.user_id
        LEFT JOIN alias a ON a.alias_id = d.alias_id
        ${where} ${whereCondition.whereQuery}
      `,
      whereCondition.queryParams
    );

    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    await connection.commit();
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
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// Get deposit by Alias ID
export const getDepositsByAliasIdRepository = async (aliasId: number) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
        d.amount,
        d.currency,
        d.transaction_code,
        d.deposited_at,
        d.created_at,
        a.alias
        FROM deposits d
        JOIN alias a ON a.alias_id = d.alias_id
        WHERE d.alias_id = ?
        ORDER BY deposited_at DESC
       `,
      [aliasId]  // Using aliasId as number in the query
    );

    await connection.commit();
    return rows;
  } catch (error: any) {
    throw error;
  } finally {
    connection.release();
  };
};

// Get deposit ID
export const getDepositsByIdRepository = async (depositId: number) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
        d.*,
        a.alias
        FROM deposits d
        JOIN alias a ON a.alias_id = d.alias_id
        WHERE d.deposit_id = ?
       `,
      [depositId]  // Using depositId as number in the query
    );

    await connection.commit();
    return rows;
  } catch (error: any) {
    throw error;
  } finally {
    connection.release();
  };
};