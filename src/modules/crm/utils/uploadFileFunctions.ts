import { truncateString } from "../../../core/utils/helper";
import { CallLog, Contact, DepositCases } from "../dtos/types/contactFileUpload.type";

export function getCallStatus(status: string): CallLog["call_status"] | null {
    const callStatusMap: Record<string, CallLog["call_status"]> = {
        "Success": "success",
        "No Answer": "no_answer",
        "Call back": "call_back",
        "Connected Declined": "connected_declined",
        "Wrong Number": "wrong_number",
        "Blocked": "blocked",
        "Transfer": "success",
        "Call later": "call_later",
    };

    return callStatusMap[status] || null;
};

export function getContactType(memberType: string): Contact["contact_type"] {
    const contactTypes: string[] = ["deposited", "registered"];
    return contactTypes.includes(memberType.toLowerCase()) ? "customer" : "lead";
};

export function getUserHandle(crm2: string, crm1: string, tls: string): any {
    return crm2 ? { "name": crm2, "type": "crm" } : crm1 ? { "name": crm1, "type": "crm" } : { "name": tls, "type": "tls" };
};

export function getDepositCaseStatus(type: string, callDate: string, recordDate: string): DepositCases["status"] {
  const periodDate = new Date(new Date(recordDate).setDate(new Date(recordDate).getDate() + 22));
  return type.toLowerCase() === "registered" && !callDate && new Date() > periodDate ? "frozen" : "open";
};

export function getNumberOfSwitch(crm2: string, crm1: string, tls: string): number {
    return [crm2, crm1, tls].filter(Boolean).length - 1 || 0;
};

export function getFormatContactPoints(code: string, value: string, requestUserId: string): any{
    return {
        contact_id: 0,
        channel_code: code,
        value_raw: truncateString(value || "", 100),
        value_norm: "",
        is_primary: 1,
        verify_at: null,
        created_by: requestUserId,
        updated_by: requestUserId
    };
};
