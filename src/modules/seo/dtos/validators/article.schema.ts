import { z } from "zod";

export const CreateArticlesSchema = z.object({
    domain_id: z.number().int().positive("Domain ID must be a positive integer"),
    page_id: z.number().int().positive("Page ID must be a positive integer").optional().nullable(),
    external_url: z.string().url("External URL must be a valid URL").optional().nullable(),
    vendor_link: z.string().optional().nullable(), // optional field
    vendor_id: z.number().optional().nullable(),
    article_name: z.string().min(1, "Article name is required"),
    note: z.string().optional().nullable(), // optional field
    article_tag: z.string().optional().nullable(), // optional field
    article_link: z.string().url("Article link must be a valid URL").optional().nullable(),
    content_type: z.string().min(1, "Content type is required"),
    status: z.enum(['draft', 'need_review', 'published']).default('draft'),
    indexed: z.enum(['yes', 'no', 'na']).default('na'),
    word_count: z.number().int().nonnegative("Word count must be a non-negative integer").default(0).optional().nullable(),
});

export type CreateArticles = z.infer<typeof CreateArticlesSchema>;
