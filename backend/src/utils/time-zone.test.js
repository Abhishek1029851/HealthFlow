import assert from "node:assert/strict";
import test from "node:test";
import {
  createLocalDateTimeResolver,
  getLocalDateString,
} from "./time-zone.js";

test("converts a provider local time to its UTC instant", () => {
  const resolve = createLocalDateTimeResolver("2027-01-15", "America/New_York");
  assert.equal(
    resolve("09:00").toISOString(),
    "2027-01-15T14:00:00.000Z",
  );
});

test("does not offer local times inside a daylight-saving gap", () => {
  const resolve = createLocalDateTimeResolver("2027-03-14", "America/New_York");
  assert.equal(resolve("02:30"), null);
});

test("does not offer ambiguous local times during the daylight-saving fold", () => {
  const resolve = createLocalDateTimeResolver("2027-11-07", "America/New_York");
  assert.equal(resolve("01:30"), null);
});

test("formats the calendar day in the requested time zone", () => {
  assert.equal(
    getLocalDateString(new Date("2027-01-15T02:00:00.000Z"), "America/Los_Angeles"),
    "2027-01-14",
  );
});
