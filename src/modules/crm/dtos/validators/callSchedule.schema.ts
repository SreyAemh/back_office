import { z } from "zod"

export const CallScheduleCreateSchema = z.object({
  call_id: z.number(),
  next_action_at: z.coerce.date(),
});

export const CallScheduleUpdateSchema = z.object({
  call_id: z.number(),
  next_action_at: z.coerce.date().optional(),
  next_action_status: z.enum(['complete', 'not_complete']).optional(),
});

export type CallScheduleCreateSchema = z.infer<typeof CallScheduleCreateSchema>

export type CallScheduleUpdateSchema = z.infer<typeof CallScheduleUpdateSchema>;

export const ArrayOfCallScheduleUpdateSchema = z.array(CallScheduleUpdateSchema).nonempty("Data can not empty");
