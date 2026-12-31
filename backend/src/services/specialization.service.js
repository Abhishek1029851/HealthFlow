import Specialization from "../models/Specialization.js";

export async function listActiveSpecializations() {
  return Specialization.find({ isActive: true })
    .select("name slug")
    .sort({ name: 1 })
    .lean();
}
