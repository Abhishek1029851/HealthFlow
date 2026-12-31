import assert from "node:assert/strict";
import test from "node:test";
import {
  clinicalNotesSchema,
  createPrescriptionSchema,
} from "./consultation.schemas.js";

test("consultation notes are bounded and trimmed", () => {
  assert.deepEqual(
    clinicalNotesSchema.parse({ clinicalNotes: "  Reviewed symptoms.  " }),
    { clinicalNotes: "Reviewed symptoms." },
  );
  assert.equal(
    clinicalNotesSchema.safeParse({ clinicalNotes: "x".repeat(10001) }).success,
    false,
  );
});

test("prescriptions require at least one complete medication item", () => {
  const item = {
    medication: "Medication",
    dosage: "Dose",
    frequency: "Once daily",
  };
  const parsed = createPrescriptionSchema.safeParse({ items: [item] });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.items[0].route, "");
  assert.equal(parsed.data.notes, "");
  assert.equal(
    createPrescriptionSchema.safeParse({ items: [{ ...item, dosage: "" }] }).success,
    false,
  );
  assert.equal(createPrescriptionSchema.safeParse({ items: [] }).success, false);
});
