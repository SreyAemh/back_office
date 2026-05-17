// src/models/models.ts
export interface Contact {
    contact_id?: number | null;
    tel: string | null;
    full_name: string | null;
    contact_type: 'lead' | 'customer';
    register_date: Date | null;
    personal_note: string | null;
    // last_call_status: string;
    contact_line: string | null;
    created_at: Date | null;
    updated_at: Date | null;
    deleted_at: Date | null;
    dob: Date| null;
}

export interface ContactPoint {
    contact_id: number;
    channel_code: string;
    value_raw: string;
    value_norm: string;
    is_primary: number | 1;
    verify_at: Date | null;
    created_by: string;
    updated_by: string;
}

export interface ContactPointPhone extends Omit<ContactPoint,"channel_code"> {
    channel_code: "PH";
}
export interface ContactPointEmail extends Omit<ContactPoint,"channel_code"> {
    channel_code: "EMAIL";
}

export interface ContactPointTelegram extends Omit<ContactPoint,"channel_code"> {
    channel_code: "TELE";
}

export interface ContactPointLine extends Omit<ContactPoint,"channel_code"> {
    channel_code: "LINE";
}

export interface Alias {
    contact_id: number;
    platform_id?: string | number | null;
    alias: string;
    alias_status: string;
    life_cycle: "NC" | "TLS" | "CRM";
    register_date: Date;
    line: string | null;
    last_call_at: Date | null;
    last_call_status: 
    | 'no_answer'
    | 'connected_declined'
    | 'call_back'
    | 'call_later'
    | 'wrong_number'
    | 'blocked'
    | 'success'
    | null;
    has_deposited: number;
    last_deposit: Date| null;
    vip_status: string | number| null;
    note: string| null;
}

export interface Registration {
    alias_id: number;
    register_at: Date | null;
}

export interface CallLog {
    alias_id: number;
    point_id: number | null; // nullable
    user_id: string | null;
    call_status: 'no_answer' | 'connected_declined' | 'call_back' | 'call_later' | 'wrong_number' | 'blocked' | 'success';
    call_note: string | null;
    call_start_at: Date | null;
    call_end_at: Date | null;
    next_action_at: Date | null;
}

export interface DepositCases {
    alias_id: number;
    current_user_id: string;
    status: 'open' | 'closed' | 'frozen';
    last_deposit_at: Date | null;
    deposit_count: number;
    life_cycle: 'CRM' | 'TLS'
    updated_at?: Date;
    // due_switch_at: Date;
    number_of_switch: number;
    priority: number;
    description: string;
    frozen_at: Date | null;
    frozen_count: number;
    history_note: string | null;
    case_note: string | null;
}

export interface DepositCaseAssignments {
    case_id: number;
    user_id: string;
    // assigned_at: Date;
    // unassigned_at: Date | null;
    // active_case_id: number;
}
