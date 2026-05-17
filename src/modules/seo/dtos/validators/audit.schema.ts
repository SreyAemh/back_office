import { z } from "zod";

export const CreateAuditSchema = z.object({
    domain_id: z.number().int().positive("Domain ID is required"),
    page_id: z.number().int().positive("Page ID is required").nullable().optional(),
    article_id: z.number().int().positive("Article ID is required").nullable().optional(),
    backlink_id: z.number().int().positive("Backlink ID is required").nullable().optional(),
    audit_type: z.enum(['onpage', 'technical', 'content', 'backlink'], ),
    note: z.string().min(1, "Note is required"),
    summary: z.string(),
    status: z.enum(['unchecked', 'done', 'failed'] )
});

export type CreateAudit = z.infer<typeof CreateAuditSchema>;
