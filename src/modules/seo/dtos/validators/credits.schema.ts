import { z } from "zod";

export const createCreditsBalanceSchema = z.object({
    amount: z.number().positive("Cost must be greater than 0"),
    type: z.enum(["bonus", "spent", "spend_limit"], "Type is required"),
    user_id: z.string(),
});

export const updateCreditsBalanceSchema = z.object({
    amount: z.number().positive("Cost must be greater than 0").optional(),
    type: z.enum(["bonus", "spent", "spend_limit"], "Type is required").optional(),
    user_id: z.string().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
});

export const updateDefaultLimitSchema = z.object({
    spend_limit: z.number().positive("Cost must be greater than 0")
});

export const updateUsersCreditsSchema = z.object({
    spend_limit: z.number().positive("Spend limit must be greater than 0"),
    // bonus: z.number().positive("Bonus must be greater than 0").optional(),
    // spent: z.number().positive("Spent must be greater than 0").optional(),
});

export const updateBatchUsersCreditsSchema = z.object({
    id: z.number().positive("Spend limit must be greater than 0"),
    spend_limit: z.number().positive("Spend limit must be greater than 0"),
    // bonus: z.number().positive("Bonus must be greater than 0").optional(),
    // spent: z.number().positive("Spent must be greater than 0").optional(),
});

export const ArrayOfUpdateUsersCreditsSchema = z.array(updateBatchUsersCreditsSchema).nonempty("Data can not empty");

export type CreateCreditsBalance = z.infer<typeof createCreditsBalanceSchema>;
export type UpdateCreditsBalance = z.infer<typeof updateCreditsBalanceSchema>;
export type UpdateDefaultLimit = z.infer<typeof updateDefaultLimitSchema>;
export type UpdateUsersCredits = z.infer<typeof updateUsersCreditsSchema>;
export type UpdateBatchUsersCredits = z.infer<typeof updateBatchUsersCreditsSchema>;
