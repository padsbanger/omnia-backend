import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import Fastify from "fastify";
import { config } from "./config.js";
import { authPlugin } from "./plugins/auth.js";
import { docsPlugin } from "./plugins/docs.js";
import { authRoutes } from "./routes/auth.js";
import { routeRoutes } from "./routes/routes.js";

export async function buildApp() {
  const app = Fastify({
    logger: true
  });

  await app.register(sensible);
  await app.register(cors, {
    origin: config.CORS_ORIGIN === "*" ? true : config.CORS_ORIGIN
  });
  await app.register(docsPlugin);
  await app.register(authPlugin);

  app.get(
    "/health",
    {
      schema: {
        tags: ["System"],
        summary: "Health check",
        response: {
          200: {
            type: "object",
            properties: {
              status: { type: "string" }
            },
            required: ["status"]
          }
        }
      }
    },
    async () => ({
      status: "ok"
    })
  );

  await app.register(authRoutes);
  await app.register(routeRoutes);

  return app;
}
