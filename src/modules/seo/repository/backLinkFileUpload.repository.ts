import { seoDb } from "../../../core/db/db";
import { httpLogger } from "../../../core/utils/logger";
import { BackLinks } from '../dtos/types/backLinkFileUpload';

/**
 * Save backLinks in a single transaction.
 * @param backLinks backLinks data
 * @returns Inserted backLinks ID
 */
export const saveAllBackLinks = async (
    backLinks: BackLinks
): Promise<number> => {
  const conn = await seoDb.getConnection();

  try {
    await conn.beginTransaction();

    // Update backlinks
      const [result]: any = await conn.query(
        `UPDATE backlinks
          SET 
            indexed = ?,
            updated_by = ?
          WHERE source_url = ?`,
        [
          backLinks.indexed,
          backLinks.updated_by,
          backLinks.source_url
        ]
      );
      
    await conn.commit();
    return result.affectedRows;

  } catch (err) {
    await conn.rollback();
    httpLogger.error("Error in saveAllBackLinks:", err);
    throw err;
  } finally {
    conn.release();
  }
};
