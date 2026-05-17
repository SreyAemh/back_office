import { z } from "zod";


export const CreatePageSchema = z.object({
    domain_id: z.number().min(1, "Domain ID is required"),
    path: z.string().min(1, "Path is required"),
    canonical_url: z.string().url("Canonical URL must be valid"),
    http_status: z.number().int().min(100).max(599, "HTTP status must be 100–599"),
    indexable: z.number().int().min(0).max(1, "Indexable must be 0 or 1"),
    meta_title: z.string().min(1, "Meta title is required"),
    meta_description: z.string().optional(),
    content_hash: z.string().min(1, "Content hash is required"),
    created_by: z.string().optional(),
    created_at: z.coerce.date().optional(),
    updated_at: z.coerce.date().optional(),
});

export type CreatePage = z.infer<typeof CreatePageSchema>;