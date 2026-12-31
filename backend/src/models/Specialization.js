import mongoose, { Schema } from "mongoose";

const specializationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { timestamps: true },
);

specializationSchema.index({ slug: 1 }, { unique: true });

const Specialization =
  mongoose.models.Specialization ||
  mongoose.model("Specialization", specializationSchema);

export default Specialization;
