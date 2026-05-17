// src/validations/caseValidation.ts
import {  z } from "zod";


export const updateCaseSchema = z.object({
  // Optional fields
  alias_id: z.number().nullable().transform(val => val ?? undefined).optional(),
  status: z.enum(["open", "closed", "frozen"]).optional(),
  last_deposit_at: z.coerce.date().optional(),
  // created_at: z.coerce.date().optional(),
  current_user_id: z.string().optional(),
  priority: z.number().optional(),
  description: z.string().optional(),
  frozen_count: z.number().optional(),
  history_note: z.string().optional(),
  case_note: z.string().optional(),
  number_of_switch: z.number().optional(),
  
  // Required fields
  life_cycle: z.enum(["TLS", "CRM"]).optional(),
  frozen_at: z.coerce.date().optional().nullable(),
  // updated_at: z.coerce.date(),
});

export type UpdateCase = z.infer<typeof updateCaseSchema>;

// auto assigned
export const createCaseAssSchema = z.object({
  alias_id: z.number().optional(),
  status: z.enum(["open", "closed", "frozen"]),
  last_deposit_at: z.coerce.date().optional(),
  life_cycle: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
  priority: z.number().default(2),
  description: z.string().optional(),
  history_note: z.string().optional(),
  case_note: z.string().optional(),
});

export const updateCaseAssSchema = z.object({
  alias_id: z.number().optional().nullable().transform(val => val ?? undefined),
  status: z.enum(["open", "closed", "frozen"]).optional(),
  last_deposit_at: z.date().optional(),
  life_cycle: z.enum(["TLS", "CRM"]).optional(),
  created_at: z.date().optional(),
  current_user_id: z.string().optional(),
  priority: z.number().optional(),
  description: z.string().optional().nullable().transform(val => val ?? undefined),
  frozen_at: z.date().optional(),
  frozen_count: z.number().optional(),
  history_note: z.string().optional().nullable().transform(val => val ?? undefined),
  case_note: z.string().optional().nullable().transform(val => val ?? undefined),
  due_switch_at: z.date().optional(),
  number_of_switch: z.number().optional(),
  updated_at: z.date().optional(),
});

export const reassignCaseSchema = z.object({
  case_id: z.number(),
  assigned_user_id: z.string().uuid(),
  assignment_note: z.string().optional(),
});

export const caseUpdateHandlerSchema = z.object({
  username: z.string(),
  platform: z.string(),
  case_handler: z.string(),
});

export const ArrayOfCaseUpdateHandlerSchema = z.array(caseUpdateHandlerSchema).nonempty("Data can not empty");

// ✅ Inferred Types
export type CreateCaseAssInput = z.infer<typeof createCaseAssSchema>;
export type UpdateCaseAssInput = z.infer<typeof updateCaseAssSchema>;
export type ReassignCaseInput = z.infer<typeof reassignCaseSchema>;
export type CaseUpdateHandler = z.infer<typeof caseUpdateHandlerSchema>;
