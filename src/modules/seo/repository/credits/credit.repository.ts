import { HttpStatus } from "../../../../core/http/httpStatus";
import { AppError } from "../../../../core/middlewares/errorHandler";
import { AuthUser } from "../../../../core/utils/getUserFromRequest";
import { Role } from "../../../../core/constants/role";
import { crmDb, seoDb } from "../../../../core/db/db";
import { baseUpdate, getWhereQuery } from "../../../../core/utils/baseRepository";
import { CreditBalance } from "../../dtos/types/credits";
import { 
    UpdateDefaultLimit, 
} from "../../dtos/validators/credits.schema";
import { 
    getTeamCreditsTotal, 
    getUsersCreditsTotal 
} from "./creditFunctions";
import { convertToIsoDateTime } from "../../../../core/utils/dateFormat";
import { tuple } from "zod";


// -----------------------
// Get Credits Report
// -----------------------
export const getReportCreditsRepository = async (
    user: AuthUser,
    page: number = 1,
    limit: number = 10,
    startDate?: string,
    endDate?: string
) => {
    const connection = await seoDb.getConnection();

    try {
        await connection.beginTransaction();
        
        const offset = (page - 1) * limit;

        const whereCondition = getWhereQuery({ 
            checkDateFields: ['created_at'], 
            valueOfFields: (startDate || endDate) ? [
                convertToIsoDateTime(startDate, { defaultStart: true }), 
                convertToIsoDateTime(endDate, { defaultEnd: true })
            ] : [],
            currentMonthStartAndEnd: true 
        });

        // Fetch all users from CRM (id + name)
        const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
        const userMap = new Map<string, string>();
        userRows.forEach((u: any) => userMap.set(u.id, u.name));

        const allowedRoles: Role[] = [Role.MANAGER, Role.ADMIN, Role.LEAD_DEV, Role.LEAD_SEO];
        let userCreditData = null;
        let teamCreditData = null;

        if (allowedRoles.includes(user.role)){

            const teamCreditTotal = await getTeamCreditsTotal(connection, whereCondition);

            const spendLimitValueAsNumber = parseFloat(teamCreditTotal.spend_limit_total) + parseFloat(teamCreditTotal.bonus_total);
            const spentValueAsNumber = parseFloat(teamCreditTotal.spent_total);
            const remainingBalanceValueAsNumber = spendLimitValueAsNumber - spentValueAsNumber;

            teamCreditData = {
                spend_limit: spendLimitValueAsNumber.toLocaleString('en-US'),
                spent: spentValueAsNumber.toLocaleString('en-US'),
                remaining_balance: remainingBalanceValueAsNumber.toLocaleString('en-US')
            };
        };

        // Get total of order records
        const [countRows]: any = await seoDb.query(
            `SELECT COUNT(id) AS total FROM orders`
        );

        const total = countRows[0]?.total || 0;

        // Fetch paginated orders with joined domain
        const [rows]: any = await seoDb.query(
            `
                SELECT
                    o.id,
                    o.cost,
                    o.order_status,
                    o.acceptance_status,
                    o.requester_id,
                    o.service_link,
                    d.domain_name,
                    o.bill,
                    ao.created_at AS approval_date,
                    o.created_at
                FROM orders o
                LEFT JOIN domains d ON o.domain_id = d.id
                LEFT JOIN approved_orders ao ON o.id = ao.order_id
                ORDER BY o.id DESC
                LIMIT ? OFFSET ?
                `,
            [limit, offset]
        );

        // Map user IDs to names
        const orderData = rows.map((row: any) => {
            const costValueAsNumber = parseFloat(row.cost);

            return {
                ...row,
                cost: costValueAsNumber.toLocaleString('en-US'),
                created_by: userMap.get(row.created_by) || "SYSTEM",
                updated_by: userMap.get(row.updated_by) || "SYSTEM",
                requester_name: userMap.get(row.requester_id) || "SYSTEM",
            };
        });

        if (!allowedRoles.includes(user.role)) {
            whereCondition.whereQuery += whereCondition.whereQuery ? ' AND user_id = ?' : `WHERE user_id = ?`;
            whereCondition.queryParams.push(user.id);
        };

        const userCreditRows = await getUsersCreditsTotal(connection, whereCondition);

        // Map user IDs to names
        userCreditData = await userCreditRows.map((row: any) => {

            const spendLimitValueAsNumber = parseFloat(row.spend_limit);
            const bonusValueAsNumber = parseFloat(row.bonus);
            const spentValueAsNumber = parseFloat(row.spent);
            const remainingBalanceValueAsNumber = parseFloat(row.remaining_balance);

            return {
                ...row,
                spend_limit: spendLimitValueAsNumber.toLocaleString('en-US'),
                bonus: bonusValueAsNumber.toLocaleString('en-US'),
                spent: spentValueAsNumber.toLocaleString('en-US'),
                remaining_balance: remainingBalanceValueAsNumber.toLocaleString('en-US'),
                created_by: userMap.get(row.created_by) || "SYSTEM",
                updated_by: userMap.get(row.updated_by) || "SYSTEM",
                created_at: row.created_at,
                updated_at: row.updated_at,
                user_name: userMap.get(row.user_id) || "SYSTEM",
            };
        });

        const data = {
            team_credit: teamCreditData,
            user_credit: await Promise.all(userCreditData),
            order: orderData
        };

        await connection.commit();
        return { data, total, page, limit };
    } catch (err: any) {
        await connection.rollback();

        throw err;
    } finally {
        connection.release();
    };
};

// -----------------------
// Get All Default Limit
// -----------------------
export const getAllDefaultLimitRepository = async (
    page: number = 1,
    limit: number = 10,
    startDate?: string,
    endDate?: string
) => {
    const offset = (page - 1) * limit;

    const whereCondition = getWhereQuery({ 
        checkDateFields: (startDate || endDate) ? ['created_at'] : [], 
        valueOfFields: (startDate || endDate) ? [
            convertToIsoDateTime(startDate, { defaultStart: true }), 
            convertToIsoDateTime(endDate, { defaultEnd: true })
        ] : [],
    });
    const where = whereCondition.whereQuery ? `WHERE` : ``;

    // Total count
    const [countResult]: any = await seoDb.query(
        `SELECT COUNT(id) as total FROM default_limit ${where} ${whereCondition.whereQuery}`,
        whereCondition.queryParams
    );
    const total = countResult[0]?.total ?? 0;

    // Paginated data
    const [rows]: any = await seoDb.query(
        `SELECT * FROM default_limit ${where} ${whereCondition.whereQuery} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...whereCondition.queryParams, limit, offset]
    );

    // Fetch all users from CRM (id + name)
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => userMap.set(u.id, u.name));

    // Map user IDs to names
    const data = rows.map((row: any) => {
        const spendLimitValueAsNumber = parseFloat(row.spend_limit);

        return {
            ...row,
            spend_limit: spendLimitValueAsNumber.toLocaleString('en-US'),
            created_by: userMap.get(row.created_by) || "SYSTEM",
            updated_by: userMap.get(row.updated_by) || "SYSTEM",
            created_at: row.created_at,
            updated_at: row.updated_at
        }
    });

    return { data, total, page, limit };
};

// -----------------------
// Update Default Limit
// -----------------------
export const updateDefaultLimitRepository = async (
    defaultLimitId: number,
    defaultLimitToUpdate: UpdateDefaultLimit,
    userId: string
) => {
    const failedMessage = "Update default limit failed";
    const connection = await seoDb.getConnection();
    await connection.beginTransaction();

    try {

        const [defaultLimitRows]: any = await connection.query(
            `SELECT id, spend_limit FROM default_limit WHERE id = ? LIMIT 1`,
            [defaultLimitId]
        );

        if (!defaultLimitRows.length) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Default limit with id ${defaultLimitId} not found`);

        const [usersCreditsRows]: any = await connection.query(
            `SELECT spent FROM users_credits`
        );
        
        if (defaultLimitRows.length > 0) {
            const spents: number[] = [...new Set(usersCreditsRows.map((credits: { spent: string }) => parseFloat(credits.spent)))] as number[];
            if (Math.max(...spents) > defaultLimitToUpdate.spend_limit) 
                throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Update amount is bigger then current spent of users`);
        };
            
        // Build dynamic update
        const fields: string[] = Object.keys(defaultLimitToUpdate) as Array<keyof CreditBalance>;
        const values: any[] = Object.values(defaultLimitToUpdate);

        fields.push('updated_by')
        values.push(userId)

        const updated = await baseUpdate("default_limit", defaultLimitId, fields, values, connection);

        // await updateUserCreditRealTime(connection, 'created_at', userId);

        await connection.commit();

        return updated;
    } catch (err: any) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release();
    }
};
