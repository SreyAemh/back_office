import { z } from "zod"

export const UserDayOffPeriodsSchema = z.object({
  user_id: z.string().min(1, "user_id is required"),
  start_date: z.coerce.date(),
  end_date: z.coerce.date()
});

export const ArrayOfUserDayOffPeriodsSchema = z.array(UserDayOffPeriodsSchema).nonempty("Data can not empty");

export const PeriodIdSchema = z
  .number("Period ID must be a number")
  .int("Period ID must be an integer")
  .positive("Period ID cannot be negative");

export type PeriodId = z.infer<typeof PeriodIdSchema>;

export const ArrayOfPeriodIdSchema = z.array(PeriodIdSchema).nonempty("IDs can not empty");
