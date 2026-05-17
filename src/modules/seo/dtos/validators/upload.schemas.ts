import { z } from "zod";

export const UploadBackLinkSchema = z.object({
    // domain_id: z.number().min(1, "Domain ID is required and must be a valid number"),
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
    indexed: z.enum(['yes', 'no', 'na']),
});

export const UploadArticlesSchema = z.object({
    article_link: z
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
      message: "Article link URL must contain valid URLs separated by comma or space",
    }),
    indexed: z.enum(['yes', 'no', 'na']),
});
