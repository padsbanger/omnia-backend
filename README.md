# omnia-backend

Backend API for syncing Omnia users and routes.

## Stack

- Node.js + TypeScript
- Fastify REST API
- PostgreSQL
- Prisma ORM
- JWT authentication
- Argon2 password hashing

## Setup

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Start PostgreSQL:

```bash
docker compose up -d
```

Run the first database migration:

```bash
npm run prisma:migrate -- --name init
```

Start the API:

```bash
npm run dev
```

The API runs on `http://localhost:4000` by default.

Swagger UI is available at `http://localhost:4000/docs`.

## Railway Deploy

Create a Railway project with two services:

- PostgreSQL database
- Backend service connected to this GitHub repo

Set these variables on the backend service:

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=replace-with-a-long-random-production-secret
HOST=0.0.0.0
CORS_ORIGIN=*
ENABLE_SWAGGER=true
```

Railway provides `PORT` automatically, so you do not need to set it manually.

This repo includes `railway.toml`. Railway will build with:

```bash
npm run build
```

Before each deployment goes live, Railway will run:

```bash
npm run db:deploy
```

Then it starts the API with:

```bash
npm run start
```

After deployment, open the generated Railway domain and check:

```text
/health
/docs
```

## Endpoints

Public:

- `GET /health`
- `GET /docs`
- `POST /auth/register`
- `POST /auth/login`

Authenticated:

- `GET /me`
- `GET /routes`
- `POST /routes`
- `GET /routes/:id`
- `PATCH /routes/:id`
- `DELETE /routes/:id`

Send authenticated requests with:

```http
Authorization: Bearer <token>
```
