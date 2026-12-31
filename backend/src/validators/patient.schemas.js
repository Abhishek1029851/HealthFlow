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

export const updatePatientProfileSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    phoneNumber: z
      .union([
        z.literal(""),
        z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a phone number in E.164 format."),
      ])
      .optional(),
    timeZone: timeZoneSchema.optional(),
  })
  .strict()
  .refine((profile) => Object.keys(profile).length > 0, {
    message: "Provide at least one profile field to update.",
  });
