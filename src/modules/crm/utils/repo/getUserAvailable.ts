import { RowDataPacket } from "mysql2";
import { crmDb } from "../../../../core/db/db";
import { User } from "../../../../modules/user/dtos/types/user.type";
import { AppError } from "../../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../../core/http/httpStatus";

/**  
  This function use for get user to assign.
  This function logic is the same as assignCase function for assign Case.
**/

// Assigning logic function with auto CRM assignment when no Telesales
export async function getUserAvailable(
  tslPool: User[],
  crmPool: User[],
  tlsWeight: number = 1,
  crmWeight: number = 100
): Promise<User> {
  const connection = await crmDb.getConnection();
  
  try {
    await connection.beginTransaction();

    // NEW CONDITION: If no Telesales users available, auto assign to CRM
    let finalTslPool = tslPool;
    let finalCrmPool = crmPool;
    
    if (tslPool.length === 0 && crmPool.length > 0) {

      // Use only CRM pool with equal weight for fair distribution
      finalTslPool = [];
      finalCrmPool = crmPool;
      tlsWeight = 1; // Reset weights for equal distribution among CRM
      crmWeight = 1;
    } else if (tslPool.length === 0 && crmPool.length === 0) {
      throw new AppError("No available users for assignment (both TLS and CRM pools are empty)", HttpStatus.BAD_REQUEST);
    }

    // Get current case assignment count for each user
    const userWorkloadQuery = 
    `
      SELECT user_id, COUNT(*) as case_count 
      FROM deposit_case_assignments 
      WHERE unassigned_at IS NULL 
      AND user_id IN (?)
      GROUP BY user_id
    `;

    const eligibleUsers = [...finalTslPool, ...finalCrmPool];
    const userIds = eligibleUsers.map(user => user.id);
    
    const [workloadRows] = await connection.execute<RowDataPacket[]>(
      userWorkloadQuery, 
      [userIds.length > 0 ? userIds : ['']]
    );

    const workloadMap = new Map<string, number>();
    (workloadRows as RowDataPacket[]).forEach((row: any) => {
      if (row.user_id && row.case_count !== undefined) {
        workloadMap.set(row.user_id, Number(row.case_count));
      }
    });

    // Calculate weighted workload
    const weightedWorkload: { user: User; score: number }[] = [];
    
    for (const user of eligibleUsers) {
      const caseCount = workloadMap.get(user.id) || 0;
      const weight = user.role === 'exec_telesale' ? tlsWeight : crmWeight;
      const score = caseCount * weight;
      
      weightedWorkload.push({ user, score });
    }

    if (!weightedWorkload.length) {
      throw new AppError("No available users for assignment", HttpStatus.NOT_FOUND);
    }

    // Sort by lowest workload (ascending order)
    weightedWorkload.sort((a, b) => a.score - b.score);

    const selectedUser = weightedWorkload[0]?.user;

    if(!selectedUser){
        throw new AppError("No user available for assignment", HttpStatus.NOT_FOUND)
    }

    await connection.commit();

    return selectedUser;
    
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
