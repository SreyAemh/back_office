export interface Alias{
  alias_id: number;
  contact_id: number;
  platform_id: number;
  alias: string;
  alias_status: 'active' | 'banned' | 'inactive';
  life_cycle: 'NC' | 'TLS' | 'CRM';
  register_date: Date | null;
  line?: string | null;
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
  has_deposited: boolean; // TINYINT(1) maps well to boolean
  last_deposit: string | null; // DATE as string (YYYY-MM-DD)
  vip_status: number | null;
}

export interface AliasWithDetails{
  alias : {
    alias_id: number;
    contact_id: number;
    alias: string;
    alias_status: string | null;
    life_cycle: string | null;
    register_date: string | null;
    line: string | null;
    last_call_at?: string | null;
    last_call_status?: 
      | 'no_answer'
      | 'connected_declined'
      | 'call_back'
      | 'call_later'
      | 'wrong_number'
      | 'blocked'
      | 'success'
      | null;
    has_deposited: boolean | number;
    last_deposit: string | null;
    note: string | null;
    freeze_count: number | null;
    created_at: Date;
    updated_at: Date;
    vip_status: VipStatus | null;
    platform: Platform | null;
  };
  call_logs: CallLogDetail[];
}

// For creating new alias records
export interface AliasCreate {
  contact_id: number;
  platform_id: number;
  alias: string;
  alias_status?: 'active' | 'banned' | 'inactive';
  life_cycle?: 'NC' | 'TLS' | 'CRM';
  register_date?: Date | null;
  line?: string | null | undefined;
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
  has_deposited?: boolean;
  last_deposit?: string | null;
  vip_status?: number | null | undefined;
  note?: string | null;
}

// For updating existing alias records
export type AliasUpdate = {
  contact_id?: number | undefined;
  platform_id?: number | undefined;
  alias?: string | undefined;
  alias_status?: 'active' | 'banned' | 'inactive' | undefined;
  life_cycle?: string | undefined;
  register_date?: Date | undefined;
  line?: string | null | undefined;
  last_call_at?: Date | undefined | null;
  last_call_status?: 
    | 'no_answer'
    | 'connected_declined'
    | 'call_back'
    | 'call_later'
    | 'wrong_number'
    | 'blocked'
    | 'success'
    | undefined | null;
  has_deposited?: boolean | undefined;
  last_deposit?: Date | undefined;
  vip_status?: number | undefined | null;
};

export interface CallLogDetail {
  call_id: number;
  id: number;
  name:string;
  call_status:
    | "no_answer"
    | "connected_declined"
    | "call_back"
    | "call_later"
    | "wrong_number"
    | "blocked"
    | "success"
    | string;
  call_note: string | null;
  call_start_at: string | null;
  call_end_at: string | null;
  next_action_at: string | null;
  point: CallLogContactPoint| null;
};

export interface CallLogContactPoint {
    point_id: number;
    contact_id: number;
    channel_code: string;
    channel_name: string;
};

export interface PlatformType {
  type_id: number;
  type_name: string;
}

export interface Platform {
  platform_id: number;
  platform_name: string;
  type: PlatformType;
}

export interface VipStatus {
  id: number;
  name: string;
};
