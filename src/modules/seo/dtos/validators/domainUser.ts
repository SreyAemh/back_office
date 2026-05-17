import { z } from "zod"

export const CreateDomainUserSchema = z.object({
    user: z.string().min(3, "User must be at least 3 characters"),
    user_pw: z.string().min(6, "Password must be at least 6 characters")
});