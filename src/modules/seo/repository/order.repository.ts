import { Role } from "../../../core/constants/role";
import { crmDb, seoDb } from "../../../core/db/db";
import { AppError } from "../../../core/utils/customError";
import { HttpStatus } from "../../../core/http/httpStatus";
import { getKeysByValue } from "../../../core/utils/helper";
import { AuthUser } from "../../../core/utils/getUserFromRequest";
import { baseDeleteByIds, baseFindById, baseInsert, baseUpdate, getWhereQuery } from "../../../core/utils/baseRepository";
import { CreateCreditsBalance } from "../dtos/validators/credits.schema";
import { CreatedOrder, updatedOrder } from "../dtos/types/order";
import { createCreditsBalance } from "./credits/creditFunctions";
import { convertToIsoDateTime } from "../../../core/utils/dateFormat";


// -----------------------
// Create
// -----------------------
export const createOrderRepository = async (
  newOrder: CreatedOrder,
  userId: string
): Promise<number> => {
  if (!userId) {
    throw new AppError("User ID is required", HttpStatus.BAD_REQUEST);
  }

  // 🔍 Validate domain existence
  if (newOrder.domain_id) {
    const [domainRows]: any = await seoDb.query(
      `SELECT id FROM domains WHERE id = ?`,
      [newOrder.domain_id]
    );
    if (domainRows.length === 0) {
      throw new AppError("Domain not found", HttpStatus.BAD_REQUEST);
    }
  }

  // 🔍 Validate requester
  if (newOrder.requester_id) {
    const [requesterRows]: any = await crmDb.query(
      `SELECT id FROM user WHERE id = ?`,
      [newOrder.requester_id]
    );
    if (requesterRows.length === 0) {
      throw new AppError("Requester not found", HttpStatus.BAD_REQUEST);
    }
  }

  // 🔍 Validate article existence
  if (newOrder.article_id) {
    const [articleRows]: any = await seoDb.query(
      `SELECT id FROM articles WHERE id = ?`,
      [newOrder.article_id]
    );
    if (articleRows.length === 0) {
      throw new AppError("Article not found", HttpStatus.BAD_REQUEST);
    }
  }

  // 🔍 Validate backlink existence
  if (newOrder.backlink_id) {
    const [backlinkRows]: any = await seoDb.query(
      `SELECT id FROM backlinks WHERE id = ?`,
      [newOrder.backlink_id]
    );
    if (backlinkRows.length === 0) {
      throw new AppError("Backlink not found", HttpStatus.BAD_REQUEST);
    }
  }

  // 🧩 Insert order
  const [result]: any = await seoDb.query(
    `
      INSERT INTO orders (
        created_by,
        updated_by,
        order_type,
        requester_id,
        domain_id,
        article_id,
        backlink_id,
        service_link,
        cost,
        order_status,
        quality_status,
        acceptance_status,
        service_provider,
        note
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      userId, 
      userId,
      newOrder.order_type,
      newOrder.requester_id ?? null,
      newOrder.domain_id ?? null,
      newOrder.article_id ?? null,
      newOrder.backlink_id ?? null,
      newOrder.service_link ?? null,
      newOrder.cost,
      newOrder.order_status,
      newOrder.quality_status ?? null,
      newOrder.acceptance_status ?? null,
      newOrder.service_provider ?? null,
      newOrder.note ?? null,
    ]
  );

  if (!result.insertId) {
    throw new AppError("Failed to create order", HttpStatus.BAD_REQUEST);
  }

  return result.insertId;
};

// -----------------------
// Get All
// -----------------------
export const getAllOrderRepository = async (
  page: number,
  limit: number,
  search?: any,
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

  if (search?.creator) {
    const user = getKeysByValue(userMap, search?.creator);
    if (user) {
      searchFields.push('o.created_by');
      searchValues.push(user);
    };
  };

  if (search?.requester) {
    const user = getKeysByValue(userMap, search?.requester);
    if (user) {
      searchFields.push('o.requester_id');
      searchValues.push(user);
    };
  };

  if (search?.serviceProvider) {
    searchFields.push({ field: 'o.service_provider', cond: 'LIKE' });
    searchValues.push(`%${search.serviceProvider}%`);
  };

  if (search?.orderType) {
    searchFields.push({ field: 'o.order_type', cond: 'LIKE' });
    searchValues.push(`%${search.orderType}%`);
  };

  if (search?.domainName) {
    searchFields.push({field: 'd.domain_name', cond: 'LIKE'});
    searchValues.push(`%${search.domainName}%`);
  };

  if (search?.status && search.status === 'approved') {
    searchFields.push({field: `ao.created_at IS NOT NULL`, cond: 'IS'});
  } else if (search?.status) {
    searchFields.push({field: `o.order_status`, cond: '='});
    searchValues.push(search?.status);
  };

  if (search?.startDate || search?.endDate) {
    searchDateFields.push({ field: 'o.created_at', cond: 'BETWEEN' });
    searchValues.push(convertToIsoDateTime(search?.startDate, { defaultStart: true }));
    searchValues.push(convertToIsoDateTime(search?.endDate, { defaultEnd: true }));
  }

  const whereCondition = getWhereQuery({ 
    checkDateFields: searchDateFields,
    checkFields: searchFields,
    valueOfFields: searchValues
  });

  const where = whereCondition.whereQuery ? `WHERE` : ``;

  // 2️ Get total count
  const [countRows]: any = await seoDb.query(
    `
      SELECT COUNT(o.id) AS total FROM orders o 
      LEFT JOIN approved_orders ao ON o.id = ao.order_id
      LEFT JOIN domains d ON o.domain_id = d.id
      ${where} ${whereCondition.whereQuery}
    `,
    whereCondition.queryParams
  );
  const total = countRows[0]?.total || 0;

  // 3️ Fetch paginated orders with joined domain
  const [rows]: any = await seoDb.query(
    `
        SELECT
          o.id,
          o.stage,
          o.cost,
          o.order_status,
          o.quality_status,
          o.acceptance_status,
          o.order_type,
          o.requester_id,
          o.service_link,
          o.service_provider,
          d.domain_name,
          ao.created_at AS approval_date,
          o.created_at
        FROM orders o
        LEFT JOIN domains d ON o.domain_id = d.id
        LEFT JOIN approved_orders ao ON o.id = ao.order_id
        ${where} ${whereCondition.whereQuery}
        ORDER BY o.id DESC
        LIMIT ? OFFSET ?
        `,
    [...whereCondition.queryParams, limit, offset]
  );

  // 4️ Map created_by → user name
  const data = rows.map((row: any) => {
    const costValueAsNumber = parseFloat(row.cost);
    const formattedCost = costValueAsNumber.toLocaleString('en-US');
    
    return {
      ...row,
      cost: formattedCost,
      requester_id: userMap.get(row.requester_id) || "(Unknown)",
    };
  });

  return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getOrderByIdRepository = async (id: any) => {
  if (!id) return null;
  const [rows]: any = await seoDb.query(
    `
        SELECT
          o.id,
          o.stage,
          o.cost,
          o.order_status,
          o.quality_status,
          o.acceptance_status,
          o.requester_id,
          o.service_link,
          o.order_type,
          o.service_provider,
          a.article_name,
          a.external_url,
          d.domain_name,
          d.domain_link,
          b.source_url,
          b.target_url,
          o.note,
          ao.created_at AS approval_date,
          o.created_by,
          o.created_at,
          o.updated_by,
          o.updated_at
        FROM orders o
        LEFT JOIN articles a ON o.article_id = a.id
        LEFT JOIN domains d ON o.domain_id = d.id
        LEFT JOIN backlinks b ON o.backlink_id = b.id
        LEFT JOIN approved_orders ao ON o.id = ao.order_id
        WHERE o.id = ?`,
    [id]
  );

  return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateOrderRepository = async (
  orderId: number,
  updated: updatedOrder,
  user: AuthUser,
) => {
  const connection = await seoDb.getConnection();
  
  try {
    await connection.beginTransaction();
    if (!orderId) throw new AppError("Order ID is required", HttpStatus.BAD_REQUEST);

    let updateFields: string[] = [];
    let updateValues: any[] = [];

    // Check if order with provided id exist
    const currentOrder = await baseFindById("orders", orderId, ['requester_id', 'cost', 'stage'], connection);
    if (!currentOrder) throw new AppError('Approve Order Status Failed', HttpStatus.BAD_REQUEST, 'Order ID not found');

    // Validate quality status
    const validQualityStatuses = ["not_achieved", "achieved"];
    if (updated.quality_status && !validQualityStatuses.includes(updated.quality_status)) {
      throw new AppError(`Invalid quality status. Allowed quality status: ${validQualityStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (updated.quality_status) {

      if (["3", "4"].includes(currentOrder.stage) && ![Role.LEAD_SEO, Role.MANAGER].includes(user.role)) {
        throw new AppError('You are not authorized to update quality status to achieved at this stage', HttpStatus.FORBIDDEN);
      };

      if ([Role.LEAD_SEO, Role.MANAGER].includes(user.role) && updated.quality_status === "achieved") {
        updateFields.push('stage');
        updateValues.push("3");
      };

      updateFields.push('quality_status');
      updateValues.push(updated.quality_status);
    };

    // Validate acceptance status
    const validAcceptanceStatuses = ["onhold", "paid"];
    if (updated.acceptance_status && !validAcceptanceStatuses.includes(updated.acceptance_status)) {
      throw new AppError(`Invalid acceptance status. Allowed: ${validAcceptanceStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (updated.acceptance_status) {
      if (updated.acceptance_status === "paid") {
        updateFields.push('stage');
        updateValues.push("4");
      };
      updateFields.push('acceptance_status');
      updateValues.push(updated.acceptance_status);
    };

    const requester = await baseFindById("user", currentOrder.requester_id, ['id', 'role'], crmDb);

    // Validate status value
    const validStatuses = ["pending", "declined", "approved"];
    if (updated.order_status && !validStatuses.includes(updated.order_status)) {
      throw new AppError(`Invalid order status. Allowed: ${validStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (updated.order_status) {
      if (updated.order_status === "approved") {

        updateFields.push('stage');
        updateValues.push("2");

        if (requester.role === Role.EXEC_SEO) {

          // Check spend limit individual of user that request order
          const users_credits = await baseFindById("users_credits", currentOrder.requester_id, ['remaining_balance'], connection, 'user_id');

          if (parseFloat(users_credits.remaining_balance) < parseFloat(currentOrder.cost)) 
            throw new AppError('Approve Order Status Failed: User credit exceed', HttpStatus.BAD_REQUEST, 'User credit exceed');

          // Check if order already exist in approved order table
          const approved = await baseFindById("approved_orders", orderId, ['order_id'], connection, 'order_id');
          if (approved) 
            throw new AppError('Approve Order Status Failed', HttpStatus.BAD_REQUEST, 'This order already approved onece');
        };
      };

      updateFields.push('order_status');
      updateValues.push(updated.order_status);
    };

    // Validate foreign keys only if provided
    if (updated.domain_id !== null && updated.domain_id !== undefined) {
      const domain = await baseFindById("domains", updated.domain_id, ['id'], connection);
      if (!domain) throw new AppError("Domain not found", HttpStatus.BAD_REQUEST);
    };

    if (updated.article_id !== null && updated.article_id !== undefined) {
      const article = await baseFindById("articles", updated.article_id, ['id'], connection);
      if (!article) throw new AppError("Article not found", HttpStatus.BAD_REQUEST);
    };

    if (updated.backlink_id !== null && updated.backlink_id !== undefined) {
      const backlink = await baseFindById("backlinks", updated.backlink_id, ['id'], connection);
      if (!backlink) throw new AppError("Backlink not found", HttpStatus.BAD_REQUEST);
    };

    // Prepare update fields dynamically
    Object.entries(updated).forEach(([key, value]) => {
      if (!["id"].includes(key) && value !== undefined) {
        updateFields.push(`${key}`);
        updateValues.push(value);
      };
    });

    if (updateFields.length === 0) throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);

    // Add user updated info
    updateFields.push("updated_by");
    updateValues.push(user.id);
    
    // Update order
    const order = await baseUpdate('orders', orderId, updateFields, updateValues, connection);

    if (!order) throw new AppError("Order not found or not updated", HttpStatus.BAD_REQUEST);

    await connection.commit();
    return order;
  } catch (err) {
      await connection.rollback();
      throw err;
  } finally {
      connection.release();
  };
};

// -----------------------
// Approve Order Status (For Manager)
// -----------------------
export const approveOrderStatusRepository = async (
  orderId: number,
  user: AuthUser,
  order_status: string = '',
  quality_status: string = '',
  acceptance_status: string = '',
) => {
  const connection = await seoDb.getConnection();
  
  try {
    await connection.beginTransaction();
    
    if (!orderId) throw new AppError("Order ID is required", HttpStatus.BAD_REQUEST);
    if (!order_status && !quality_status && !acceptance_status) throw new AppError("A status is required", HttpStatus.BAD_REQUEST);

    let updateFields = [];
    let updateValues = [];

    // Check if order with provided id exist
    const currentOrder = await baseFindById("orders", orderId, ['requester_id', 'cost', 'stage'], connection);
    if (!currentOrder) throw new AppError('Approve Order Status Failed', HttpStatus.BAD_REQUEST, 'Order ID not found')

    // Validate quality status
    const validQualityStatuses = ["not_achieved", "achieved"];
    if (quality_status && !validQualityStatuses.includes(quality_status)) {
      throw new AppError(`Invalid quality status. Allowed quality status: ${validQualityStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (quality_status) {

      if (["3", "4"].includes(currentOrder.stage) && ![Role.LEAD_SEO, Role.MANAGER].includes(user.role)) {
        throw new AppError('You are not authorized to update quality status to achieved at this stage', HttpStatus.FORBIDDEN);
      };

      if ([Role.LEAD_SEO, Role.MANAGER].includes(user.role) && quality_status === "achieved") {
        updateFields.push('stage');
        updateValues.push("3");
      };

      updateFields.push('quality_status');
      updateValues.push(quality_status);
    };

    // Validate acceptance status
    const validAcceptanceStatuses = ["onhold", "paid"];
    if (acceptance_status && !validAcceptanceStatuses.includes(acceptance_status)) {
      throw new AppError(`Invalid acceptance status. Allowed: ${validAcceptanceStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (acceptance_status) {
      if (acceptance_status === "paid") {
        updateFields.push('stage');
        updateValues.push("4");
      };
      updateFields.push('acceptance_status');
      updateValues.push(acceptance_status);
    };

    const requester = await baseFindById("user", currentOrder.requester_id, ['id', 'role'], crmDb);

    // Validate status value
    const validStatuses = ["pending", "declined", "approved"];
    if (order_status && !validStatuses.includes(order_status)) {
      throw new AppError(`Invalid order status. Allowed: ${validStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (order_status) {
      if (order_status === "approved") {

        updateFields.push('stage');
        updateValues.push("2");

        if (requester.role === Role.EXEC_SEO) {

          // Check spend limit individual of user that request order
          const users_credits = await baseFindById("users_credits", currentOrder.requester_id, ['remaining_balance'], connection, 'user_id');

          if (parseFloat(users_credits.remaining_balance) < parseFloat(currentOrder.cost)) 
            throw new AppError('Approve Order Status Failed: User credit exceed', HttpStatus.BAD_REQUEST, 'User credit exceed');

          // // Check team credit limit
          // const teamCreditCheck = await checkTeamCreditLimit(connection, currentOrder.cost, 'created_at');
          // if (!teamCreditCheck.result) 
          //   throw new AppError('Approve Order Status Failed', HttpStatus.BAD_REQUEST, teamCreditCheck.message);

          // Check if order already exist in approved order table
          const approved = await baseFindById("approved_orders", orderId, ['order_id'], connection, 'order_id');
          if (approved) 
            throw new AppError('Approve Order Status Failed', HttpStatus.BAD_REQUEST, 'This order already approved onece');
        };
      };

      updateFields.push('order_status');
      updateValues.push(order_status);
    };

    updateFields.push('updated_by');
    updateValues.push(user.id);

    // Update order
    const order = await baseUpdate('orders', orderId, updateFields, updateValues, connection);

    if (!order) throw new AppError("Order not found or not updated", HttpStatus.BAD_REQUEST);

    if (order_status && order_status === "approved") {

      // Create approved order record
      await connection.execute(
        `
        INSERT INTO approved_orders (order_id, created_by, updated_by) 
        VALUES (?, ?, ?)
        `,
        [orderId, user.id, user.id]
      );
    

      if (user.role === Role.EXEC_SEO) {

        // Prepare data for create credit balance
        const data: CreateCreditsBalance = {
          amount: currentOrder.cost, 
          type: "spent", 
          user_id: currentOrder.requester_id
        }

        // Create credit balance type spent
        await createCreditsBalance(connection, data, user.id);
      };
    };

    await connection.commit();

    // Return minimal result
    return order

  } catch (err: any) {
    await connection.rollback();

    throw err;
  } finally {
    connection.release();
  }
};

// --------------------------------------------
// Update order quality_status (Normal staff)
// --------------------------------------------
export const updateQualityStatusRepository = async (
  orderId: number,
  user: AuthUser,
  quality_status: string
) => {
  const connection = await seoDb.getConnection();
  
  try {
    await connection.beginTransaction();
    if (!orderId) throw new AppError("Order ID is required", HttpStatus.BAD_REQUEST);

    let updateFields = [];
    let updateValues = [];

    const currentOrder = await baseFindById('orders', orderId, ['order_status', 'acceptance_status', 'stage'], connection);
    if (currentOrder.order_status !== 'approved') 
      throw new AppError(`You can not update this order. This order status is ${currentOrder.order_status}`, HttpStatus.BAD_REQUEST);
    if (currentOrder.acceptance_status && currentOrder.acceptance_status !== 'onhold') 
      throw new AppError(`You can not update this order. This order already paid`, HttpStatus.BAD_REQUEST);
    if (["3", "4"].includes(currentOrder.stage)) {
      throw new AppError(
        'Forbidden: Order already achieved or paid by lead SEO or manager', 
        HttpStatus.FORBIDDEN, 
        'You are not authorized to update quality status to achieved at this stage'
      );
    };

    // Validate input    
    if (!quality_status) throw new AppError("Quality status is required", HttpStatus.BAD_REQUEST);

    // Validate quality status
    const validQualityStatuses = ["not_achieved", "achieved"];
    if (quality_status && !validQualityStatuses.includes(quality_status)) {
      throw new AppError(`Invalid quality status. Allowed quality status: ${validQualityStatuses.join(", ")}`, HttpStatus.BAD_REQUEST);
    } else if (quality_status) {

      if (["3", "4"].includes(currentOrder.stage) && ![Role.LEAD_SEO, Role.MANAGER].includes(user.role)) {
        throw new AppError('You are not authorized to update quality status to achieved at this stage', HttpStatus.FORBIDDEN);
      };

      if ([Role.LEAD_SEO, Role.MANAGER].includes(user.role) && quality_status === "achieved") {
        updateFields.push('stage');
        updateValues.push("3");
      };

      updateFields.push('quality_status');
      updateValues.push(quality_status);
    };

    updateFields.push('updated_by');
    updateValues.push(user.id);

    const order = await baseUpdate('orders', orderId, updateFields, updateValues, connection);

    if (!order) throw new AppError("Order not found or not updated", HttpStatus.BAD_REQUEST);

    await connection.commit();

    return order

  } catch (err: any) {
    await connection.rollback();

    throw err;
  } finally {
    connection.release();
  };
};


// -----------------------
// Delete
// -----------------------
export const deleteOrderRepository = async (id: number, userId: string) => {
  const connection = await seoDb.getConnection();
  try {
    const result = await baseDeleteByIds('orders', id, connection);

    if (result?.id || (Array.isArray(result) && result.length > 0)) {
      const jsonString: string = JSON.stringify(result);
      await baseInsert(
        'activities_logs', 
        ['type', 'table_name', 'record_id', 'log_message', 'created_by', 'updated_by'], 
        [['delete', 'orders', String(id), jsonString, userId, userId]], 
        connection
      );
    };
    
    await connection.commit();
    return result;
  } catch (err) {
      await connection.rollback();
      throw err;
  } finally {
      connection.release();
  };
};

// -----------------------
//  Get All by requester ID
// -----------------------
export const getAllOrderByRequesterIdRepository = async (
  requesterId: string,
  page: number = 1,
  limit: number = 10,
  search?: any,
) => {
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
      searchFields.push('o.created_by');
      searchValues.push(user);
    };
  };

  if (requesterId) {
    searchFields.push({ field: 'o.requester_id', cond: '=' });
    searchValues.push(requesterId);
  };

  if (search?.serviceProvider) {
    searchFields.push({ field: 'o.service_provider', cond: 'LIKE' });
    searchValues.push(`%${search.serviceProvider}%`);
  };

  if (search?.orderType) {
    searchFields.push({ field: 'o.order_type', cond: 'LIKE' });
    searchValues.push(`%${search.orderType}%`);
  };

  if (search?.domainName) {
    searchFields.push({field: 'd.domain_name', cond: 'LIKE'});
    searchValues.push(`%${search.domainName}%`);
  };

  if (search?.status && search.status === 'approved') {
    searchFields.push({field: `ao.created_at IS NOT NULL`, cond: 'IS'});
  };

  if (search?.startDate || search?.endDate) {
    searchDateFields.push({ field: 'o.created_at', cond: 'BETWEEN' });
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
      SELECT COUNT(o.id) AS total FROM orders o 
      LEFT JOIN approved_orders ao ON o.id = ao.order_id
      LEFT JOIN domains d ON o.domain_id = d.id
      ${where} ${whereCondition.whereQuery}
    `,
    whereCondition.queryParams
  );
  const total = countRows[0]?.total || 0;

  // 3️ Fetch paginated orders with joined domain
  const [rows]: any = await seoDb.query(
    `
      SELECT
        o.id,
        o.stage,
        o.cost,
        o.order_status,
        o.quality_status,
        o.acceptance_status,
        o.order_type,
        o.requester_id,
        o.service_link,
        o.service_provider,
        d.domain_name,
        ao.created_at AS approval_date,
        o.created_at
      FROM orders o
      LEFT JOIN domains d ON o.domain_id = d.id
      LEFT JOIN approved_orders ao ON o.id = ao.order_id
      ${where} ${whereCondition.whereQuery}
      ORDER BY o.id DESC
      LIMIT ? OFFSET ?
    `,
    [...whereCondition.queryParams, limit, offset]
  );

  // 4️ Map created_by → user name
  const data = rows.map((row: any) => {
    const costValueAsNumber = parseFloat(row.cost);
    const formattedCost = costValueAsNumber.toLocaleString('en-US');

    return {
      ...row,
      cost: formattedCost,
      requester_id: userMap.get(row.requester_id) || "(Unknown)",
    };
  });

  return { data, total };
};
