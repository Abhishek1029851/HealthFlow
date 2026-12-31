import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  FRONTEND_ORIGIN: z
    .string()
    .url()
    .transform((origin) => new URL(origin).origin)
    .default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1, "MongoDB connection string is required."),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT access secret must be at least 32 characters."),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT refresh secret must be at least 32 characters."),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
}).superRefine((value, context) => {
  if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["JWT_REFRESH_SECRET"],
      message: "JWT access and refresh secrets must be different.",
    });
  }
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  const issues = parsedEnvironment.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid server configuration: ${issues}`);
}

export const env = parsedEnvironment.data;
