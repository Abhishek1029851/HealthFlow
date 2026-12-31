import mongoose, { Schema } from "mongoose";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const availabilitySlotSchema = new Schema(
  {
    startTime: {
      type: String,
      required: true,
      match: TIME_PATTERN,
    },
    endTime: {
      type: String,
      required: true,
      match: TIME_PATTERN,
    },
    slotDurationMinutes: {
      type: Number,
      min: 5,
      max: 180,
      validate: Number.isInteger,
      default: 30,
      required: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { _id: false },
);

const availabilitySchema = new Schema(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    kind: {
      type: String,
      enum: ["weekly", "date"],
      default: "weekly",
      required: true,
    },
    weekday: {
      type: Number,
      min: 0,
      max: 6,
    },
    localDate: {
      type: String,
      match: DATE_PATTERN,
    },
    slots: {
      type: [availabilitySlotSchema],
      default: [],
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

availabilitySchema.pre("validate", function validateSchedule() {
  if (this.kind === "weekly" && this.weekday === undefined) {
    this.invalidate("weekday", "A weekday is required for a weekly schedule.");
  }

  if (this.kind === "date" && !this.localDate) {
    this.invalidate("localDate", "A local date is required for a date exception.");
  }

  if (this.localDate && DATE_PATTERN.test(this.localDate)) {
    const parsedDate = new Date(`${this.localDate}T00:00:00.000Z`);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== this.localDate
    ) {
      this.invalidate("localDate", "The local date must be a valid calendar date.");
    }
  }

  const sortedSlots = this.slots
    .filter(
      (slot) =>
        TIME_PATTERN.test(slot.startTime || "") &&
        TIME_PATTERN.test(slot.endTime || ""),
    )
    .sort((left, right) => left.startTime.localeCompare(right.startTime));
  for (let index = 0; index < sortedSlots.length; index += 1) {
    const slot = sortedSlots[index];
    if (slot.startTime >= slot.endTime) {
      this.invalidate("slots", "Each slot must end after it starts.");
      return;
    }

    if (index > 0 && sortedSlots[index - 1].endTime > slot.startTime) {
      this.invalidate("slots", "Availability slots for a day cannot overlap.");
      return;
    }
  }
});

availabilitySchema.index(
  { doctorId: 1, weekday: 1 },
  { unique: true, partialFilterExpression: { kind: "weekly" } },
);
availabilitySchema.index(
  { doctorId: 1, localDate: 1 },
  { unique: true, partialFilterExpression: { kind: "date" } },
);

const Availability =
  mongoose.models.Availability ||
  mongoose.model("Availability", availabilitySchema);

export default Availability;
