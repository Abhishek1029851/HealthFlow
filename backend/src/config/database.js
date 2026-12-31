import mongoose from "mongoose";
import "../models/index.js";
import { env } from "./env.js";

export async function connectDatabase() {
  const connection = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  await mongoose.model("Appointment").init();
  await mongoose.model("Consultation").init();
  await mongoose.model("Specialization").init();
  console.info(`Connected to MongoDB database "${connection.connection.name}".`);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
