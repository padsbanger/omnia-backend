import type { FastifyInstance } from "fastify";
import {
  errorSchema,
  userSchema
} from "../docs/schemas.js";
import { prisma } from "../db.js";

export async function authRoutes(app: FastifyInstance) {
  app.get(
    "/me",
    {
      preHandler: app.authenticate,
      schema: {
        tags: ["Auth"],
        summary: "Get the current user",
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            type: "object",
            properties: {
              user: userSchema
            },
            required: ["user"]
          },
          401: errorSchema
        }
      }
    },
    async (request) => {
      const user = await prisma.user.findUniqueOrThrow({
        where: { id: request.auth!.userId },
        select: {
          id: true,
          email: true,
          createdAt: true,
          updatedAt: true
        }
      });

      return { user };
    }
  );
}
