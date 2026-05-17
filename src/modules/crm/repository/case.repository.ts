import { crmDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { baseUpdate } from "../../../core/utils/baseRepository";
import { getKeysByPredicate } from "../../../core/utils/helper";
import { getWhereQuery } from "../../../core/utils/baseRepository";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";
import { UpdateCase } from "../dtos/types/case.type";
import { CaseUpdateHandler, CreateCaseAssInput } from "../dtos/validators/case.schema";


// -----------------------
//  Get All
// -----------------------
export const getCasesRepository = async (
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

    if (search?.staffName) {
      searchFields.push({ field: 'u.name', cond: 'LIKE' });
      searchValues.push(search?.staffName);
    };

    if (search?.userName) {
      searchFields.push({ field: 'a.alias', cond: 'LIKE' });
      searchValues.push(search?.userName);
    };

    if (search?.contactLine) {
      searchFields.push({ field: 'a.line', cond: 'LIKE' });
      searchValues.push(search?.contactLine);
    };

    if (search?.lastCallStatus) {
      searchFields.push({ field: 'a.last_call_status', cond: 'LIKE' });
      searchValues.push(search?.lastCallStatus);
    };

    if (search?.assignedDate) {
      searchDateFields.push({ field: 'dc.updated_at', cond: 'BETWEEN' });
      searchValues.push(convertToIsoDateTime(search?.assignedDate, { defaultStart: true }));
      searchValues.push(convertToIsoDateTime(search?.assignedDate, { defaultEnd: true }));
    };

    if (search?.lastCall) {
      searchDateFields.push({ field: 'a.last_call_at', cond: 'BETWEEN' });
      searchValues.push(convertToIsoDateTime(search?.lastCall, { defaultStart: true }));
      searchValues.push(convertToIsoDateTime(search?.lastCall, { defaultEnd: true }));
    };

    const whereCondition = getWhereQuery({ 
      checkDateFields: searchDateFields,
      checkFields: searchFields,
      valueOfFields: searchValues
    });

    const where = whereCondition.whereQuery ? `WHERE` : ``;

    // total count
    const [countRows]: any = await connection.query(
      `
        SELECT COUNT(dc.id) as total
        FROM deposit_cases dc
        LEFT JOIN user u ON u.id = dc.current_user_id
        LEFT JOIN alias a ON a.alias_id = dc.alias_id
        ${where} ${whereCondition.whereQuery}
      `,
      whereCondition.queryParams
    );

    const total = countRows[0].total;

    // fetch rows with number_of_day calculated as days until due_switch_at
    const [rows]: any = await connection.query(
      `
        SELECT 
          dc.id, 
          dc.alias_id, 
          a.platform_id,
          dc.current_user_id, 
          u.name as staff_name, 
          dc.description,     
          dc.status, 
          dc.life_cycle,
          dc.last_deposit_at,
          dc.deposit_count,
          dc.priority, 
          dc.created_at, 
          dc.updated_at,
          dc.due_switch_at,

          a.alias,
          a.contact_id,
          a.register_date,
          a.line,
          a.last_call_at,
          a.last_call_status,

          dc.history_note,
          dc.case_note,

          DATEDIFF(dc.due_switch_at, NOW()) AS number_of_day

        FROM deposit_cases dc
          LEFT JOIN user u 
            ON u.id = dc.current_user_id
          LEFT JOIN alias a
            ON a.alias_id = dc.alias_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY dc.id DESC
        LIMIT ? OFFSET ?
      `,
      [...whereCondition.queryParams, limit, offset]

      // GREATEST(DATEDIFF(dc.due_switch_at, NOW()), 0) AS number_of_day

    );

    await connection.commit();
    return {
      data: rows,
      pagination: {
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        limit,
        hasNext: page * limit < total,
        hasPrevious: page > 1,
      },
    };
  } catch (err: any) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  };
};


// Update case
export const updateCaseRepository = async (
  caseId: number,
  updatedCase: UpdateCase
) => {
  const conn = await crmDb.getConnection();

  try {
    // Start transaction
    await conn.beginTransaction();

    // 1️⃣ Validate alias_id if provided
    if (updatedCase.alias_id !== undefined && updatedCase.alias_id !== null) {
      const [aliasRows]: any = await conn.query(
        `SELECT alias_id FROM alias WHERE alias_id = ?`,
        [updatedCase.alias_id]
      );
      if (!aliasRows.length) {
        throw new AppError("Alias not found", HttpStatus.NOT_FOUND);
      }
    }

    // 2️⃣ Validate current_user_id if provided
    if (updatedCase.current_user_id) {
      const [userRows]: any = await conn.query(
        `SELECT id FROM user WHERE id = ?`,
        [updatedCase.current_user_id]
      );
      if (!userRows.length) {
        throw new AppError("User not found", HttpStatus.NOT_FOUND);
      }
    }

    // 3️⃣ Build dynamic UPDATE query
    const fields: string[] = [];
    const values: any[] = [];

    for (const key in updatedCase) {
      const k = key as keyof UpdateCase;
      const value = updatedCase[k];

      if (value !== undefined) {
        fields.push(`${k} = ?`);
        values.push(value);
      }
    }

    // Always update timestamp
    fields.push(`updated_at = ?`);
    values.push(new Date());

    // 4️⃣ Execute UPDATE query
    const [result]: any = await conn.query(
      `UPDATE deposit_cases SET ${fields.join(", ")} WHERE id = ?`,
      [...values, caseId]
    );

    // Commit transaction
    await conn.commit();

    return result;
  } catch (error) {
    // Rollback transaction on error
    await conn.rollback();
    throw error;
  } finally {
    // Release connection
    conn.release();
  }
};

// -----------------------
// Update Case Handler
// -----------------------
export const updateCaseHandlerRepository = async (
  cases: CaseUpdateHandler[]
) => {
  const failedMessage = "Upload cases failed";
  const connection = await crmDb.getConnection();

  try {
    if (cases.length > 0) {
      await connection.beginTransaction();

      type ObjectOfArrays = {[K in keyof CaseUpdateHandler]: Array<CaseUpdateHandler[K]>};

      const transformedObject = cases.reduce((acc, currentItem) => {

        // Iterate over the keys of the current item
        (Object.keys(currentItem) as Array<keyof CaseUpdateHandler>).forEach(key => {

          // Ensure the accumulator has an array initialized for this key
          if (!acc[key]) (acc)[key] = [];

          // Push the current item's value into the corresponding array
          if (currentItem[key] !== undefined && currentItem[key] !== null) {
            (acc[key] as any[]).push(currentItem[key]); 
          };
        });

        return acc;
      }, {} as ObjectOfArrays);

      if (!transformedObject.username?.length)
        throw new AppError(`${failedMessage}: Username is required`, HttpStatus.BAD_REQUEST, "Username is required");

      if (!transformedObject.case_handler?.length)
        throw new AppError(`${failedMessage}: Handler is required`, HttpStatus.BAD_REQUEST, "Handler is required");

      const alias = [...new Set(transformedObject.username)];
      const users = [...new Set(transformedObject.case_handler)];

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

      const [caseRows]: any = await connection.query(
          `
            SELECT dc.id, a.alias_id, a.alias, a.platform_id, p.platform_name
            FROM deposit_cases dc
            JOIN alias a ON a.alias_id = dc.alias_id
            LEFT JOIN platforms p on a.platform_id = p.platform_id
            WHERE a.alias IN (?)
          `,
          [alias]
      );

      const caseMap = new Map<number, { 
        id: number,
        alias_id: number, 
        alias: string, 
        platform_id: number, 
        platform_name: string
      } > ();
      caseRows.forEach((dc: any) => caseMap.set(dc.id, { 
          id: dc.id,
          alias_id: dc.alias_id, 
          alias: dc.alias,
          platform_id: dc.platform_id,
          platform_name: dc.platform_name
      }));

      const usersMap = new Map<string, {id: string}>();
      usersRows.forEach((u: any) => usersMap.set(u.name, { 
          id: u.id
      }));

      const casesToUpdate: any = cases.map(caseItem => {
        const matchedCasesIds = getKeysByPredicate(caseMap, v => v.platform_name === caseItem.platform && v.alias === caseItem.username);
        const caseId = matchedCasesIds[0] || 0
        const depositCase = caseMap.get(caseId);

        if (!caseId || !depositCase?.alias_id) 
          throw new AppError(`Alias ${caseItem.username} not exist in platform ${caseItem.platform}`, HttpStatus.BAD_REQUEST, "Invalid Platform");
        
        return {id: depositCase.id, data: [usersMap.get(caseItem.case_handler)?.id]}
      });

      let result = [];
      for (const data of casesToUpdate) {
        const updated = await baseUpdate("deposit_cases", data.id, ["current_user_id"], data.data, connection);
        result.push(updated)
      };

      await connection.commit();
      return result;
    };

  } catch (err) {
      await connection.rollback();
      throw err;
  } finally {
      connection.release();
  };
};

// Delete case 
export const deleteCaseRepository = async (caseId: number)=>{
    const [result]: any = await crmDb.query(
        `DELETE FROM deposit_cases WHERE id = ?`,
        [caseId]
    )

    return result;
}

// -----------------------
// Create case + assign user in one repository function
// -----------------------
export const createAndAssignCaseRepository = async (
  input: CreateCaseAssInput
): Promise<{ caseData: any }> => {
  const conn = await crmDb.getConnection();
  try {
    await conn.beginTransaction();

    // 2️⃣ Validate alias if provided
    if (input.alias_id) {
      const [aliasRows]: any = await conn.query(
        `SELECT alias_id FROM alias WHERE alias_id = ?`,
        [input.alias_id]
      );
      if (!aliasRows.length) throw new AppError("Alias not found", HttpStatus.NOT_FOUND);
    }

    // 4️⃣ Insert new case (🚨 remove due_switch_at, MySQL computes it)
    const [insertCaseResult]: any = await conn.query(
      `INSERT INTO deposit_cases
      (
        alias_id, 
        status,
        last_deposit_at, 
        life_cycle, 
        priority, 
        description,
        history_note,
        case_note,
        created_at, 
        updated_at
      )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        input.alias_id,
        input.status,
        input.last_deposit_at,
        input.life_cycle,
        input.priority,
        input.description,
        input.history_note,
        input.case_note
      ]
    );

    const caseId = insertCaseResult.insertId;

    // 5️⃣ Fetch full inserted case
    const [caseDataRows]: any = await conn.query(
      `
        SELECT * 
        FROM deposit_cases WHERE id = ? 
      `,
      [caseId]
    );

    const caseData = caseDataRows[0];

    await conn.commit();

    return { caseData };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  };
};

// Get by ID
export const getCaseByIdRepository = async (id: number) =>{
  const [rows]: any = await crmDb.query(
    `
    SELECT
        dc.id,
        dc.alias_id,
        dc.description,
        dc.status,
        dc.priority,
        dc.created_at,
        dc.updated_at,
        dc.life_cycle,
        dc.history_note,
        dc.case_note,

        a.alias,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        u.role AS user_role
    FROM deposit_cases dc
    INNER JOIN user u ON dc.current_user_id = u.id
    INNER JOIN alias a ON dc.alias_id = a.alias_id
    WHERE dc.id = ?
      AND dc.status NOT IN ('closed')
    ORDER BY dc.created_at DESC;

    `,
    [id]
  )

  return rows[0] || null;
}

// Get by User ID
export const getCasesByUserIdRepository = async (
    userId: string
): Promise<any[]> => {
    const [rows]: any = await crmDb.query(
        `
            SELECT
                dc.id,
                dc.alias_id,
                dc.description,
                dc.status,
                dc.priority,
                dc.created_at,
                dc.updated_at,
                a.alias,
                a.life_cycle,
                u.id AS user_id,
                u.name AS user_name,
                u.email AS user_email,
                u.role AS user_role
            FROM deposit_cases dc
            INNER JOIN user u ON dc.current_user_id = u.id
            INNER JOIN alias a ON dc.alias_id = a.alias_id
            WHERE dc.current_user_id = ?
            ORDER BY dc.created_at DESC
        `,
        [userId]
    );
    return rows;
};
