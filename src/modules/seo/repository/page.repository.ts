import { crmDb, seoDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { CreatePage, UpdatePage } from "../dtos/types/page";
import { getDomainByIdRepository } from "./domain.repository";

// -----------------------
// Create
// -----------------------
export const createPageRepository = async (
  newPage: CreatePage,
  userId: string
): Promise<number> => {
  const domain = await getDomainByIdRepository(newPage.domain_id);
  if (!domain) throw new AppError(`Domain with id ${newPage.domain_id} not found`, HttpStatus.NOT_FOUND);

  // Check duplicate
  const [existing]: any = await seoDb.query(
    `SELECT id FROM pages WHERE domain_id = ? AND path = ?`,
    [domain.id, newPage.path]
  );
  if (existing.length > 0) {
    throw new AppError(
      `Page with path '${newPage.path}' already exists for this domain`, HttpStatus.CONFLICT
    );
  }

  const [result]: any = await seoDb.query(
    `
      INSERT INTO pages (
        domain_id,
        user_id, 
        path, 
        canonical_url,
        http_status, 
        indexable, 
        meta_title,
        meta_description, 
        content_hash, 
        created_by,
        updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      domain.id,
      userId,
      newPage.path,
      newPage.canonical_url,
      newPage.http_status,
      newPage.indexable,
      newPage.meta_title,
      newPage.meta_description || null,
      newPage.content_hash,
      userId,
      userId
    ]
  );

  return result.insertId;
};

// -----------------------
// Get All
// -----------------------
export const getAllPageRepository = async (
  page: number,
  limit: number,
  search?: string
): Promise<{ data: any[]; total: number }> => {
  const offset = (page - 1) * limit;
  const params: any[] = [];
  let whereClause = `WHERE 1=1`;

  // 🔍 Optional search filter
  if (search) {
    whereClause += ` AND p.path LIKE ?`; // you can adjust to page_url, page_name, etc.
    params.push(`%${search}%`);
  }

  // 1️⃣ Fetch all users from CRM DB
  const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
  const userMap = new Map<string, string>();
  userRows.forEach((u: any) => userMap.set(u.id, u.name));

  // 2️⃣ Get total count
  const [countRows]: any = await seoDb.query(
    `SELECT COUNT(p.id) AS total FROM pages p ${whereClause}`,
    params
  );
  const total = countRows[0]?.total || 0;

  // 3️⃣ Fetch paginated pages with joined domain
  const [rows]: any = await seoDb.query(
    `
        SELECT 
            p.id,
            p.path,
            p.http_status,
            p.indexable,
            p.meta_title,
            p.meta_description,
            p.content_hash,
            p.created_by,
            p.created_at,
            p.updated_at,
            p.user_id,
            d.domain_name
        FROM pages p
        LEFT JOIN domains d ON d.id = p.domain_id
        ${whereClause}
        ORDER BY p.id DESC
        LIMIT ? OFFSET ?
        `,
    [...params, limit, offset]
  );

  // 4️⃣ Map created_by → user name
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
export const getPageByIdRepository = async (id: any) => {
  if (!id) return null
  const [rows]: any = await seoDb.query(
    `
        SELECT 
            id, 
            domain_id, 
            path, 
            canonical_url,
            http_status, 
            indexable, 
            meta_title,
            meta_description, 
            content_hash, 
            created_by,
            created_at, 
            updated_at
        FROM pages WHERE id = ?`,
    [id]
  );

  return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updatePageRepository = async (id: number, updated: UpdatePage) => {
  if (!id) throw new AppError("Page ID is required", HttpStatus.BAD_REQUEST);

  const fields: string[] = [];
  const values: any[] = [];

  // Only allow updatable columns that exist in your table
  const allowedFields: (keyof UpdatePage)[] = [
    "domain_id",
    "path",
    "canonical_url",
    "http_status",
    "indexable",
    "meta_title",
    "meta_description",
    "content_hash",
  ];

  for (const key of allowedFields) {
    if (updated[key] !== undefined) {
      // If domain_id, validate it exists
      if (key === "domain_id") {
        const domain = await getDomainByIdRepository(updated.domain_id!);
        if (!domain) throw new AppError("Domain not found", HttpStatus.NOT_FOUND);
        fields.push(`${key} = ?`);
        values.push(domain.id);
      } else {
        fields.push(`${key} = ?`);
        values.push(updated[key]);
      }
    }
  }

  if (!fields.length) throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);

  // updated_at will automatically be updated by MySQL ON UPDATE
  const sql = `UPDATE pages SET ${fields.join(", ")} WHERE id = ?`;
  values.push(id);

  const [result]: any = await seoDb.query(sql, values);

  if (result.affectedRows === 0) throw new AppError("Page not found", HttpStatus.NOT_FOUND);

  // Return updated row
  const [rows]: any = await seoDb.query(`SELECT * FROM pages WHERE id = ?`, [
    id,
  ]);
  return rows[0];
};

// -----------------------
// Delete
// -----------------------
export const deletePageRepository = async (id: number) => {
  const [result]: any = await seoDb.query("DELETE FROM pages WHERE id = ?", [
    id,
  ]);
  return result.affectedRows > 0;
};

// -----------------------
// Assign Page to user
// -----------------------
export const assignPageToUserRepository = async (
  pageId: number,
  userId: string
) => {
  const [userCheck]: any = await crmDb.query(`SELECT id FROM user WHERE id=?`, [
    userId,
  ]);
  if (userCheck.length === 0) {
    throw new AppError("User not found in CRM database", HttpStatus.NOT_FOUND);
  }

  const [result]: any = await seoDb.query(
    `
        UPDATE pages SET user_id = ?, updated_at = NOW() WHERE id = ? 
        `,
    [userId, pageId]
  );
  if (result.affectedRows === 0) throw new AppError("Page not found", HttpStatus.NOT_FOUND);
  return { user_id: userId };
};

// -----------------------
// Get by user ID
// -----------------------
export const getPageByUserIdRepository = async (userId: string) => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

    // Fetch all user to map ID => name
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => userMap.set(u.id, u.name));

    // Fetch page
    const [rows]: any = await seoDb.query(
      `
            SELECT 
                p.id,
                p.path,
                p.http_status,
                p.indexable,
                p.meta_title,
                p.meta_description,
                p.content_hash,
                p.created_by,
                p.created_at,
                p.updated_at,
                p.user_id,
                d.domain_name
            FROM pages p
            LEFT JOIN domains d ON d.id = p.domain_id
            WHERE p.user_id = ?
            ORDER BY p.updated_at DESC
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
    // throw new AppError(err.message || "Failed to fetch page with user ID", HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// -----------------------
// Remove User from Page
// -----------------------

const ADMIN_JACKY_ID = process.env.ADMIN_JACKY_ID;
export const removeUserFromPageRepository = async (id: number) => {
  const [result]: any = await seoDb.query(
    `
        UPDATE pages
        SET user_id = ?, updated_at = NOW()
        WHERE id = ?
        `,
    [ADMIN_JACKY_ID, id]
  );

  if (result.affectedRows === 0) {
    throw new AppError("Page not found", HttpStatus.NOT_FOUND);
  }

  return { success: true };
};
