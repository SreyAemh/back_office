import { PoolConnection } from "mysql2/promise";
import { crmDb, seoDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { decryptAESGCM } from "../utils/AESEncryption";
import { CreateDomain, UpdateDomain } from "../dtos/types/domain";
import { createDomainUserRepository, getDomainUserByIdRepository } from "./domainUser.repository";
import { createDomainEmailRepository, getDomainEmailByIdRepository } from "./domainEmail.repository";
import { getProtocolByIdRepository } from "./protocol.repository";
import { getWhereQuery } from "../../../core/utils/baseRepository";
import { getKeysByValue } from "../../../core/utils/helper";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";

// -----------------------
// Create
// -----------------------
export const createDomainRepository = async (
    newDomain: CreateDomain,
    userId: string,
    parentConnection?: PoolConnection
): Promise<number> => {     
    const connection = parentConnection ? parentConnection : await seoDb.getConnection(); 
    try {
        let domainUserId = newDomain.domain_user_id;
        let domainEmailId = newDomain.domain_email_id;

        if (!newDomain.domain_user_id && (newDomain.domain_user && newDomain.domain_user_pw)) {
          domainUserId = await createDomainUserRepository({ 
            user: newDomain.domain_user, 
            user_pw: newDomain.domain_user_pw 
          }, userId, connection);
        };
          
        if (!newDomain.domain_email_id && (newDomain.domain_email && newDomain.domain_email_pw)) {
          domainEmailId = await createDomainEmailRepository({ 
            email: newDomain.domain_email, 
            email_pw: newDomain.domain_email_pw 
          }, userId, connection);
        };

        const domainUser = await getDomainUserByIdRepository(domainUserId);
        const domainEmail = await getDomainEmailByIdRepository(domainEmailId);
        const protocol = await getProtocolByIdRepository(newDomain.protocol_id);

        if (!protocol) throw new AppError("Protocol not found", HttpStatus.NOT_FOUND);

        const [result]: any = await connection.query(
            `
              INSERT INTO domains (
                  domain_name,
                  user_id, 
                  domain_link, 
                  protocol_id,
                  subdomain_id, 
                  domain_user_id, 
                  domain_email_id,
                  link_entity, 
                  drive_link, 
                  short_desc,
                  long_desc, 
                  note, 
                  tel, 
                  created_by, 
                  updated_by, 
                  entity_address
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                newDomain.domain_name,
                userId,
                newDomain.domain_link,
                protocol.id,
                newDomain.subdomain_id,
                domainUser?.id || null,
                domainEmail?.id || null,
                newDomain.link_entity,
                newDomain.drive_link,
                newDomain.short_desc,
                newDomain.long_desc,
                newDomain.note,
                newDomain.tel,
                userId,
                userId,
                newDomain.entity_address
            ]
        );
        
        if (!parentConnection) await connection.commit();
        return result.insertId;
    } catch (err: any) {
      // Rollback transaction on error
      await connection.rollback();
      throw err;
    } finally {
      // Release connection
      connection.release();
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllDomainRepository = async (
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
    userRows.forEach((u: any) => userMap.set(u.id, u.name,));

    if (search?.handler) {
      const user = getKeysByValue(userMap, search?.handler);
      if (user) {
        searchFields.push('d.user_id');
        searchValues.push(user);
      };
    };

    if (search?.creator) {
      const user = getKeysByValue(userMap, search?.creator);
      if (user) {
        searchFields.push('d.created_by');
        searchValues.push(user);
      };
    };

    if (search?.startDate || search?.endDate) {
      searchDateFields.push({ field: 'd.created_at', cond: 'BETWEEN' });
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
        `SELECT COUNT(d.id) AS total FROM domains d ${where} ${whereCondition.whereQuery}`,
        whereCondition.queryParams
    );
    const total = countRows[0]?.total || 0;

    // Fetch paginated domains with joins
    const [rows]: any = await seoDb.query(
        `
          SELECT 
              d.id,
              d.domain_name,
              d.domain_link,
              d.link_entity,
              d.note,
              d.tel,
              d.created_at,
              d.created_by,
              d.user_id
          FROM domains d
          ${where} ${whereCondition.whereQuery}
          ORDER BY d.id DESC
          LIMIT ? OFFSET ?
        `,
        [...whereCondition.queryParams, limit, offset]
    );

    // Map created_by / updated_by to user names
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
export const getDomainByIdRepository = async (id: number)=> {
    if (!id) return null
    const [rows]: any = await seoDb.query(
        `
            SELECT 
                id, 
                domain_name, 
                domain_link, 
                protocol_id,
                subdomain_id, 
                domain_user_id, 
                domain_email_id,
                link_entity, 
                drive_link, 
                short_desc,
                long_desc, 
                note, 
                tel,
                created_at, 
                created_by, 
                updated_at, 
                updated_by, 
                entity_address 
            FROM domains WHERE id = ?
        `,
        [id]
    );

    return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateDomainRepository = async (
    id: number,
    updated: UpdateDomain,
    userId: string
) => {
    if (!id) throw new AppError("Domain ID is required", HttpStatus.BAD_REQUEST);

    const fields: string[] = [];
    const values: any[] = [];

    if (updated.protocol_id !== undefined) {
        const protocol = await getProtocolByIdRepository(updated.protocol_id);
        if (!protocol) throw new AppError("Protocol not found", HttpStatus.NOT_FOUND);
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
    fields.push("updated_at = NOW()");
    fields.push("updated_by = ?");
    values.push(userId);

    const sql = `UPDATE domains SET ${fields.join(", ")} WHERE id = ?`;
    values.push(id);

    const [result]: any = await seoDb.query(sql, values);

    if (result.affectedRows === 0) throw new AppError("Domain not found", HttpStatus.NOT_FOUND);

    // Fetch updated row
    const [rows]: any = await seoDb.query(`SELECT * FROM domains WHERE id = ?`, [id]);
    return rows[0];
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainRepository = async (id: number) => {
  const conn = await seoDb.getConnection();
  try {
    await conn.beginTransaction();
    
    if (!id) return null
    const [rows]: any = await conn.query(
        `
          SELECT 
              id, 
              subdomain_id, 
              domain_user_id, 
              domain_email_id
          FROM domains WHERE id = ?
        `,
        [id]
    );

    if (!rows[0]?.id) throw new AppError("Domains not found", HttpStatus.NOT_FOUND);

    // Delete subdomain associate
    if (rows[0]?.subdomain_id) {
      await conn.query("DELETE FROM subdomains WHERE id = ?", [rows[0].subdomain_id]);
    };

    // Delete domain_user associate
    if (rows[0]?.domain_user_id) {
      await conn.query("DELETE FROM domain_users WHERE id = ?", [rows[0].domain_user_id]);
    };

    // Delete domain_email associate
    if (rows[0]?.domain_email_id) {
      await conn.query("DELETE FROM domain_emails WHERE id = ?", [rows[0].domain_email_id]);
    };
      
    // Delete domain
    const [result]: any = await conn.query("DELETE FROM domains WHERE id = ?", [id]);

    await conn.commit();
    return result.affectedRows > 0;
  } catch (err: any) {
    await conn.rollback();
    throw err
  } finally {
    conn.release();
  };
};

// -----------------------
// Get By create BY Group user
// -----------------------
export const getDomainByGroupUserRepository = async (userId: string) => {
  try {
    if (!userId) throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);

    // Fetch all users to map ID => name
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => userMap.set(u.id, u.name));

    // Fetch domains with LEFT JOINs to avoid dropping rows
    const [rows]: any = await seoDb.query(
      `
      SELECT
        d.id AS domain_id,
        d.domain_name,
        d.drive_link,
        d.short_desc,
        d.long_desc,
        d.note,
        d.tel,
        d.link_entity,
        d.created_at,
        d.created_by,
        d.updated_at,
        d.updated_by,
        d.domain_link,
        d.entity_address,

        p.name AS protocol,
        s.label AS subdomain,
        du.user AS domain_user,
        du.user_pw AS user_password,
        de.email AS domain_email,
        de.email_pw AS email_password,

        pg.path,
        pg.canonical_url,
        pg.http_status,
        pg.indexable,
        pg.meta_title,
        pg.meta_description,
        pg.content_hash,

        art.external_url,
        art.vendor_link,
        art.article_name,
        art.note AS article_note,
        art.article_tag,
        art.article_link,
        art.content_type,
        art.status AS article_status,
        art.indexed AS article_indexed,
        art.word_count,

        b.source_domain,
        b.note AS backlink_note,
        b.source_url,
        b.target_url,
        b.status AS backlink_status,
        b.indexed AS backlink_indexed,
        b.price_usd

      FROM domains d
      JOIN protocols p ON p.id = d.protocol_id
      JOIN subdomains s ON s.id = d.subdomain_id
      JOIN domain_users du ON du.id = d.domain_user_id
      JOIN domain_emails de ON de.id = d.domain_email_id
      LEFT JOIN pages pg ON pg.domain_id = d.id
      LEFT JOIN articles art ON art.domain_id = d.id
      LEFT JOIN backlinks b on b.domain_id = d.id
      WHERE d.created_by = ?
      ORDER BY d.created_at desc
      `,
      [userId]
    );

    if (!rows || rows.length === 0) return [];

    const secretKey = process.env.AES_SECRET_KEY_DOMAIN_USER;
    if (!secretKey) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_USER is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    const secretKeyEmail = process.env.AES_SECRET_KEY_DOMAIN_EMAIL;
    if (!secretKey) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_EMAIL is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    const data = rows.map((row: any) => ({
      ...row,
      created_by: userMap.get(row.created_by) || "(Unknown)",
      updated_by: userMap.get(row.updated_by) || "(Unknown)",
      user_password: row.user_password ? decryptAESGCM(row.user_password, secretKey) : null,
      email_password: row.email_password ? decryptAESGCM(row.email_password, secretKeyEmail) : null,
    }));

    return data;
  } catch (err: any) {
    // console.error("Error fetching grouped domains by user:", err.message);
    // throw new AppError(err.message || "Failed to fetch user group domains", HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// -----------------------
// Assign domain to User
// -----------------------
export const assignDomainRepository = async (domainId: number, userId: string) => {
  const [userCheck]: any = await crmDb.query(`SELECT id FROM user WHERE id = ?`, [userId]);
  if (userCheck.length === 0) {
    throw new AppError("User not found in CRM database", HttpStatus.NOT_FOUND);
  }

  const [result]: any = await seoDb.query(
    `UPDATE domains SET user_id = ?, updated_at = NOW() WHERE id = ?`,
    [userId, domainId]
  );

  if (result.affectedRows === 0) throw new AppError("Domain not found", HttpStatus.NOT_FOUND);

  return { user_id: userId };
};

// -----------------------
// Get By User ID
// -----------------------
export const getDomainByUserIdRepository = async (
  userId: string,
  page: number,
  limit: number,
  search?: any,
) => {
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
      searchFields.push({ field: 'd.user_id', cond: '=' });
      searchValues.push(userId);
    };

    if (search?.creator) {
      const user = getKeysByValue(userMap, search?.creator);
      if (user) {
        searchFields.push('d.created_by');
        searchValues.push(user);
      };
    };

    if (search?.startDate || search?.endDate) {
      searchDateFields.push({ field: 'd.created_at', cond: 'BETWEEN' });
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
        `SELECT COUNT(d.id) AS total FROM domains d ${where} ${whereCondition.whereQuery}`,
        whereCondition.queryParams
    );
    const total = countRows[0]?.total || 0;

    // Fetch domains with LEFT JOINs to avoid dropping rows
    const [rows]: any = await seoDb.query(
      `
      SELECT
        d.id AS domain_id,
        d.domain_name,
        d.drive_link,
        d.short_desc,
        d.long_desc,
        d.note,
        d.tel,
        d.link_entity,
        d.domain_link,
        d.created_at,
        d.created_by,
        d.updated_at,
        d.updated_by,
        d.entity_address,
        d.user_id,

        p.name AS protocol,
        s.label AS subdomain,
        du.user AS domain_user,
        du.user_pw AS user_password,
        de.email AS domain_email,
        de.email_pw AS email_password,

        pg.path,
        pg.canonical_url,
        pg.http_status,
        pg.indexable,
        pg.meta_title,
        pg.meta_description,
        pg.content_hash,

        art.external_url,
        art.vendor_link,
        art.article_name,
        art.note AS article_note,
        art.article_tag,
        art.article_link,
        art.content_type,
        art.status AS article_status,
        art.indexed AS article_indexed,
        art.word_count,

        b.source_domain,
        b.note AS backlink_note,
        b.source_url,
        b.target_url,
        b.status AS backlink_status,
        b.indexed AS backlink_indexed,
        b.price_usd

      FROM domains d
      LEFT JOIN protocols p ON p.id = d.protocol_id
      LEFT JOIN subdomains s ON s.id = d.subdomain_id
      LEFT JOIN domain_users du ON du.id = d.domain_user_id
      LEFT JOIN domain_emails de ON de.id = d.domain_email_id
      LEFT JOIN pages pg ON pg.domain_id = d.id
      LEFT JOIN articles art ON art.domain_id = d.id
      LEFT JOIN backlinks b on b.domain_id = d.id
      ${where} ${whereCondition.whereQuery}
      ORDER BY d.updated_at desc
      LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    const secretKey = process.env.AES_SECRET_KEY_DOMAIN_USER;
    if (!secretKey) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_USER is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    const secretKeyEmail = process.env.AES_SECRET_KEY_DOMAIN_EMAIL;
    if (!secretKey) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_EMAIL is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    const data = rows.map((row: any) => ({
      ...row,
      created_by: userMap.get(row.created_by) || "(Unknown)",
      updated_by: userMap.get(row.updated_by) || "(Unknown)",
      user_id: userMap.get(row.user_id) || "(Unknown)",
      user_password: row.user_password ? decryptAESGCM(row.user_password, secretKey) : null,
      email_password: row.email_password ? decryptAESGCM(row.email_password, secretKeyEmail) : null,
    }));

    return { data, total };
  } catch (err: any) {
    // throw new AppError(err.message || "Failed to fetch user group domains", HttpStatus.INTERNAL_SERVER_ERROR);
    throw err;
  }
};

// -----------------------
// Delete User From domain
// -----------------------
const ADMIN_JACKY_ID = process.env.ADMIN_JACKY_ID;
export const removeUserFromDomainRepository = async (id: number) => {
  const [result]: any = await seoDb.query(
    `
      UPDATE domains
      SET user_id = ?, updated_at = NOW()
      WHERE id = ?
    `,
    [ADMIN_JACKY_ID, id] // assign to Admin Jacky
  );

  if (result.affectedRows === 0) {
    throw new AppError("Domain not found", HttpStatus.NOT_FOUND);
  }

  return { success: true};
};