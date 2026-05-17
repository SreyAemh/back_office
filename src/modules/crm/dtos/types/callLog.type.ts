export interface CallLog{
    call_id: number;
    alias_id: number;
    point_id: number;
    user_id: string; 
    call_status: string;
    call_note: string;
    call_start_at:Date;
    call_end_at: Date;
    next_action_at: Date;
}

export interface CallLogCreate{
    alias_id: number;
    point_id: number;
    user_id: string; 
    call_status: string;
    call_note: string | null;
    call_start_at:Date;
    call_end_at: Date | null;
    next_action_at: Date | null;
}
