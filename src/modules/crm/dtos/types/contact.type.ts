import { Alias } from "./alias";

export interface Contact{
  contact_id: number;
  tel: string | null;
  full_name: string | null;
  contact_type: 'lead' | 'customer';
  register_date: Date | null;
  dob: Date | null;
  personal_note: string | null;
  contact_line: string | null;
  created_at: Date;
  updated_at: Date | null;
  deleted_at: Date | null;
}
  
// For creating new contacts where some fields are optional
export type ContactCreate = {
  tel?: string | null | undefined;
  full_name?: string | null | undefined;
  contact_type: "lead" | "customer";
  register_date?: Date | null | undefined;
  personal_note?: string | null | undefined;
  contact_line?: string | null | undefined;
  dob?: Date | null | undefined;
};

// For updating contacts where most fields are optional
export interface ContactUpdate {
  tel?: string | null | undefined;
  full_name?: string | null | undefined;
  contact_type?: 'lead' | 'customer' | undefined;
  personal_note?: string | null | undefined;
  contact_line?: string | null | undefined;
  deleted_at?: Date | null | undefined;
  dob?: Date | null | undefined; // ✅ mark as optional
}

export interface PaginatedContacts {
    contacts: Contact[];
    pagination: {
        total: number;
        totalPages: number;
        currentPage: number;
        limit: number;
        hasNext: boolean;
        hasPrevious: boolean;
    };
}

export interface ContactPoint{
    point_id: number;
    contact_id: number;
    channel_code: string;
    channel_name: string;
    value_raw: string;
    value_norm: string;
    is_primary: boolean;
    verify_at: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
}


export interface PlatformType {
  type_id: number;
  type_name: string;
}

export interface Platform {
  platform_id: number;
  platform_name: string;
  type: PlatformType;
}

export interface User {
  id: string;
  name: string;
}

export interface VipStatus {
  id: number;
  name: string;
}

export interface DepositCases {
  id: string;
  status: 'open' | 'closed' | 'frozen';
};

export interface AliasWithDetails {
  alias_id: number;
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
    |  'call_later'
    | 'wrong_number'
    | 'blocked'
    | 'success'
    | null;
  has_deposited: boolean | number;
  last_deposit: string | null;
  deposit_count: number;
  vip_status: VipStatus | null;
  platform: Platform | null;
  users: User[] | null;
  deposit_cases: DepositCases[] | null;
}

export interface ContactWithDetails {
  contact:{
    contact_id: number;
    email: "";
    full_name: string | null;
    tel: string | null;
    personal_note: string;
    contact_type: "lead" | "customer";
    contact_line: string;
  }
  alias: AliasWithDetails[];
  contact_points: ContactPoint[];
}
