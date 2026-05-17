import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { baseFindById, baseUpdate } from "../../../core/utils/baseRepository";
import { CreateDepositInput, UpdateDepositSchemaType } from "../dtos/validators/deposit.schema";
import { createDepositRepository } from "./deposit.repository";

// -----------------------
// Create
// -----------------------
export const createPendingDepositRepository = async (data: CreateDepositInput, userId: string) => {
  const failedMessage = "Create deposit failed";
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {

    // Validate user
    const [userRows]: any = await connection.query(
      `SELECT id FROM user WHERE id = ? LIMIT 1`,
      [userId]
    );
    if (!userRows.length) 
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `User with id ${userId} not found`);

    // Validate alias
    const [aliasRows]: any = await connection.query(
      `SELECT alias_id, alias FROM alias WHERE alias_id = ? LIMIT 1`,
      [data.alias_id]
    );
    if (!aliasRows.length) 
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Alias with id ${data.alias_id} not found`);

    // Validate deposit case (optional)
    if (data.deposit_case_id) {
      const [depositCaseRows]: any = await connection.query(
        `SELECT id, alias_id FROM deposit_cases WHERE id = ? LIMIT 1`,
        [data.deposit_case_id]
      );
      if (!depositCaseRows.length) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Deposit case id ${data.deposit_case_id} not found`);

      if (depositCaseRows[0].alias_id != aliasRows[0].alias_id) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, 
          `Deposit case id ${data.deposit_case_id} not belong to alias ${aliasRows[0].alias} ID ${data.alias_id}. Please provide correct deposit_case_id`);
    };

    // Insert into pending_deposits
    const [depositResult]: any = await connection.query(
      `
      INSERT INTO pending_deposits (
        alias_id, 
        user_id, 
        amount, 
        currency, 
        transaction_code, 
        status, 
        deposit_case_id, 
        approval_status,
        deposited_at
        
      )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.alias_id,
        userId,
        data.amount,
        data.currency,
        data.transaction_code,
        data.status,
        data.deposit_case_id,
        "pending",
        data.deposited_at ?? new Date()
      ]
    );

    const newDepositId = depositResult.insertId;

    await connection.commit();

    return {
      deposit_id: newDepositId,
      ...data,
    };
  } catch (err: any) {
    await connection.rollback();

    if (err.code === 'ER_DUP_ENTRY' || err.sqlState === '23000') {
      throw new AppError(
        failedMessage, 
        HttpStatus.BAD_REQUEST, 
        `A deposit with transaction_code '${data.transaction_code}' already exists`
      );
    };

    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllPendingDepositRepository = async (
  page: number = 1,
  limit: number = 10,
  search: string = ''
) => {
  const offset = (page - 1) * limit;
  const queryParams: any[] = [];

  let whereClause = '';
  if (search) {
    whereClause = `WHERE transaction_code LIKE ? OR d.transaction_code ? OR d.amount LIKE ? AND approval_status = 'pending'`;
    const searchParam = `%${search}%`;
    queryParams.push(searchParam, searchParam, searchParam);
  } else {
    whereClause = `WHERE approval_status = 'pending'`
  };

  const [rows]: any = await crmDb.query(
    `
      SELECT 
        d.deposit_id,
        d.alias_id,
        a.alias AS alias_name,
        d.user_id,
        u.name AS user_name,
        d.amount,
        d.currency,
        d.transaction_code,
        d.status,
        d.deposited_at,
        d.deposit_date,
        d.deposit_case_id,
        d.approval_status,
        d.created_at,
        d.updated_at
      FROM pending_deposits d
      LEFT JOIN user u ON d.user_id = u.id
      LEFT JOIN alias a ON d.alias_id = a.alias_id
      ${whereClause}
      ORDER BY d.deposited_at DESC
      LIMIT ? OFFSET ?
    `,
    [...queryParams, limit, offset]
  );

  // Total count for pagination
  const [countRows]: any = await crmDb.query(
    `SELECT COUNT(deposit_id) as total FROM pending_deposits
     ${whereClause}`,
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
export const updatePendingDepositRepository = async (
  depositsToUpdate: UpdateDepositSchemaType[],
  userId: string
) => {
  const failedMessage = "Update deposit failed";
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    
    type ObjectOfArrays = {
      [K in keyof UpdateDepositSchemaType]: Array<UpdateDepositSchemaType[K]>;
    };

    const transformedObject = depositsToUpdate.reduce((acc, currentItem) => {
      // Iterate over the keys of the current item
      (Object.keys(currentItem) as Array<keyof UpdateDepositSchemaType>).forEach(key => {
        // Ensure the accumulator has an array initialized for this key
        if (!acc[key]) {
          acc[key] = [];
        }
        // Push the current item's value into the corresponding array
        if (currentItem[key] !== undefined) {
            key === 'deposit_id' ? acc[key].push(currentItem[key]) : acc[key].push(currentItem[key] as any); 
        }
      });
      return acc;
    }, {} as ObjectOfArrays);

    if (!transformedObject.deposit_id?.length) 
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid deposit_id");

    const depositIds = [...new Set(transformedObject.deposit_id)];

    // Check if deposit exists
    const [depositRows]: any = await connection.query(
      `SELECT * FROM pending_deposits WHERE deposit_id IN (?) AND approval_status = 'pending'`,
      [depositIds]
    );

    if (depositRows.length === 0 || depositRows.length != depositIds.length)
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid deposit_id or deposit already approved");

    // Validate alias if provided
    if (transformedObject.alias_id && transformedObject.alias_id.length !== 0) {
      const [aliasRows]: any = await connection.query(
        `SELECT alias_id FROM alias WHERE alias_id IN (?)`,
        [transformedObject.alias_id]
      );
      if (!aliasRows.length) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Alias with id not found");
    };

    // Validate user if provided
    if (transformedObject.user_id && transformedObject.user_id.length !== 0) {
      const [userRows]: any = await connection.query(
        `SELECT id FROM user WHERE id IN (?)`,
        [transformedObject.user_id]
      );
      if (!userRows.length) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "User id not found");
    };

    // Validate deposit_case_id if provided
    if (transformedObject.deposit_case_id && transformedObject.deposit_case_id?.length !== 0) {
      const [caseRows]: any = await connection.query(
        `SELECT id FROM deposit_cases WHERE id IN (?)`,
        [transformedObject.deposit_case_id]
      );
      if (!caseRows.length) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Deposit case not found");
    };

    let result: UpdateDepositSchemaType[] = [];

    for (const data of depositsToUpdate) {

      // Build dynamic update
      const fields: string[] = Object.keys(data) as Array<keyof UpdateDepositSchemaType>;;
      const values: any[] = Object.values(data);

      const updated = await baseUpdate("pending_deposits", data.deposit_id, fields, values, connection, "deposit_id");
      
      if (updated.approval_status === 'approved') {
        const updated = await baseFindById(
          "pending_deposits", 
          data.deposit_id, 
          ["alias_id", "user_id", "amount", "currency", "transaction_code", "status", "deposit_case_id", "deposited_at" ], 
          connection, 
          "deposit_id"
        );

        await createDepositRepository(updated, userId);
      };
    };

    await connection.commit();

    return result;
  } catch (err: any) {
    await connection.rollback();

    if (err.code === "ER_DUP_ENTRY" || err.sqlState === "23000" || err.message?.includes("Duplicate")) {
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `A deposit with the same transaction_code already exists`);
    }

    throw err;
  } finally {
    connection.release();
  };
};

// -----------------------
// Delete
// -----------------------
export const deletePendingDepositAndCaseRepository = async (depositId: number) => {
  const failedMessage = "Delete deposit failed";
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {

    // 1. Get deposit details before deletion
    const [depositRows]: any = await connection.query(
      `SELECT deposit_case_id, deposited_at, amount, currency FROM pending_deposits WHERE deposit_id = ? LIMIT 1`,
      [depositId]
    );

    if (!depositRows.length) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Deposit with id ${depositId} not found`);
    const depositData = depositRows[0];

    if (depositRows.approval_status !== "pending")
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Deposit already approved");

    // 2. Delete the deposit from the pending_deposits table
    const [deleteResult]: any = await connection.query(
      `DELETE FROM pending_deposits WHERE deposit_id = ?`,
      [depositId]
    );

    if (deleteResult.affectedRows === 0) {
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Failed to delete deposit with id ${depositId}`);
    }

    await connection.commit();

    return {
      deleted_deposit: depositData,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// Get deposit by Case ID
/**
 * Get all deposit records related to a specific deposit_case_id
 * @param depositCaseId number
 * @returns Promise<any[]>
 */
export const getPendingDepositsByCaseIdRepository = async (depositCaseId: number) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          a.alias AS alias_name,
          d.user_id,
          u.name AS user_name,
          d.amount,
          d.currency,
          d.transaction_code,
          d.status,
          d.deposited_at,
          d.deposit_date,
          d.deposit_case_id,
          d.approval_status,
          d.created_at,
          d.updated_at
        FROM pending_deposits d
        LEFT JOIN user u ON d.user_id = u.id
        LEFT JOIN alias a ON d.alias_id = a.alias_id
        LEFT JOIN deposit_cases dc ON dc.id = d.deposit_case_id
        WHERE d.deposit_case_id = ? AND approval_status = 'pending'
      `,
      [depositCaseId]
    );

    await connection.commit();
    return rows; // all pending_deposits related to deposit_case_id
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  };
};

// Get deposit by User ID
export const getPendingDepositsByUserIdRepository = async (userId: string) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          a.alias AS alias_name,
          d.user_id,
          u.name AS user_name,
          d.amount,
          d.currency,
          d.transaction_code,
          d.status,
          d.deposited_at,
          d.deposit_date,
          d.deposit_case_id,
          d.approval_status,
          d.created_at,
          d.updated_at
        FROM pending_deposits d
        LEFT JOIN user u ON d.user_id = u.id
        LEFT JOIN alias a ON d.alias_id = a.alias_id
        WHERE d.user_id = ? AND approval_status = 'pending'
        ORDER BY d.deposited_at DESC
       `,
      [userId]  // Using userId as string in the query
    );

    await connection.commit();
    return rows;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  };
};

// Get deposit by Alias ID
export const getPendingDepositsByAliasIdRepository = async (aliasId: number) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          a.alias AS alias_name,
          d.user_id,
          u.name AS user_name,
          d.amount,
          d.currency,
          d.transaction_code,
          d.status,
          d.deposited_at,
          d.deposit_date,
          d.deposit_case_id,
          d.approval_status,
          d.created_at,
          d.updated_at
        FROM pending_deposits d
        LEFT JOIN user u ON d.user_id = u.id
        LEFT JOIN alias a ON d.alias_id = a.alias_id
        WHERE d.alias_id = ? AND approval_status = 'pending'
        ORDER BY deposited_at DESC
       `,
      [aliasId]  // Using aliasId as number in the query
    );

    await connection.commit();
    return rows;
  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  };
};

// Get deposit ID
export const getPendingDepositsByIdRepository = async (depositId: number) => {
  const connection = await crmDb.getConnection();
  await connection.beginTransaction();

  try {
    const [rows]: any = await connection.query(
      `
        SELECT 
          d.deposit_id,
          d.alias_id,
          a.alias AS alias_name,
          d.user_id,
          u.name AS user_name,
          d.amount,
          d.currency,
          d.transaction_code,
          d.status,
          d.deposited_at,
          d.deposit_date,
          d.deposit_case_id,
          d.approval_status,
          d.created_at,
          d.updated_at
        FROM pending_deposits d
        LEFT JOIN user u ON d.user_id = u.id
        LEFT JOIN alias a ON d.alias_id = a.alias_id
        WHERE d.deposit_id = ? AND approval_status = 'pending'
       `,
      [depositId]  // Using depositId as number in the query
    );

    await connection.commit();
    return rows;
  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  };
};