import { z } from "zod";

export const CreateDomainEmailSchema = z.object({
    email: z.string().min(3, "Email must be at least 3 characters").email("Invalid email format"),
    email_pw: z.string().min(6, "Password must be at least 6 characters"),
});
