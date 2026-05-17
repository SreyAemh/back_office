import { crmDb, seoDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { getWhereQuery } from "../../../core/utils/baseRepository";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";
import { getKeysByValue } from "../../../core/utils/helper";
import { logger } from "../../../core/utils/logger";
import { CreateBackLink, UpdateBackLink } from "../dtos/types/backLink";
import { extractUrls, stripTrailingPunctuation } from "../utils/extraUrl";
import { getDomainByIdRepository } from "./domain.repository";

// -----------------------
// Create
// -----------------------
export const createBackLinkRepository = async (
  newBackLink: CreateBackLink,
  userId: string
): Promise<{
  inserted: string[];
  duplicates: string[];
  failed: string[];
  totalInserted: number;
  totalDuplicates: number;
  totalFailed: number;
  haveNewBackLinkLog: boolean;
}> => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

    // 1️⃣ Validate domain
    const domain = await getDomainByIdRepository(newBackLink.domain_id);
    if (!domain) throw new AppError("Domain not found", HttpStatus.NOT_FOUND);

    // 2️⃣ Extract URLs from the input
    const urls = extractUrls(newBackLink.source_url || "")
      .map(stripTrailingPunctuation)
      .filter((u) => u.length > 0);

    if (urls.length === 0) throw new AppError("No valid source URLs found", HttpStatus.NOT_FOUND);

    const inserted: string[] = [];
    const duplicates: string[] = [];
    const failed: string[] = [];
    let newBackLinkLog = false;

    // 3️⃣ Process each URL
    for (const url of urls) {
      // Skip if not a valid URL
      try {
        new URL(url);
      } catch {
        failed.push(url);
        continue;
      }

      // 4️⃣ Check for duplicates
      const [check]: any = await seoDb.query(
        `SELECT id FROM backlinks WHERE source_url = ? AND domain_id = ? LIMIT 1`,
        [url, newBackLink.domain_id]
      );

      if (check.length > 0) {
        // Log duplicate
        const [result]: any  = await seoDb.query(
          `
          INSERT INTO backlink_log (
            domain_id, 
            user_id, 
            source_domain, 
            note,
            source_url, 
            target_url, 
            internal_page_id, 
            anchor_text,
            type_id, 
            rel_id, 
            status, 
            indexed, 
            price_usd, 
            vendor_id,
            reason, 
            created_by, 
            updated_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
          [
            newBackLink.domain_id,
            userId,
            domain.domain_name || null,
            newBackLink.note || null,
            url,
            newBackLink.target_url || null,
            newBackLink.internal_page_id || null,
            newBackLink.anchor_text || null,
            newBackLink.type_id || null,
            newBackLink.rel_id || null,
            newBackLink.status || null,
            newBackLink.indexed || null,
            newBackLink.price_usd || null,
            newBackLink.vendor_id || null,
            "Duplicate source URL",
            userId,
            userId,
          ]
        );
        duplicates.push(url);

        // Result for emit event after a successful database write
        if (result.insertId) {
          newBackLinkLog = true;
        }

        continue;
      }

      // 5️⃣ Insert new backlink
      await seoDb.query(
        `
        INSERT INTO backlinks (
          domain_id, 
          user_id, 
          source_domain, 
          note,
          source_url, 
          target_url, 
          internal_page_id, 
          anchor_text,
          type_id, 
          rel_id, 
          status, 
          indexed, 
          price_usd, 
          vendor_id,
          created_by, 
          updated_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          domain.id,
          userId,
          domain.domain_name || null,
          newBackLink.note || null,
          url,
          newBackLink.target_url || null,
          newBackLink.internal_page_id || null,
          newBackLink.anchor_text || null,
          newBackLink.type_id || null,
          newBackLink.rel_id || null,
          newBackLink.status || null,
          newBackLink.indexed || null,
          newBackLink.price_usd || null,
          newBackLink.vendor_id || null,
          userId,
          userId,
        ]
      );

      inserted.push(url);
    }

    // ✅ Return summary
    return {
      inserted,
      duplicates,
      failed,
      totalInserted: inserted.length,
      totalDuplicates: duplicates.length,
      totalFailed: failed.length,
      haveNewBackLinkLog: newBackLinkLog
    };
  } catch (err: any) {
    logger.error("❌ Error creating backlink:", err);
    throw err;
  }
};

// -----------------------
// Get All
// -----------------------
export const getAllBackLinkRepository = async (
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
      searchFields.push('b.user_id');
      searchValues.push(user);
    };
  };

  if (search?.creator) {
    const user = getKeysByValue(userMap, search?.creator);
    if (user) {
      searchFields.push('b.created_by');
      searchValues.push(user);
    };
  };

  if (search?.sourceUrl) {
    searchFields.push({ field: 'b.source_url', cond: 'LIKE' });
    searchValues.push(`%${search.sourceUrl}%`);
  };

  if (search?.domainName) {
    searchFields.push({field: 'd.domain_name', cond: 'LIKE'});
    searchValues.push(`%${search.domainName}%`);
  };

  if (search?.startDate || search?.endDate) {
      searchDateFields.push({ field: 'b.created_at', cond: 'BETWEEN' });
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
      SELECT COUNT(b.id) AS total 
      FROM backlinks b 
      LEFT JOIN domains d ON d.id = b.domain_id
      ${where} ${whereCondition.whereQuery}
    `,
    whereCondition.queryParams
  );
  const total = countRows[0]?.total || 0;

  // 3️⃣ Fetch paginated backlinks with joins
  const [rows]: any = await seoDb.query(
    `
      SELECT 
          b.id,
          b.source_domain,
          b.source_url,
          b.target_url,
          b.anchor_text,
          b.note,
          b.status,
          b.indexed,
          b.price_usd,
          b.created_at,
          b.updated_at,
          b.created_by,
          b.updated_by,
          d.domain_name,
          d.user_id,
          p.path ,
          bt.name AS backlink_type,
          lra.name AS rel_attribute,
          v.name AS vendor_name
      FROM backlinks b
      LEFT JOIN domains d ON d.id = b.domain_id
      LEFT JOIN pages p ON p.id = b.internal_page_id
      LEFT JOIN backlink_types bt ON bt.id = b.type_id
      LEFT JOIN link_rel_attributes lra ON lra.id = b.rel_id
      LEFT JOIN vendors v ON v.id = b.vendor_id
      ${where} ${whereCondition.whereQuery}
      ORDER BY b.id DESC
      LIMIT ? OFFSET ?
    `,
    [...whereCondition.queryParams, limit, offset]
  );

  // 4️⃣ Map created_by / updated_by to user names
  const data = rows.map((row: any) => ({
    ...row,
    created_by: userMap.get(row.created_by) || "(Unknown)",
    updated_by: userMap.get(row.updated_by) || "(Unknown)",
    user_id: userMap.get(row.user_id) || "(Unknown)",
  }));

  return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getBackLinkByIdRepository = async (id: any) => {
  const [rows]: any = await seoDb.query(
    `
        SELECT 
            id, 
            domain_id, 
            source_domain, 
            note,
            source_url, 
            target_url, 
            internal_page_id,
            anchor_text, 
            type_id, 
            rel_id,
            status, 
            indexed, 
            price_usd,
            vendor_id,
            created_at, 
            created_by,
            updated_at, 
            updated_by 
        FROM backlinks WHERE id = ?`,
    [id]
  );
  return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateBackLinkRepository = async (
  id: number,
  updated: UpdateBackLink,
  userId: string
) => {
  if (!id) throw new AppError("Back Link ID is required", HttpStatus.BAD_REQUEST);

  const fields: string[] = [];
  const values: any[] = [];

  // Validate foreign keys
  if (updated.domain_id !== undefined) {
    const domainUser = await getDomainByIdRepository(updated.domain_id);
    if (!domainUser) throw new AppError("Domain ID not found", HttpStatus.NOT_FOUND);
  }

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

  const sql = `UPDATE backlinks SET ${fields.join(", ")} WHERE id = ?`;
  values.push(id);

  const [result]: any = await seoDb.query(sql, values);

  if (result.affectedRows === 0) throw new AppError("BackLink not found", HttpStatus.NOT_FOUND);

  // Fetch updated row
  const [rows]: any = await seoDb.query(
    `SELECT * FROM backlinks WHERE id = ?`,
    [id]
  );
  return rows[0];
};

// -----------------------
// Delete
// -----------------------
export const deleteBackLinkRepository = async (id: number) => {
  const [result]: any = await seoDb.query(
    "DELETE FROM backlinks WHERE id = ?",
    [id]
  );
  return result.affectedRows > 0;
};

// -----------------------
// Assign Back Link to User
// -----------------------
export const assignBackLinkToUserRepository = async (
  backLinkId: number,
  userId: string
) => {
  const [userCheck]: any = await crmDb.query(
    `SELECT id FROM user WHERE id = ? `,
    [userId]
  );
  if (userCheck.length === 0) {
    throw new AppError("User not found in CRM database", HttpStatus.NOT_FOUND);
  }

  const [result]: any = await seoDb.query(
    `
        UPDATE backlinks SET user_id = ?, updated_at = NOW() WHERE id =?
    `,
    [userId, backLinkId]
  );

  if (result.affectedRows === 0) throw new AppError("Backlink not found", HttpStatus.NOT_FOUND);
  return { success: true };
};

// -----------------------
// Get By ID Group user
// -----------------------
export const getBackLinkByUserIdRepository = async (userId: string) => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

    // Fetch all user to map ID => name
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => {
      userMap.set(u.id, u.name);
    });

    // Fetch back lin
    const [rows]: any = await seoDb.query(
      `
        SELECT 
            b.id,
            b.source_domain,
            b.note,
            b.source_url,
            b.target_url,
            b.anchor_text,
            b.status,
            b.indexed,
            b.price_usd,
            b.created_by,
            b.created_at,
            b.updated_at,
            b.updated_by,
            b.user_id,
            d.domain_name,
            p.path ,
            bt.name AS backlink_type,
            lra.name AS rel_attribute,
            v.name AS vendor_name
        FROM backlinks b
        LEFT JOIN domains d ON d.id = b.domain_id
        LEFT JOIN pages p ON p.id = b.internal_page_id
        LEFT JOIN backlink_types bt ON bt.id = b.type_id
        LEFT JOIN link_rel_attributes lra ON lra.id = b.rel_id
        LEFT JOIN vendors v ON v.id = b.vendor_id
        WHERE b.user_id = ?
        ORDER BY b.updated_at DESC
        `,
      [userId]
    );

    if (!rows || rows.length === 0) return [];

    const data = rows.map((row: any) => ({
      ...row,
      created_by: userMap.get(row.created_by) || "(Unknown)",
      updated_by: userMap.get(row.updated_by) || "(Unknown)",
      user_id: userMap.get(row.user_id) || "(Unknown)",
    }));

    return data;
  } catch (err: any) {
    // throw new AppError(err.message || "Failed to fetch backlink wit user ID", HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// -----------------------
// Remove User from Back Link
// -----------------------
const ADMIN_JACKY_ID = process.env.ADMIN_JACKY_ID;
export const removeUserFromBackLinkRepository = async (id: number) => {
  const [result]: any = await seoDb.query(
    `
            UPDATE backlinks 
            SET user_id = ?, updated_at = NOW()
            WHERE id = ?
        `,
    [ADMIN_JACKY_ID, id]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Back link not found", HttpStatus.NOT_FOUND);
  }

  return { success: true };
};

// -----------------------
// Get By userID From domain
// -----------------------
export const getBackLinkByDomainUserIdRepository = async (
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

    if (userId) {
      searchFields.push('d.user_id');
      searchValues.push(userId);
    };

    if (search?.creator) {
      const user = getKeysByValue(userMap, search?.creator);
      if (user) {
        searchFields.push('b.created_by');
        searchValues.push(user);
      };
    };

    if (search?.sourceUrl) {
      searchFields.push({ field: 'b.source_url', cond: 'LIKE' });
      searchValues.push(`%${search.sourceUrl}%`);
    };

    if (search?.domainName) {
      searchFields.push({field: 'd.domain_name', cond: 'LIKE'});
      searchValues.push(`%${search.domainName}%`);
    };

    if (search?.startDate || search?.endDate) {
    searchDateFields.push({ field: 'b.created_at', cond: 'BETWEEN' });
    searchValues.push(convertToIsoDateTime(search?.startDate, { defaultStart: true }));
    searchValues.push(convertToIsoDateTime(search?.endDate, { defaultEnd: true }));
  }

    const whereCondition = getWhereQuery({ 
      checkDateFields: searchDateFields,
      checkFields: searchFields,
      valueOfFields: searchValues
    });

    const where = whereCondition.whereQuery ? `WHERE` : ``;

    // Get total count
    const [countRows]: any = await seoDb.query(
      `
        SELECT COUNT(b.id) AS total 
        FROM backlinks b 
        LEFT JOIN domains d ON d.id = b.domain_id
        ${where} ${whereCondition.whereQuery}
      `,
      whereCondition.queryParams
    );
    const total = countRows[0]?.total || 0;

    // Fetch backlinks linked to domains owned by the user
    const [rows]: any = await seoDb.query(
      `
        SELECT 
            b.id,
            b.source_domain,
            b.note,
            b.source_url,
            b.target_url,
            b.anchor_text,
            b.status,
            b.indexed,
            b.price_usd,
            b.created_by,
            b.created_at,
            b.updated_at,
            b.updated_by,
            d.domain_name,
            d.user_id,
            p.path,
            bt.name AS backlink_type,
            lra.name AS rel_attribute,
            v.name AS vendor_name
        FROM backlinks b
        INNER JOIN domains d ON d.id = b.domain_id
        LEFT JOIN pages p ON p.id = b.internal_page_id
        LEFT JOIN backlink_types bt ON bt.id = b.type_id
        LEFT JOIN link_rel_attributes lra ON lra.id = b.rel_id
        LEFT JOIN vendors v ON v.id = b.vendor_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY b.updated_at DESC
        LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    // Map created_by, updated_by, user_id to names
    const data = rows.map((row: any) => ({
      ...row,
      created_by: userMap.get(row.created_by) || "(Unknown)",
      updated_by: userMap.get(row.updated_by) || "(Unknown)",
      user_id: userMap.get(row.user_id) || "(Unknown)",
    }));

    return { data, total };
  } catch (err: any) {
    throw err;
  }
};

// -----------------------
// Get All Failed
// -----------------------
export const getAllFailedBackLinkRepository = async (
  page: number,
  limit: number,
  search?: string
): Promise<{ data: any[]; total: number }> => {
  const offset = (page - 1) * limit;
  const params: any[] = [];
  let whereClause = `WHERE 1=1`;

  // 🔍 Optional search (by source_domain)
  if (search) {
    whereClause += ` AND b.source_domain LIKE ?`;
    params.push(`%${search}%`);
  }

  // 1️⃣ Fetch all users from CRM DB
  const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
  const userMap = new Map<string, string>();
  userRows.forEach((u: any) => userMap.set(u.id, u.name));

  // 2️⃣ Get total count
  const [countRows]: any = await seoDb.query(
    `SELECT COUNT(b.id) AS total FROM backlink_log b ${whereClause}`,
    params
  );
  const total = countRows[0]?.total || 0;

  // 3️⃣ Fetch paginated backlinks with joins
  const [rows]: any = await seoDb.query(
    `
        SELECT 
            b.id,
            b.source_domain,
            b.source_url,
            b.target_url,
            b.anchor_text,
            b.note,
            b.status,
            b.indexed,
            b.price_usd,
            b.created_at,
            b.updated_at,
            b.created_by,
            b.reason,
            b.updated_by,
            d.domain_name,
            d.user_id,
            p.path ,
            bt.name AS backlink_type,
            lra.name AS rel_attribute,
            v.name AS vendor_name
        FROM backlink_log b
        LEFT JOIN domains d ON d.id = b.domain_id
        LEFT JOIN pages p ON p.id = b.internal_page_id
        LEFT JOIN backlink_types bt ON bt.id = b.type_id
        LEFT JOIN link_rel_attributes lra ON lra.id = b.rel_id
        LEFT JOIN vendors v ON v.id = b.vendor_id
        ${whereClause}
        ORDER BY b.id DESC
        LIMIT ? OFFSET ?
        `,
    [...params, limit, offset]
  );

  // 4️⃣ Map created_by / updated_by to user names
  const data = rows.map((row: any) => ({
    ...row,
    created_by: userMap.get(row.created_by) || "(Unknown)",
    updated_by: userMap.get(row.updated_by) || "(Unknown)",
    user_id: userMap.get(row.user_id) || "(Unknown)",
  }));

  return { data, total };
};
