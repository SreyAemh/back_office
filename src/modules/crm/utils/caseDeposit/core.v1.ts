import { RowDataPacket } from "mysql2";
import { crmDb } from "../../../../core/db/db";
import { AutoScheduler } from "../../../../core/utils/autoScheduler";
import { httpLogger, logger } from "../../../../core/utils/logger";
import { User } from "../../../../modules/user/dtos/types/user.type";
import { Role } from "../../../../core/constants/role";
import { AppError } from "../../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../../core/http/httpStatus";
import { activeCronJobs } from "../../../../core/tasks";

// Queries
const ActiveTSLPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_telesale%' AND status = 'active'`;
const ActiveCRMPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_crm%' AND status = 'active'`;
const AllTSLPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_telesale%' AND status NOT IN ('resigned')`;
const AllCRMPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_crm%' AND status NOT IN ('resigned')`;
const OpenCasesQuery = `SELECT * FROM deposit_cases WHERE status = 'open'`;

// Helper functions
const executeQuery = async (
  query: string,
  params: any[] = []
): Promise<RowDataPacket[]> => {
  const [result] = await crmDb.execute<RowDataPacket[]>(query, params);
  return Array.isArray(result) ? result : [];
};

// Connection
const getConnection = async () => {
  const connection = await crmDb.getConnection();
  const executeWithConnection = async (query: string, params: any[] = []) => {
    const [result] = await connection.execute<RowDataPacket[]>(query, params);
    return Array.isArray(result) ? result : [];
  };

  return {
    connection,
    execute: executeWithConnection,
    release: () => connection.release(),
    beginTransaction: () => connection.beginTransaction(),
    commit: () => connection.commit(),
    rollback: () => connection.rollback(),
  };
};

// Batch processing utility
const processInBatches = async <T>(
  items: Array<T | undefined | null>,
  batchSize: number,
  processor: (item: T) => Promise<void>
): Promise<void> => {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const promises: Promise<void>[] = [];

    for (let j = 0; j < batch.length; j++) {
      const item = batch[j];
      if (item !== undefined && item !== null) {
        promises.push(
          processor(item).catch((error) => {
            logger.error(`Error processing item at index ${i + j}:`, error);
          })
        );
      }
    }

    if (promises.length > 0) {
      await Promise.all(promises);
    }
  }
};

// Add retry wrapper at the top of your file
const MAX_RETRIES = 3;

async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = MAX_RETRIES,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;

      // Only retry on lock timeout errors
      if (error.code === "ER_LOCK_WAIT_TIMEOUT" || error.errno === 1205) {
        httpLogger.error(`Lock timeout attempt ${attempt}/${maxRetries}, retrying in ${delay}ms...`);
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, delay * attempt));
        }
      } else {
        // For other errors, don't retry
        throw error;
      }
    }
  }

  throw lastError!;
}

// Smart assignment helper with CRM-to-CRM transfer logic
async function smartAssign(
  caseId: number,
  depositCount: number,
  activeTSLPool: User[],
  activeCRMPool: User[]
): Promise<void> {
  try {
    // Get current case lifecycle from database
    const caseDataRows = await executeQuery(
      "SELECT life_cycle FROM deposit_cases WHERE id = ?",
      [caseId]
    );

    const currentLifecycle = caseDataRows[0]?.life_cycle || "";
    const isCurrentlyCRM = currentLifecycle === "CRM";

    if (isCurrentlyCRM) {
      if (activeCRMPool.length > 0) {
        await assignCase(caseId, [], activeCRMPool);
      } else {
        throw new AppError(
          `Case ${caseId} is CRM-handled but no CRM users available`, 
          HttpStatus.NOT_FOUND
        );
      }
    } else if (depositCount < 4) {
      // Low deposit: Try TSL first
      if (activeTSLPool.length > 0) {
        await assignCase(caseId, activeTSLPool, []);
      } else if (activeCRMPool.length > 0) {
        // Fallback to CRM if no TSL available
        await assignCase(caseId, [], activeCRMPool);
      }
    } else {
      // High deposit: Try CRM first
      if (activeCRMPool.length > 0) {
        await assignCase(caseId, [], activeCRMPool);
      } else if (activeTSLPool.length > 0) {
        // Fallback to TSL if no CRM available
        await assignCase(caseId, activeTSLPool, []);
      }
    }
  } catch (error) {
    // logger.error(`❌ Failed to assign case ${caseId}:`, error);
    // throw error;
  }
}

// User pools caching
let userPoolsCache: {
  activeTSLPool: User[];
  activeCRMPool: User[];
  totalTSLPool: User[];
  totalCRMPool: User[];
  timestamp: number;
} | null = null;

const CACHE_TTL = 60000; // 1 minute

// Step 0: Retrieve user pools
export async function getUserPools(): Promise<{
  activeTSLPool: User[];
  activeCRMPool: User[];
  totalTSLPool: User[];
  totalCRMPool: User[];
}> {
  // Return cached result if available and not expired
  if (userPoolsCache && Date.now() - userPoolsCache.timestamp < CACHE_TTL) {
    return userPoolsCache;
  }

  // Execute queries in parallel
  const [activeTSL, activeCRM, totalTSL, totalCRM] = await Promise.all([
    executeQuery(ActiveTSLPoolQuery),
    executeQuery(ActiveCRMPoolQuery),
    executeQuery(AllTSLPoolQuery),
    executeQuery(AllCRMPoolQuery),
  ]);

  const result = {
    activeTSLPool: activeTSL as User[],
    activeCRMPool: activeCRM as User[],
    totalTSLPool: totalTSL as User[],
    totalCRMPool: totalCRM as User[],
  };

  // Cache the result
  userPoolsCache = {
    ...result,
    timestamp: Date.now(),
  };

  return result;
}

// Assigning logic function with auto CRM assignment when no Telesales
interface AssignmentResult {
  assignedUserId: string;
  assignedUserRole: Role;
  lifecycle: string;
}

// NEW FUNCTION: Get user with lightest workload WITH WEIGHTS
async function getUserWithLightestWorkload(
  users: User[],
  conn: any,
  tlsWeight: number = 1,
  crmWeight: number = 100
): Promise<User> {
  if (users.length === 0) {
    throw new AppError("No users provided for workload selection", HttpStatus.NOT_FOUND);
  }

  // Filter valid users with proper type checking
  const validUsers = users.filter(
    (user): user is User =>
      user !== undefined &&
      user !== null &&
      typeof user.id === "string" &&
      user.id.trim() !== "" &&
      user.role !== undefined &&
      user.role !== null &&
      typeof user.role === "string" &&
      user.role.trim() !== ""
  );

  if (validUsers.length === 0) {
    throw new AppError("No valid users available", HttpStatus.NOT_FOUND);
  }

  const userIds = validUsers.map((user) => user.id);

  // Get workload from current assignments
  const workloadRows = await conn.execute(
    `
      SELECT current_user_id as user_id, COUNT(*) as case_count 
      FROM deposit_cases 
      WHERE status = 'open' 
      AND current_user_id IS NOT NULL
      AND current_user_id IN (${userIds.map(() => "?").join(",")})
      GROUP BY current_user_id
    `,
    userIds
  );

  const workloadMap = new Map<string, number>();
  if (Array.isArray(workloadRows)) {
    for (const row of workloadRows as any[]) {
      if (row.user_id && row.case_count !== undefined) {
        workloadMap.set(String(row.user_id), Number(row.case_count));
      }
    }
  }

  // Add users with zero workload to the map
  validUsers.forEach((user) => {
    if (!workloadMap.has(user.id)) {
      workloadMap.set(user.id, 0);
    }
  });

  // Calculate weighted scores for each user WITH PROPER NULL CHECKING
  const userScores = validUsers.map((user) => {
    const workload = workloadMap.get(user.id) || 0;
    const userRole = user.role || ""; // ✅ Safe null check
    const weight = userRole.includes("exec_telesale") ? tlsWeight : crmWeight;
    const weightedScore = workload * weight;

    return {
      user,
      workload,
      weight,
      weightedScore,
    };
  });

  // Shuffle users first to randomize, then sort by weighted score
  const shuffledScores = [...userScores].sort(() => Math.random() - 0.5);

  // Sort by weighted score (lowest score first = lightest effective workload)
  const sortedScores = shuffledScores.sort(
    (a, b) => a.weightedScore - b.weightedScore
  );

  // Type guard to ensure we return a valid User
  if (!sortedScores[0] || !sortedScores[0].user) {
    throw new AppError("No valid user found after sorting", HttpStatus.NOT_FOUND);
  }

  const selectedUser = sortedScores[0].user;

  return selectedUser;
}

export async function assignCase(
  caseId: number,
  tslPool: User[],
  crmPool: User[],
  tlsWeight: number = 1,
  crmWeight: number = 100
): Promise<AssignmentResult> {
  const conn = await getConnection();

  try {
    await conn.beginTransaction();

    // Get current case data to check if it's currently handled by CRM
    const caseDataRows = await conn.execute(
      "SELECT deposit_count, current_user_id, life_cycle FROM deposit_cases WHERE id = ?",
      [caseId]
    );

    const caseData =
      Array.isArray(caseDataRows) && caseDataRows.length > 0
        ? caseDataRows[0]
        : null;
    const depositCount = caseData?.deposit_count || 0;
    const currentUserId = caseData?.current_user_id || null;
    const currentLifecycle = caseData?.life_cycle || "";

    // 🎯 CRITICAL: If case is currently handled by CRM, ONLY transfer to CRM
    const isCurrentlyCRM =
      currentLifecycle === "CRM" ||
      (currentUserId &&
        crmPool.some((user) => user && user.id === currentUserId));

    if (isCurrentlyCRM) {
      tslPool = [];
      if (crmPool.length === 0) {
        throw new AppError(
          `Case ${caseId} is CRM-handled but no CRM users available for transfer. CRM pool size: ${crmPool.length}`, 
          HttpStatus.NOT_FOUND
        );
      }
    }

    // Emergency mode: No Telesales available
    let finalTslPool = tslPool;
    let finalCrmPool = crmPool;

    if (tslPool.length === 0 && crmPool.length > 0) {
      finalTslPool = [];
      finalCrmPool = crmPool;
      // In emergency mode, use equal weights since we're forcing CRM assignment
      tlsWeight = 1;
      crmWeight = 1;
    } else if (tslPool.length === 0 && crmPool.length === 0) {
      throw new AppError(
        `No available users for assignment. TSL pool: ${tslPool.length}, CRM pool: ${crmPool.length}`, 
        HttpStatus.NOT_FOUND
      );
    }

    let targetPool: User[] = [];
    let poolType = "";

    if (isCurrentlyCRM) {
      // 🎯 CRM-to-CRM transfer: Only use CRM pool
      targetPool = finalCrmPool;
      poolType = "CRM (CRM-to-CRM transfer)";

    } else if (depositCount < 4) {
      // Prefer TSL for low deposit counts
      targetPool = finalTslPool.length > 0 ? finalTslPool : finalCrmPool;
      poolType = finalTslPool.length > 0 ? "TSL" : "CRM (fallback)";
    } else {
      // Prefer CRM for high deposit counts
      targetPool = finalCrmPool.length > 0 ? finalCrmPool : finalTslPool;
      poolType = finalCrmPool.length > 0 ? "CRM" : "TSL (fallback)";
    }

    // Filter out current user from target pool (if case is being reassigned) with null checking
    let filteredTargetPool = targetPool;
    if (currentUserId) {
      filteredTargetPool = targetPool.filter(
        (user) => user && user.id !== currentUserId
      );

      // 🆕 Edge case: If filtering removes all users, restore the original pool to allow reassignment to the same user
      if (filteredTargetPool.length === 0) {
        filteredTargetPool = targetPool;
      }
    }

    // Validate that users in target pool have required properties
    const validTargetPool = targetPool.filter(
      (user) =>
        user &&
        typeof user.id === "string" &&
        user.id.trim() !== "" &&
        user.role &&
        typeof user.role === "string" &&
        user.role.trim() !== ""
    );

    if (validTargetPool.length === 0) {
      throw new AppError(
        `No valid users in target pool after validation. Original pool: ${targetPool.length} users`, 
        HttpStatus.NOT_FOUND
      );
    }

    // Use the workload-based selection WITH WEIGHTS
    const selectedUser = await getUserWithLightestWorkload(
      validTargetPool,
      conn,
      tlsWeight,
      crmWeight
    );

    // Type guard to ensure selectedUser has required properties
    if (!selectedUser.id || !selectedUser.role) {
      throw new AppError(
        "Selected user is invalid or missing required properties", 
        HttpStatus.BAD_REQUEST
      );
    }

    // Determine lifecycle based on assigned user's role WITH NULL CHECKING
    const userRole = selectedUser.role || "";
    const assignedLifecycle = userRole.includes("exec_telesale")
      ? "TLS"
      : "CRM";

    // Execute updates SEQUENTIALLY

    // 1. First, unassign any existing assignments for this case
    await conn.execute(
      `UPDATE deposit_case_assignments 
       SET unassigned_at = NOW() 
       WHERE case_id = ? AND unassigned_at IS NULL`,
      [caseId]
    );

    // 2. Then, create new assignment
    await conn.execute(
      `INSERT INTO deposit_case_assignments (case_id, user_id, assigned_at) 
       VALUES (?, ?, NOW())`,
      [caseId, selectedUser.id]
    );

    // 3. Finally, update the case record
    await conn.execute(
      `UPDATE deposit_cases 
       SET current_user_id = ?, life_cycle = ?, updated_at = NOW() 
       WHERE id = ?`,
      [selectedUser.id, assignedLifecycle, caseId]
    );

    await conn.commit();

    return {
      assignedUserId: selectedUser.id,
      assignedUserRole: selectedUser.role,
      lifecycle: assignedLifecycle,
    };
  } catch (error) {
    await conn.rollback();
    // logger.error(`❌ Error assigning case ${caseId}:`, error);
    throw error;
  } finally {
    conn.release();
  }
}

// STEP 1: Check Frozen cases to unfreeze
export async function checkFrozenCasesToUnfreeze(): Promise<void> {
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    // Get frozen cases ready to unfreeze
    const [frozenCases] = await connection.execute<RowDataPacket[]>(
      `
        SELECT id, deposit_count, number_of_switch 
        FROM deposit_cases 
        WHERE status = 'frozen' 
        AND frozen_at < DATE_SUB(NOW(), INTERVAL 60 DAY)
      `
    );

    const { activeTSLPool, activeCRMPool } = await getUserPools();

    for (let i = 0; i < frozenCases.length; i++) {
      const caseData = frozenCases[i] as {
        id: number;
        deposit_count: number;
        number_of_switch: number;
      };

      try {
        const targetPool =
          caseData.deposit_count >= 4 ? activeCRMPool : activeTSLPool;

        // Update case status
        await connection.execute(
          `
            UPDATE deposit_cases 
            SET status = 'open',
                priority = CASE WHEN deposit_count >= 1 THEN 3 ELSE 2 END, 
                updated_at = NOW(),
                number_of_switch = 0,
                current_user_id = NULL
            WHERE id = ?
          `,
          [caseData.id]
        );

        // DON'T call assignCase here - it will cause nested transactions

        // Add delay
        if (i < frozenCases.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      } catch (error) {
        logger.error(`Failed to process frozen case ${caseData.id}:`, error);
        throw error;
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// STEP 2: Check cases that need to be frozen
export async function checkCasesToFreeze(): Promise<void> {
  const conn = await getConnection();

  try {
    await conn.beginTransaction();

    const [result] = await conn.connection.execute(
      `
        UPDATE deposit_cases 
        SET status = 'frozen', 
          frozen_count = frozen_count + 1,
          frozen_at = NOW(),
          priority = CASE WHEN deposit_count >= 1 THEN 3 ELSE 1 END,
          updated_at = NOW()
        WHERE status = 'open' 
        AND number_of_switch > 3
      `
    );

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// STEP 3: Retrieve all open cases
export async function getAllOpenCases(): Promise<any[]> {
  const rows = await executeQuery(OpenCasesQuery);
  return rows;
}

// STEP 4: Upgrade TLS cases with >3 deposits to CRM
export async function upgradeTLSWithManyDeposits(
  openCases: any[],
  activeCRMPool: User[]
): Promise<void> {
  // Filter cases that should be upgraded to CRM
  const casesToUpgrade = openCases.filter(
    (caseData) =>
      caseData.deposit_count > 3 &&
      caseData.current_user_id &&
      caseData.life_cycle === "TLS" && // Only upgrade TLS cases
      activeCRMPool.length > 0 // Only if CRM pool has users
  );

  for (let i = 0; i < casesToUpgrade.length; i++) {
      const caseData = casesToUpgrade[i];
      try {
        // 🆕 Pass full CRM pool to assignCase, let it handle filtering
        await assignCase(caseData.id, [], activeCRMPool);
      } catch (error) {
        logger.error(`Failed to upgrade case ${caseData.id}:`, error);
      }
    }
}

// STEP 5: Switch overdue TLS cases to CRM
export async function switchOverdueTLSCases(
  openCases: any[],
  totalTSLPool: User[],
  activeCRMPool: User[]
): Promise<void> {
  const overdueTLSCases = openCases.filter(
    (caseData) =>
      caseData.due_switch_at &&
      new Date(caseData.due_switch_at) < new Date() &&
      caseData.current_user_id &&
      totalTSLPool.some((user) => user.id === caseData.current_user_id)
  );

  for (let i = 0; i < overdueTLSCases.length; i++) {
    const caseData = overdueTLSCases[i];
    try {
      await assignCase(caseData.id, [], activeCRMPool);
    } catch (error) {
      logger.error(`Failed to switch TLS case ${caseData.id}:`, error);
      throw error;
    }
  }
}

// STEP 6: Reassign overdue CRM cases to other CRM users
export async function reassignOverdueCRMCases(
  openCases: any[],
  totalCRMPool: User[]
): Promise<void> {
  const overdueCRMCases = openCases.filter(
    (caseData) =>
      caseData.due_switch_at &&
      new Date(caseData.due_switch_at) < new Date() &&
      caseData.current_user_id &&
      totalCRMPool.some((user) => user.id === caseData.current_user_id)
  );

  for (let i = 0; i < overdueCRMCases.length; i++) {
    const caseData = overdueCRMCases[i];
    try {
      // 🆕 Pass full CRM pool to assignCase
      await assignCase(caseData.id, [], totalCRMPool);
    } catch (error) {
      logger.error(`Failed to reassign CRM case ${caseData.id}:`, error);
      // throw error;
    }
  }
}

// Handle cases that need initial assignment (no current user)
export async function assignUnassignedCases(
  openCases: any[],
  activeTSLPool: User[],
  activeCRMPool: User[]
): Promise<void> {
  const unassignedCases = openCases.filter(
    (caseData) => !caseData.current_user_id || caseData.current_user_id === ""
  );

  for (let i = 0; i < unassignedCases.length; i++) {
    const caseData = unassignedCases[i];
    try {
      const depositCount = caseData.deposit_count || 0;

      // Use smartAssign - it automatically handles emergency mode and fallbacks
      await smartAssign(
        caseData.id,
        depositCount,
        activeTSLPool,
        activeCRMPool
      );

    } catch (error) {
      logger.error(`Failed to assign unassigned case ${caseData.id}:`, error);
      // throw error;
    }
  }
}

// Transfer cases based on deposit count thresholds
export async function transferCasesByDepositCount(
  openCases: any[],
  activeTSLPool: User[],
  activeCRMPool: User[]
): Promise<void> {
  // Find cases due for transfer
  const casesToTransfer = openCases.filter(
    (caseData) =>
      caseData.current_user_id &&
      caseData.due_switch_at &&
      new Date(caseData.due_switch_at) <= new Date()
  );

  if (casesToTransfer.length === 0) return;

  const conn = await getConnection();

  try {
    await conn.beginTransaction();

    for (const caseData of casesToTransfer) {
      try {

        let targetTslPool = activeTSLPool.filter(
          (user) => user.id !== caseData.current_user_id
        );
        let targetCrmPool = activeCRMPool.filter(
          (user) => user.id !== caseData.current_user_id
        );

        // Edge case: if both pools are empty, allow transfer to the same user
        if (targetTslPool.length === 0 && targetCrmPool.length === 0) {
          targetTslPool = activeTSLPool;
          targetCrmPool = activeCRMPool;
        }

        // Emergency mode: no Telesales available
        if (activeTSLPool.length === 0 && activeCRMPool.length > 0) {
          await smartAssign(
            caseData.id,
            caseData.deposit_count || 0,
            [],
            targetCrmPool
          );
        } else {
          // Normal mode: Telesales available
          await smartAssign(
            caseData.id,
            caseData.deposit_count || 0,
            targetTslPool,
            targetCrmPool
          );
        }

        // Update metadata
        await conn.execute(
          `
            UPDATE deposit_cases
            SET number_of_switch = number_of_switch + 1
            WHERE id = ?
          `,
          [caseData.id]
        );
      } catch (error) {
        logger.error(`Failed to transfer case ${caseData.id}:`, error);
        // throw error;
      }
    }

    await conn.commit();
    logger.info(`✅ Completed transfer of ${casesToTransfer.length} cases`);
  } catch (error) {
    await conn.rollback();
    logger.error("Transaction failed in transferCasesByDepositCount:", error);
    throw error;
  } finally {
    conn.release();
  }
}

/**
 * Mark alias as inactive if any deposit case has frozen_count > 3
 */
export const inactiveAlias = async (): Promise<void> => {
  const conn = await getConnection();

  try {
    await conn.beginTransaction();

    // Find alias_ids with deposit_cases frozen more than 3 times
    const rows = await conn.execute(
      `
        SELECT DISTINCT alias_id
        FROM deposit_cases
        WHERE frozen_count > 3 AND status != 'closed'
      `
    );

    if (rows.length === 0) {
      await conn.commit();
      return;
    }

    const aliasIds: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i] as { alias_id?: string };
      if (row.alias_id) {
        aliasIds.push(row.alias_id);
      }
    }

    if (aliasIds.length === 0) {
      await conn.commit();
      return;
    }

    // Update alias table to mark them inactive
    const [updateResult]: any = await conn.connection.query(
      `
        UPDATE alias
        SET alias_status = 'inactive', 
          updated_at = NOW()
        WHERE alias_id IN (?)
      `,
      [aliasIds]
    );

    // Close all deposit cases for these aliases
    const [closeResult]: any = await conn.connection.query(
      `
        UPDATE deposit_cases
        SET status = 'closed',
          updated_at = NOW()
        WHERE alias_id IN (?) AND status != 'closed'
      `,
      [aliasIds]
    );

    await conn.commit();

  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

export async function transferCasesFromResignUsers(): Promise<void> {
  const conn = await getConnection();

  try {
    await conn.beginTransaction();

    const resignUserCases = await conn.execute(
      `
        SELECT dc.id as case_id, dc.deposit_count, u.name as old_user_name
        FROM deposit_cases dc
        JOIN user u ON dc.current_user_id = u.id
        WHERE dc.status = 'open' 
        AND u.status IN ('resigned')
      `
    );

    if (resignUserCases.length === 0) {
      await conn.commit();
      return;
    }

    const { activeTSLPool, activeCRMPool } = await getUserPools();

    // Process in batches of 500 to handle large volumes
    const batchSize = 500;

    for (let i = 0; i < resignUserCases.length; i += batchSize) {
      const batch = resignUserCases.slice(i, i + batchSize);

      // Process each batch
      for (const caseData of batch) {
        if (!caseData.case_id) {
          logger.error("Invalid case data: missing case_id");
          continue;
        }

        try {
          if (activeTSLPool.length === 0 && activeCRMPool.length > 0) {
            await assignCase(caseData.case_id, [], activeCRMPool);
          } else {
            const depositCount = caseData.deposit_count || 0;
            await smartAssign(
              caseData.case_id,
              depositCount,
              activeTSLPool,
              activeCRMPool
            );
          }
        } catch (error) {
          logger.error(`Failed to transfer case ${caseData.case_id}:`, error);
          // throw error;
        }
      }
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// Main orchestration function following the exact flow
export async function runCaseAssignmentCycle(): Promise<void> {
  try {
    logger.info("=== STARTING CASE ASSIGNMENT CYCLE ===");

    // STEP 0: Retrieve all user pools
    const { activeTSLPool, activeCRMPool, totalTSLPool, totalCRMPool } =
      await getUserPools();

    // STEP 1: Check Frozen cases to unfreeze
    await checkFrozenCasesToUnfreeze();

    // STEP 2: Check cases that needs to frozen
    await checkCasesToFreeze();

    // STEP 3: Retrieve all open cases
    const openCases = await getAllOpenCases();

    // NEW STEP: Transfer cases from resigned users
    await transferCasesFromResignUsers();

    // Assign unassigned cases first
    await assignUnassignedCases(openCases, activeTSLPool, activeCRMPool);

    // Refresh open cases after potential assignments
    const updatedOpenCases = await getAllOpenCases();

    // STEP 4: Upgrade TLS cases with >3 deposits to CRM
    await upgradeTLSWithManyDeposits(updatedOpenCases, activeCRMPool);

    // STEP 5: Switch overdue TLS cases to CRM
    await switchOverdueTLSCases(updatedOpenCases, totalTSLPool, activeCRMPool);

    // STEP 6: Reassign overdue CRM cases to other CRM users
    await reassignOverdueCRMCases(updatedOpenCases, totalCRMPool);

    // Transfer cases based on deposit count thresholds
    await transferCasesByDepositCount(
      updatedOpenCases,
      activeTSLPool,
      activeCRMPool
    );

    // Inactive alias if frozen_count > 3
    await inactiveAlias();

    logger.info("=== CASE ASSIGNMENT CYCLE COMPLETED ===");
  } catch (error) {
    logger.error("Error in case assignment cycle:", error);
    // throw error;
  }
}

// Additional helper functions
export async function getUserCaseCount(userId: string): Promise<number> {
  const rows = await executeQuery(
    `
      SELECT COUNT(case_assignment_id) as count 
      FROM deposit_case_assignments 
      WHERE user_id = ? AND unassigned_at IS NULL
    `,
    [userId]
  );

  if (rows.length === 0 || !rows[0]) {
    return 0;
  }

  const count = (rows[0] as any).count;
  return typeof count === "number" ? count : 0;
}

export async function getCaseAssignmentHistory(caseId: number): Promise<any[]> {
  const rows = await executeQuery(
    `
      SELECT dca.*, u.name as user_name, u.role as user_role
      FROM deposit_case_assignments dca
      LEFT JOIN user u ON dca.user_id = u.id
      WHERE dca.case_id = ?
      ORDER BY dca.assigned_at DESC
    `,
    [caseId]
  );

  return rows;
}

// -------------------------------
// Daily rotation task with deposit-based escalation
// -------------------------------
export const dailyRotationTask = new AutoScheduler(
  async () => {
    logger.info("🚀 Starting daily rotation task...");

    try {
      // Run the complete case assignment cycle
      await runCaseAssignmentCycle();
      logger.info("✅ Daily rotation task completed successfully");

      // Get and log statistics after rotation
      const stats = await getRotationStats();
      logger.info("📊 Post-rotation statistics:", stats);
    } catch (error) {
      logger.error("❌ Daily rotation task failed:", error);
      throw error;
    }
  },
  {
    cronTime: process.env.ROTATION_TASK_CRON || "0 7 * * *",
    timeZone: "Asia/Phnom_Penh",
  },
  "Daily Rotation Task"
);

// Store the job instance reference in the Map
activeCronJobs.set('daily-rotation-task', dailyRotationTask);

// Additional function to manually trigger rotation (for testing/admin)
export async function manualRotationTrigger(): Promise<void> {
  logger.info("🔄 Manually triggering rotation task...");
  await runCaseAssignmentCycle();
}

// Function to get rotation statistics (useful for monitoring)
export async function getRotationStats(): Promise<{
  totalOpenCases: number;
  activeTSLUsers: number;
  activeCRMUsers: number;
  frozenCases: number;
  overdueCases: number;
  lastUpdated: Date;
}> {
  try {
    // Execute all queries in parallel for better performance
    const [
      openCasesResult,
      frozenCasesResult,
      overdueCasesResult,
      activeTSLResult,
      activeCRMResult,
    ] = await Promise.all([
      executeQuery(
        "SELECT COUNT(*) as count FROM deposit_cases WHERE status = 'open'"
      ),
      executeQuery(
        "SELECT COUNT(*) as count FROM deposit_cases WHERE status = 'frozen'"
      ),
      executeQuery(
        "SELECT COUNT(*) as count FROM deposit_cases WHERE status = 'open' AND due_switch_at < NOW()"
      ),
      executeQuery(
        "SELECT COUNT(*) as count FROM user WHERE role LIKE '%exec_telesale%' AND status = 'active'"
      ),
      executeQuery(
        "SELECT COUNT(*) as count FROM user WHERE role LIKE '%exec_crm%' AND status = 'active'"
      ),
    ]);

    // Extract counts
    const totalOpenCases = Number(openCasesResult[0]?.count) || 0;
    const frozenCases = Number(frozenCasesResult[0]?.count) || 0;
    const overdueCases = Number(overdueCasesResult[0]?.count) || 0;
    const activeTSLUsers = Number(activeTSLResult[0]?.count) || 0;
    const activeCRMUsers = Number(activeCRMResult[0]?.count) || 0;

    return {
      totalOpenCases,
      activeTSLUsers,
      activeCRMUsers,
      frozenCases,
      overdueCases,
      lastUpdated: new Date(),
    };
  } catch (error) {
    logger.error("Error getting rotation statistics:", error);

    // Return default values on error
    return {
      totalOpenCases: 0,
      activeTSLUsers: 0,
      activeCRMUsers: 0,
      frozenCases: 0,
      overdueCases: 0,
      lastUpdated: new Date(),
    };
  }
}
