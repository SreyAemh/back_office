import { z } from "zod";

/** Normalize status (accepts the common typo "no_anser" and fixes it) */
const CallStatus = z
  .enum([
    "no_answer",
    "connected_declined",
    "call_back", 
    "call_later", 
    "wrong_number",
    "no_interested",
    "interested",
    "success"
  ])

  .or(z.literal("No Answer"))
  .or(z.literal("No answer"))
  .or(z.literal("no answer"))
  .or(z.literal("no_anser"))
  .transform(s => ([
    "No Answer", 
    "No answer", 
    "no answer", 
    "no_anser"
  ].includes(s) ? "no_answer" : s))

  .or(z.literal("Connected & Declined"))
  .or(z.literal("Connected & declined"))
  .or(z.literal("connected & declined"))
  .or(z.literal("Connected Declined"))
  .or(z.literal("Connected declined"))
  .or(z.literal("connected declined"))
  .transform(s => ([
    "Connected & Declined",
    "Connected & declined",
    "connected & declined",
    "Connected Declined", 
    "Connected declined", 
    "connected declined"
  ].includes(s) ? "connected_declined" : s))

  .or(z.literal("Call Back"))
  .or(z.literal("Call back"))
  .or(z.literal("call back"))
  .transform(s => ([
    "Call Back", 
    "Call back", 
    "call back"
  ].includes(s) ? "call_back" : s))

  .or(z.literal("Call Later"))
  .or(z.literal("Call later"))
  .or(z.literal("call later"))
  .transform(s => ([
    "Call Later", 
    "Call later", 
    "call later"
  ].includes(s) ? "call_later" : s))

  .or(z.literal("Wrong Number"))
  .or(z.literal("Wrong number"))
  .or(z.literal("wrong number"))
  .transform(s => ([
    "Wrong Number", 
    "Wrong number", 
    "wrong number"
  ].includes(s) ? "wrong_number" : s))

  .or(z.literal("Not Interested"))
  .or(z.literal("Not interested"))
  .or(z.literal("not interested"))
  .or(z.literal("Not Interest"))
  .or(z.literal("Not interest"))
  .or(z.literal("not interest"))
  .transform(s => ([
    "Not Interested", 
    "Not interested", 
    "not interested",
    "Not Interest",
    "Not interest",
    "not interest"
  ].includes(s) ? "no_interested" : s))

  .or(z.literal("Interested"))
  .or(z.literal("interested"))
  .or(z.literal("Interest"))
  .or(z.literal("interest"))
  .transform(s => ([
    "Interested", 
    "interested",
    "Interest",
    "interest"
  ].includes(s) ? "interested" : s))

  .or(z.literal("Success"))
  .or(z.literal("success"))
  .transform(s => ([
    "Success", 
    "success"
  ].includes(s) ? "success" : s));  


export const contactSchema = z.object({
  tel: z.string().nullable(),
  full_name: z.string().nullable(),
  contact_type: z.enum(['lead', 'customer']),
  register_date: z.date(),
  personal_note: z.string(),
  contact_line: z.string(),
  created_at: z.date(),
  updated_at: z.date(),
  deleted_at: z.date().nullable(),
  dob: z.date().nullable(),
});

export const contactPointSchema = z.object({
  contact_id: z.number(),
  channel_code: z.string(),
  value_raw: z.string(),
  value_norm: z.string(),
  is_primary: z.number(),
  verify_at: z.date().nullable()
});

export const aliasSchema = z.object({
  contact_id: z.number(),
  platform_id: z.union([z.number(), z.string()]).nullable(),
  alias: z.string(),
  alias_status: z.string(),
  life_cycle: z.enum(["NC", "CRM", "TLS"]),
  register_date: z.coerce.date(),
  line: z.string().nullable().optional(),
  last_call_at: z.coerce.date().nullable(),
  last_call_status: CallStatus.nullable(),
  has_deposited: z.number(),
  last_deposit: z.date().nullable(),
  note: z.string().nullable().optional(),
  vip_status: z.union([z.number(), z.string()]).nullable()
});

export const registrationSchema = z.object({
  alias_id: z.number(),
  register_at: z.coerce.date()
});

export const depositCasesSchema = z.object({
  alias_id: z.number(), 
  current_user_id: z.string(),
  status: z.enum(["open", "closed", "frozen"]),
  last_deposit_at: z.coerce.date().nullable(),
  deposit_count: z.number(),
  life_cycle: z.enum(["CRM", "TLS"]),
  updated_at: z.coerce.date().optional(),
  number_of_switch: z.number(),
  priority: z.number(),
  description: z.string(),
  frozen_at: z.coerce.date().nullable(),
  frozen_count: z.number(),
  history_note: z.string().nullable(),
  case_note: z.string().nullable(),
});

export const callLogSchema = z.object({
    alias_id: z.number(),
    point_id: z.number(),
    user_id: z.string(),
    call_status: CallStatus.default("no_answer"),
    call_note: z.string(),
    call_start_at: z.coerce.date().nullable(),
    call_end_at: z.coerce.date().nullable(),
    next_action_at: z.coerce.date().nullable(),
});

export const depositsSchema = z.object({
  alias_id: z.union([z.number(), z.string()]), 
  user_id: z.string().nullable(),
  deposit_case_id: z.number().nullable(),
  amount: z.number(),
  currency: z.string(),
  transaction_code: z.string().nullable(),
  status: z.enum(["success", "failed"]),
  deposited_at: z.coerce.date()
});

export const callLogsUploadSchema = z.object({
  alias_id: z.string(),
  platform_id: z.string(),
  point_id: z.number(),
  user_id: z.string(),
  call_status: CallStatus.default("no_answer"),
  call_note: z.string().default("").nullable(),
  call_start_at: z.coerce.date(),
  call_end_at: z.coerce.date().nullable(),
  next_action_at: z.coerce.date().nullable(),
  next_action_by: z.string().nullable(),
  next_action_status: z.string().default("not_complete").nullable(),
});

export type CallLogsUpload = z.infer<typeof callLogsUploadSchema>;