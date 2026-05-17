import fs from "fs";
import { parse } from "csv-parse";
import { 
    getCallStatus, 
    getContactType, 
    getDepositCaseStatus, 
    getFormatContactPoints, 
    getNumberOfSwitch, 
    getUserHandle
} from "../utils/uploadFileFunctions";
import { 
    contactSchema, 
    contactPointSchema, 
    aliasSchema, 
    registrationSchema, 
    depositCasesSchema, 
    callLogSchema 
} from "../dtos/validators/upload.schemas";
import { 
    Contact, 
    Alias, 
    Registration, 
    ContactPointPhone, 
    ContactPointEmail, 
    ContactPointTelegram, 
    ContactPointLine, 
    DepositCases, 
    CallLog
     
} from "../dtos/types/contactFileUpload.type";
import { saveAll } from "../repository/contactFileUpload.repository";
import { parseDate, truncateString } from "../../../core/utils/helper";
import { ZodError } from "zod";

// -----------------------
// Upload file
// -----------------------
export const uploadFileService = async (filePath: string, delimiter: string = ",", requestUserId: string) => {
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
                        platform_id: 0,
                        alias: truncateString(row["username"] || "", 50),
                        alias_status: "active",
                        life_cycle: "NC",
                        register_date: parseDate(row["registration date"]) || new Date(),
                        line: truncateString(row["contact line"] || "", 100),
                        last_call_at: parseDate(row["call date"]) || null,
                        last_call_status: getCallStatus(row["call status"]),
                        has_deposited: row["member type"]?.toLowerCase() === "deposited" ? 1 : 0,
                        last_deposit: parseDate(row["last_dp_Date"]),
                        vip_status: truncateString(row["vip level"] || "", 20) ,
                        note: null,                    
                    };

                    // Parse registration data
                    const registration: Registration = {
                        alias_id: 0,
                        register_at: parseDate(row["registration date"]) || new Date()
                    };

                    const userHandle = getUserHandle(row["crm2"], row["crm1"], row["tls"])
                    const caseStatus = getDepositCaseStatus(row["member type"], row["call date"], row["date record"]);

                    // Parse case data
                    const depositCases: DepositCases = {
                        alias_id: 0, 
                        current_user_id: userHandle["name"] || "",
                        status: caseStatus,
                        last_deposit_at: parseDate(row["last_dp_date"]) || null,
                        deposit_count: 0,
                        life_cycle: userHandle["type"] === 'crm' ? "CRM": "TLS",
                        updated_at: row["member type"]?.toLowerCase() === "registered" ? parseDate(row["call date"]) || new Date() : new Date(),
                        number_of_switch: getNumberOfSwitch(row["crm2"], row["crm1"], row["tls"]),
                        priority: row["member type"]?.toLowerCase() === "deposited" ? 3 : 2,
                        description: `import from old sheets at ${new Date()}`,
                        frozen_at: caseStatus === "frozen"? new Date() : null,
                        frozen_count: 0,
                        history_note: truncateString(row["short history"] || "", 500),
                        case_note: truncateString(row["notes"] || "", 500),
                    };

                    // Parse call log data
                    const callLog: CallLog = {
                        alias_id: 0,
                        point_id: 0, 
                        user_id: userHandle["name"] || "",
                        call_status: getCallStatus(row["call status"]) || "no_answer",
                        call_note: "",
                        call_start_at: parseDate(row["call date"]),
                        call_end_at: parseDate(row["call date"]),
                        next_action_at: new Date(new Date().setDate(new Date().getDate() + 7)), // Default: 7 days from now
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
                    callLogSchema.parse(callLog);

                    await saveAll(contact, contactPointPhone, contactPointEmail, contactPointTelegram, contactPointLine, alias, registration, depositCases, callLog);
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
