export const CONSULTATION_EARLY_ACCESS_MS = 15 * 60 * 1000;
export const CONSULTATION_LATE_START_GRACE_MS = 24 * 60 * 60 * 1000;

export function isConsultationStartAllowed(startAt, endAt, now = new Date()) {
  const startTime = new Date(startAt).getTime();
  const endTime = new Date(endAt).getTime();
  const currentTime = new Date(now).getTime();

  if (![startTime, endTime, currentTime].every(Number.isFinite)) return false;
  return (
    currentTime >= startTime - CONSULTATION_EARLY_ACCESS_MS &&
    currentTime <= endTime + CONSULTATION_LATE_START_GRACE_MS
  );
}
