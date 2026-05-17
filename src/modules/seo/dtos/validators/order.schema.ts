import { z } from "zod";

export const CreateOrderSchema = z.object({
  order_type: z.string().min(1, "Order type cannot be empty"),

  domain_id: z
    .number()
    .int("Domain ID must be an integer")
    .optional()
    .nullable(),

  article_id: z
    .number()
    .int("Article ID must be an integer")
    .optional()
    .nullable(),

  backlink_id: z
    .number()
    .int("Backlink ID must be an integer")
    .optional()
    .nullable(),

  cost: z.number().positive("Cost must be greater than 0"),

  requester_id:z.string().min(1,"Requester ID must be an UUID"),

  service_link: z.string().min(1).optional().nullable(),

  order_status: z.enum(["pending", "declined", "approved"]).default("pending"),

  acceptance_status: z.enum(["onhold", "paid"]).optional().nullable(),
  service_provider: z.string().min(1).optional().nullable()
});

// ✅ Export a type for TypeScript usage
export type CreateOrderDto = z.infer<typeof CreateOrderSchema>;
