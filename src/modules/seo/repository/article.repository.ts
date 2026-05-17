import { seoDb, crmDb } from "../../../core/db/db";
import { getPageByIdRepository } from "./page.repository";
import { createVendorFromArticleRepository, getVendorByIdRepository } from "./vendor.repository";
import { getDomainByIdRepository } from "./domain.repository";
import { CreateArticle, UpdateArticle } from "../dtos/types/articles";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";
import { getWhereQuery } from "../../../core/utils/baseRepository";
import { getKeysByValue } from "../../../core/utils/helper";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";

// -----------------------
// Create
// -----------------------
export const createArticleRepository = async (
  newArticle: CreateArticle,
  userId: string
): Promise<number> => {
  try {
    // Validate foreign keys
    const domain = await getDomainByIdRepository(newArticle.domain_id);
    const page = await getPageByIdRepository(newArticle?.page_id);
    const vendor = await getVendorByIdRepository(newArticle?.vendor_id);

    if (newArticle?.page_id && !page) throw new AppError("Page ID not found", HttpStatus.NOT_FOUND);
    if (newArticle?.vendor_id && !vendor) throw new AppError("Vendor ID not found", HttpStatus.NOT_FOUND);
    if (!domain) throw new AppError("Domain ID not found", HttpStatus.NOT_FOUND);

    let vendorID = null

    if (newArticle?.vendor_link && !newArticle?.vendor_id) {
      const vendor_data = {
        name: "External",
        site_url: newArticle?.vendor_link
      }
      
      try {
        vendorID = await createVendorFromArticleRepository(vendor_data, userId)
      } catch(error: any) {
        // Handle duplicate
        if (error.message?.includes("already exists")) {
            const [rows]: any = await seoDb.query(`
                SELECT 
                    id
                FROM vendors WHERE name = ? AND site_url = ?`, 
                [vendor_data.name, vendor_data.site_url]);
            vendorID = rows[0].id
        }
      }
    }

    // Insert article
    const [result]: any = await seoDb.query(
      `
                INSERT INTO articles (
                    domain_id,
                    user_id, 
                    page_id, 
                    external_url,
                    vendor_link, 
                    vendor_id, 
                    article_name,
                    note, 
                    article_tag, 
                    article_link,
                    content_type, 
                    status, 
                    indexed, 
                    word_count,
                    created_by, 
                    updated_by
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
      [
        domain.id,
        userId,
        page?.id || null,
        newArticle.external_url || null,
        newArticle.vendor_link || null,
        vendor?.id || vendorID || null,
        newArticle.article_name,
        newArticle.note || null,
        newArticle.article_tag || null,
        newArticle.article_link || null,
        newArticle.content_type,
        newArticle.status,
        newArticle.indexed,
        newArticle.word_count || 0,
        userId,
        userId,
      ]
    );

    return result.insertId;
  } catch (err: any) {
    // Handle duplicate entry
    if (err.errno === 1062) {
      throw new AppError(
        `Article with name '${newArticle.article_name}' already exists`,
        HttpStatus.CONFLICT
      );
    }

    // Handle foreign key constraint errors
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(
        "Invalid foreign key: domain, page, or vendor does not exist",
        HttpStatus.BAD_REQUEST
      );
    }

    throw err;
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllArticleRepository = async (
  page: number,
  limit: number,
  search?: any
): Promise<{ data: any[]; total: number }> => {
  const offset = (page - 1) * limit;
  const searchFields =  [];
  const searchDateFields =  [];
  const searchValues = [];

  // Fetch all users from CRM DB
  const [userRows]: any = await crmDb.query(`
      SELECT id, name FROM user
  `);

  const userMap = new Map<string, string>();
  userRows.forEach((u: any) => userMap.set(u.id, u.name));

  if (search?.creator) {
    const user = getKeysByValue(userMap, search?.creator)
    if (user) {
      searchFields.push('a.created_by');
      searchValues.push(user);
    };
  };

  if (search?.articleName) {
    searchFields.push({ field: 'a.article_name', cond: 'LIKE' });
    searchValues.push(`%${search.articleName}%`);
  };

  if (search?.domainName) {
    searchFields.push({field: 'd.domain_name', cond: 'LIKE'});
    searchValues.push(`%${search.domainName}%`);
  };

  if (search?.handler) {
    const user = getKeysByValue(userMap, search?.handler);
    if (user) {
      searchFields.push('d.user_id');
      searchValues.push(user);
    };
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
    `
      SELECT COUNT(a.id) AS total 
      FROM articles a 
      LEFT JOIN domains d ON d.id = a.domain_id
      ${where} ${whereCondition.whereQuery}
    `,
    whereCondition.queryParams
  );
  const total = countRows[0]?.total || 0;

  // 3️⃣ Fetch paginated article list with proper JOINs
  const [rows]: any = await seoDb.query(
    `
      SELECT 
          a.id,
          a.vendor_link,
          a.article_name,
          a.note,
          a.article_link,
          a.indexed,
          a.created_by,
          a.created_at,
          d.domain_name,
          d.user_id
      FROM articles a
      LEFT JOIN domains d ON d.id = a.domain_id
      ${where} ${whereCondition.whereQuery}
      ORDER BY a.id DESC
      LIMIT ? OFFSET ?
    `,
    [...whereCondition.queryParams, limit, offset]
  );

  // 4️⃣ Map user IDs to names
  const data = rows.map((article: any) => ({
    ...article,
    created_by: userMap.get(article.created_by) || "(Unknown)",
    user_id: userMap.get(article.user_id) || "(Unknown)",
  }));

  return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getArticleByIdRepository = async (id: any) => {
  const [rows]: any = await seoDb.query(
    `
    SELECT 
        id, 
        domain_id, 
        page_id, 
        external_url,
        vendor_link, 
        vendor_id, 
        article_name,
        note, 
        article_tag, 
        article_link,
        content_type, 
        status, 
        indexed, 
        word_count,
        created_at, 
        created_by, 
        updated_at, 
        updated_by 
    FROM articles WHERE id = ?`,
    [id]
  );

  return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateArticleRepository = async (
  id: number,
  updated: UpdateArticle,
  userId: string
) => {
  if (!id) throw new AppError("Article ID is required", HttpStatus.BAD_REQUEST);

  const domain = await getDomainByIdRepository(updated?.domain_id);
  const page = await getPageByIdRepository(updated?.page_id);
  const vendor = await getVendorByIdRepository(updated?.vendor_id);

  if (updated?.page_id && !page) throw new AppError("Page ID not found", HttpStatus.NOT_FOUND);
  if (updated?.vendor_id && !vendor) throw new AppError("Vendor ID not found", HttpStatus.NOT_FOUND);
  if (updated?.domain_id && !domain) throw new AppError("Domain ID not found", HttpStatus.NOT_FOUND);

  if (updated?.vendor_link && !updated?.vendor_id) {
    const vendor_data = {
      name: "External",
      site_url: updated?.vendor_link
    }
    
    try {
      updated.vendor_id = await createVendorFromArticleRepository(vendor_data, userId)
    } catch(error: any) {
      // Handle duplicate
      if (error.message?.includes("already exists")) {
          const [rows]: any = await seoDb.query(`
              SELECT 
                  id
              FROM vendors WHERE name = ? AND site_url = ?`, 
              [vendor_data.name, vendor_data.site_url]);
          updated.vendor_id = rows[0].id
      }
    }
  }
  
  if (updated?.vendor_link !== undefined && !updated?.vendor_link && !updated?.vendor_id) {
    updated.vendor_id = null
  }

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
  fields.push("updated_by = ?");
  values.push(userId);

  const sql = `UPDATE articles SET ${fields.join(", ")} WHERE id = ?`;
  values.push(id);

  const [result]: any = await seoDb.query(sql, values);

  if (result.affectedRows === 0) throw new AppError("Article not found", HttpStatus.NOT_FOUND);

  // Fetch updated row
  const [rows]: any = await seoDb.query(`SELECT * FROM articles WHERE id = ?`, [
    id,
  ]);
  return rows[0];
};

// -----------------------
// Delete
// -----------------------
export const deleteArticleRepository = async (id: number) => {
  const [result]: any = await seoDb.query("DELETE FROM articles WHERE id = ?", [
    id,
  ]);
  return result.affectedRows > 0;
};

// -----------------------
// Assign Article to User
// -----------------------
export const assignArticleToUserRepository = async (
  articleId: number,
  userId: string
) => {
  const [userCheck]: any = await crmDb.query(
    `
        SELECT id FROM user WHERE id =?
    `,
    [userId]
  );
  if (userCheck.length === 0) {
    throw new AppError("User not found in CRM database", HttpStatus.NOT_FOUND);
  }
  const [result]: any = await seoDb.query(
    `
        UPDATE articles SET user_id = ? , updated_at = NOW() WHERE id = ?
    `,
    [userId, articleId]
  );

  if (result.affectedRows === 0) throw new AppError("Article not found", HttpStatus.NOT_FOUND);

  return { user_id: userId };
};

// -----------------------
// Get article Group By User ID
// -----------------------
export const getArticleByUserIdRepository = async (userId: string) => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

    // Fetch all user to map ID => name
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => {
      userMap.set(u.id, u.name);
    });

    // Fetch article
    const [rows]: any = await seoDb.query(
      `
            SELECT
                a.id,
                a.external_url,
                a.vendor_link,
                a.article_name,
                a.note,
                a.article_tag,
                a.article_link,
                a.content_type,
                a.status,
                a.indexed,
                a.word_count,
                a.user_id,
                a.created_at,
                a.created_by,
                a.updated_at,
                p.path AS page_path,
                v.name AS vendor_name,
                d.domain_name
            FROM articles a
            LEFT JOIN domains d ON d.id = a.domain_id
            LEFT JOIN pages p ON p.id = a.page_id
            LEFT JOIN vendors v ON v.id = a.vendor_id
            WHERE a.user_id =?
            ORDER BY a.updated_at DESC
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
    // throw new AppError(err.message || "Failed to fetch user group pages", HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// -----------------------
// Delete User From Article
// -----------------------
const ADMIN_JACKY_ID = process.env.ADMIN_JACKY_ID;
export const removeUserFromArticleRepository = async (id: number) => {
  const [result]: any = await seoDb.query(
    `
        UPDATE articles
        SET user_id = ?, updated_at = NOW()
        WHERE id = ?
        `,
    [ADMIN_JACKY_ID, id]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Article not found", HttpStatus.NOT_FOUND);
  }
  return { success: true };
};

// -----------------------
// Get By userID From domain
// -----------------------
export const getArticleByDomainUserIdRepository = async (
  userId: string,
  page: number,
  limit: number,
  search?: any
): Promise<{ data: any[]; total: number }> => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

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

    if (search?.creator) {
      const user = getKeysByValue(userMap, search?.creator);
      if (user) {
        searchFields.push('a.created_by');
        searchValues.push(user);
      };
    };

    if (search?.articleName) {
      searchFields.push({ field: 'a.article_name', cond: 'LIKE' });
      searchValues.push(`%${search.articleName}%`);
    };

    if (search?.domainName) {
      searchFields.push({field: 'd.domain_name', cond: 'LIKE'});
      searchValues.push(`%${search.domainName}%`);
    };

    if (userId) {
      searchFields.push('d.user_id');
      searchValues.push(userId);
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
    `
      SELECT COUNT(a.id) AS total 
      FROM articles a 
      LEFT JOIN domains d ON d.id = a.domain_id
      ${where} ${whereCondition.whereQuery}
    `,
    whereCondition.queryParams
  );
  const total = countRows[0]?.total || 0;

    // Fetch articles for domains owned by the user
    const [rows]: any = await seoDb.query(
      `
        SELECT
            a.id,
            a.external_url,
            a.vendor_link,
            a.article_name,
            a.note,
            a.article_tag,
            a.article_link,
            a.content_type,
            a.status,
            a.indexed,
            a.word_count,
            a.created_at,
            a.created_by,
            a.updated_at,
            p.path AS page_path,
            v.name AS vendor_name,
            d.domain_name,
            d.user_id
        FROM articles a
        LEFT JOIN domains d ON d.id = a.domain_id
        LEFT JOIN pages p ON p.id = a.page_id
        LEFT JOIN vendors v ON v.id = a.vendor_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY a.updated_at DESC
        LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    // Map user IDs to names
    const data = rows.map((row: any) => ({
      ...row,
      created_by: userMap.get(row.created_by) || "(Unknown)",
      updated_by: userMap.get(row.updated_by) || "(Unknown)",
      user_id: userMap.get(row.user_id) || "(Unknown)",
    }));

    return { data, total };
  } catch (err: any) {
    throw err;
  };
};
