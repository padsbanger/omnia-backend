import argon2 from "argon2";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  authResponseSchema,
  credentialsBodySchema,
  errorSchema,
  userSchema
} from "../docs/schemas.js";
import { prisma } from "../db.js";
import { parseBody } from "../utils/validate.js";

const credentialsSchema = z.object({
  email: z.string().email().transform((email) => email.toLowerCase()),
  password: z.string().min(8)
});

export async function authRoutes(app: FastifyInstance) {
  app.post(
    "/auth/register",
    {
      schema: {
        tags: ["Auth"],
        summary: "Register a user",
        body: credentialsBodySchema,
        response: {
          201: authResponseSchema,
          400: errorSchema,
          409: errorSchema
        }
      }
    },
    async (request, reply) => {
    const body = parseBody(credentialsSchema, request.body, reply);
    if (!body) return;

    const existingUser = await prisma.user.findUnique({
      where: { email: body.email }
    });

    if (existingUser) {
      return reply.conflict("Email is already registered");
    }

    const passwordHash = await argon2.hash(body.password);
    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash
      },
      select: {
        id: true,
        email: true,
        createdAt: true
      }
    });

    const token = app.jwt.sign({ sub: user.id, email: user.email });

    return reply.code(201).send({ user, token });
    }
  );

  app.post(
    "/auth/login",
    {
      schema: {
        tags: ["Auth"],
        summary: "Log in a user",
        body: credentialsBodySchema,
        response: {
          200: authResponseSchema,
          400: errorSchema,
          401: errorSchema
        }
      }
    },
    async (request, reply) => {
    const body = parseBody(credentialsSchema, request.body, reply);
    if (!body) return;

    const user = await prisma.user.findUnique({
      where: { email: body.email }
    });

    if (!user || !(await argon2.verify(user.passwordHash, body.password))) {
      return reply.unauthorized("Invalid email or password");
    }

    const token = app.jwt.sign({ sub: user.id, email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt
      },
      token
    };
    }
  );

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
        where: { id: request.user.sub },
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
