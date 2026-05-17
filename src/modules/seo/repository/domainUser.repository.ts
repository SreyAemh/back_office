import { PoolConnection } from "mysql2/promise";
import { seoDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { DomainUser, DomainUserCreate, DomainUserUpdated } from "../dtos/types/domain_user";
import { decryptAESGCM, encryptAESGCM } from "../utils/AESEncryption";

// -----------------------
// Create
// -----------------------
export const createDomainUserRepository = async (newDomainUser: DomainUserCreate, userId: string, parentConnection?: PoolConnection) => {
    const connection = parentConnection ? parentConnection : await seoDb.getConnection();  
    try {
        if (!process.env.AES_SECRET_KEY_DOMAIN_USER) {
            throw new AppError("AES_SECRET_KEY_DOMAIN_USER is not defined in .env", HttpStatus.BAD_REQUEST);
        }

        // Encrypt the password using the key from .env
        const encryptedPassword = encryptAESGCM(newDomainUser.user_pw, process.env.AES_SECRET_KEY_DOMAIN_USER);

        const [result]: any = await connection.query(
            `INSERT INTO domain_users (
                user, 
                user_pw,
                created_by,
                updated_by
            ) VALUES (?, ?, ?, ?)`,
            [
                newDomainUser.user, 
                encryptedPassword, 
                userId, 
                userId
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
export const getAllDomainUserRepository = async (
    page: number,
    limit: number,
    search?: string
): Promise<{ data: DomainUser[]; total: number }> => {
    const offset = (page - 1) * limit;
    let baseQuery = `FROM domain_users WHERE 1=1`;
    const params: any[] = [];

    if (search) {
        baseQuery += ` AND user LIKE ?`;
        params.push(`%${search}%`); // match anywhere
    }

    const secretKey = process.env.AES_SECRET_KEY_DOMAIN_USER;
    if (!secretKey) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_USER is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    // Get total count
    const [countRows]: any = await seoDb.query(`SELECT COUNT(id) AS total ${baseQuery}`, params);
    const total = countRows[0]?.total || 0;

    // Get paginated data
    const [rows]: any = await seoDb.query(
        `SELECT * ${baseQuery} ORDER BY id DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
    );

    // Decrypt user_pw for each row
    const data = rows.map((row: any) => ({
        ...row,
        user_pw: row.user_pw ? decryptAESGCM(row.user_pw, secretKey) : null,
    }));

    return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getDomainUserByIdRepository = async (id: any): Promise<DomainUser | null> => {
    const [rows]: any = await seoDb.query(
        `SELECT id, user, user_pw FROM domain_users WHERE id = ?`,
        [id]
    );

    if (!rows.length) return null;

    const row = rows[0];

    if (!process.env.AES_SECRET_KEY_DOMAIN_USER) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_USER is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    const decryptedPassword = decryptAESGCM(row.user_pw, process.env.AES_SECRET_KEY_DOMAIN_USER);

    return {
        id: row.id,
        user: row.user,
        user_pw: decryptedPassword,
    };
};

// -----------------------
// Update
// -----------------------
export const updateDomainUserRepository = async (
    id: number,
    updatedData: DomainUserUpdated,
    userId: string
): Promise<DomainUserUpdated> => {
    if (!updatedData.user && !updatedData.user_pw) {
        throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (updatedData.user) {
        fields.push("user = ?");
        values.push(updatedData.user);
    }

    if (updatedData.user_pw) {
        if (!process.env.AES_SECRET_KEY_DOMAIN_USER) {
            throw new AppError("AES_SECRET_KEY_DOMAIN_USER is not defined in .env", HttpStatus.BAD_REQUEST);
        }
        const encryptedPassword = encryptAESGCM(
            updatedData.user_pw,
            process.env.AES_SECRET_KEY_DOMAIN_USER
        );
        fields.push("user_pw = ?");
        values.push(encryptedPassword);
    }

    fields.push("updated_by = ?");
    values.push(userId);

    values.push(id);

    const sql = `UPDATE domain_users SET ${fields.join(", ")} WHERE id = ?`;
    await seoDb.query(sql, values);

    // Fetch the updated row
    const [rows]: any = await seoDb.query(
        `SELECT id, user, user_pw FROM domain_users WHERE id = ?`,
        [id]
    );

    if (!rows || rows.length === 0) throw new AppError("Domain user not found", HttpStatus.NOT_FOUND);

    // Decrypt password before returning
    const row = rows[0];
    row.user_pw = decryptAESGCM(row.user_pw, process.env.AES_SECRET_KEY_DOMAIN_USER);

    return row;
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainUserRepository = async (id: number): Promise<void> => {
    const [result]: any = await seoDb.query(
        `DELETE FROM domain_users WHERE id = ?`,
        [id]
    );

    if (result.affectedRows === 0) {
        throw new AppError("Domain user not found", HttpStatus.NOT_FOUND);
    }
};
