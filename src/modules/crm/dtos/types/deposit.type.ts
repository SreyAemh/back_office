export interface Deposit {
  deposit_id: number;
  alias_id: number;
  user_id: string;
  amount: number;
  currency: string;
  transaction_code?: string;
  status: string;
  deposited_at: Date | string | null;
  created_at: Date | string | null;
  deposit_date: Date | string | null;
  user_name: string;
  register_date: Date | string | null;
  last_deposit: Date | string | null;
}
