import { z } from "zod"

export const CreateSubdomainSchema = z.object({
    label: z.string().min(3, "Label must be at least 3 characters"),
    description: z.string().min(2)
})