import { PoolConnection } from "mysql2/promise";
import { seoDb } from "../../../core/db/db";
import { decryptAESGCM, encryptAESGCM } from "../utils/AESEncryption";
import { DomainEmail, DomainEmailCreate, DomainEmailUpdated } from "../dtos/types/domain_email";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createDomainEmailRepository = async (newDomainEmail: DomainEmailCreate, userId: string, parentConnection?: PoolConnection) => {
    const connection = parentConnection ? parentConnection : await seoDb.getConnection(); 
    try {
        if (!process.env.AES_SECRET_KEY_DOMAIN_EMAIL) {
            throw new AppError("AES_SECRET_KEY_DOMAIN_EMAIL is not defined in .env", HttpStatus.BAD_REQUEST);
        }

        // Encrypt the password using the key from .env
        const encryptedPassword = encryptAESGCM(newDomainEmail.email_pw, process.env.AES_SECRET_KEY_DOMAIN_EMAIL);

        const [result]: any = await connection.query(
            `INSERT INTO domain_emails (
                email, 
                email_pw,
                created_by,
                updated_by
            ) VALUES (?, ?, ?, ?)`,
            [
                newDomainEmail.email, 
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
export const getAllDomainEmailRepository = async (
    page: number,
    limit: number,
    search?: string
): Promise<{ data: DomainEmail[]; total: number }> => {
    const offset = (page - 1) * limit;
    let baseQuery = `FROM domain_emails WHERE 1=1`;
    const params: any[] = [];

    if (search) {
        baseQuery += ` AND email LIKE ?`;
        params.push(`%${search}%`); // match anywhere
    }

    const secretKey = process.env.AES_SECRET_KEY_DOMAIN_EMAIL;
    if (!secretKey) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_EMAIL is not defined in .env", HttpStatus.BAD_REQUEST);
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
        email_pw: row.email_pw ? decryptAESGCM(row.email_pw, secretKey) : null,
    }));

    return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getDomainEmailByIdRepository = async (id: any): Promise<DomainEmail | null> => {
    const [rows]: any = await seoDb.query(
        `SELECT id, email, email_pw FROM domain_emails WHERE id = ?`,
        [id]
    );

    if (!rows.length) return null;

    const row = rows[0];

    if (!process.env.AES_SECRET_KEY_DOMAIN_EMAIL) {
        throw new AppError("AES_SECRET_KEY_DOMAIN_EMAIL is not defined in .env", HttpStatus.BAD_REQUEST);
    }

    const decryptedPassword = decryptAESGCM(row.email_pw, process.env.AES_SECRET_KEY_DOMAIN_EMAIL);

    return {
        id: row.id,
        email: row.email,
        email_pw: decryptedPassword,
    };
};

// -----------------------
// Update
// -----------------------
export const updateDomainEmailRepository = async (
    id: number,
    updatedData: DomainEmailUpdated,
    userId: string
): Promise<DomainEmailUpdated> => {
    if (!updatedData.email && !updatedData.email_pw) {
        throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (updatedData.email) {
        fields.push("email = ?");
        values.push(updatedData.email);
    }

    if (updatedData.email_pw) {
        if (!process.env.AES_SECRET_KEY_DOMAIN_EMAIL) {
            throw new AppError("AES_SECRET_KEY_DOMAIN_EMAIL is not defined in .env", HttpStatus.BAD_REQUEST);
        }
        const encryptedPassword = encryptAESGCM(
            updatedData.email_pw,
            process.env.AES_SECRET_KEY_DOMAIN_EMAIL
        );
        fields.push("email_pw = ?");
        values.push(encryptedPassword);
    }

    fields.push("updated_by = ?");
    values.push(userId);

    values.push(id);

    const sql = `UPDATE domain_emails SET ${fields.join(", ")} WHERE id = ?`;
    await seoDb.query(sql, values);

    // Fetch the updated row
    const [rows]: any = await seoDb.query(
        `SELECT id, email, email_pw FROM domain_emails WHERE id = ?`,
        [id]
    );

    if (!rows || rows.length === 0) throw new AppError("Domain Email not found", HttpStatus.NOT_FOUND);

    // Decrypt before returning
    const row = rows[0];
    row.email_pw = decryptAESGCM(row.email_pw, process.env.AES_SECRET_KEY_DOMAIN_EMAIL!);

    return row;
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainEmailRepository = async (id: number): Promise<void> => {
    const [result]: any = await seoDb.query(
        `DELETE FROM domain_emails WHERE id = ?`,
        [id]
    );

    if (result.affectedRows === 0) {
        throw new AppError("Domain user not found", HttpStatus.NOT_FOUND);
    }
};
