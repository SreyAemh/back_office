import { Role } from "../../../../core/constants/role";
import { crmDb, seoDb } from "../../../../core/db/db";
import { HttpStatus } from "../../../../core/http/httpStatus";
import { AppError } from "../../../../core/middlewares/errorHandler";
import { baseFindById, baseUpdate, getWhereQuery } from "../../../../core/utils/baseRepository";
import { createCreditsBalance, updateUserCreditRealTime } from "./creditFunctions";
import { CreateCreditsBalance, UpdateCreditsBalance } from "../../dtos/validators/credits.schema";
import { CreditBalance } from "../../dtos/types/credits";
import { convertToIsoDateTime } from "../../../../core/utils/dateFormat";


// -----------------------
// Create Credits Balance
// -----------------------
export const createCreditsBalanceRepository = async (data: CreateCreditsBalance, userId: string) => {
  const failedMessage = "Create credit balance failed";
  const connection = await seoDb.getConnection();

  try {
    await connection.beginTransaction();

    const newCreditBalanceId = await createCreditsBalance(connection, data, userId);

    if (!newCreditBalanceId) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Can't create credits balance`);

    await connection.commit();

    return {
      id: newCreditBalanceId,
      ...data,
    };
  } catch (err: any) {
    await connection.rollback();

    throw err;
  } finally {
    connection.release();
  }
};

// -----------------------
// Update Credits Balance
// -----------------------
export const updateCreditsBalanceRepository = async (
    creditBalanceId: number,
    creditBalanceToUpdate: UpdateCreditsBalance,
    userId: string
) => {
    const failedMessage = "Update credit balance failed";
    const connection = await seoDb.getConnection();
    const crmConnection = await crmDb.getConnection();
    await connection.beginTransaction();

    try {
        const currentCreditBalance = await baseFindById("credits_balance", creditBalanceId, ['id', 'user_id', 'type'], connection);
        if (!currentCreditBalance) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Credit balance with id ${creditBalanceId} not found`);

        // Validate user if provided
        if (creditBalanceToUpdate.user_id) {
            const userToUpdate = await baseFindById("user", creditBalanceToUpdate.user_id, ['id', 'role'], crmConnection);
            if (!userToUpdate) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `User with id ${creditBalanceToUpdate.user_id} not found`);
            if (userToUpdate.role !== Role.EXEC_SEO) 
                throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Role of user with id ${creditBalanceToUpdate.user_id} is not execute SEO`);
        };

        // if (['bonus'].includes(creditBalanceRows[0].type)) {
        //     const where = getWhereQuery();
        //     const teamCreditCheck = await checkTeamCreditLimit(connection, creditBalanceRows[0].amount, where);

        //     if (!teamCreditCheck.result) 
        //         throw new AppError('Update credit balance Failed', HttpStatus.BAD_REQUEST, teamCreditCheck.message);
        // };

        // Build dynamic update
        const fields: string[] = Object.keys(creditBalanceToUpdate) as Array<keyof CreditBalance>;;
        const values: any[] = Object.values(creditBalanceToUpdate);

        fields.push('updated_by')
        values.push(userId)

        const updated = await baseUpdate("credits_balance", creditBalanceId, fields, values, connection);

        // await updateTeamCreditLimit(connection, 'created_at');

        await updateUserCreditRealTime(connection, 'created_at', userId, [updated.user_id, currentCreditBalance.user_id] );

        await connection.commit();

        return updated;
    } catch (err: any) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release();
    }
};

// -----------------------
// Delete Credits Balance
// -----------------------
export const deleteCreditsBalanceRepository = async (creditsBalanceId: number) => {
  const failedMessage = "Delete credit balance failed";
  const connection = await seoDb.getConnection();

  try {
    await connection.beginTransaction();

    // Get credits balance details before deletion
    const currentCreditBalance = await baseFindById('credits_balance', creditsBalanceId, ['*'], connection);

    if (!currentCreditBalance) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Credit balance with id ${creditsBalanceId} not found`);

    // Delete the credit balance from table
    const [deleteResult]: any = await connection.query(
      `DELETE FROM credits_balance WHERE id = ?`,
      [creditsBalanceId]
    );

    if (deleteResult.affectedRows === 0) {
      throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Failed to delete credit balance with id ${creditsBalanceId}`);
    }

    await connection.commit();

    return {
      deleted_credit_balance: currentCreditBalance,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// -----------------------
// Get All Credits Balance
// -----------------------
export const getAllCreditsBalanceRepository = async (
    page: number = 1,
    limit: number = 10,
    startDate?: string,
    endDate?: string
) => {
    const offset = (page - 1) * limit;
    const searchDateFields =  [];
    const searchValues = [];

    if (startDate || endDate) {
      searchDateFields.push({ field: 'created_at', cond: 'BETWEEN' });
      searchValues.push(convertToIsoDateTime(startDate, { defaultStart: true }));
      searchValues.push(convertToIsoDateTime(endDate, { defaultEnd: true }));
    };

    if (!startDate && !endDate) searchDateFields.push('created_at');

    const whereCondition = getWhereQuery({ 
      checkDateFields: searchDateFields,
      currentMonthStartAndEnd: true 
    });
    
    const where = whereCondition.whereQuery ? `WHERE` : ``;

    // Total count
    const [countResult]: any = await seoDb.query(
        `SELECT COUNT(id) as total FROM credits_balance ${where} ${whereCondition.whereQuery}`,
        whereCondition.queryParams
    );
    const total = countResult[0]?.total ?? 0;

    // Paginated data
    const [rows]: any = await seoDb.query(
        `SELECT * FROM credits_balance ${where} ${whereCondition.whereQuery} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...whereCondition.queryParams, limit, offset]
    );

    // Fetch all users from CRM (id + name)
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => userMap.set(u.id, u.name));

    // Map user IDs to names
    const data = rows.map((row: any) => {
        const amountValueAsNumber = parseFloat(row.amount);

        return {
            ...row,
            amount: amountValueAsNumber.toLocaleString('en-US'),
            created_by: userMap.get(row.created_by) || "SYSTEM",
            updated_by: userMap.get(row.updated_by) || "SYSTEM",
            created_at: row.created_at,
            updated_at: row.updated_at,
            user_id: userMap.get(row.user_id) || "SYSTEM",
        }
    });

    return { data, total, page, limit };
};
