export interface Deposits {
    alias_id: string;
    user_id: string | null;
    deposit_case_id: number;
    amount: number;
    currency: string;
    transaction_code: string | null;
    status: "success" | "failed";
    deposited_at: Date;

}
