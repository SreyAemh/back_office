export interface Alias {
    alias_id: number
    contact_id: number;
    platform_id?: number;
    alias: string;
    alias_status: string;
    life_cycle: string;
    register_date: Date;
    line: string | null;
    last_call_at?: Date | null;
    last_call_status?: 
    | 'no_answer'
    | 'connected_declined'
    | 'call_back'
    | 'call_later'
    | 'wrong_number'
    | 'blocked'
    | 'success'
    | null;
    has_deposited: number;
    last_deposit: Date;

    created_at: string | null;
    updated_at: string | null;
    vip_status: number | null;
}
export interface AliasResponse extends Omit<Alias,"register_date" | "last_deposit" | "last_call_at">{
    last_call_at: string | null;
    register_date: string | null;
    last_deposit: Date | null;
}

export interface CreateAlias{
    contact_id: number;
    platform_id?: number | undefined;
    alias: string;
    alias_status: string;
    life_cycle: string;
    register_date: Date;
    line?: string | null | undefined;
    last_call_at?: Date | null | undefined;
    last_call_status?: 
    | 'no_answer'
    | 'connected_declined'
    | 'call_back'
    | 'call_later'
    | 'wrong_number'
    | 'blocked'
    | 'success'
    | null | undefined;
    has_deposited: number;
    last_deposit: Date;
    vip_status?: number | null | undefined;
    note: string;
}
