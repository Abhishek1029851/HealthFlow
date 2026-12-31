import assert from "node:assert/strict";
import test from "node:test";
import {
  adminPatientQuerySchema,
  reviewDoctorSchema,
} from "./admin.schemas.js";

test("doctor rejection requires a non-empty review reason", () => {
  assert.equal(
    reviewDoctorSchema.safeParse({ decision: "reject" }).success,
    false,
  );
  assert.deepEqual(
    reviewDoctorSchema.parse({
      decision: "reject",
      rejectionReason: "Required licensing information was not provided.",
    }),
    {
      decision: "reject",
      rejectionReason: "Required licensing information was not provided.",
    },
  );
});

test("admin patient list query validates filters and pagination", () => {
  assert.deepEqual(
    adminPatientQuerySchema.parse({
      accountStatus: "suspended",
      q: " patient@example.test ",
      page: "2",
      limit: "20",
    }),
    {
      accountStatus: "suspended",
      q: "patient@example.test",
      page: 2,
      limit: 20,
    },
  );
  assert.equal(
    adminPatientQuerySchema.safeParse({ accountStatus: "deleted" }).success,
    false,
  );
});
