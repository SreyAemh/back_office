import fs from "fs";
import { parse } from "csv-parse";
import { ZodError } from "zod";
import { truncateString } from "../../../core/utils/helper";
import { CallLogsUpload, callLogsUploadSchema } from "../dtos/validators/upload.schemas";
import { uploadCallLogs } from "../repository/callLogsFileUpload.repository";
import { addTimeToDate } from "../../../core/utils/dateFormat";



// -----------------------
// Upload file
// -----------------------
export const uploadCallLogsFileService = async (filePath: string, delimiter: string = ",", userId: string) => {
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
            let callLogsData: CallLogsUpload[]  = []
            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                try {

                    // Parse callLogs data
                    const callLogs: CallLogsUpload = {
                        alias_id: truncateString(row["username"] || "", 50),
                        platform_id: truncateString(row["platform"] || "", 50),
                        point_id: 0,
                        user_id: row["handler"],
                        call_status: row["last call status"],
                        call_note: row["note"] || "",
                        call_start_at: addTimeToDate(row["last call date"], 0),
                        call_end_at: addTimeToDate(row["last call date"], parseInt(row["call duration"])),
                        next_action_at: row["schedule call"] ? row["schedule call"] : null,
                        next_action_by: row["schedule call"] ? row["handler"] : null,
                        next_action_status: row["schedule call"] ? "not_complete" : null,
                    };
                    
                    // Validate data
                    const validCallLogsData = callLogsUploadSchema.parse(callLogs);
                    callLogsData.push(validCallLogsData)
                    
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
                };
            };
            try {
                
                // Insert valid callLogs data into DB
                await uploadCallLogs(callLogsData, userId);
            } catch (error: any) {
                return reject(error);
            };
            resolve();
        });
    });

    return { successCount, errors };
};