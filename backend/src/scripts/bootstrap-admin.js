import bcrypt from "bcrypt";
import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import User from "../models/User.js";
import { passwordSchema } from "../validators/auth.schemas.js";

const adminEnvironmentSchema = z.object({
  ADMIN_EMAIL: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  ADMIN_FIRST_NAME: z.string().trim().min(1).max(80),
  ADMIN_LAST_NAME: z.string().trim().min(1).max(80),
  ADMIN_PASSWORD: passwordSchema,
});

async function bootstrapAdmin() {
  const parsed = adminEnvironmentSchema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Missing or invalid administrator bootstrap fields: ${fields}`);
  }

  await connectDatabase();
  try {
    const existingAdmin = await User.exists({ role: "admin" });
    if (existingAdmin) {
      throw new Error("An administrator already exists; create additional admins through the admin workflow.");
    }

    const { ADMIN_EMAIL, ADMIN_FIRST_NAME, ADMIN_LAST_NAME, ADMIN_PASSWORD } = parsed.data;
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await User.create({
      firstName: ADMIN_FIRST_NAME,
      lastName: ADMIN_LAST_NAME,
      email: ADMIN_EMAIL,
      passwordHash,
      role: "admin",
    });

    console.info("Initial HealthFlow administrator created.");
  } finally {
    await disconnectDatabase();
  }
}

bootstrapAdmin().catch((error) => {
  console.error("Administrator bootstrap failed:", error.message);
  process.exitCode = 1;
});
