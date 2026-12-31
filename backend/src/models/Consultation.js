import mongoose, { Schema } from "mongoose";

function removeClinicalNotes(_document, result) {
  delete result.clinicalNotes;
  delete result.__v;
  return result;
}

const consultationSchema = new Schema(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled"],
      default: "scheduled",
      required: true,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    clinicalNotes: {
      type: String,
      maxlength: 10000,
      default: "",
      select: false,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
    toJSON: { transform: removeClinicalNotes },
    toObject: { transform: removeClinicalNotes },
  },
);

consultationSchema.index({ patientId: 1, createdAt: -1 });
consultationSchema.index({ doctorId: 1, createdAt: -1 });
consultationSchema.index({ appointmentId: 1 }, { unique: true });

const Consultation =
  mongoose.models.Consultation ||
  mongoose.model("Consultation", consultationSchema);

export default Consultation;
