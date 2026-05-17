import { Pool, PoolConnection } from "mysql2/promise";
import { crmDb, seoDb } from "../db/db";
import { HttpStatus } from "../http/httpStatus";
import { AppError } from "./customError";
import { convertToIsoDateTime, getStartAndEndOfMonths } from "./dateFormat";

export function getDB(requestDB: string) {
    if (['seodb', 'seo'].includes(requestDB.toLocaleLowerCase())) return seoDb;
    if (['crmdb', 'crm'].includes(requestDB.toLocaleLowerCase())) return crmDb;
    // if (['accdb', 'acc'].includes(requestDB.toLocaleLowerCase())) return accDb;
    throw new AppError('Get database connection failed', HttpStatus.BAD_REQUEST, `Database ${requestDB} not exist`);
};

export interface SearchOptions {
    limit?: number,
    search?: string | undefined;         
    searchFields?: string[] | undefined; 
    searchValues?: [] | undefined; 
    filters?: Record<string, any> | undefined;
    sortBy?: string | undefined;
    sortOrder?: "ASC" | "DESC" | undefined;
};

export async function baseGetAll<T> (
    table: string,
    fields: Array<any>,
    options: SearchOptions,
    requestDB: string,
    transform?: (row: any) => T
): Promise<T[]> {
    try {
        const {
            limit = 0,
            search,
            searchFields = [],
            filters = {},
            sortBy,
            sortOrder = "DESC"
        } = options;

        const conditions: string[] = [];
        const params: any[] = [];

        // Filters
        for (const key in filters) {
            if (filters[key] !== undefined) {
                conditions.push(`${key} = ?`);
                params.push(filters[key]);
            }
        }

        // Search
        if (search && searchFields.length > 0) {
            const searchConditions = searchFields.map((field) => `${field} LIKE ?`).join(" OR ");
            conditions.push(`(${searchConditions})`);
            searchFields.forEach(() => params.push(`%${search}%`));
        }

        const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const orderClause = sortBy ? `ORDER BY ${sortBy} ${sortOrder}` : "";
        const limitClause = limit ? `LIMIT ${limit}` : "";

        const db = getDB(requestDB)

        // Data
        const [rows]: any = await db.query(
            `SELECT ${fields.map(k => `${k}`).join(", ")} FROM ${table} ${whereClause} ${orderClause} ${limitClause}`,
            [...params, limit]
        );

        const data = transform ? (rows as any[]).map(transform) : (rows as T[]);

        return data;

    } catch (error) {
        throw error;
    };
};

export const baseFindById = async (
    table: string,
    id: string | number | string[] | number[],
    fields: Array<any>,
    requestDB: PoolConnection | Pool | string,
    whereField: string = 'id',
): Promise<any> => {
    const connection = typeof requestDB === 'string' ? getDB(requestDB) : requestDB;
    const ids: string[] | number[] = typeof id === 'string' ? [id] : typeof id === 'number' ? [id] : id;

    try { 
        const [rows]: any = await connection.execute(
            `SELECT ${fields.map(k => `${k}`).join(", ")} FROM \`${table}\` WHERE \`${whereField}\` IN (?)`, ids
        );

        return rows.length < 1 ? null : ids.length === 1 ? rows[0] : rows;  
    } catch (error: any) {
        throw error;
    };
};

export const baseDeleteByIds = async (
    table: string,
    id: string | number | string[] | number[],
    requestDB: PoolConnection | Pool,
    whereField: string = 'id',
): Promise<any> => {
    const connection = typeof requestDB === 'string' ? getDB(requestDB) : requestDB;
    const records = await baseFindById(table, id, ["*"], connection, whereField);
    const ids: string[] | number[] = typeof id === 'string' ? [id] : typeof id === 'number' ? [id] : id;

    try { 
        await connection.execute(`DELETE FROM \`${table}\` WHERE \`${whereField}\` IN (?)`, ids);
        return records;
    } catch (error: any) {
        throw error;
    };
};

export const baseUpdate = async (
    table: string,
    id: string | number,
    fields: Array<any>,
    values: Array<any>,
    connection: PoolConnection,
    whereField: string = 'id',
): Promise<any> => {
    try {
        if (fields.length === 0) { // no key exists
            return null; // nothing to update
        };

        values.push(id);

        await connection.execute(`UPDATE \`${table}\` SET ${fields.map(k => `${k} = ?`).join(", ")} WHERE \`${whereField}\` = ?`, values);

        // await connection.commit();
        return await baseFindById(table, id, ["*"], connection, whereField);
    } catch (error: any) {
        throw error;
    };
};

export const baseInsert = async (
    table: string,
    fields: Array<string>,
    values: Array<Array<any>>,
    connection: PoolConnection,
): Promise<any> => {
    try {
        if (fields.length === 0) { // no key exists
            return null; // nothing to update
        };

        // Execute a single batch insert query
        // The `?` will be replaced by the driver with the batched rows structure: VALUES (..), (..), (...)
        const [inserted]: any = await connection.query(
            `INSERT INTO \`${table}\` (${fields.join(", ")}) VALUES ?`,
            [values] // Pass the 2D array
        );

        // await connection.commit();
        return inserted.insertId;
    } catch (error: any) {
        throw error;
    };
};

// Function to get where query search date
export function getWhereQuery(
    options?: {
        checkDateFields?: any[] | undefined,
        currentMonthStartAndEnd?: boolean | undefined,
        checkFields?: any[] | undefined,
        valueOfFields?: any[] | undefined,
    },
) {
    let currentStart = null;
    let currentEnd = null;
    let whereParts: string[] = [];
    let queryParams: any[] = [];

    if (options?.currentMonthStartAndEnd && options?.checkDateFields && options.checkDateFields.length > 0) {
        const currentDate = getStartAndEndOfMonths();
        currentStart = currentDate.start;
        currentEnd = currentDate.end;
    };

    if (options?.checkDateFields && options.checkDateFields.length > 0) {
        for (const fieldAndCond of options?.checkDateFields) {
            if (typeof fieldAndCond === 'string') { 
                whereParts.push(`${fieldAndCond} BETWEEN ? AND ?`);
            } else if (fieldAndCond.field && fieldAndCond.cond === 'BETWEEN') {
                whereParts.push(`${fieldAndCond.field} BETWEEN ? AND ?`);
            } else {
                whereParts.push(`${fieldAndCond.field} ${fieldAndCond.cond || `=`} ?`);
            };
        };
    };
    
    if (options?.checkFields && options.checkFields.length > 0) {
        for (const fieldAndCond of options?.checkFields) {
            if (!fieldAndCond.cond) {
                whereParts.push(`${fieldAndCond} IN (?)`);
            } else {
                if (fieldAndCond.field && fieldAndCond.cond === 'IS') { 
                    whereParts.push(fieldAndCond.field);
                } else {
                    const whereClause = ['LIKE', '='].includes(fieldAndCond.cond)  ? `?` : `(?)`;
                    whereParts.push(`${fieldAndCond.field} ${fieldAndCond.cond || `IN`} ${whereClause}`);
                }
            };
        };
    }
    
    if (options?.valueOfFields) {
        let countFields = 0;
        if (options?.checkDateFields?.length) countFields += options.checkDateFields.length;
        if (options?.checkFields?.length) countFields += options.checkFields.length;

        if (options?.currentMonthStartAndEnd && options.valueOfFields.length !== countFields) {
            for (let i = options.valueOfFields.length; i < countFields; i++) {
                queryParams.push(currentStart);
                queryParams.push(currentEnd);
            }
        }
        if (options.valueOfFields.length > 0) {
            for (const  value of options?.valueOfFields) {
                if (value) { queryParams.push(value);}; 
            };
        };
        
    };
    
    const whereQuery = whereParts.length > 0 ? ` ${whereParts.join(" AND ")}` : ""; 
    
    return { whereQuery, queryParams }
};
