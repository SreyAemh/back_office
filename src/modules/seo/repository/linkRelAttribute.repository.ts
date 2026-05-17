import  {seoDb} from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateLinkResAttribute, LinkResAttribute, UpdateLinkResAttribute} from "../dtos/types/linkRel_attributes";

// -----------------------
// Create
// -----------------------
export const createLinkRelAttributeRepository = async (newLinkRelAttribute: CreateLinkResAttribute, userId: string ) => {
    const [result]: any = await seoDb.query(
        `INSERT INTO link_rel_attributes (
            name,
            created_by,
            updated_by
        ) VALUES (?, ?, ?)`,
        [
            newLinkRelAttribute.name,
            userId,
            userId
        ]
    );

    return result.insertId;
};

// -----------------------
// Get All
// -----------------------
export const getAllLinkRelAttributeRepository = async (
    page: number,
    limit: number,
    search?: string
): Promise<{ data: LinkResAttribute[]; total: number }> => {
    const offset = (page - 1) * limit;
    let baseQuery = `FROM link_rel_attributes WHERE 1=1`;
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
export const getLinkRelAttributeByIdRepository = async (id: number) => {
    const [rows]: any = await seoDb.query(`SELECT * FROM link_rel_attributes WHERE id = ?`, [id]);
    return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateLinkRelAttributeRepository = async (
    id: number,
    updatedData: UpdateLinkResAttribute,
    userId: string
): Promise<UpdateLinkResAttribute> => {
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

    const sql = `UPDATE link_rel_attributes SET ${fields.join(", ")} WHERE id = ?`;
    await seoDb.query(sql, values);

    // Fetch the updated row
    const [rows]: any = await seoDb.query(
        `SELECT id, name FROM link_rel_attributes WHERE id = ?`,
        [id]
    );

    if (!rows || rows.length === 0) throw new AppError("Link Rel Attribute not found", HttpStatus.NOT_FOUND);

    return rows;
};

// -----------------------
// Delete
// -----------------------
export const deleteLinkRelAttributeRepository = async (id: number): Promise<void> => {
    const [result]: any = await seoDb.query(
        `DELETE FROM link_rel_attributes WHERE id = ?`,
        [id]
    );

    if (result.affectedRows === 0) {
        throw new AppError("Link Rel Attribute not found", HttpStatus.NOT_FOUND);
    }
};
