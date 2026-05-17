import  {seoDb} from "../../../core/db/db";
import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import {CreateVendor, UpdateVendor, Vendor} from "../dtos/types/vendor";

// -----------------------
// Create
// -----------------------
export const createVendorRepository = async (newVendor: CreateVendor, userId: string): Promise<number> => {
    try {
        // Try to insert new vendor
        const [result]: any = await seoDb.query(
            `
                INSERT INTO vendors (
                    name, 
                    site_url, 
                    contact_name,
                    contact_email, 
                    notes, 
                    created_by,
                    updated_by
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            [
                newVendor.name,
                newVendor.site_url,
                newVendor.contact_name,
                newVendor.contact_email,
                newVendor.notes || null,
                userId,
                userId
            ]
        );

        return result.insertId;
    } catch (error: any) {
        // Handle duplicate entry error
        if (error.code === "ER_DUP_ENTRY") {
            throw new AppError(`Vendor with name "${newVendor.name}" already exists`, HttpStatus.BAD_REQUEST);
        }

        // Re-throw other errors
        // throw new AppError(error.message || "Failed to create vendor", HttpStatus.BAD_REQUEST);
        throw error;
    }
};

// ---------------------------------------------------------
// Create Vendor from Article Service Link (vendor_link)
// ---------------------------------------------------------
export const createVendorFromArticleRepository = async (newVendor: CreateVendor, userId: string): Promise<number> => {
    try {
        // Try to insert new vendor
        const [result]: any = await seoDb.query(
            `
                INSERT INTO vendors (
                    name, 
                    site_url, 
                    contact_name,
                    contact_email, 
                    notes,
                    created_by,
                    updated_by
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            [
                newVendor.name,
                newVendor.site_url || null,
                newVendor.contact_name || null,
                newVendor.contact_email || null,
                newVendor.notes || null,
                userId,
                userId
            ]
        );

        return result.insertId;
    } catch (error: any) {
        // Handle duplicate entry error
        if (error.code === "ER_DUP_ENTRY") {
            throw new AppError(`Vendor with name "${newVendor.name}" already exists`, HttpStatus.BAD_REQUEST);
        }

        // Re-throw other errors
        // throw new AppError(error.message || "Failed to create vendor", HttpStatus.BAD_REQUEST);
        throw error;
    }
};

// -----------------------
// Get All
// -----------------------
export const getAllVendorRepository = async (
    page: number,
    limit: number,
    search?: string
): Promise<{ data: Vendor[]; total: number }> => {
    const offset = (page - 1) * limit;
    let baseQuery = `FROM vendors WHERE 1=1`;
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
export const getVendorByIdRepository = async (id: any) => {
    if (!id) return null
    const [rows]: any = await seoDb.query(`
                SELECT 
                    id, 
                    name, 
                    site_url, 
                    contact_name,
                    contact_email, 
                    notes, 
                    created_at,
                    updated_at 
                FROM vendors WHERE id = ?`, [id]);
    return rows[0] || null;
};

// -----------------------
// Update
// -----------------------
export const updateVendorRepository = async (
    id: number,
    updatedData: UpdateVendor,
    userId: string
): Promise<UpdateVendor> => {
    if (!updatedData.name && !updatedData.site_url && !updatedData.contact_name && !updatedData.contact_name && !updatedData.site_url) {
        throw new AppError("Nothing to update", HttpStatus.BAD_REQUEST);
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (updatedData.name) {
        fields.push("name = ?");
        values.push(updatedData.name);
    }

    if (updatedData.site_url) {
        fields.push("site_url = ?");
        values.push(updatedData.site_url);
    }

    if (updatedData.contact_name) {
        fields.push("contact_name = ?");
        values.push(updatedData.contact_name);
    }

    if (updatedData.contact_email) {
        fields.push("contact_email = ?");
        values.push(updatedData.contact_email);
    }

    if (updatedData.notes) {
        fields.push("notes= ?");
        values.push(updatedData.contact_email);
    }

    fields.push("updated_by= ?");
    values.push(userId);

    values.push(id);

    const sql = `UPDATE vendors SET ${fields.join(", ")} WHERE id = ?`;
    await seoDb.query(sql, values);

    // Fetch the updated row
    const [rows]: any = await seoDb.query(
        `
        SELECT 
            id, 
            name, 
            site_url, 
            contact_name,
            contact_email, 
            notes, 
            created_at,
            updated_at 
        FROM vendors WHERE id = ?`,
        [id]
    );

    if (!rows || rows.length === 0) throw new AppError("Vendor not found", HttpStatus.BAD_REQUEST);

    return rows;
};

// -----------------------
// Delete
// -----------------------
export const deleteVendorRepository = async (id: number): Promise<void> => {
    const [result]: any = await seoDb.query(
        `DELETE FROM vendors WHERE id = ?`,
        [id]
    );

    if (result.affectedRows === 0) {
        throw new AppError("Vendor not found", HttpStatus.BAD_REQUEST);
    }
};
