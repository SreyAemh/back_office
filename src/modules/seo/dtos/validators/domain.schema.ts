import { z } from "zod";

export const CreateDomainSchema = z.object({
    domain_name: z.string().min(1, "Domain name is required"),
    domain_link: z.string().url("Domain link must be a valid URL"),
    protocol_id: z.number().min(1, "Protocol ID is required"),
    subdomain_id: z.number().min(1, "Subdomain ID must be positive number").optional().nullable(),
    domain_user_id: z.number().min(1, "Domain user ID must be positive number or null").optional().nullable(),
    domain_user: z.string().min(3, "User must be at least 3 characters").optional().nullable(),
    domain_user_pw: z.string().min(6, "User Password must be at least 6 characters").optional().nullable(),
    domain_email_id: z.number().min(1, "Domain email ID must be positive number or null").optional().nullable(),
    domain_email: z.string().min(3, "Email must be at least 3 characters").email("Invalid email format").optional().nullable(),
    domain_email_pw: z.string().min(6, "Email Password must be at least 6 characters").optional().nullable(),
    link_entity: z.string().optional().default(""),   // fixed typo
    drive_link: z.string().optional().default(""),
    short_desc: z.string().optional().default(""),    // fixed typo
    long_desc: z.string().optional().default(""),
    note: z.string().optional().default(""),
    tel: z.string().optional().default(""),
    entity_address: z.string().optional().nullable(),
});
export type CreateDomain = z.infer<typeof CreateDomainSchema>;