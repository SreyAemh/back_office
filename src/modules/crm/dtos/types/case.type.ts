export interface Case {
    case_id : number;
    contact_id: number;
    alias_id: number;
    user_id: string;
    staff_name: string;
    case_type: 'deposit' | 'withdraw' | 'non_transactional';
    transaction_code: string;
    case_description?: string | null;
    case_status: 'frozen' | 'open' | 'closed';
    priority: 'low' | 'normal' | 'urgent';
    due_switch_at: Date | null;
    number_of_day : number;
    created_at: Date;
    updated_at: Date;
    register_date: Date | null;
    line: string | null;
    last_call_at: Date | null;
    last_deposit_at: Date | null;
}

export interface CaseResponse extends Omit<Case, "created_at" | "updated_at"> {
  created_at: string | null;
  updated_at: string | null;
}


export interface PaginatedCase{
    cases: Case[];
    pagination:{
        total: number;
        totalPage: number;
        currentPage: number;
        limit: number;
        hasNext: boolean;
        hasPrevious: boolean;
    }
}

// Dedicated type for update
export type UpdateCase = Partial<{
  alias_id: number | null | undefined;
  status: "open" | "closed" | "frozen" | undefined;
  last_deposit_at: Date | undefined;
  life_cycle: "TLS" | "CRM" | undefined;
  // created_at: Date | undefined;
  current_user_id: string | undefined;
  priority: number | undefined;
  description: string | undefined;
  frozen_at: Date | null | undefined;
  frozen_count: number | undefined;
  history_note: string | undefined;
  case_note: string | undefined;
  number_of_switch: number | undefined;
  // updated_at: Date;
}>;

export interface CaseAssignment {
  assignment_id?: number;
  case_id: number;
  user_id: string;
  assign_at?: Date;
  assignment_note?: string;
}

export interface CaseAssigned {
  alias_id: number;
  status: "open" | "closed" | "frozen";
  last_deposit_at:Date;
  deposit_count: number;
  life_cycle: "TLS" | "CRM";
  created_at: Date;
  current_user_id: number;
  priority: number;
  description?: string | null | undefined;
  frozen_at: Date;
  frozen_count: number;
  history_note: string;
  case_note: string;
  due_switch_at: Date;
  open_alias_id: number;
  number_of_switch: number;
  updated_at?: Date;
}
