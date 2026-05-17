import { PoolConnection } from "mysql2/promise";
import { seoDb } from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateSubdomain, Subdomain, UpdateSubdomain} from "../dtos/types/subdomain";

// -----------------------
// Create
// -----------------------
export const createSubDomainRepository = async (newDomainUser: CreateSubdomain, userId: string, parentConnection?: PoolConnection) => {
    const connection = parentConnection ? parentConnection : await seoDb.getConnection(); 
    try {
        const [result]: any = await connection.query(
            `INSERT INTO subdomains (
                label, 
                description,
                created_by,
                updated_by
            ) VALUES (?, ?, ?, ?)`,
            [
                newDomainUser.label, 
                newDomainUser.description,
                userId,
                userId
            ]
        );

        if (!parentConnection) await connection.commit();
        return result.insertId;
    } catch (error: any) {

        // Rollback transaction on error
        await connection.rollback();

        // ✅ Handle duplicate key error (MySQL error code: ER_DUP_ENTRY)
        if (error.code === "ER_DUP_ENTRY") {
            if (error.message.includes("label")) {
                throw new AppError("A subdomain with this label already exists", HttpStatus.CONFLICT);
            }
            throw new AppError("Duplicate entry detected", HttpStatus.CONFLICT);
        }
        throw error;
    } finally {
        // Release connection
        connection.release();
    };
};

// -----------------------
// Get All
// -----------------------
export const getAllSubDomainRepository = async (
    page: number,
    limit: number,
    search?: string
): Promise<{ data: Subdomain[]; total: number }> => {
    const offset = (page - 1) * limit;
    let baseQuery = `FROM subdomains WHERE 1=1`;
    const params: any[] = [];

    if (search) {
        baseQuery += ` AND label LIKE ?`;
        params.push(`%${search}%`); // match anywhere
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
    }));
    return { data, total };
};

// -----------------------
// Get By Id
// -----------------------
export const getSubDomainByIdRepository = async (id: number): Promise<Subdomain | null> => {
    const [rows]: any = await seoDb.query(
        `SELECT id, label, description FROM subdomains WHERE id = ?`,
        [id]
    );
    if (!rows.length) return null;

    return rows
};

// -----------------------
// Update
// -----------------------
export const updateSubDomainRepository = async (
    id: number,
    updatedData: UpdateSubdomain,
    userId: string
): Promise<UpdateSubdomain> => {
    if (!updatedData.label && !updatedData.label) {
        throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (updatedData.label) {
        fields.push("label = ?");
        values.push(updatedData.label);
    }

    if (updatedData.description) {
        fields.push("description = ?");
        values.push(updatedData.description);
    }

    fields.push("updated_by = ?");
    values.push(userId);
    
    values.push(id);

    const sql = `UPDATE subdomains SET ${fields.join(", ")} WHERE id = ?`;
    await seoDb.query(sql, values);

    // Fetch the updated row
    const [rows]: any = await seoDb.query(
        `SELECT id, label, description FROM subdomains WHERE id = ?`,
        [id]
    );

    if (!rows || rows.length === 0) throw new AppError("Sub domain not found", HttpStatus.NOT_FOUND);

    return rows;
};

// -----------------------
// Delete
// -----------------------
export const deleteSubDomainRepository = async (id: number): Promise<void> => {
    const [result]: any = await seoDb.query(
        `DELETE FROM subdomains WHERE id = ?`,
        [id]
    );

    if (result.affectedRows === 0) {
        throw new AppError("Sub Domain not found", HttpStatus.NOT_FOUND);
    }
};
