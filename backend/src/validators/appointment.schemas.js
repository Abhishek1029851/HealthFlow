import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((date) => {
    const timestamp = Date.parse(`${date}T00:00:00.000Z`);
    return (
      Number.isFinite(timestamp) &&
      new Date(timestamp).toISOString().slice(0, 10) === date
    );
  }, "Enter a valid calendar date.");
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const bookingAvailabilityQuerySchema = z
  .object({
    doctorId: z.string().regex(/^[a-f\d]{24}$/i),
    date: dateSchema,
  })
  .strict();

export const createAppointmentSchema = z
  .object({
    doctorId: z.string().regex(/^[a-f\d]{24}$/i),
    date: dateSchema,
    startTime: timeSchema,
    reason: z.string().trim().max(1000).default(""),
  })
  .strict();

export const rescheduleAppointmentSchema = z
  .object({
    date: dateSchema,
    startTime: timeSchema,
  })
  .strict();

export const patientAppointmentQuerySchema = z
  .object({
    status: z
      .enum([
        "pending",
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
        "no_show",
      ])
      .optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();
