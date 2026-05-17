import { Pool, PoolConnection } from "mysql2/promise";
import { crmDb } from "../../../../core/db/db";
import { AppError } from "../../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../../core/http/httpStatus";
import { Role } from "../../../../core/constants/role";
import { baseFindById, getWhereQuery } from "../../../../core/utils/baseRepository";
import { CreateCreditsBalance } from "../../dtos/validators/credits.schema";
import { convertToIsoDateTime } from "../../../../core/utils/dateFormat";


// -----------------------------------------------
// Function update user credit real time
// -----------------------------------------------
export async function updateUserCreditRealTime(
    connection: PoolConnection | Pool, 
    whereField: string | {whereQuery: string, queryParams: any},
    updateBy?: string,
    user_ids?: string | string[],
    selectedStartDate?: Date | string, 
    selectedEndDate?: Date | string,
) {
    const searchDateFields =  [];
    const searchFields =  [];
    const searchValues = [];

    if (user_ids) {
        searchFields.push('user_id');
        searchValues.push(user_ids);
    };

    if (typeof whereField === 'string') {
        if (!selectedStartDate && !selectedEndDate) searchDateFields.push(whereField);
        if (selectedStartDate || selectedEndDate) {
            searchDateFields.push({ field: whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(selectedEndDate, { defaultEnd: true }));
        };
    };

    const where = typeof whereField === 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        currentMonthStartAndEnd: true, 
        checkFields: searchFields, 
        valueOfFields: searchValues
    }) : whereField;

    let whereUser = ``;
    let params = [];
    // let join = `LEFT JOIN`;
    let updateByQuery = ``;

    if (user_ids) {
        // if (typeof user_ids === 'string') join = `JOIN`;
        whereUser = `WHERE uc.user_id IN (?)`;
        params.push(user_ids);
    };

    if (updateBy) {
        updateByQuery = `uc.updated_by = '${updateBy}',`;
    };

    let whereConditionOfOrders = where.whereQuery;

    if (where.whereQuery.includes('user_id')) {
        whereConditionOfOrders = whereConditionOfOrders.replaceAll('user_id', 'requester_id');
    };

    const [result]: any = await connection.query(
        `
        UPDATE users_credits uc
        LEFT JOIN (
            SELECT 
                user_id,
                SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
                SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total
            FROM credits_balance
            ${where.whereQuery ? `WHERE` : ``} ${where.whereQuery}
            GROUP BY user_id
        ) AS totals ON totals.user_id = uc.user_id
        LEFT JOIN (
            SELECT 
                requester_id,
                SUM(cost) AS spent_total
            FROM orders
            ${whereConditionOfOrders ? `WHERE` : ``} ${whereConditionOfOrders}
            GROUP BY requester_id
        ) AS orders ON orders.requester_id = uc.user_id
        SET
            ${updateByQuery}
            uc.spend_limit = COALESCE(totals.bonus_total, 0) + COALESCE(totals.spend_limit_total, 0),
            uc.bonus = COALESCE(totals.bonus_total, 0),
            uc.spent = COALESCE(orders.spent_total, 0)
        ${whereUser}
        `,
        [...where.queryParams, ...where.queryParams, ...params]
    );

    return result;
};

// -----------------------------------------------
// Function get default spend limit
// -----------------------------------------------
export async function getDefaultSpendLimit(
    connection: PoolConnection | Pool, 
): Promise<number> {
    const [defaultLimitRows]: any = await connection.execute(
        `
        SELECT spend_limit AS total
        FROM default_limit 
        ORDER BY created_at DESC
        LIMIT 1
        `,
    );
    return defaultLimitRows[0]?.total || 0;
};

// ----------------------------------------------------------------------------
// Function get users credits real time from orders Total (spend_limit, bonus, spent, remaining_balance)
// ----------------------------------------------------------------------------
export async function getRealTimeUsersCreditsTotal(
    connection: PoolConnection | Pool, 
    options?: {
        whereField?: string | {whereQuery: string, queryParams: any[]},
        user_ids?: string | string[],
        selectedStartDate?: Date | string, 
        selectedEndDate?: Date | string,
        excludeStaff?: string[],
        includeStaff?: string[],
    },
) {
    const searchDateFields = [];
    const searchFields = [];
    const searchValues = [];

    if (options?.user_ids) {
        searchFields.push("user_id");
        searchValues.push(options.user_ids);
    }

    if (typeof options?.whereField === 'string') {
        if (!options?.selectedStartDate && !options.selectedEndDate) searchDateFields.push(options.whereField);
        if (options?.selectedStartDate || options?.selectedEndDate) {
            searchDateFields.push({ field: options?.whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(options?.selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(options?.selectedEndDate, { defaultEnd: true }));
        }
    };

    const whereCondition = typeof options?.whereField=== 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true,
    }) : options?.whereField ?? { whereQuery: ``, queryParams: [] };

    let params = [...whereCondition.queryParams];

    let whereConditionOfOrders = whereCondition.whereQuery;
    let whereConditionStaff = ``
    let whereStaffValue = []

    if (whereCondition.whereQuery.includes('user_id')) {
        whereConditionOfOrders = whereConditionOfOrders.replaceAll('user_id', 'requester_id')
    };

    if (options?.excludeStaff && options.excludeStaff.length > 0) {
        whereConditionStaff = `uc.user_id NOT IN (?)`;
        whereStaffValue.push(options.excludeStaff);
    };

    if (options?.includeStaff && options.includeStaff.length > 0) {
        whereConditionStaff = `uc.user_id IN (?)`;
        whereStaffValue.push(options.includeStaff);
    };

    const where = whereCondition.whereQuery ? `WHERE` : ``;
    const whereExclude = whereConditionStaff ? `WHERE` : ``;

    const [result]: any = await connection.query(
        `
        SELECT 
            uc.id, 
            uc.user_id, 
            COALESCE(credits.bonus_total, 0) + COALESCE(credits.spend_limit_total, 0) AS spend_limit, 
            COALESCE(credits.bonus_total, 0) AS bonus, 
            COALESCE(orders.spent_total, 0) AS spent, 
            COALESCE(credits.spend_limit_total, 0) + COALESCE(credits.bonus_total, 0) - COALESCE(orders.spent_total, 0) as remaining_balance,
            uc.created_at,
            uc.updated_at,
            uc.created_by, 
            uc.updated_by
        FROM users_credits uc 
        LEFT JOIN (
            SELECT 
                user_id,
                SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
                SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total
            FROM credits_balance
            ${where} ${whereCondition.whereQuery}
            GROUP BY user_id
        ) AS credits ON uc.user_id = credits.user_id
        LEFT JOIN (
            SELECT 
                requester_id,
                SUM(cost) AS spent_total
            FROM orders
            WHERE order_status = 'approved' ${whereConditionOfOrders ? `AND` : ``} ${whereConditionOfOrders}
            GROUP BY requester_id
        ) AS orders ON uc.user_id = orders.requester_id
        ${whereExclude} ${whereConditionStaff}
        `,
        [...params, ...params, ...whereStaffValue]
    )

    return result;
};

// ----------------------------------------------------------------------------
// Function get team real time credits Total from orders (spend_limit, bonus, spent)
// ----------------------------------------------------------------------------
export async function getRealTimeTeamCreditsTotal(
    connection: PoolConnection | Pool, 
    whereField: string | {whereQuery: string, queryParams: any},
    selectedStartDate?: Date | string, 
    selectedEndDate?: Date | string,
) {
    const searchDateFields =  [];
    const searchValues = [];

    if (typeof whereField === 'string') {
        if (!selectedStartDate && !selectedEndDate) searchDateFields.push(whereField);
        if (selectedStartDate || selectedEndDate) {
            searchDateFields.push({ field: whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(selectedEndDate, { defaultEnd: true }));
        }
    };

    const whereCondition = typeof whereField === 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true, 
    }) : whereField;

    let whereConditionOfOrders = whereCondition.whereQuery
    if (whereCondition.whereQuery.includes('cb.user_id')) {
        whereConditionOfOrders = whereConditionOfOrders.replaceAll('cb.user_id', 'o.requester_id')
    };

    if (whereCondition.whereQuery.includes('cb.created_at')) {
        whereConditionOfOrders = whereConditionOfOrders.replaceAll('cb.created_at', 'o.created_at')
    };

    const where = whereCondition.whereQuery ? `WHERE` : ``;

    const [result]: any = await connection.query(
        `
        SELECT 
            COALESCE(credits.spend_limit_total, 0) + COALESCE(credits.bonus_total, 0) AS spend_limit_total,
            COALESCE(orders_total.spent_total, 0) AS spent_total,
            COALESCE(credits.spend_limit_total, 0) + COALESCE(credits.bonus_total, 0) - COALESCE(orders_total.spent_total, 0) as remaining_balance_total
        FROM (
            SELECT
                SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
                SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total
            FROM credits_balance cb
            JOIN users_credits uc ON cb.user_id = uc.user_id
            ${where} ${whereCondition.whereQuery}
        ) AS credits,
        (
            SELECT SUM(cost) AS spent_total
            FROM orders o
            JOIN users_credits uc ON o.requester_id = uc.user_id
            WHERE order_status = 'approved' ${whereConditionOfOrders ? `AND` : ``} ${whereConditionOfOrders}
        ) AS orders_total
        `,
        [...whereCondition.queryParams, ...whereCondition.queryParams]
    );

    return result[0] || 0;
};

// -----------------------------------------------
// Function for create credits balance
// -----------------------------------------------
export async function createCreditsBalance(connection: PoolConnection | Pool, data: CreateCreditsBalance, userId: string) {
    const failedMessage = "Create credit balance failed";

    if (data.user_id) {
      const user = await baseFindById("user", data.user_id, ['id', 'role'], crmDb);
      if (!user) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `User with id ${data.user_id} not found`);
      if (user.role !== Role.EXEC_SEO) throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Role of user with id ${data.user_id} is not execute SEO`);
    };

    // if (['bonus'].includes(data.type)) {
    //     const where = getWhereQuery();
    //     const teamCreditCheck = await checkTeamCreditLimit(connection, data.amount, where);

    //     if (!teamCreditCheck.result) 
    //         throw new AppError('Create credit balance Failed', HttpStatus.BAD_REQUEST, teamCreditCheck.message);
    // };
    
    // Insert into credits_balance
    const [creditBalanceResult]: any = await connection.execute(
      `
      INSERT INTO credits_balance (
        amount, 
        type, 
        user_id, 
        created_by, 
        updated_by
      )
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.amount,
        data.type,
        data.user_id,
        userId,
        userId
      ]
    );

    await updateUserCreditRealTime(connection, 'created_at', userId, data.user_id);

    return creditBalanceResult.insertId
};

// -----------------------------------------------------
// Function update user credit depend on credit balance
// -----------------------------------------------------
export async function updateUserCredit(
    connection: PoolConnection | Pool, 
    whereField: string | {whereQuery: string, queryParams: any},
    updateBy?: string,
    user_ids?: string | string[],
    selectedStartDate?: Date | string, 
    selectedEndDate?: Date | string,
) {
    const searchDateFields = [];
    const searchFields =  [];
    const searchValues = [];

    if (user_ids) {
        searchFields.push('user_id');
        searchValues.push(user_ids);
    };

    if (typeof whereField === 'string') {
        if (!selectedStartDate && !selectedEndDate) searchDateFields.push(whereField);
        if (selectedStartDate || selectedEndDate) {
            searchDateFields.push({ field: whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(selectedEndDate, { defaultEnd: true }));
        };
    };

    const where = typeof whereField === 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        currentMonthStartAndEnd: true, 
        checkFields: searchFields, 
        valueOfFields: searchValues
    }) : whereField;

    let whereUser = ``;
    let params = [...where.queryParams];
    let join = `LEFT JOIN`;
    let updateByQuery = ``;

    if (user_ids) {
        // if (typeof user_ids === 'string') join = `JOIN`;
        whereUser = `WHERE uc.user_id IN (?)`;
        params.push(user_ids);
    };

    if (updateBy) {
        updateByQuery = `uc.updated_by = '${updateBy}',`;
    };

    const [result]: any = await connection.query(
        `
        UPDATE users_credits uc
        ${join} (
            SELECT 
                user_id,
                SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
                SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total,
                SUM(CASE WHEN type = 'spent' THEN amount ELSE 0 END) AS spent_total
            FROM credits_balance
            WHERE ${where.whereQuery}
            GROUP BY user_id
        ) AS totals ON totals.user_id = uc.user_id
        SET
            ${updateByQuery}
            uc.spend_limit = COALESCE(totals.bonus_total, 0) + COALESCE(totals.spend_limit_total, 0),
            uc.bonus = COALESCE(totals.bonus_total, 0),
            uc.spent = COALESCE(totals.spent_total, 0)
        ${whereUser}
        `,
        [...params]
    );

    return result;
};

// --------------------------------------------------------------------------------
// Function get users credits Total (spend_limit, bonus, spent, remaining_balance)
// --------------------------------------------------------------------------------
export async function getUsersCreditsTotal(
    connection: PoolConnection | Pool, 
    whereField?: string | {whereQuery: string, queryParams: any},
    user_ids?: string | string[] | undefined,
    selectedStartDate?: Date | string, 
    selectedEndDate?: Date | string,
) {

    const searchDateFields =  [];
    const searchFields =  [];
    const searchValues = [];

    if (user_ids) {
        searchFields.push('user_id');
        searchValues.push(user_ids);
    }

    if (typeof whereField === 'string' && (selectedStartDate || selectedEndDate)) {
        searchDateFields.push({ field: whereField, cond: 'BETWEEN' });
        searchValues.push(convertToIsoDateTime(selectedStartDate, { defaultStart: true }));
        searchValues.push(convertToIsoDateTime(selectedEndDate, { defaultEnd: true }));
    };

    const whereCondition = typeof whereField === 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        checkFields: searchFields, 
        valueOfFields: searchValues,
    }) : whereField ?? { whereQuery: ``, queryParams: [] };

    let params = [...whereCondition.queryParams];

    const where = whereCondition.whereQuery ? `WHERE` : ``;

    const [result]: any = await connection.query(
        `
        SELECT 
            uc.id, 
            uc.user_id, 
            COALESCE(credits.bonus_total, 0) + COALESCE(credits.spend_limit_total, 0) AS spend_limit, 
            COALESCE(credits.bonus_total, 0) AS bonus, 
            COALESCE(credits.spent_total, 0) AS spent, 
            credits.spend_limit_total + credits.bonus_total - credits.spent_total as remaining_balance,
            uc.created_at,
            uc.updated_at,
            uc.created_by, 
            uc.updated_by
        FROM users_credits uc 
        LEFT JOIN (
            SELECT 
                user_id,
                SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
                SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total,
                SUM(CASE WHEN type = 'spent' THEN amount ELSE 0 END) AS spent_total
            FROM credits_balance
            ${where} ${whereCondition.whereQuery}
            GROUP BY user_id
        ) AS credits ON uc.user_id = credits.user_id
        `,
        [...params]
    )

    return result;
};

// ----------------------------------------------------------------------------
// Function get team credits Total (spend_limit, bonus, spent)
// ----------------------------------------------------------------------------
export async function getTeamCreditsTotal(
    connection: PoolConnection | Pool, 
    whereField: string | {whereQuery: string, queryParams: any},
    selectedStartDate?: Date | string, 
    selectedEndDate?: Date | string,
) {
    const searchDateFields =  [];
    const searchValues = [];

    if (typeof whereField === 'string') {
        if (!selectedStartDate && !selectedEndDate) searchDateFields.push(whereField);
        if (selectedStartDate || selectedEndDate) {
            searchDateFields.push({ field: whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(selectedEndDate, { defaultEnd: true }));
        };
    };

    const whereCondition = typeof whereField === 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true,
    }) : whereField;

    const where = whereCondition.whereQuery ? `WHERE` : ``;

    const [result]: any = await connection.query(
        `
        SELECT 
            SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
            SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total,
            SUM(CASE WHEN type = 'spent' THEN amount ELSE 0 END) AS spent_total
        FROM credits_balance
        ${where} ${whereCondition.whereQuery}
        `,
        [...whereCondition.queryParams]
    );

    return result[0] || 0;
};

// -----------------------------------------------
// Function get total spent limit from staff
// -----------------------------------------------
export async function getTeamTotalSpendLimit(
    connection: PoolConnection | Pool,
    options?: {
        whereField?: string | { whereQuery: string, queryParams: any } | undefined,
        selectedStartDate?: Date | string | undefined, 
        selectedEndDate?: Date | string | undefined,
        currentMonthStartAndEnd?: boolean | undefined,
        user_ids?: string[] | undefined,
    }, 
): Promise<any> {

    const searchDateFields = [];
    const searchFields = [];
    const searchValues = [];

    if (options?.user_ids) {
        searchFields.push("user_id");
        searchValues.push(options.user_ids);
    }

    if (typeof options?.whereField === 'string') {
        if (!options.selectedStartDate && !options.selectedEndDate) searchDateFields.push(options.whereField);
        if (options?.selectedStartDate || options?.selectedEndDate) {
            searchDateFields.push({ field: options?.whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(options?.selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(options?.selectedEndDate, { defaultEnd: true }));
        }
    };

    const whereCondition = typeof options?.whereField=== 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true,
    }) : options?.whereField ?? { whereQuery: ``, queryParams: [] };

    let totalSpentLimitCondition =  ``;
    totalSpentLimitCondition += whereCondition.whereQuery + (whereCondition.whereQuery ? ` AND type IN (?)` : `type IN (?)`);
    const totalSpentLimitParams = [...whereCondition.queryParams];
    totalSpentLimitParams.push(['spend_limit']);

    if (options?.user_ids) {
        totalSpentLimitCondition += ` AND user_id IN (?)`
        totalSpentLimitParams.push(options?.user_ids);
    };

    const where = totalSpentLimitCondition ? `WHERE` : ``;

    const [teamSpendLimitRows]: any = await connection.query(`
        SELECT COALESCE(SUM(amount), 0) AS total
        FROM credits_balance
        ${where} ${totalSpentLimitCondition}
        `, 
        totalSpentLimitParams
    );

    return teamSpendLimitRows[0]?.total || 0;
};

// -----------------------------------------------
// Function get total spent from staff
// -----------------------------------------------
export async function getTeamTotalSpent(
    connection: PoolConnection | Pool, 
    options?: {
        whereField?: string | { whereQuery: string, queryParams: any } | undefined,
        selectedStartDate?: Date | string | undefined, 
        selectedEndDate?: Date | string | undefined,
        currentMonthStartAndEnd?: boolean | undefined
        user_ids?: string[] | undefined
    },
): Promise<any> {
    const searchDateFields = [];
    const searchFields = [];
    const searchValues = [];

    if (options?.user_ids) {
        searchFields.push("user_id");
        searchValues.push(options.user_ids);
    }

    if (typeof options?.whereField === 'string') {
        if (!options.selectedStartDate && !options.selectedEndDate) searchDateFields.push(options.whereField);
        if (options?.selectedStartDate || options?.selectedEndDate) {
            searchDateFields.push({ field: options?.whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(options?.selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(options?.selectedEndDate, { defaultEnd: true }));
        }
    };

    const whereCondition = typeof options?.whereField=== 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        checkFields: searchFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true,
    }) : options?.whereField ?? { whereQuery: ``, queryParams: [] };

    let totalSpentCondition = ``
    totalSpentCondition += whereCondition.whereQuery + (whereCondition.whereQuery ? ` AND type IN (?)` : `type IN (?)`);
    const totalSpentParams = [...whereCondition.queryParams];
    totalSpentParams.push(['spent']);

    if (options?.user_ids) {
        totalSpentCondition += ` AND user_id IN (?)`
        totalSpentParams.push(options?.user_ids);
    }

    const where = totalSpentCondition ? `WHERE` : ``;

    const [teamSpentRows]: any = await connection.query(`
        SELECT COALESCE(SUM(amount), 0) AS total
        FROM credits_balance
        ${where} ${totalSpentCondition}
        `, 
        totalSpentParams
    );
    return teamSpentRows[0]?.total || 0;
};

// -----------------------------------------------
// Function get total bonus from staff
// -----------------------------------------------
export async function getTeamTotalBonus(
    connection: PoolConnection | Pool, 
    options?: {
        whereField?: string | { whereQuery: string, queryParams: any } | undefined,
        selectedStartDate?: Date | string | undefined, 
        selectedEndDate?: Date | string | undefined,
        currentMonthStartAndEnd?: boolean | undefined
        user_ids?: string[] | undefined
    },
): Promise<any> {
    const searchDateFields = [];
    const searchFields = [];
    const searchValues = [];

    if (options?.user_ids) {
        searchFields.push("user_id");
        searchValues.push(options.user_ids);
    }

    if (typeof options?.whereField === 'string') {
        if (!options.selectedStartDate && !options.selectedEndDate) searchDateFields.push(options.whereField);
        if (options?.selectedStartDate || options?.selectedEndDate) {
            searchDateFields.push({ field: options?.whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(options?.selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(options?.selectedEndDate, { defaultEnd: true }));
        }
    };

    const whereCondition = typeof options?.whereField=== 'string' ? getWhereQuery({
        checkDateFields: searchDateFields,
        checkFields: searchFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true,
    }) : options?.whereField ?? { whereQuery: ``, queryParams: [] };

    let totalBonusCondition = ``
    totalBonusCondition += whereCondition.whereQuery + (whereCondition.whereQuery ? ` AND type IN (?)` : `type IN (?)`);
    const totalBonusParams = [...whereCondition.queryParams];
    totalBonusParams.push(['bonus']);

    if (options?.user_ids) {
        totalBonusCondition += ` AND user_id IN (?)`
        totalBonusParams.push(options?.user_ids);
    }

    const where = totalBonusCondition ? `WHERE` : ``;

    const [bonusRows]: any = await connection.query(`
        SELECT COALESCE(SUM(amount), 0) AS total
        FROM credits_balance
        ${where} ${totalBonusCondition}
        `, 
        totalBonusParams
    );
    return bonusRows[0]?.total || 0;
};

// -----------------------------------------------
// Function get total balance from all staff
// -----------------------------------------------
export async function getTeamTotalBalance(
    connection: PoolConnection | Pool, 
    whereField: string | {whereQuery: string, queryParams: any},
    selectedStartDate?: Date | string, 
    selectedEndDate?: Date | string
): Promise<number> {
    const searchDateFields =  [];
    const searchValues = [];

    if (typeof whereField === 'string') {
        if (!selectedStartDate && !selectedEndDate) searchDateFields.push(whereField);
        if (selectedStartDate || selectedEndDate) {
            searchDateFields.push({ field: whereField, cond: 'BETWEEN' });
            searchValues.push(convertToIsoDateTime(selectedStartDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(selectedEndDate, { defaultEnd: true }));
        };
    };

    const where = typeof whereField === 'string' ? getWhereQuery({ 
        checkDateFields: searchDateFields, 
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true 
    }) : whereField;

    const teamTotalSpent = await getTeamTotalSpent(connection, { whereField: where, selectedStartDate, selectedEndDate });
    const teamTotalSpendLimit = await getTeamTotalSpendLimit(connection);

    return teamTotalSpendLimit - teamTotalSpent || 0;
};


// // -----------------------------------------------
// // Function check team cridit limit
// // -----------------------------------------------
// export async function checkTeamCreditLimit(
//     connection: PoolConnection | Pool, 
//     checkAmount: number, 
//     whereField: string | {whereQuery: string, queryParams: any},
//     selectedStartDate?: Date | string | number, 
//     selectedEndDate?: Date | string | number
// ) {
//     const where = typeof whereField === 'string' ? getWhereQuery(whereField, selectedStartDate, selectedEndDate) : whereField;
//     const teamSpent = await getTeamTotalSpent(connection, where, selectedStartDate, selectedEndDate);
//     const teamSpendLimit = await getTeamTotalSpendLimit(connection);

//     if (teamSpendLimit - teamSpent < checkAmount) 
//         return { result: false, message: `Amount ${checkAmount} exceed team balance by ${-(teamSpendLimit - teamSpent)}` };

//     return { result: true, message: "Amount not exceed team spend_limit" };
// };

// // -----------------------------------------------
// // Function update team cridit limit
// // -----------------------------------------------
// export async function updateTeamCreditLimit(
//     connection: PoolConnection | Pool, 
//     whereField: string | {whereQuery: string, queryParams: any},
//     selectedStartDate?: Date | string | number, 
//     selectedEndDate?: Date | string | number,
// ) {
//     const where = typeof whereField === 'string' ? getWhereQuery(whereField, selectedStartDate, selectedEndDate) : whereField;

//     const [result]: any = await connection.query(
//         `
//         UPDATE default_limit
//         SET spend_limit = (
//               SELECT COALESCE(SUM(amount), 0) AS monthly_team_budget
//               FROM credits_balance
//               WHERE type = 'team_budget' AND ${where.whereQuery}
//             )
//         WHERE ${where.whereQuery}
//         `,
//         [...where.queryParams, ...where.queryParams]
//       );

//     return result;
// };
