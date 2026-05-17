import { z } from "zod";

/** Reusable helpers */
const NullableStr = z.string().trim().min(1).optional().nullable().transform(v => (v === "" ? null : v));
const OptionalNullableDate = z.coerce.date().optional().nullable();

export const ContactCreateSchema = z.object({
      tel: NullableStr,
      full_name: NullableStr,
      contact_type: z.enum(["lead", "customer"]).optional().default("lead"),
      register_date: OptionalNullableDate,
      personal_note: NullableStr,
      contact_line: NullableStr,
      dob: z.coerce.date().optional().nullable(),
});

export const ContactUpdateSchema = z.object({
      tel: NullableStr,
      full_name: NullableStr,
      contact_type: z.enum(["lead", "customer"]).optional(),
      register_date: OptionalNullableDate,
      personal_note: NullableStr,
      contact_line: NullableStr,
      dob: z.coerce.date().optional().nullable(),
});


/** Inferred TS type after Zod transforms */
export type ContactCreateInput = z.infer<typeof ContactCreateSchema>;
