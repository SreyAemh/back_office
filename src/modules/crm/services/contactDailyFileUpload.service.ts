import fs from "fs";
import { parse } from "csv-parse";
import { parseDate, truncateString } from "../../../core/utils/helper";
import { 
    getContactType, 
    getFormatContactPoints
} from "../utils/uploadFileFunctions";
import { 
    contactSchema, 
    contactPointSchema, 
    aliasSchema, 
    registrationSchema, 
    depositCasesSchema 
} from "../dtos/validators/upload.schemas";
import { 
    Contact, 
    Alias, 
    Registration, 
    ContactPointPhone, 
    ContactPointEmail, 
    ContactPointTelegram, 
    ContactPointLine, 
    DepositCases 
} from "../dtos/types/contactFileUpload.type";
import { saveAll } from "../repository/contactDailyFileUpload.repository";
import { ZodError } from "zod";

// -----------------------
// Upload file
// -----------------------
export const uploadDialyFileService = async (filePath: string, delimiter: string = ",", requestUserId: string) => {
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
                    
                    // Parse contact data with proper null handling
                    //FIXME:add last_call_status
                    const contact: Contact = {
                        tel: row["phone"] || null,
                        full_name: row["fullname"] || null,
                        contact_type: getContactType(row["member type"]),
                        register_date: parseDate(row["registration date"]) || new Date(),
                        personal_note: "",
                        contact_line: truncateString(row["contact line"] || "", 100),
                        created_at: parseDate(row["date record"]) || new Date(),
                        updated_at: new Date(),
                        deleted_at: null,
                        dob: parseDate(row["dob"]),
                    };

                    // Parse contact point data for channel_code Phone
                    const contactPointPhone: ContactPointPhone = getFormatContactPoints("PH", row["phone"], requestUserId);
                        
                    // Parse contact point data for channel_code Email
                    const contactPointEmail: ContactPointEmail = getFormatContactPoints("EMAIL", row["email"], requestUserId);

                    // Parse contact point data for channel_code Telegram
                    const contactPointTelegram: ContactPointTelegram = getFormatContactPoints("TELE", row["contact"], requestUserId);

                    // Parse contact point data for channel_code LINE
                    const contactPointLine: ContactPointLine = getFormatContactPoints("LINE", row["line"], requestUserId);

                    // Parse alias data
                    const alias: Alias = {
                        contact_id: 0,
                        platform_id: row["platform"] || "",
                        alias: truncateString(row["username"] || "", 50),
                        alias_status: "active",
                        life_cycle: "NC",
                        register_date: parseDate(row["registration date"]) || new Date(),
                        line: truncateString(row["contact line"] || "", 100),
                        last_call_at: parseDate(row["call date"]) || null,
                        last_call_status: null,
                        has_deposited: row["member type"]?.toLowerCase() === "deposited" ? 1 : 0,
                        last_deposit: null,
                        vip_status: truncateString(row["vip level"] || "", 20),
                        note: null,
                    };

                    // Parse registration data
                    const registration: Registration = {
                        alias_id: 0,
                        register_at: parseDate(row["registration date"]) || new Date()
                    };

                    // Parse case data
                    const depositCases: DepositCases = {
                        alias_id: 0, 
                        current_user_id: row["assigned staff"] ?? "",
                        status: "open",
                        last_deposit_at: null,
                        deposit_count: 0,
                        life_cycle: "TLS",
                        number_of_switch: 0,
                        priority: row["member type"]?.toLowerCase() === "deposited" ? 3 : 2,
                        description: `import from daily sheets at ${new Date()}`,
                        frozen_at: null,
                        frozen_count: 0,
                        history_note: null,
                        case_note: null,
                    };
                    
                    // Validate data
                    contactSchema.parse(contact);
                    contactPointSchema.parse(contactPointPhone);
                    contactPointSchema.parse(contactPointEmail);
                    contactPointSchema.parse(contactPointTelegram);
                    contactPointSchema.parse(contactPointLine);
                    aliasSchema.parse(alias);
                    registrationSchema.parse(registration);
                    depositCasesSchema.parse(depositCases);

                    await saveAll(contact, contactPointPhone, contactPointEmail, contactPointTelegram, contactPointLine, alias, registration, depositCases);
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

            resolve();
        });
    });

    return { successCount, errors };
};