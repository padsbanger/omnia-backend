import "dotenv/config";
import { z } from "zod";

const booleanFromEnv = z
  .string()
  .optional()
  .transform((value) => {
    if (!value) return true;
    return value.toLowerCase() !== "false";
  });

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTHENTIK_ISSUER: z
    .string()
    .url()
    .transform((value) => (value.endsWith("/") ? value : `${value}/`)),
  AUTHENTIK_AUDIENCE: z.string().min(1),
  AUTHENTIK_JWKS_URL: z.string().url().optional(),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default("0.0.0.0"),
  CORS_ORIGIN: z.string().default("*"),
  ENABLE_SWAGGER: booleanFromEnv
});

export const config = envSchema.parse(process.env);
