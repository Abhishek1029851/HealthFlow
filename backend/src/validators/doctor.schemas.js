import { z } from "zod";

const timeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((timeZone) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone });
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid IANA time zone.");

export const updateDoctorProfileSchema = z
  .object({
    specializationIds: z
      .array(z.string().regex(/^[a-f\d]{24}$/i))
      .min(1)
      .max(5)
      .refine((ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length),
    qualifications: z.array(z.string().trim().min(1).max(160)).max(10),
    yearsExperience: z.number().int().min(0).max(80),
    consultationFeeCents: z.number().int().min(0).max(10000000),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("USD"),
    bio: z.string().trim().max(3000).default(""),
    location: z
      .object({
        city: z.string().trim().max(100).default(""),
        region: z.string().trim().max(100).default(""),
        country: z.string().trim().max(100).default(""),
      })
      .strict(),
    timeZone: timeZoneSchema,
  })
  .strict();

const availabilitySlotSchema = z
  .object({
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    slotDurationMinutes: z.number().int().min(5).max(180),
  })
  .strict()
  .refine((slot) => slot.endTime > slot.startTime, {
    message: "The end time must be later than the start time.",
    path: ["endTime"],
  });

export const weeklyAvailabilitySchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    slots: z.array(availabilitySlotSchema).max(12),
  })
  .strict()
  .superRefine(({ slots }, context) => {
    const sortedSlots = [...slots].sort((left, right) =>
      left.startTime.localeCompare(right.startTime),
    );
    for (let index = 1; index < sortedSlots.length; index += 1) {
      if (sortedSlots[index - 1].endTime > sortedSlots[index].startTime) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["slots"],
          message: "Availability slots for a day cannot overlap.",
        });
        return;
      }
    }
  });
