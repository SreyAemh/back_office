import { z } from "zod";

export const CreateBackLinkSchema = z.object({
    domain_id: z.number().min(1, "Domain ID is required"),
    source_domain: z.string().url("Source domain must be a valid URL"),
    note: z.string().min(1, "Note is required"),
    source_url: z
    .string()
    .refine((val) => {
      // Split by comma or space
      const urls = val.split(/[,\s]+/).filter(Boolean);
      // Check each URL is valid
      return urls.every((u) => {
        try {
          new URL(u);
          return true;
        } catch {
          return false;
        }
      });
    }, {
      message: "Source URL must contain valid URLs separated by comma or space",
    }),
    target_url: z.string().url("Target URL must be a valid URL"),
    internal_page_id: z.number().min(1, "Internal page ID must be positive number or null").nullable().optional(),
    anchor_text: z.string(),
    type_id: z.number(),
    rel_id: z.number().nullable().optional(),
    status: z.enum(['requested', 'live', 'lost', 'rejected']),
    indexed: z.enum(['yes', 'no', 'na']),
    price_usd: z.number().min(0, "Price USD must be at least 0"),
    vendor_id: z.number().min(1, "Vendor ID must be positive number or null").optional().nullable(),
});

export type CreateBackLink = z.infer<typeof CreateBackLinkSchema>;
