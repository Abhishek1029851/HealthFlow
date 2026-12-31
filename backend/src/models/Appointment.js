import { randomBytes } from "node:crypto";
import mongoose, { Schema } from "mongoose";

const RESERVED_STATUSES = new Set(["pending", "confirmed"]);

function removeSensitiveFields(_document, result) {
  delete result.reason;
  delete result.reservationKey;
  delete result.__v;
  return result;
}

const appointmentSchema = new Schema(
  {
    appointmentCode: {
      type: String,
      required: true,
      immutable: true,
      default: () => `HF-${randomBytes(8).toString("hex").toUpperCase()}`,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    startAt: {
      type: Date,
      required: true,
      index: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    timeZone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    consultationFeeCents: {
      type: Number,
      min: 0,
      validate: Number.isInteger,
      required: true,
    },
    currency: {
      type: String,
      uppercase: true,
      default: "USD",
      match: /^[A-Z]{3}$/,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
      select: false,
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected", "cancelled", "completed", "no_show"],
      default: "pending",
      required: true,
    },
    reservationKey: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: removeSensitiveFields },
    toObject: { transform: removeSensitiveFields },
  },
);

appointmentSchema.pre("validate", function validateReservation() {
  if (this.startAt && this.endAt && this.endAt <= this.startAt) {
    this.invalidate("endAt", "The appointment end time must follow its start time.");
  }

  if (RESERVED_STATUSES.has(this.status) && this.doctorId && this.startAt) {
    this.reservationKey = `${this.doctorId.toString()}:${this.startAt.toISOString()}`;
  } else {
    this.reservationKey = undefined;
  }
});

appointmentSchema.index({ appointmentCode: 1 }, { unique: true });
appointmentSchema.index(
  { reservationKey: 1 },
  { unique: true, sparse: true },
);
appointmentSchema.index({ patientId: 1, startAt: -1 });
appointmentSchema.index({ doctorId: 1, startAt: 1, status: 1 });

const Appointment =
  mongoose.models.Appointment ||
  mongoose.model("Appointment", appointmentSchema);

export default Appointment;
