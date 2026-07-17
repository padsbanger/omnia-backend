FROM node:22-alpine AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npm run prisma:generate

FROM dependencies AS build

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM build AS migrate

CMD ["npm", "run", "db:deploy"]

FROM dependencies AS production-dependencies

RUN npm prune --omit=dev

FROM node:22-alpine AS runtime

ENV NODE_ENV=production

RUN apk add --no-cache openssl \
  && addgroup -S omnia \
  && adduser -S -G omnia omnia

WORKDIR /app

COPY --from=production-dependencies --chown=omnia:omnia /app/node_modules ./node_modules
COPY --from=build --chown=omnia:omnia /app/dist ./dist

USER omnia

EXPOSE 4000

CMD ["node", "dist/server.js"]
