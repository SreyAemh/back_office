export interface CreditBalance {
  amount: number;
  type: 'bonus' | 'spent' | 'spend_limit';
  user_id: string;
};
