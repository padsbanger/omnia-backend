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
