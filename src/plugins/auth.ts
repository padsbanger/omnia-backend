import fp from "fastify-plugin";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { FastifyReply, FastifyRequest } from "fastify";
import { config } from "../config.js";
import { prisma } from "../db.js";

const jwks = createRemoteJWKSet(
  new URL(config.AUTHENTIK_JWKS_URL ?? "jwks/", config.AUTHENTIK_ISSUER)
);

function bearerToken(request: FastifyRequest) {
  const authorization = request.headers.authorization;
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1];
}

async function getUser(subject: string, email: string) {
  const existingBySubject = await prisma.user.findUnique({
    where: { authentikId: subject }
  });

  if (existingBySubject) {
    if (existingBySubject.email === email) return existingBySubject;

    return prisma.user.update({
      where: { id: existingBySubject.id },
      data: { email }
    });
  }

  // This links pre-Authentik local accounts on their first verified login,
  // preserving their existing route records.
  const existingByEmail = await prisma.user.findUnique({ where: { email } });
  if (existingByEmail) {
    if (
      existingByEmail.authentikId &&
      existingByEmail.authentikId !== subject
    ) {
      throw new Error("Email is already linked to another Authentik subject");
    }

    return prisma.user.update({
      where: { id: existingByEmail.id },
      data: { authentikId: subject }
    });
  }

  return prisma.user.create({
    data: { authentikId: subject, email }
  });
}

export const authPlugin = fp(async (app) => {
  app.decorateRequest("auth", null);

  app.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const token = bearerToken(request);
        if (!token) throw new Error("Missing bearer token");

        const { payload } = await jwtVerify(token, jwks, {
          issuer: config.AUTHENTIK_ISSUER,
          audience: config.AUTHENTIK_AUDIENCE
        });

        if (!payload.sub || typeof payload.email !== "string") {
          throw new Error("Token is missing the required sub or email claim");
        }

        const user = await getUser(payload.sub, payload.email.toLowerCase());
        request.auth = { userId: user.id, subject: payload.sub, email: user.email };
      } catch (error) {
        app.log.warn(
          { err: error },
          "Authentik token verification failed"
        );
        return reply.unauthorized("Authentication required");
      }
    }
  );
});

declare module "fastify" {
  interface FastifyRequest {
    auth: {
      userId: string;
      subject: string;
      email: string;
    } | null;
  }

  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}
