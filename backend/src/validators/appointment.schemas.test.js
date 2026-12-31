import assert from "node:assert/strict";
import test from "node:test";
import { createAppointmentSchema } from "./appointment.schemas.js";

const doctorId = "0123456789abcdef01234567";

test("booking input validates real calendar dates and normalizes the optional reason", () => {
  const parsed = createAppointmentSchema.safeParse({
    doctorId,
    date: "2028-02-29",
    startTime: "09:30",
    reason: "  Follow-up visit  ",
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.reason, "Follow-up visit");
});

test("booking input rejects impossible dates, invalid times, and extra fields", () => {
  assert.equal(
    createAppointmentSchema.safeParse({
      doctorId,
      date: "2027-02-29",
      startTime: "09:30",
    }).success,
    false,
  );
  assert.equal(
    createAppointmentSchema.safeParse({
      doctorId,
      date: "2028-02-29",
      startTime: "24:00",
    }).success,
    false,
  );
  assert.equal(
    createAppointmentSchema.safeParse({
      doctorId,
      date: "2028-02-29",
      startTime: "09:30",
      patientId: "0123456789abcdef01234567",
    }).success,
    false,
  );
});
