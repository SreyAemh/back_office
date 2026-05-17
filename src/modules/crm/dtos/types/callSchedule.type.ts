export interface CallSchedule{
    call_status: string;
    alias_id: number;
    call_start_at: Date;
    next_action_at: Date;
    next_action_by: string; 
}

export interface CallScheduleCreate{
    call_id: number;
    next_action_at: Date;
}

export interface CallScheduleUpdated {
    call_id: number;
    next_action_at: Date;
}