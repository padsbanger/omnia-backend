import type { FastifyInstance } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  createRouteBodySchema,
  errorSchema,
  routeSchema,
  updateRouteBodySchema
} from "../docs/schemas.js";
import { prisma } from "../db.js";
import { parseBody } from "../utils/validate.js";

const createRouteSchema = z.object({
  name: z.string().min(1).max(100),
  url: z.string().url(),
  icon: z.string().max(500).optional(),
  order: z.number().int().min(0).optional(),
  metadata: z.record(z.unknown()).optional()
});

const updateRouteSchema = createRouteSchema.partial();

const paramsSchema = z.object({
  id: z.string().uuid()
});

function toPrismaJson(value: Record<string, unknown> | undefined) {
  return value as Prisma.InputJsonValue | undefined;
}

export async function routeRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get(
    "/routes",
    {
      schema: {
        tags: ["Routes"],
        summary: "List routes for the current user",
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            type: "object",
            properties: {
              routes: {
                type: "array",
                items: routeSchema
              }
            },
            required: ["routes"]
          },
          401: errorSchema
        }
      }
    },
    async (request) => {
    const routes = await prisma.route.findMany({
      where: { userId: request.auth!.userId },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }]
    });

    return { routes };
    }
  );

  app.post(
    "/routes",
    {
      schema: {
        tags: ["Routes"],
        summary: "Create a route",
        security: [{ bearerAuth: [] }],
        body: createRouteBodySchema,
        response: {
          201: {
            type: "object",
            properties: {
              route: routeSchema
            },
            required: ["route"]
          },
          400: errorSchema,
          401: errorSchema
        }
      }
    },
    async (request, reply) => {
    const body = parseBody(createRouteSchema, request.body, reply);
    if (!body) return;

    const route = await prisma.route.create({
      data: {
        userId: request.auth!.userId,
        name: body.name,
        url: body.url,
        icon: body.icon,
        order: body.order,
        metadata: toPrismaJson(body.metadata)
      }
    });

    return reply.code(201).send({ route });
    }
  );

  app.get(
    "/routes/:id",
    {
      schema: {
        tags: ["Routes"],
        summary: "Get a single route",
        security: [{ bearerAuth: [] }],
        params: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" }
          },
          required: ["id"]
        },
        response: {
          200: {
            type: "object",
            properties: {
              route: routeSchema
            },
            required: ["route"]
          },
          400: errorSchema,
          401: errorSchema,
          404: errorSchema
        }
      }
    },
    async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.badRequest("Invalid route id");
    }

    const route = await prisma.route.findFirst({
      where: {
        id: params.data.id,
        userId: request.auth!.userId
      }
    });

    if (!route) {
      return reply.notFound("Route not found");
    }

    return { route };
    }
  );

  app.patch(
    "/routes/:id",
    {
      schema: {
        tags: ["Routes"],
        summary: "Update a route",
        security: [{ bearerAuth: [] }],
        params: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" }
          },
          required: ["id"]
        },
        body: updateRouteBodySchema,
        response: {
          200: {
            type: "object",
            properties: {
              route: routeSchema
            },
            required: ["route"]
          },
          400: errorSchema,
          401: errorSchema,
          404: errorSchema
        }
      }
    },
    async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.badRequest("Invalid route id");
    }

    const body = parseBody(updateRouteSchema, request.body, reply);
    if (!body) return;

    const existingRoute = await prisma.route.findFirst({
      where: {
        id: params.data.id,
        userId: request.auth!.userId
      }
    });

    if (!existingRoute) {
      return reply.notFound("Route not found");
    }

    const data: Prisma.RouteUpdateInput = {
      name: body.name,
      url: body.url,
      icon: body.icon,
      order: body.order,
      metadata: toPrismaJson(body.metadata)
    };

    const route = await prisma.route.update({
      where: { id: existingRoute.id },
      data
    });

    return { route };
    }
  );

  app.delete(
    "/routes/:id",
    {
      schema: {
        tags: ["Routes"],
        summary: "Delete a route",
        security: [{ bearerAuth: [] }],
        params: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" }
          },
          required: ["id"]
        },
        response: {
          204: { type: "null" },
          400: errorSchema,
          401: errorSchema,
          404: errorSchema
        }
      }
    },
    async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.badRequest("Invalid route id");
    }

    const existingRoute = await prisma.route.findFirst({
      where: {
        id: params.data.id,
        userId: request.auth!.userId
      }
    });

    if (!existingRoute) {
      return reply.notFound("Route not found");
    }

    await prisma.route.delete({
      where: { id: existingRoute.id }
    });

    return reply.code(204).send();
    }
  );
}
