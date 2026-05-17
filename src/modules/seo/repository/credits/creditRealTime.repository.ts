import { getWhereQuery } from "../../../../core/utils/baseRepository";
import { AuthUser } from "../../../../core/utils/getUserFromRequest";
import { crmDb, seoDb } from "../../../../core/db/db";
import { Role } from "../../../../core/constants/role";
import { 
    getRealTimeTeamCreditsTotal, 
    getRealTimeUsersCreditsTotal 
} from "./creditFunctions";
import { AppError } from "../../../../core/utils/customError";
import { HttpStatus } from "../../../../core/http/httpStatus";
import { convertToIsoDateTime } from "../../../../core/utils/dateFormat";


// -----------------------
// Get Credits Report
// -----------------------
export const getRealTimeReportCreditsRepository = async (
    user: AuthUser,
    page: number = 1,
    limit: number = 10,
    search?: any,
) => {
    const connection = await seoDb.getConnection();

    try {
        await connection.beginTransaction();
        
        const offset = (page - 1) * limit;
        const teamSearchFields: any[] =  [];
        const teamSearchValues: any[] = [];
        const searchFields: any[] =  [];
        const searchValues: any[] = [];
        const searchOrdersFields: any[] =  [];
        const searchOrdersValues: any[] = [];

        if (search?.startDate || search?.endDate) {
            searchValues.push(convertToIsoDateTime(search?.startDate, { defaultStart: true }));
            searchValues.push(convertToIsoDateTime(search?.endDate, { defaultEnd: true }));
            teamSearchValues.push(convertToIsoDateTime(search?.startDate, { defaultStart: true }));
            teamSearchValues.push(convertToIsoDateTime(search?.endDate, { defaultEnd: true }));
        }

        // Fetch all users from CRM DB
        const [userRows]: any = await crmDb.query(`
            SELECT id, name FROM user
        `);

        const userMap = new Map<string, string>();
        userRows.forEach((u: any) => userMap.set(u.id, u.name));

        const allowedRoles: Role[] = [Role.MANAGER, Role.ADMIN, Role.LEAD_DEV, Role.LEAD_SEO];

        let excludeStaff: string[] = [];
        let includeStaff: string[] = [];

        if (search?.excludeStaff && search.excludeStaff.length > 0 && allowedRoles.includes(user.role)) {
            for (let uid of search.excludeStaff) {
                if (!userMap.get(uid)) 
                    throw new AppError("Get report credit failed", HttpStatus.BAD_REQUEST, `Exclude staff with ID ${uid} does not exist`);
            };
            teamSearchFields.push({ field: 'cb.user_id', cond: 'NOT IN' });
            teamSearchValues.push(search.excludeStaff);
            searchFields.push({ field: 'user_id', cond: 'NOT IN' });
            searchValues.push(search.excludeStaff);
            searchOrdersFields.push({ field: 'o.requester_id', cond: 'NOT IN' });
            searchOrdersValues.push(search.excludeStaff);
            excludeStaff = search.excludeStaff;
        };

        const whereTeamCondition = getWhereQuery({ 
            checkDateFields: ['cb.created_at'],
            currentMonthStartAndEnd: true,
            checkFields: teamSearchFields,
            valueOfFields: teamSearchValues 
        });

        const whereCondition = getWhereQuery({ 
            checkDateFields: ['created_at'],
            currentMonthStartAndEnd: true,
            checkFields: searchFields,
            valueOfFields: searchValues 
        });

        const whereOrdersCondition = getWhereQuery({ 
            checkFields: searchOrdersFields,
            valueOfFields: searchOrdersValues 
        });

        const where = whereOrdersCondition.whereQuery ? `WHERE` : ``;

        let userCreditData = null;
        let teamCreditData = null;

        if (allowedRoles.includes(user.role)){

            const teamCreditTotal = await getRealTimeTeamCreditsTotal(connection, whereTeamCondition);

            const spendLimitValueAsNumber = parseFloat(teamCreditTotal.spend_limit_total);
            const spentValueAsNumber = parseFloat(teamCreditTotal.spent_total);
            const remainingBalanceValueAsNumber = parseFloat(teamCreditTotal.remaining_balance_total);

            teamCreditData = {
                spend_limit: spendLimitValueAsNumber.toLocaleString('en-US'),
                spent: spentValueAsNumber.toLocaleString('en-US'),
                remaining_balance: remainingBalanceValueAsNumber.toLocaleString('en-US')
            };
        };

        // Get total of order records
        const [countRows]: any = await connection.query(
            `SELECT COUNT(o.id) AS total FROM orders o ${where} ${whereOrdersCondition.whereQuery}`,
            whereOrdersCondition.queryParams
        );

        const total = countRows[0]?.total || 0;

        // Fetch paginated orders with joined domain
        const [rows]: any = await connection.query(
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
                ${where} ${whereOrdersCondition.whereQuery}
                ORDER BY o.id DESC
                LIMIT ? OFFSET ?
                `,
            [...whereOrdersCondition.queryParams, limit, offset]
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
            excludeStaff = []
            includeStaff.push(user.id)
        };

        const userCreditRows = await getRealTimeUsersCreditsTotal(connection, { whereField: whereCondition, excludeStaff, includeStaff });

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
