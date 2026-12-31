import mongoose, { Schema } from "mongoose";

const doctorSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    specializations: {
      type: [{ type: Schema.Types.ObjectId, ref: "Specialization" }],
      validate: {
        validator: (value) => value.length > 0,
        message: "At least one specialization is required.",
      },
    },
    qualifications: {
      type: [{ type: String, trim: true, maxlength: 160 }],
      default: [],
    },
    yearsExperience: {
      type: Number,
      min: 0,
      max: 80,
      validate: Number.isInteger,
      default: 0,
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
    bio: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },
    location: {
      city: { type: String, trim: true, maxlength: 100, default: "" },
      region: { type: String, trim: true, maxlength: 100, default: "" },
      country: { type: String, trim: true, maxlength: 100, default: "" },
    },
    timeZone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    registrationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true },
);

doctorSchema.index({ userId: 1 }, { unique: true });
doctorSchema.index({ registrationStatus: 1, createdAt: -1 });
doctorSchema.index({ specializations: 1, registrationStatus: 1 });

const Doctor = mongoose.models.Doctor || mongoose.model("Doctor", doctorSchema);

export default Doctor;
