import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getKeysByPredicate } from "../../../core/utils/helper";
import { CallLogsUpload } from "../dtos/validators/upload.schemas";

/**
  * Save deposits in a single transaction.
  * @param deposits deposits data
  * @returns Inserted deposits ID
*/
export const uploadCallLogs = async (
  callLogs: CallLogsUpload[],
  userId: string
) => {
  const failedMessage = "Upload call logs failed";
  const connection = await crmDb.getConnection();

  try {
    if (callLogs.length > 0) {
      await connection.beginTransaction();

      type ObjectOfArrays = {[K in keyof CallLogsUpload]: Array<CallLogsUpload[K]>};

      const transformedObject = callLogs.reduce((acc, currentItem) => {

        // Iterate over the keys of the current item
        (Object.keys(currentItem) as Array<keyof CallLogsUpload>).forEach(key => {

          // Ensure the accumulator has an array initialized for this key
          if (!acc[key]) (acc)[key] = [];

          // Push the current item's value into the corresponding array
          if (currentItem[key] !== undefined && currentItem[key] !== null) {
            (acc[key] as any[]).push(currentItem[key]); 
          };
        });

        return acc;
      }, {} as ObjectOfArrays);

      if (!transformedObject.alias_id?.length)
        throw new AppError(`${failedMessage}: Username is required`, HttpStatus.BAD_REQUEST, "Username is required");

      if (!transformedObject.user_id?.length)
        throw new AppError(`${failedMessage}: Handler is required`, HttpStatus.BAD_REQUEST, "Handler is required");

      const alias = [...new Set(transformedObject.alias_id)];
      const users = [...new Set(transformedObject.user_id)];

      const [usersRows]: any = await connection.query(
        `SELECT id, name FROM user WHERE name IN (?)`,
        [users]
      );

      const [uniqueAliasRows]: any = await connection.query(
        `SELECT alias FROM alias WHERE alias IN (?) GROUP BY alias`,
        [alias]
      );

      if (usersRows.length === 0 || usersRows.length != users.length)
          throw new AppError(`${failedMessage}: Invalid handlers`, HttpStatus.BAD_REQUEST, "Invalid handlers");

      if (uniqueAliasRows.length === 0 || uniqueAliasRows.length != alias.length)
          throw new AppError(`${failedMessage}: Invalid usernames`, HttpStatus.BAD_REQUEST, "Invalid usernames");

      const [aliasRows]: any = await connection.query(
          `
            SELECT a.alias_id, a.alias, cp.point_id, a.platform_id, p.platform_name
            FROM alias a
            JOIN contacts c ON c.contact_id = a.contact_id
            LEFT JOIN platforms p on a.platform_id = p.platform_id
            LEFT JOIN (
                SELECT
                    point_id,
                    contact_id,
                    ROW_NUMBER() OVER (
                        PARTITION BY contact_id
                        ORDER BY created_at DESC
                    ) AS rn
                FROM contact_points
                WHERE is_primary = 1 AND channel_code = 'PH'
            ) cp
                ON cp.contact_id = a.contact_id
              AND cp.rn = 1
            WHERE a.alias IN (?)
          `,
          [alias]
      );

      const aliasMap = new Map<number, { 
        alias_id: number, 
        alias: string, 
        platform_id: number, 
        platform_name: string,
        alias_point_id: number 
      } > ();
      aliasRows.forEach((a: any) => aliasMap.set(a.alias_id, { 
          alias_id: a.alias_id, 
          alias: a.alias,
          platform_id: a.platform_id,
          platform_name: a.platform_name,
          alias_point_id: a.point_id
      }));

      const usersMap = new Map<string, {id: string}>();
      usersRows.forEach((u: any) => usersMap.set(u.name, { 
          id: u.id
      }));

      const insertData: any = callLogs.map(callLog => {
        const matchedAliasIds = getKeysByPredicate(aliasMap, v => v.platform_name === callLog.platform_id && v.alias === callLog.alias_id);
        const aliasId = matchedAliasIds[0] || 0
        const alias = aliasMap.get(aliasId);

        if (!aliasId || !alias?.alias_id) 
          throw new AppError(`Alias ${callLog.alias_id} not exist in platform ${callLog.platform_id}`, HttpStatus.BAD_REQUEST, "Invalid Platform");

        if (!alias?.alias_point_id) 
          throw new AppError(`Alias ${callLog.alias_id} doesn't have any phone contact yet`, HttpStatus.BAD_REQUEST, "Contact point phone is required");
        
        return [
          alias.alias_id, 
          alias.alias_point_id,
          usersMap.get(callLog.user_id)?.id, 
          callLog.call_status, 
          callLog.call_note, 
          callLog.call_start_at, 
          callLog.call_end_at, 
          callLog.next_action_at, 
          callLog.next_action_by ? usersMap.get(callLog.next_action_by)?.id : null, 
          callLog.next_action_status, 
          userId
        ]
      });

      // Execute a single batch insert query
      // The `?` will be replaced by the driver with the batched rows structure: VALUES (..), (..), (...)
      const [callLogInserted]: any = await connection.query(
        `
        INSERT INTO call_logs (
          alias_id, 
          point_id, 
          user_id, 
          call_status, 
          call_note, 
          call_start_at, 
          call_end_at, 
          next_action_at, 
          next_action_by, 
          next_action_status,
          updated_by
        )
        VALUES ?
        `,
        [insertData] // Pass the 2D array
      );

      await connection.commit();
      return callLogInserted.insertId;
    };

  } catch (err) {
      await connection.rollback();
      throw err;
  } finally {
      connection.release();
  };
};
