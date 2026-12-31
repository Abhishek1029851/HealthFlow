import { connectDatabase, disconnectDatabase } from "../config/database.js";
import Specialization from "../models/Specialization.js";

const specializations = [
  ["Cardiology", "cardiology"],
  ["Dermatology", "dermatology"],
  ["Family Medicine", "family-medicine"],
  ["Neurology", "neurology"],
  ["Orthopedics", "orthopedics"],
  ["Pediatrics", "pediatrics"],
  ["Psychiatry", "psychiatry"],
];

async function seedSpecializations() {
  await connectDatabase();
  try {
    for (const [name, slug] of specializations) {
      await Specialization.updateOne(
        { slug },
        { $setOnInsert: { name, slug, isActive: true } },
        { upsert: true },
      );
    }
    console.info(`Ensured ${specializations.length} starter specializations exist.`);
  } finally {
    await disconnectDatabase();
  }
}

seedSpecializations().catch((error) => {
  console.error("Specialization seeding failed:", error.message);
  process.exitCode = 1;
});
