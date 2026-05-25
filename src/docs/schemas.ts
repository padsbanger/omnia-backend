export const errorSchema = {
  type: "object",
  properties: {
    statusCode: { type: "number" },
    error: { type: "string" },
    message: { type: "string" }
  },
  required: ["statusCode", "error", "message"]
} as const;

export const userSchema = {
  type: "object",
  properties: {
    id: { type: "string", format: "uuid" },
    email: { type: "string", format: "email" },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" }
  },
  required: ["id", "email", "createdAt"]
} as const;

export const routeSchema = {
  type: "object",
  properties: {
    id: { type: "string", format: "uuid" },
    userId: { type: "string", format: "uuid" },
    name: { type: "string" },
    url: { type: "string", format: "uri" },
    icon: { type: "string", nullable: true },
    order: { type: "integer" },
    metadata: {
      type: "object",
      nullable: true,
      additionalProperties: true
    },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" }
  },
  required: ["id", "userId", "name", "url", "order", "createdAt", "updatedAt"]
} as const;

export const credentialsBodySchema = {
  type: "object",
  properties: {
    email: { type: "string", format: "email" },
    password: { type: "string", minLength: 8 }
  },
  required: ["email", "password"]
} as const;

export const authResponseSchema = {
  type: "object",
  properties: {
    user: userSchema,
    token: { type: "string" }
  },
  required: ["user", "token"]
} as const;

export const createRouteBodySchema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: 100 },
    url: { type: "string", format: "uri" },
    icon: { type: "string", maxLength: 500 },
    order: { type: "integer", minimum: 0 },
    metadata: {
      type: "object",
      additionalProperties: true
    }
  },
  required: ["name", "url"]
} as const;

export const updateRouteBodySchema = {
  type: "object",
  properties: createRouteBodySchema.properties
} as const;
