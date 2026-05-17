import {z} from "zod";

/** Normalize status (accepts the common typo "no_anser" and fixes it) */
const LastCallStatus = z
  .enum(["no_answer","connected_declined", "call_back", "call_later", "wrong_number","blocked","success"])
  .or(z.literal("no_anser"))
  .transform(s => (s === "no_anser" ? "no_answer" : s));

export const createAliasSchema = z.object({
  contact_id: z.number(),
  platform_id: z.number().refine((val) => val !== null && val !== undefined, {
    message: "Platform ID cannot be null",
  }),
  alias: z.string(),
  alias_status: z.string(),
  life_cycle: z.string(),
  register_date: z.coerce.date(),
  line: z.string().nullable().optional(),
  last_call_at: z.coerce.date().nullable().optional(),
  last_call_status: LastCallStatus.nullable().optional(),
  has_deposited: z.number(),
  last_deposit: z.coerce.date(),
  vip_status: z.number().nullable().optional(),
  note: z.string(),
});

export type CreateAlias = z.infer<typeof createAliasSchema>;



export const updateAliasSchema = z.object({
  contact_id: z.number().optional(),
  platform_id: z.number().optional(),
  alias: z.string().optional(), alias_status: z.enum(["active", "banned", "inactive"]).optional(),
  life_cycle: z.string().optional(),
  line: z.string().nullable().optional(),
  register_date: z
    .union([z.string(), z.date()])
    .optional()
    .transform((val) => (typeof val === "string" ? new Date(val) : val)),
  last_call_at: z
    .union([z.string(), z.date()])
    .optional()
    .transform((val) => (typeof val === "string" ? new Date(val) : val))
    .nullable().optional(),
  last_call_status: LastCallStatus.nullable().optional(),
  has_deposited: z
    .union([z.boolean(), z.number()])
    .optional()
    .transform((val) => (typeof val === "number" ? Boolean(val) : val)),
  last_deposit: z
    .union([z.string(), z.date()])
    .optional()
    .transform((val) => (typeof val === "string" ? new Date(val) : val)),
  vip_status: z.number().nullable().optional(),
  note: z.string().nullable().optional(),
});


export type updateAliasSchema = z.input<typeof updateAliasSchema>;
