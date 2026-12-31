import { z } from "zod";

const paginationFields = {
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
};

const searchField = z.string().trim().max(80).optional();

export const adminDoctorQuerySchema = z
  .object({
    ...paginationFields,
    registrationStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  })
  .strict();

export const adminPatientQuerySchema = z
  .object({
    ...paginationFields,
    accountStatus: z.enum(["active", "suspended"]).optional(),
    q: searchField,
  })
  .strict();

export const adminAppointmentQuerySchema = z
  .object({
    ...paginationFields,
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
    q: searchField,
  })
  .strict();

export const reviewDoctorSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    rejectionReason: z.string().trim().max(500).default(""),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.decision === "reject" && !input.rejectionReason) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message: "Add a reason when rejecting a doctor profile.",
      });
    }
  });

export const accountStatusSchema = z
  .object({
    accountStatus: z.enum(["active", "suspended"]),
  })
  .strict();

const specializationFields = {
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(500).default(""),
};

export const createSpecializationSchema = z
  .object(specializationFields)
  .strict();

export const updateSpecializationSchema = z
  .object({
    ...specializationFields,
    isActive: z.boolean(),
  })
  .strict();
