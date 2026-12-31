import assert from "node:assert/strict";
import test from "node:test";
import { weeklyAvailabilitySchema } from "./doctor.schemas.js";

test("weekly availability accepts adjacent slots", () => {
  const result = weeklyAvailabilitySchema.safeParse({
    weekday: 1,
    slots: [
      { startTime: "09:00", endTime: "10:00", slotDurationMinutes: 30 },
      { startTime: "10:00", endTime: "11:00", slotDurationMinutes: 30 },
    ],
  });
  assert.equal(result.success, true);
});

test("weekly availability rejects overlapping or backwards slots", () => {
  assert.equal(
    weeklyAvailabilitySchema.safeParse({
      weekday: 1,
      slots: [
        { startTime: "09:00", endTime: "10:00", slotDurationMinutes: 30 },
        { startTime: "09:30", endTime: "10:30", slotDurationMinutes: 30 },
      ],
    }).success,
    false,
  );
  assert.equal(
    weeklyAvailabilitySchema.safeParse({
      weekday: 1,
      slots: [{ startTime: "10:00", endTime: "09:00", slotDurationMinutes: 30 }],
    }).success,
    false,
  );
});
