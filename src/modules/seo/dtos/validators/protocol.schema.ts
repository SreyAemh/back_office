import { z } from "zod"

export const CreateProtocolSchema = z.object({
    name: z.string().min(3, "Protocol must be at least 3 characters")
})