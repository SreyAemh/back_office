import { ResultSetHeader } from "mysql2";
import {crmDb} from "../../../core/db/db";
import { ContactCreate, ContactUpdate } from "../dtos/types/contact.type";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";
import { getWhereQuery } from "../../../core/utils/baseRepository";

// Get all
export const getAllContactsRepository = async (
  page: number = 1,
  limit: number = 10,
  search?: any
) => {
  const offset = (page - 1) * limit;
  const connection = await crmDb.getConnection();

  try {
      await connection.beginTransaction();
  
      const searchFields =  [];
      const searchDateFields =  [];
      const searchValues = [];
  
      if (search?.platformId) {
        searchFields.push({ field: 'a.platform_id', cond: '=' });
        searchValues.push(search?.platformId);
      };
  
      if (search?.name) {
        searchFields.push({ field: 'c.full_name', cond: 'LIKE' });
        searchValues.push(search?.name);
      };
  
      if (search?.userName) {
        searchFields.push({ field: 'a.alias', cond: 'LIKE' });
        searchValues.push(search?.userName);
      };
  
      if (search?.tel) {
        searchFields.push({ field: 'c.tel', cond: 'LIKE' });
        searchValues.push(search?.tel);
      };
  
      if (search?.type) {
        searchFields.push({ field: 'c.contact_type', cond: 'LIKE' });
        searchValues.push(search?.type);
      };
  
      if (search?.registerDate) {
        searchDateFields.push({ field: 'c.register_date', cond: 'BETWEEN' });
        searchValues.push(convertToIsoDateTime(search?.registerDate, { defaultStart: true }));
        searchValues.push(convertToIsoDateTime(search?.registerDate, { defaultEnd: true }));
      };

      const whereCondition = getWhereQuery({ 
        checkDateFields: searchDateFields,
        checkFields: searchFields,
        valueOfFields: searchValues
      });
  
      const where = whereCondition.whereQuery ? `WHERE` : ``;

    // Total count
    const [countResult]: any = await connection.query(
      `
        SELECT COUNT(c.contact_id) as total 
        FROM contacts c
        LEFT JOIN alias a ON a.contact_id = c.contact_id
        ${where} ${whereCondition.whereQuery}
        GROUP BY c.contact_id
      `,
      whereCondition.queryParams
    );
    const total = countResult[0]?.total ?? 0;

    // Paginated data
    const [rows]: any = await connection.query(
      `
        SELECT 
          c.contact_id, 
          c.full_name,
          c.tel,
          c.register_date,
          c.contact_type,
          c.dob,
          c.contact_line
        FROM contacts c
        LEFT JOIN alias a ON a.contact_id = c.contact_id
        ${where} ${whereCondition.whereQuery}
        GROUP BY c.contact_id
        ORDER BY contact_id DESC LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]
    );

    await connection.commit();
    return { rows, total, page, limit };
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };

};

// Get Detail
export const getContactDetailByIdRepository = async (contactId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT
      c.contact_id,
      c.tel,
      c.full_name,
      c.contact_line,
      c.contact_type,
      c.register_date,
      c.personal_note

    FROM contacts c
    WHERE c.contact_id = ?
    `,
    [contactId]
  );

  return rows;
};

export const getContactEmail = async (contactId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT
      cp.value_raw  

    FROM contact_points cp
    WHERE cp.contact_id = ? and cp.channel_code = "EMAIL"
    ORDER BY cp.updated_at DESC
    limit 1
    `,
    [contactId]
  );

  return rows;
};

// Get alias for current contact
export const getAlias = async (contactId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT 
      a.alias_id,
      a.alias,
      a.alias_status,
      a.life_cycle,
      a.register_date,
      a.line,
      a.last_call_at,
      a.last_call_status,
      a.has_deposited,
      a.last_deposit,
      dc.deposit_count,
      a.vip_status,
      a.platform_id,

      p.platform_name,
      p.type_id,
      
      pt.type_name,

      vs.name AS vip_name

    FROM alias a
      LEFT JOIN deposit_cases dc
        ON dc.alias_id = a.alias_id
      LEFT JOIN platforms p
        ON p.platform_id = a.platform_id
      LEFT JOIN platform_types pt
        ON pt.type_id = p.type_id
      LEFT JOIN vip_status vs
        ON vs.id = a.vip_status
    WHERE a.contact_id = ?
    ORDER BY a.register_date DESC
    `,
    [contactId]
  );

  return rows;
}

// Get alias for current contact
export const getAliasName = async (contactId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT 
      a.alias_id,
      a.alias
    FROM alias a
    WHERE a.contact_id = ?
    ORDER BY a.register_date DESC
    `,
    [contactId]
  );

  return rows;
}

// Get user from case to put in alias list in contact detail
export const getUserByAliasId = async (aliasId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT u.id, u.name
    FROM user u
      LEFT JOIN deposit_cases dc ON dc.current_user_id = u.id
    WHERE dc.alias_id = ?
    GROUP BY u.id;
    `,
    [aliasId]
  );

  return rows;
}

// Get user from case to put in alias list in contact detail
export const getCaseByAliasId = async (aliasId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT dc.id, dc.status
    FROM deposit_cases dc
    WHERE dc.alias_id = ?
    `,
    [aliasId]
  );

  return rows;
};


// Get contact points for current contact
export const getContactPoints = async (contactId: number) => {
  const [rows]: any = await crmDb.query(
    `
    SELECT 
      cp.point_id, 
      cp.contact_id, 
      cp.channel_code, 
      cc.channel_name, 
      cp.value_raw, 
      cp.value_norm, 
      cp.is_primary, 
      cp.verify_at, 
      cp.created_at, 
      cp.updated_at,

      u_created.name AS created_by,
      u_created.role AS created_by_role,
      u_updated.name AS updated_by,
      u_updated.role AS updated_by_role

    FROM contact_points cp
    LEFT JOIN contacts c 
      ON c.contact_id = cp.contact_id
    LEFT JOIN contact_channels cc  
      ON cc.channel_code = cp.channel_code
    LEFT JOIN user u_created ON cp.created_by = u_created.id
    LEFT JOIN user u_updated ON cp.updated_by = u_updated.id
    WHERE cp.contact_id = ?
    `,
    [contactId]
  );

  return rows;
}

// Create 
export const createContactRepository = async (contact: ContactCreate) => {
  const connection = await crmDb.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query<ResultSetHeader>(
      `INSERT INTO contacts 
        (tel, full_name, contact_type, register_date, personal_note, contact_line, dob, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        contact.tel,
        contact.full_name,
        contact.contact_type,
        contact.register_date,
        contact.personal_note,
        contact.contact_line,
        contact.dob
      ]
    );

    await connection.commit();

    return { id: result.insertId, ...contact };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};

// UPDATE
export const updateContactRepository = async (
  id: number, 
  contact: Partial<ContactUpdate>
) => {
  try {
    const fields = Object.keys(contact);
    if (fields.length === 0) return null;

    const values = Object.values(contact).map(val => {
      if (val instanceof Date) return val; // already Date object

      // convert ISO string to MySQL datetime format
      if (typeof val === "string" && !isNaN(Date.parse(val))) {
        return new Date(val).toISOString().slice(0, 19).replace("T", " ");
      }
      return val;
    });

    const setClause = fields.map(f => `${f} = ?`).join(", ");

    const [result] = await crmDb.query<ResultSetHeader>(
      `UPDATE contacts SET ${setClause} WHERE contact_id = ?`,
      [...values, id]
    );

    return result.affectedRows > 0;
  } catch (err: any) {
    throw err;
  };
};


// DELETE
export const deleteContactRepository = async (id: number) => {
  const [result] = await crmDb.query<ResultSetHeader>(
    `DELETE FROM contacts WHERE contact_id = ?`,
    [id]
  );
  return result.affectedRows > 0;
};
