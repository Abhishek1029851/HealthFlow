import { z } from "zod";

export const searchDoctorsSchema = z
  .object({
    q: z.string().trim().max(80).optional(),
    specialization: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
    location: z.string().trim().max(100).optional(),
    minFeeCents: z.coerce.number().int().min(0).max(10000000).optional(),
    maxFeeCents: z.coerce.number().int().min(0).max(10000000).optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(30).default(12),
  })
  .strict()
  .superRefine((query, context) => {
    if (
      query.minFeeCents !== undefined &&
      query.maxFeeCents !== undefined &&
      query.minFeeCents > query.maxFeeCents
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["minFeeCents"],
        message: "Minimum fee cannot exceed maximum fee.",
      });
    }
  });
