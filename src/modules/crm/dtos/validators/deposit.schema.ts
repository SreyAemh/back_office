import {z} from "zod"

export const createDepositSchema = z.object({
  alias_id: z.number().min(1, "Alias id is required"),
  amount: z.number().positive("Amount must be greater than 0"),
  currency: z.string().min(1, "Currency is required"),
  transaction_code: z.string().min(1, "Deposit code is required"),
  status: z.enum(["success","failed"]),
  deposit_case_id: z.number().optional().nullable(),
  deposited_at: z.preprocess((arg) => {
    if (arg === undefined || arg === null || arg === "") return undefined;
    if (typeof arg === "string" || typeof arg === "number") return new Date(arg);
    if (arg instanceof Date) return arg;
    return undefined;
  }, z.date().optional()),
});

export const updateDepositSchema = z.object({
  deposit_id: z.number().int().positive("Deposit ID must be a positive integer"),
  alias_id: z.number().int().positive("Alias ID must be a positive integer").optional(),
  user_id: z.number().int().positive("User ID must be a positive integer").optional(),
  amount: z.number().positive("Amount must be greater than 0").optional(),
  currency: z.string().min(1, "Currency cannot be empty").optional(),
  transaction_code: z.string().min(1, "Transaction code cannot be empty").optional(),
  status: z.enum(["success", "failed"]).optional(),
  deposit_case_id: z.number().optional().nullable(),
  deposited_at: z.preprocess((arg) => {
    if (arg === undefined || arg === null || arg === "") return undefined;
    if (typeof arg === "string" || typeof arg === "number") return new Date(arg);
    if (arg instanceof Date) return arg;
    return undefined;
  }, z.date().optional()),
  approval_status: z.enum(["pending", "approved"]).optional()
});

export type UpdateDepositSchemaType = z.infer<typeof updateDepositSchema>;

export const ArrayOfUpdateDepositSchema = z.array(updateDepositSchema).nonempty("Data can not empty");

// Inferred TypeScript type
export type CreateDepositInput = z.infer<typeof createDepositSchema>;
