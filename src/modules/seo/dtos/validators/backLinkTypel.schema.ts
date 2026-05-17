import { z } from "zod"

export const CreateBackLinkTypeSchema = z.object({
    name: z.string().min(3, "Protocol must be at least 3 characters")
})