import { crmDb, seoDb } from "../../../core/db/db";
import { AutoScheduler } from "../../../core/utils/autoScheduler";
import { logger } from "../../../core/utils/logger";
import { activeCronJobs } from "../../../core/tasks";
import { getStartAndEndOfMonths } from "../../../core/utils/dateFormat";
import { eventBus, UserCreatedEventPayload } from "../../../core/utils/eventBus";
import { getDefaultSpendLimit, updateUserCreditRealTime } from "../repository/credits/creditFunctions";


function findNewAndExistUsers(arr1: string[], arr2: string[]): {new: string[], exist: string[]} {
  const set1 = new Set(arr1);
  const set2 = new Set(arr2);
  const uniqueInArr1 = arr1.filter(item => !set2.has(item));
  const uniqueInArr2 = arr2.filter(item => !set1.has(item));
  return { new: [...uniqueInArr1, ...uniqueInArr2], exist: arr2.filter(item => set1.has(item))};
};

export async function runCreateCreditsRecords(requestUserId?: string): Promise<void> {
  const connection = await seoDb.getConnection();
  await connection.beginTransaction();
  try {
    logger.info("=== START CREATING CREDITS RECORDS ===");

    const date = getStartAndEndOfMonths();

    logger.info(`Processing records between ${date.start} and ${date.end}`);

    // Select users
    const [userRows]: any = await crmDb.query(`
      SELECT id 
      FROM user 
      WHERE status != 'resigned' AND role IN ('exec_seo')
      ORDER BY id
      `
    ); 
    const userIds: string[] = [...new Set(userRows.map((user: { id: string }) => user.id))] as string[];

    if (userIds.length === 0) {
        logger.info("No active seo users found. Exiting.");
        return;
    }

    // Select current user in users_credits
    const [currentUserRows]: any = await connection.query(`
      SELECT user_id
      FROM users_credits 
      GROUP BY user_id
      ORDER BY user_id
      `
    );
    const existUserIds: string[] = [...new Set(currentUserRows.map((user: { user_id: string }) => user.user_id))] as string[];

    const users = findNewAndExistUsers(userIds, existUserIds);

    // Select default limit
    const [defaultLimitRows]: any = await connection.query(`
      SELECT id
      FROM default_limit 
      ORDER BY created_at DESC
      LIMIT 1
      `
    );

    // --- Perform the batched insertion ---
    try {
      
      // Insert an empty record if default record not exist
      if (defaultLimitRows.length < 1) {
        await connection.query(
          `
          INSERT INTO default_limit (spend_limit, created_at) 
          VALUES (?, ?)
          `,
          [0, date.start]
        );
      };

      // Update data to record
      // updateTeamCreditLimit(connection, 'created_at')

      const defaultLimit = await getDefaultSpendLimit(connection);
      
      if (users.new.length > 0){
        const insertData: any = users.new.map(userId => [userId, date.start, defaultLimit, 0, 0]);

        // Execute a single batch insert query
        // The `?` will be replaced by the driver with the batched rows structure: VALUES (..), (..), (...)
        await connection.query(
          `
          INSERT INTO users_credits (user_id, created_at, spend_limit, bonus, spent)
          VALUES ?
          `,
          [insertData] // Pass the 2D array
        );
      };

      const [teamDefaultLimitRows]: any = await connection.query(`
        SELECT user_id
        FROM credits_balance
        WHERE type = ? AND created_at = ? AND created_by = ? AND user_id IN (?)
        GROUP BY user_id
        ORDER BY user_id
        `, 
        ['spend_limit', date.start, "SYSTEM", userIds]
      );

      // Existing user IDs in DB
      const existingUserIds = new Set(
        teamDefaultLimitRows.map((row: any) => row.user_id)
      );

      // Find users that do NOT exist yet
      const missingUserIds = userIds.filter(
        (userId: string) => !existingUserIds.has(userId)
      );

      if (missingUserIds.length > 0) {

        const insertData: any = missingUserIds.map(userId => [userId, defaultLimit, 'spend_limit',  date.start, date.start, "SYSTEM", "SYSTEM"]);

        // Insert monthly spend limit for each user
        await connection.query(
          `
          INSERT INTO credits_balance (user_id, amount, type, created_at, updated_at, created_by, updated_by)
          VALUES ?
          `,
          [insertData] // Pass the 2D array
        );
      };

      let updated = null;
      if (users.exist.length > 0 || users.new.length > 0) {
        updated = await updateUserCreditRealTime(connection, 'created_at', requestUserId);
      };
      
      await connection.commit();
      logger.info(`Successfully updated ${updated.affectedRows || 0} records and inserted ${users.new.length} records.`);

    } catch (err: any) {
      await connection.rollback();
      logger.error("Transaction rolled back due to error.", err);
      throw err;
    } finally {
      connection.release();
    }

    logger.info("=== CREATING CREDITS RECORDS COMPLETED ===");

  } catch (error) {
    logger.error("Error in run create credits records:", error);
    throw error;
  }
};

// -----------------------------------------
// Monthly create user credits records task
// -----------------------------------------
export const monthlyCreditsTask = new AutoScheduler(
  async () => {
    logger.info("Starting monthly create user credits task...");

    try {
      // Run the complete case assignment cycle
      await runCreateCreditsRecords();
      logger.info("Monthly create user credits task completed successfully");
    } catch (error) {
      logger.error("Monthly create user credits task failed:", error);
      throw error;
    }
  },
  {
    cronTime: process.env.CREATE_USER_CREDIT_TASK_CRON || "0 1 1 * *",
    timeZone: "Asia/Phnom_Penh",
  },
  "Monthly Create User Credits Task"
);

// Store the job instance reference in the Map
activeCronJobs.set('monthly-credits-task', monthlyCreditsTask);

// THE ADAPTER FUNCTION: This is what you attach to the event bus
const seoListenerAdapter = (payload: UserCreatedEventPayload) => {

    // The adapter takes the 'UserCreatedEventPayload' object
    // and calls your original function using only the 'userId' string property it expects.
    runCreateCreditsRecords(payload.userId);
};

// Attach the adapter function to the event bus
eventBus.on('userCreated', seoListenerAdapter);
