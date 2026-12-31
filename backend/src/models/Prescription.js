import mongoose, { Schema } from "mongoose";

function removePrescriptionDetails(_document, result) {
  delete result.items;
  delete result.notes;
  delete result.__v;
  return result;
}

const prescriptionItemSchema = new Schema(
  {
    medication: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    dosage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    route: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    frequency: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    duration: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  { _id: false },
);

const prescriptionSchema = new Schema(
  {
    consultationId: {
      type: Schema.Types.ObjectId,
      ref: "Consultation",
      required: true,
      index: true,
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
    items: {
      type: [prescriptionItemSchema],
      select: false,
      validate: {
        validator: (value) => value.length > 0,
        message: "A prescription must contain at least one medication.",
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
      select: false,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: removePrescriptionDetails },
    toObject: { transform: removePrescriptionDetails },
  },
);

prescriptionSchema.index({ consultationId: 1, createdAt: -1 });

const Prescription =
  mongoose.models.Prescription ||
  mongoose.model("Prescription", prescriptionSchema);

export default Prescription;
