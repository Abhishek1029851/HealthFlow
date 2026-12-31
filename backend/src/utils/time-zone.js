const formatters = new Map();

function getFormatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        calendar: "gregory",
        numberingSystem: "latn",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    );
  }
  return formatters.get(timeZone);
}

function utcTimestamp(year, month, day, hour, minute) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, 0, 0);
  return date.getTime();
}

function partsAt(timestamp, formatter) {
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date(timestamp))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
  };
}

function sameLocalTime(left, right) {
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day &&
    left.hour === right.hour &&
    left.minute === right.minute
  );
}

export function getLocalDateParts(timestamp, timeZone) {
  const parts = partsAt(timestamp, getFormatter(timeZone));
  return {
    year: String(parts.year).padStart(4, "0"),
    month: String(parts.month).padStart(2, "0"),
    day: String(parts.day).padStart(2, "0"),
  };
}

export function getLocalDateString(timestamp, timeZone) {
  const { year, month, day } = getLocalDateParts(timestamp, timeZone);
  return `${year}-${month}-${day}`;
}

export function createLocalDateTimeResolver(date, timeZone) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!dateMatch) return () => null;
  const dateParts = {
    year: Number(dateMatch[1]),
    month: Number(dateMatch[2]),
    day: Number(dateMatch[3]),
  };
  const wallDate = new Date(
    utcTimestamp(dateParts.year, dateParts.month, dateParts.day, 0, 0),
  );
  if (
    wallDate.getUTCFullYear() !== dateParts.year ||
    wallDate.getUTCMonth() + 1 !== dateParts.month ||
    wallDate.getUTCDate() !== dateParts.day
  ) {
    return () => null;
  }

  let formatter;
  try {
    formatter = getFormatter(timeZone);
  } catch (error) {
    if (error instanceof RangeError) return () => null;
    throw error;
  }

  const offsets = new Set();
  const sampleWindow = 48 * 60 * 60 * 1000;
  const sampleStep = 3 * 60 * 60 * 1000;
  const sampleCenter = utcTimestamp(
    dateParts.year,
    dateParts.month,
    dateParts.day,
    12,
    0,
  );
  for (let delta = -sampleWindow; delta <= sampleWindow; delta += sampleStep) {
    const sample = sampleCenter + delta;
    const local = partsAt(sample, formatter);
    offsets.add(
      utcTimestamp(local.year, local.month, local.day, local.hour, local.minute) -
        sample,
    );
  }

  return (time) => {
    const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!timeMatch) return null;
    const requested = {
      ...dateParts,
      hour: Number(timeMatch[1]),
      minute: Number(timeMatch[2]),
    };
    const wallTime = utcTimestamp(
      requested.year,
      requested.month,
      requested.day,
      requested.hour,
      requested.minute,
    );
    const candidates = new Set();
    for (const offset of offsets) {
      const candidate = wallTime - offset;
      if (sameLocalTime(partsAt(candidate, formatter), requested)) {
        candidates.add(candidate);
      }
    }

    if (candidates.size !== 1) return null;
    return new Date([...candidates][0]);
  };
}
