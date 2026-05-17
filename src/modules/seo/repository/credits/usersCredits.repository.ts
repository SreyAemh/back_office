import { HttpStatus } from "../../../../core/http/httpStatus";
import { AppError } from "../../../../core/middlewares/errorHandler";
import { crmDb, seoDb } from "../../../../core/db/db";
import { Role } from "../../../../core/constants/role";
import { AuthUser } from "../../../../core/utils/getUserFromRequest";
import { baseFindById, baseUpdate, getWhereQuery } from "../../../../core/utils/baseRepository";
import { createCreditsBalance } from "./creditFunctions";
import { 
    CreateCreditsBalance, 
    UpdateBatchUsersCredits, 
    UpdateUsersCredits 
} from "../../dtos/validators/credits.schema";
import { convertToIsoDateTime } from "../../../../core/utils/dateFormat";


// -----------------------
// Update Users Credits
// -----------------------
export const updateUsersCreditsRepository = async (
    usersCreditsId: number,
    usersCreditsToUpdate: UpdateUsersCredits,
    userId: string
) => {
    const failedMessage = "Update user credit failed";
    const connection = await seoDb.getConnection();
    await connection.beginTransaction();

    try {
        const currentUsersCredits = await baseFindById("users_credits", usersCreditsId, ['id', 'user_id', 'spend_limit', 'spent'], connection);
        if (!currentUsersCredits) 
            throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `User credit with id ${usersCreditsId} not found`);

        if (usersCreditsToUpdate.spend_limit) {
            
            if (parseFloat(currentUsersCredits.spent) > usersCreditsToUpdate.spend_limit) 
                throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Update spend limit amount is bigger then current spent of users`);

            let amount = usersCreditsToUpdate.spend_limit - parseFloat(currentUsersCredits.spend_limit);

            // Prepare data for create credit balance
            const data: CreateCreditsBalance = {
                amount: amount, 
                type: "spend_limit", 
                user_id: currentUsersCredits.user_id
            }
            await createCreditsBalance(connection, data, userId);
        };

        // // Build dynamic update
        // const fields: string[] = Object.keys(usersCreditsToUpdate) as Array<keyof UpdateUsersCredits>;;
        // const values: any[] = Object.values(usersCreditsToUpdate);

        const fields: string[] = [];
        const values: any[] = [];

        fields.push('updated_by')
        values.push(userId)

        const updated = await baseUpdate("users_credits", usersCreditsId, fields, values, connection);

        await connection.commit();

        return updated;
    } catch (err: any) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release();
    }
};

// -----------------------
// Update Users Credits
// -----------------------
export const updateBatchUsersCreditsRepository = async (
    usersCreditsToUpdate: UpdateBatchUsersCredits[],
    userId: string,
) => {
    const failedMessage = "Update user credit failed";
    const connection = await seoDb.getConnection();
    await connection.beginTransaction();

    try {
        let result: UpdateBatchUsersCredits[] = [];
        if (usersCreditsToUpdate.length > 0) {
            type ObjectOfArrays = {
                [K in keyof UpdateBatchUsersCredits]: Array<UpdateBatchUsersCredits[K]>;
            };

            const transformedObject = usersCreditsToUpdate.reduce((acc, currentItem) => {
                // Iterate over the keys of the current item
                (Object.keys(currentItem) as Array<keyof UpdateBatchUsersCredits>).forEach(key => {

                    // Ensure the accumulator has an array initialized for this key
                    if (!acc[key]) acc[key] = [];

                    // Push the current item's value into the corresponding array
                    if (currentItem[key] !== undefined) {
                        key === 'id' ? acc[key].push(currentItem[key]) : acc[key].push(currentItem[key] as any); 
                    };
                });
                return acc;
            }, {} as ObjectOfArrays);

            if (!transformedObject.id?.length)
                throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid id");

            const Ids = [...new Set(transformedObject.id)];

            // Check if user credit exists
            const [usersCreditsRows]: any = await connection.query(
                `SELECT id, user_id, spend_limit, spent FROM users_credits WHERE id IN (?)`,
                [Ids]
            );

            if (usersCreditsRows.length === 0 || usersCreditsRows.length != Ids.length)
                throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Invalid user credit ids");

            const usersCreditsMap = new Map<number, {user_id: string, spend_limit: string, spent: string}>();
            usersCreditsRows.forEach((uc: any) => usersCreditsMap.set(uc.id, { 
                user_id: uc.user_id, 
                spend_limit: uc.spend_limit, 
                spent: uc.spent 
            }));

            for (const data of usersCreditsToUpdate) {
                const currentUsersCredits = usersCreditsMap.get(data.id);
                if (currentUsersCredits && data.spend_limit) {
                    if (parseFloat(currentUsersCredits.spent) > data.spend_limit) 
                        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, `Update spend limit amount is bigger then current spent of users`);

                    let amount = data.spend_limit - parseFloat(currentUsersCredits.spend_limit);

                    // Prepare data for create credit balance
                    const balanceToCreate: CreateCreditsBalance = {
                        amount: amount, 
                        type: "spend_limit", 
                        user_id: currentUsersCredits.user_id
                    }
                    await createCreditsBalance(connection, balanceToCreate, userId);
                };

                const updated = await baseUpdate("users_credits", data.id, ['updated_by'], [userId], connection);
                result.push(updated)
            };
        };

        await connection.commit();

        return result.length > 0 ? result : null;
    } catch (err: any) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release();
    }
};

// -----------------------
// Get All User Credits
// -----------------------
export const getAllUserCreditsRepository = async (
    user: AuthUser,
    page: number = 1,
    limit: number = 10,
    startDate?: string,
    endDate?: string
) => {
    const offset = (page - 1) * limit;
    const searchDateFields =  [];
    const searchFields =  [];
    const searchValues = [];

    let whereCreditsUsers = ``;

    if (!startDate && !endDate) searchDateFields.push('created_at');

    if (startDate || endDate) {
        searchDateFields.push({ field: 'created_at', cond: 'BETWEEN' });
        searchValues.push(convertToIsoDateTime(startDate, { defaultStart: true }));
        searchValues.push(convertToIsoDateTime(endDate, { defaultEnd: true }));
    };

    const allowedRoles: Role[] = [Role.MANAGER, Role.ADMIN, Role.LEAD_DEV, Role.LEAD_SEO];
    if (!allowedRoles.includes(user.role)) {
        searchFields.push("user_id");
        searchValues.push(user.id);
        whereCreditsUsers = `WHERE user_id = ?`;
    };

    const whereCondition = getWhereQuery({
        checkDateFields: searchDateFields,
        checkFields: searchFields,
        valueOfFields: searchValues,
        currentMonthStartAndEnd: true 
    });
    
    const where = whereCondition.whereQuery ? `WHERE` : ``;

    
    
    // Total count
    const [countResult]: any = await seoDb.query(
        `SELECT COUNT(id) as total FROM users_credits ${whereCreditsUsers}`,
        [user.id]
    );
    const total = countResult[0]?.total ?? 0;

    // Paginated data
    const [rows]: any = await seoDb.query(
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
        JOIN (
            SELECT 
                user_id,
                SUM(CASE WHEN type = 'spend_limit' THEN amount ELSE 0 END) AS spend_limit_total,
                SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) AS bonus_total,
                SUM(CASE WHEN type = 'spent' THEN amount ELSE 0 END) AS spent_total
            FROM credits_balance
            ${where} ${whereCondition.whereQuery}
            GROUP BY user_id
        ) AS credits ON uc.user_id = credits.user_id 
        ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...whereCondition.queryParams, limit, offset]
    );

    // Fetch all users from CRM (id + name)
    const [userRows]: any = await crmDb.query(`SELECT id, name FROM user`);
    const userMap = new Map<string, string>();
    userRows.forEach((u: any) => userMap.set(u.id, u.name));

    // Map user IDs to names
    const data = rows.map((row: any) => {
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

    return { data, total, page, limit };
};
