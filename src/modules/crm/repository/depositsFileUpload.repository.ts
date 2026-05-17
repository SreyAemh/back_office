import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { Deposits } from "../dtos/types/depositsFileUpload.type";

/**
 * Save deposits in a single transaction.
 * @param deposits deposits data
 * @returns Inserted deposits ID
 */
export const saveAll = async (
    deposits: Deposits
): Promise<number> => {
  const conn = await crmDb.getConnection();
  await conn.beginTransaction();

  try {

    let aliasId: number = 0;
    let username = null;

    // Try to check if value username is phone number because sometime sheet delete 0 in the first index
    if (!isNaN(Number(deposits.alias_id)) && String(deposits.alias_id).length === 9) {
      username = "0" + String(deposits.alias_id);
    };

    if (deposits.alias_id) {

      // Find exist alias
      const [aliasRow]: any = await conn.query(
        `
        SELECT * FROM alias 
        WHERE alias IN (?, ?)
        ORDER BY 
          CASE 
            WHEN alias = ? THEN 1
            WHEN alias = ? THEN 2
            ELSE 3
          END
        LIMIT 1
        `,
        [deposits.alias_id, username, deposits.alias_id, username]
      );

      aliasId = aliasRow[0]?.alias_id ?? 0;
    }; 
    
    if (!aliasId) {
      throw new AppError(`Username ${deposits.alias_id} not found`, HttpStatus.NOT_FOUND);
    };

    let userId: number | null = null;

    if (deposits.user_id) {

      // Find exist user
      const [userRow]: any = await conn.query(
        `SELECT id FROM user WHERE name = ? LIMIT 1`,
        [deposits.user_id]
      );

      userId = userRow[0]?.id ?? null;
    };

    let depositCaseId: number | null = null;
    let last_deposit = null;

    if (aliasId) {
      
      // Find exist deposit case
      const [depositCaseRow]: any = await conn.query(
        `
        SELECT * FROM deposit_cases WHERE alias_id = ?       
        ORDER BY
            CASE status
                WHEN 'open' THEN 1
                WHEN 'frozen' THEN 2
                WHEN 'closed' THEN 3
            END
        LIMIT 1
        `,
          [aliasId]
      );

      depositCaseId = depositCaseRow[0]?.id ?? null;
      last_deposit = depositCaseRow[0]?.last_deposit_at ?? null;
    };

    let depositId: number = 0;

    const [depositsRow]: any = await conn.query(
      "SELECT deposit_id FROM deposits WHERE transaction_code = ? LIMIT 1",
      [deposits.transaction_code]
    );

    if (!depositsRow.length) {

      // Insert into deposits
      const [depositsResult]: any = await conn.query(
        `INSERT INTO deposits (
            alias_id, 
            user_id, 
            deposit_case_id, 
            amount, 
            currency, 
            transaction_code, 
            status, 
            deposited_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            aliasId,
            userId,
            depositCaseId,
            deposits.amount,
            deposits.currency,
            deposits.transaction_code,
            deposits.status,
            deposits.deposited_at
          ]
      );
      depositId = depositsResult.insertId; // New inserted deposits id

      if (depositCaseId) {
        if (deposits.deposited_at > last_deposit) {
          last_deposit = deposits.deposited_at
        };
      };
    };

    if (depositCaseId && depositId) {

      // Find exist deposit_case_deposits_log
      const [depositCaseDepositsLogRow]: any = await conn.query(
        `
        SELECT * FROM deposit_case_deposits_log 
        WHERE deposit_case_id = ? AND deposit_id = ?
        limit 1
        `,
          [depositCaseId, depositId]
      );

      // If not exists → create new
      if (!depositCaseDepositsLogRow.length) {

        // Insert into deposit_case_deposits_log
        await conn.query(
          `INSERT INTO deposit_case_deposits_log (
              deposit_case_id, 
              deposit_id
            )
            VALUES (?, ?)`,
            [
              depositCaseId,
              depositId
            ]
        ); 
      };
    };
      
    await conn.commit();
    return depositId;

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};