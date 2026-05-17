import { seoDb } from "../../../core/db/db";
import { httpLogger } from "../../../core/utils/logger";
import { Articles } from '../dtos/types/articlesFileUpload';

/**
 * Save articles in a single transaction.
 * @param articles articles data
 * @returns Inserted articles ID
 */
export const saveAllArticles = async (
    articles: Articles
): Promise<number> => {
  const conn = await seoDb.getConnection();

  try {
    await conn.beginTransaction();

    // Update articles
      const [result]: any = await conn.query(
        `UPDATE articles
          SET 
            indexed = ?,
            updated_by = ?
          WHERE article_link = ?`,
        [
          articles.indexed,
          articles.updated_by,
          articles.article_link
        ]
      );
      
    await conn.commit();
    return result.affectedRows;

  } catch (err) {
    await conn.rollback();
    httpLogger.error("Error in saveAllArticles:", err);
    throw err;
  } finally {
    conn.release();
  }
};
