import { RowDataPacket } from "mysql2";
import { crmDb } from "../../../../core/db/db";
import { User } from "../../../../modules/user/dtos/types/user.type";

// Queries
export const ActiveTSLPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_telesale%' AND status = 'active'`;
export const ActiveCRMPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_crm%' AND status = 'active'`;
export const AllTSLPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_telesale%' AND status NOT IN ('resigned')`;
export const AllCRMPoolQuery = `SELECT * FROM user WHERE role LIKE '%exec_crm%' AND status NOT IN ('resigned')`;
export const OpenCasesQuery = `SELECT * FROM deposit_cases WHERE status = 'open'`;


// Step 0: Retrieve user pools
export async function getUserPools(): Promise<{
  activeTSLPool: User[];
  activeCRMPool: User[];
  totalTSLPool: User[];
  totalCRMPool: User[];
}> {
  const [activeTSL] = await crmDb.execute<RowDataPacket[]>(ActiveTSLPoolQuery);
  const [activeCRM] = await crmDb.execute<RowDataPacket[]>(ActiveCRMPoolQuery);
  const [totalTSL] = await crmDb.execute<RowDataPacket[]>(AllTSLPoolQuery);
  const [totalCRM] = await crmDb.execute<RowDataPacket[]>(AllCRMPoolQuery);

  return {
    activeTSLPool: Array.isArray(activeTSL) ? (activeTSL as User[]) : [],
    activeCRMPool: Array.isArray(activeCRM) ? (activeCRM as User[]) : [],
    totalTSLPool: Array.isArray(totalTSL) ? (totalTSL as User[]) : [],
    totalCRMPool: Array.isArray(totalCRM) ? (totalCRM as User[]) : [],
  };
}