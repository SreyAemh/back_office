import fs from "fs";
import { parse } from "csv-parse";
import { UploadBackLinkSchema } from "../dtos/validators/upload.schemas";

import { saveAllBackLinks } from "../repository/backLinkFileUpload.repository";
import { BackLinks } from "../dtos/types/backLinkFileUpload";
import { ZodError } from "zod";

// -----------------------
// Upload file
// -----------------------
export const uploadBackLinksFileService = async (filePath: string, delimiter: string = ",", userId: string) => {
    const fileContent = fs.readFileSync(filePath, "utf8");
    const errors: { row: number; message: string }[] = [];
    let successCount = 0;
    let duplicatesCount = 0;
    let affectedRows = 0;

    // Use a Set to track processed source URLs and prevent duplicates
    const seenSourceUrls = new Set<string>();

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

            for (let i = rows.length - 1; i >= 0; i--) {
                const row = rows[i];
                const sourceUrl = row['"link"']?.trim() || ""; // Get and trim the source URL

                // Check if this URL has already been processed (due to the reverse loop)
                if (!sourceUrl || seenSourceUrls.has(sourceUrl)) {
                    duplicatesCount++
                    // This is a duplicate (or empty link) found later in the file (which is earlier in time)
                    continue; // Skip processing this row, prioritizing the most recent entry in file
                }

                try {

                    // Parse backLinks data
                    const backLinks: BackLinks = {
                        // domain_id: domainId,
                        source_url: row['"link"'] || "",
                        indexed: ["index", "indexed"].includes(row['"index"']?.toLowerCase()) ? "yes" : "no",
                        created_by: userId,
                        updated_by: userId
                    };

                    // Validate data
                    UploadBackLinkSchema.parse(backLinks);

                    const updated = await saveAllBackLinks(backLinks);
                    successCount++;
                    
                    affectedRows += updated

                    // Mark this URL as seen
                    seenSourceUrls.add(sourceUrl);
                    
                } catch (error: any) {
                    if (error instanceof ZodError) {
                        errors.push({
                        row: i + 1,
                        message: JSON.stringify(error.issues.map(issue => ({
                              path: issue.path.join("."),
                              message: issue.message
                            }))),
                        });
 
                    } else {
                        errors.push({
                        row: i + 1,
                        message: error.errors 
                            ? JSON.stringify(error.errors) 
                            : error.message || String(error),
                        });
                    };
                };
            };

            resolve();
        });
    });

    return { successCount, duplicatesCount, affectedRows, errors };
};