import { z } from "zod";

export const clinicalNotesSchema = z
  .object({
    clinicalNotes: z.string().trim().max(10000),
  })
  .strict();

const prescriptionItemSchema = z
  .object({
    medication: z.string().trim().min(1).max(200),
    dosage: z.string().trim().min(1).max(120),
    route: z.string().trim().max(80).default(""),
    frequency: z.string().trim().min(1).max(200),
    duration: z.string().trim().max(120).default(""),
    instructions: z.string().trim().max(1000).default(""),
  })
  .strict();

export const createPrescriptionSchema = z
  .object({
    items: z.array(prescriptionItemSchema).min(1).max(20),
    notes: z.string().trim().max(2000).default(""),
  })
  .strict();
