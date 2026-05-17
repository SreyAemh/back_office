import { crmDb, seoDb } from "../../../core/db/db";
import { CreateAudit, UpdateAudit } from "../dtos/types/audit";
import { getDomainByIdRepository } from "./domain.repository";
import { getPageByIdRepository } from "./page.repository";
import { getArticleByIdRepository } from "./article.repository";
import { getBackLinkByIdRepository } from "./backLink.repository";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";
import { getWhereQuery } from "../../../core/utils/baseRepository";
import { getKeysByValue } from "../../../core/utils/helper";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";

// -----------------------
// Create
// -----------------------
export const createAuditRepository = async (
  newAudit: CreateAudit,
  userId: string
): Promise<number> => {
  try {
    // Validate foreign keys
    const domain = await getDomainByIdRepository(newAudit.domain_id);
    const page = await getPageByIdRepository(newAudit.page_id);
    const article = await getArticleByIdRepository(newAudit.article_id);
    const backlink = await getBackLinkByIdRepository(newAudit.backlink_id);

    // Insert audit
    const [result]: any = await seoDb.query(
      `
                INSERT INTO audits (
                    domain_id, 
                    user_id,
                    page_id, 
                    article_id,
                    backlink_id, 
                    audit_type, 
                    note,
                    summary, 
                    status,
                    created_by, 
                    updated_by
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
      [
        domain.id,
        userId,
        page?.id || null,
        article?.id || null,
        backlink?.id || null,
        newAudit.audit_type,
        newAudit.note,
        newAudit.summary,
        newAudit.status,
        userId,
        userId
      ]
    );

    return result.insertId;
  } catch (err: any) {
    // Handle duplicate entry (if your audits table has a unique constraint)
    if (err.errno === 1062) {
      throw new AppError(
        `Audit with the same domain/page/article/backlink already exists`,
        HttpStatus.CONFLICT
      );
    }

    // Handle foreign key constraint errors
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(
        "Invalid foreign key: domain, page, article, or backlink does not exist",
        HttpStatus.BAD_REQUEST
      );
    }

    // Re-throw other errors
    throw err;
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllAuditRepository = async (
  page: number,
  limit: number,
  search?: any
): Promise<{ data: any[]; total: number }> => {
  const offset = (page - 1) * limit;
  const searchDateFields =  [];
  const searchFields =  [];
  const searchValues = [];

  // Fetch all users from CRM DB
  const [userRows]: any = await crmDb.query(`
      SELECT id, name FROM user
  `);

  const userMap = new Map<string, string>();
  userRows.forEach((u: any) => userMap.set(u.id, u.name));

  if (search?.handler) {
    const user = getKeysByValue(userMap, search?.handler);
    if (user) {
      searchFields.push('a.user_id');
      searchValues.push(user);
    };
  };

  if (search?.creator) {
    const user = getKeysByValue(userMap, search?.creator);
    if (user) {
      searchFields.push('a.created_by');
      searchValues.push(user);
    };
  };

  if (search?.domainName) {
    searchFields.push({ field: 'a.domain_name', cond: 'LIKE' });
    searchValues.push(`%${search.domainName}%`);
  };

  if (search?.startDate || search?.endDate) {
    searchDateFields.push({ field: 'a.created_at', cond: 'BETWEEN' });
    searchValues.push(convertToIsoDateTime(search?.startDate, { defaultStart: true }));
    searchValues.push(convertToIsoDateTime(search?.endDate, { defaultEnd: true }));
  }

  const whereCondition = getWhereQuery({ 
    checkDateFields: searchDateFields,
    checkFields: searchFields,
    valueOfFields: searchValues
  });

  const where = whereCondition.whereQuery ? `WHERE` : ``;

  // 2️⃣ Get total count
  const [countRows]: any = await seoDb.query(
    `SELECT COUNT(a.id) AS total FROM audits a ${where} ${whereCondition.whereQuery}`,
    whereCondition.queryParams
  );
  const total = countRows[0]?.total || 0;

  // 3️⃣ Fetch paginated audits with joins
  const [rows]: any = await seoDb.query(
    `
      SELECT 
          a.id,
          a.audit_type,
          a.user_id,
          a.note,
          a.summary,
          a.status,
          a.created_at,
          a.updated_at,
          a.created_by,
          d.domain_name,
          p.path AS page_path,
          ar.article_name,
          ar.article_link,
          ar.external_url,
          b.source_url,
          b.target_url
      FROM audits a
      LEFT JOIN domains d ON d.id = a.domain_id
      LEFT JOIN pages p ON p.id = a.page_id
      LEFT JOIN articles ar ON ar.id = a.article_id
      LEFT JOIN backlinks b ON b.id = a.backlink_id
      ${where} ${whereCondition.whereQuery}
      ORDER BY a.id DESC
      LIMIT ? OFFSET ?
    `,
    [...whereCondition.queryParams, limit, offset]
  );

  // 4️⃣ Map created_by / updated_by to user names
  const data = rows.map((row: any) => ({
    ...row,
    created_by: userMap.get(row.created_by) || "(Unknown)",
    user_id: userMap.get(row.user_id) || "(Unknown)",
  }));

  return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getAuditByIdRepository = async (id: number) => {
  const [rows]: any = await seoDb.query(
    `SELECT 
            id, 
            domain_id, 
            page_id, 
            article_id,
            backlink_id, 
            audit_type, 
            note,
            summary, 
            status,
            created_at, 
            created_by, 
            updated_at 
        FROM audits WHERE id = ?`,
    [id]
  );

  return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateAuditRepository = async (
  id: number,
  updated: UpdateAudit,
  userId: string
) => {
  if (!id) throw new AppError("Audit ID is required", HttpStatus.BAD_REQUEST);

  const fields: string[] = [];
  const values: any[] = [];

  // Prepare update fields
  Object.entries(updated).forEach(([key, value]) => {
    if (key !== "id" && value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  });

  if (!fields.length) throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);

  // Add updated metadata
  fields.push("updated_at = NOW()");

  const sql = `UPDATE audits SET ${fields.join(", ")} WHERE id = ?`;
  values.push(id);

  const [result]: any = await seoDb.query(sql, values);

  if (result.affectedRows === 0) throw new AppError("Audit not found", HttpStatus.NOT_FOUND);

  // Fetch updated row
  const [rows]: any = await seoDb.query(`SELECT * FROM audits WHERE id = ?`, [
    id,
  ]);
  return rows[0];
};

// -----------------------
// Delete
// -----------------------
export const deleteAuditRepository = async (id: number) => {
  const [result]: any = await seoDb.query("DELETE FROM audits WHERE id = ?", [
    id,
  ]);
  return result.affectedRows > 0;
};

// -----------------------
// Assign Audit to User
// -----------------------
export const assignAuditToUserRepository = async (
  auditId: number,
  userId: string
) => {
  const [userCheck]: any = await crmDb.query(
    `
        SELECT id FROM user WHERE id = ?
    `,
    [userId]
  );

  if (userCheck.length === 0) throw new AppError("User not found in CRM database", HttpStatus.NOT_FOUND);
  const [result]: any = await seoDb.query(
    `
        UPDATE audits SET user_id = ?, updated_at = NOW() WHERE id = ?
    `,
    [userId, auditId]
  );
  if (result.affectedRows === 0) throw new AppError("Audit not found", HttpStatus.NOT_FOUND);

  return { user_id: userId };
};

// -----------------------
// Get audit Group By User ID
// -----------------------
export const getAuditByUserIdRepository = async (userId: string) => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

    // Fetch all user to map ID => name
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => {
      userMap.set(u.id, u.name);
    });

    // Fetch audit
    const [rows]: any = await seoDb.query(
      `
            SELECT 
                a.id,
                a.audit_type,
                a.user_id,
                a.note,
                a.summary,
                a.status,
                a.created_at,
                a.updated_at,
                a.created_by,
                d.domain_name,
                p.path AS page_path,
                ar.article_name,
                ar.article_link,
                ar.external_url,
                b.source_url,
                b.target_url
            FROM audits a
            LEFT JOIN domains d ON d.id = a.domain_id
            LEFT JOIN pages p ON p.id = a.page_id
            LEFT JOIN articles ar ON ar.id = a.article_id
            LEFT JOIN backlinks b ON b.id = a.backlink_id
            WHERE a.user_id = ?
            ORDER BY a.updated_at
        `,
      [userId]
    );
    if (!rows || rows.length === 0) return [];
    const data = rows.map((row: any) => ({
      ...row,
      created_by: userMap.get(row.created_by) || "(Unknown)",
      user_id: userMap.get(row.user_id) || "(Unknown)",
    }));

    return data;
  } catch (err: any) {
    // throw new AppError(err.message || "Failed to fetch user group audit", HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// -----------------------
// Delete User From Audit
// -----------------------
const ADMIN_JACKY_ID = process.env.ADMIN_JACKY_ID;
export const removeUserFromAuditRepository = async (id: number) => {
  const [result]: any = await seoDb.query(
    `
        UPDATE audits 
        SET user_id = ?, updated_at = NOW()
        WHERE id = ?
    `,
    [ADMIN_JACKY_ID, id]
  );
  if (result.affectedRows === 0) throw new AppError("Audit not found", HttpStatus.NOT_FOUND);

  return { success: true };
};