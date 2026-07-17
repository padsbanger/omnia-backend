# omnia-backend

Backend API for syncing Omnia users and routes.

## Stack

- Node.js + TypeScript
- Fastify REST API
- PostgreSQL
- Prisma ORM
- Authentik OpenID Connect authentication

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

## Self-hosted deployment

The production Compose stack runs PostgreSQL, applies Prisma migrations once,
then starts the API. PostgreSQL is not exposed outside Docker; the API binds to
`127.0.0.1` only, so put a TLS reverse proxy such as Caddy or Nginx in front of
it.

On the server:

```bash
cp .env.production.example .env.production
# Edit .env.production with a strong database password and your frontend URL.
docker compose --env-file .env.production -f compose.production.yml up --build -d
docker compose --env-file .env.production -f compose.production.yml ps
```

The migration service must finish successfully before the API starts. To follow
logs or stop the stack:

```bash
docker compose --env-file .env.production -f compose.production.yml logs -f
docker compose --env-file .env.production -f compose.production.yml down
```

Do not run `down -v` in production: it removes the PostgreSQL data volume.

### Nginx Proxy Manager

If Nginx Proxy Manager runs in Docker, create a shared network and attach its
container to it once:

```bash
docker network create omnia-proxy
docker network connect omnia-proxy <nginx-proxy-manager-container>
```

Start Omnia with the Nginx Proxy Manager override:

```bash
docker compose --env-file .env.production \
  -f compose.production.yml \
  -f compose.nginx-proxy-manager.yml \
  up --build -d
```

In Nginx Proxy Manager, add a Proxy Host with `omnia.pripyat.cloud`, scheme
`http`, Forward Hostname/IP `api`, and Forward Port `4000`. The proxy and API
now communicate on their private Docker network; do not forward to the VPS
public IP or expose port 4000.

For the SSL certificate, either request a Let's Encrypt certificate in Nginx
Proxy Manager, or upload the Cloudflare Origin Certificate and keep the DNS
record proxied with Cloudflare SSL/TLS mode set to Full (strict).

## Endpoints

Public:

- `GET /health`
- `GET /docs` (when Swagger is enabled)

Authenticated:

- `GET /me`
- `GET /routes`
- `POST /routes`
- `GET /routes/:id`
- `PATCH /routes/:id`
- `DELETE /routes/:id`

Authenticate the client with Authentik using the Authorization Code flow with PKCE,
then send its signed OIDC access token with:

```http
Authorization: Bearer <token>
```

## Authentik setup

Create an OAuth2/OIDC provider and application in Authentik. Use the provider's
per-application issuer URL as `AUTHENTIK_ISSUER` and its Client ID as
`AUTHENTIK_AUDIENCE`. Request the `openid`, `profile`, and `email` scopes, and
configure a signing certificate on the provider so the API can validate tokens
through its JWKS endpoint. The token must contain `sub` and `email` claims.

On a user's first successfully verified Authentik request, the API creates a local user record.
If an existing local user has the same email address, it is linked to that
Authentik subject so its routes are retained.
