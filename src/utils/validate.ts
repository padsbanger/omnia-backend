import type { FastifyReply } from "fastify";
import type { ZodSchema } from "zod";

export function parseBody<T>(
  schema: ZodSchema<T>,
  body: unknown,
  reply: FastifyReply
): T | undefined {
  const result = schema.safeParse(body);

  if (!result.success) {
    reply.badRequest(result.error.issues[0]?.message ?? "Invalid request body");
    return undefined;
  }

  return result.data;
}
