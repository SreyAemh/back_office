import fs from "fs";
import { parse } from "csv-parse";
import { ZodError } from "zod";
import { UploadArticlesSchema } from "../dtos/validators/upload.schemas";
import { saveAllArticles } from "../repository/articlesFileUpload.repository";
import { Articles } from "../dtos/types/articlesFileUpload";

// -----------------------
// Upload file
// -----------------------
export const uploadArticlesFileService = async (filePath: string, delimiter: string = ",", userId: string) => {
    const fileContent = fs.readFileSync(filePath, "utf8");
    const errors: { row: number; message: string }[] = [];
    let successCount = 0;
    let duplicatesCount = 0;
    let affectedRows = 0;

    // Use a Set to track processed source URLs and prevent duplicates
    const seenArticleLink = new Set<string>();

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
                const articleLink = row['"link"']?.trim() || ""; // Get and trim the source URL

                // Check if this URL has already been processed (due to the reverse loop)
                if (!articleLink || seenArticleLink.has(articleLink)) {
                    duplicatesCount++
                    // This is a duplicate (or empty link) found later in the file (which is earlier in time)
                    continue; // Skip processing this row, prioritizing the most recent entry in file
                }

                try {

                    // Parse articles data
                    const articles: Articles = {
                        article_link: row['"link"'] || "",
                        indexed: ["index", "indexed"].includes(row['"index"']?.toLowerCase()) ? "yes" : "no",
                        updated_by: userId
                    };

                    // Validate data
                    UploadArticlesSchema.parse(articles);

                    const updated = await saveAllArticles(articles);
                    successCount++;
                    
                    affectedRows += updated

                    // Mark this URL as seen
                    seenArticleLink.add(articleLink);
                    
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