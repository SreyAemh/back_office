import fs from "fs";
import { parse } from "csv-parse";
import { depositsSchema } from "../dtos/validators/upload.schemas";
import { Deposits } from "../dtos/types/depositsFileUpload.type";
import { saveAll } from "../repository/depositsFileUpload.repository";
import { ZodError } from "zod";

function parseDate(value: string): Date | null {
    if (!value || value === '') return null;
    
    const timestamp = Date.parse(value);
    if (isNaN(timestamp)) {
        console.warn(`Invalid date: "${value}", using current date as fallback`);
        return new Date();
    }
    return new Date(timestamp);
};

function parseFloatWithDefault(value: string, defaultValue: number = 0): number {
    if (!value || value === '') return defaultValue;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
};


function truncateString(value: string, maxLength: number = 50): string {
    if (!value) return '';
    return value.length > maxLength ? value.substring(0, maxLength) : value;
};


// -----------------------
// Upload file
// -----------------------
export const uploadDepositsFileService = async (filePath: string, delimiter: string = ",") => {
    const fileContent = fs.readFileSync(filePath, "utf8");
    const errors: { row: number; message: string }[] = [];
    let successCount = 0;

    await new Promise<void>((resolve, reject) => {
        parse(fileContent, { 
            columns: (header) => header.map(h => h.trim().toLowerCase()), // Handle header with space + lowercase headers
            trim: true, // Handle values with space
            skip_empty_lines: true,
            relax_quotes: true,
            relax_column_count: true, // Handle varying column counts
            delimiter
        }, async (err, rows: any[]) => {
            if (err) return reject(err);

            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                try {

                    // Parse deposits data
                    const deposits: Deposits = {
                        alias_id: truncateString(row["username"] || "", 50),
                        user_id: row["name"] || "",
                        deposit_case_id: 0,
                        amount: parseFloatWithDefault(row["amount_num"], 0),
                        currency: "VND",
                        transaction_code: row["transaction_code"] || null,
                        status: "success",
                        deposited_at: parseDate(row["deposited_at"]) || new Date()
                    };
                    
                    // Validate data
                    depositsSchema.parse(deposits);

                    await saveAll(deposits);
                    successCount++;
                    
                } catch (error: any) {
                    let errorsDetails = null;
                    if (error instanceof ZodError) {
                        errorsDetails = error.issues.map(issue => ({
                            path: issue.path.join(", "),
                            message: issue.message,
                        }));
                    } else {
                        errorsDetails = error.errors ? JSON.stringify(error.errors) : error.message;
                    }
                    errors.push({
                        row: i + 1,
                        message: errorsDetails,
                    });
                }
            }

            resolve();
        });
    });

    return { successCount, errors };
};