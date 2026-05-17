import  {seoDb} from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateProtocol, Protocol, UpdateProtocol} from "../dtos/types/protocol";

// -----------------------
// Create
// -----------------------
export const createProtocolRepository = async (newProtocol: CreateProtocol, userId: string) => {
    try {
        // ✅ 1. Check for duplicate name
        const [existing]: any = await seoDb.query(
            `SELECT id FROM protocols WHERE name = ? LIMIT 1`,
            [newProtocol.name]
        );

        if (existing.length > 0) {
            throw new AppError("Protocol name already exists", HttpStatus.CONFLICT);
        }

        // ✅ 2. Insert new record
        const [result]: any = await seoDb.query(
            `INSERT INTO protocols (
                name,
                created_by,
                updated_by
            ) VALUES (?, ?, ?)`,
            [
                newProtocol.name,
                userId,
                userId
            ]
        );

        return result.insertId;
    } catch (error: any) {
        // ✅ 3. Handle unexpected or SQL duplicate key error (just in case)
        if (error.code === "ER_DUP_ENTRY") {
            throw new AppError("Protocol name already exists", HttpStatus.CONFLICT);
        }
        // throw new AppError(`Error creating protocol: ${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
        throw error;
    }
};

// -----------------------
// Get All
// -----------------------
export const getAllProtocolRepository = async (
    page: number,
    limit: number,
    search?: string
): Promise<{ data: Protocol[]; total: number }> => {
    const offset = (page - 1) * limit;
    let baseQuery = `FROM protocols WHERE 1=1`;
    const params: any[] = [];

    if (search) {
        baseQuery += ` AND name LIKE ?`;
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
export const getProtocolByIdRepository = async (id: any) => {
    const [rows]: any = await seoDb.query(`SELECT * FROM protocols WHERE id = ?`, [id]);
    return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateProtocolRepository = async (
    id: number,
    updatedData: UpdateProtocol,
    userId: string
): Promise<UpdateProtocol> => {
    if (!updatedData.name) {
        throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (updatedData.name) {
        fields.push("name = ?");
        values.push(updatedData.name);
    }

    fields.push("updated_by = ?");
    values.push(userId);
    
    values.push(id);

    const sql = `UPDATE protocols SET ${fields.join(", ")} WHERE id = ?`;
    await seoDb.query(sql, values);

    // Fetch the updated row
    const [rows]: any = await seoDb.query(
        `SELECT id, name FROM protocols WHERE id = ?`,
        [id]
    );

    if (!rows || rows.length === 0) throw new AppError("Protocol not found", HttpStatus.NOT_FOUND);

    return rows;
};

// -----------------------
// Delete
// -----------------------
export const deleteProtocolRepository = async (id: number): Promise<void> => {
    const [result]: any = await seoDb.query(
        `DELETE FROM protocols WHERE id = ?`,
        [id]
    );

    if (result.affectedRows === 0) {
        throw new AppError("Protocol not found", HttpStatus.NOT_FOUND);
    }
};
