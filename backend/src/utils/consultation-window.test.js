import assert from "node:assert/strict";
import test from "node:test";
import {
  CONSULTATION_EARLY_ACCESS_MS,
  CONSULTATION_LATE_START_GRACE_MS,
  isConsultationStartAllowed,
} from "./consultation-window.js";

const startAt = new Date("2030-01-01T10:00:00.000Z");
const endAt = new Date("2030-01-01T10:30:00.000Z");

test("consultation start window includes the early and late boundaries", () => {
  assert.equal(
    isConsultationStartAllowed(
      startAt,
      endAt,
      new Date(startAt.getTime() - CONSULTATION_EARLY_ACCESS_MS),
    ),
    true,
  );
  assert.equal(
    isConsultationStartAllowed(
      startAt,
      endAt,
      new Date(endAt.getTime() + CONSULTATION_LATE_START_GRACE_MS),
    ),
    true,
  );
});

test("consultation start window rejects times outside its bounds and invalid dates", () => {
  assert.equal(
    isConsultationStartAllowed(
      startAt,
      endAt,
      new Date(startAt.getTime() - CONSULTATION_EARLY_ACCESS_MS - 1),
    ),
    false,
  );
  assert.equal(
    isConsultationStartAllowed(
      startAt,
      endAt,
      new Date(endAt.getTime() + CONSULTATION_LATE_START_GRACE_MS + 1),
    ),
    false,
  );
  assert.equal(isConsultationStartAllowed("not-a-date", endAt, startAt), false);
});
