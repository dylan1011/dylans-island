# Docker

The same site that runs on Vercel also runs as one small container image. Use Docker for local
production-like testing, for a VM or any container host, or as a fallback if you ever leave Vercel.

## Run it

```bash
cp .env.docker.example .env.docker      # optional, runtime secrets only
docker compose up -d --build            # Caddy + 2 app containers
open http://localhost:8080
docker compose ps                       # both "web" containers and "proxy" should be healthy
docker compose logs -f --tail=100       # JSON logs, one line per request
docker compose down
```

No Docker on your laptop? Open the repo in **GitHub Codespaces**. The dev container includes
Docker, so every command above works in the browser.

## What runs

```mermaid
flowchart LR
  B[Browser] -->|:8080 or :443| C[Caddy<br/>TLS, compression,<br/>load balancing]
  C --> W1[web #1<br/>Node server]
  C --> W2[web #2<br/>Node server]
  W1 & W2 -.->|profile ratelimit| R[redis-rest<br/>Upstash API] --> D[(Redis<br/>append-only file)]
```

| Service | Image | Job |
|---|---|---|
| `web` | built from `Dockerfile` (runtime stage) | Serves `dist/`, runs `api/*.js`, health checks. 2 replicas by default. |
| `proxy` | `caddy:2-alpine` | Single entry point. Spreads traffic over every `web` container, compresses, and does automatic HTTPS when you set a domain. |
| `redis` | `redis:7-alpine` | Optional (`--profile ratelimit`). Shared rate-limit counters, saved to disk. |
| `redis-rest` | `hiett/serverless-redis-http` | Optional. Speaks the Upstash REST API on top of Redis, so the app code is identical on Vercel and in Docker. |

## The image

`Dockerfile` has four stages:

1. **deps**: installs build tools from `package-lock.json` (`npm ci`).
2. **build**: builds `dist/` and checks the size budget.
3. **test**: lint and unit tests. `docker build --target test .` or `npm run docker:test`.
4. **runtime**: `node:24-alpine` with only `dist/`, `api/`, `server/`, `vercel.json` and `package.json`.

The runtime stage has no `node_modules` (the server uses Node built-ins only), and npm, npx,
corepack and yarn are deleted. It runs as the unprivileged `node` user. The app files are owned
by root, so the process cannot change its own code. It has a built-in `HEALTHCHECK` on `/readyz`.

## Settings

Build-time (public, baked into the browser bundle): pass as build args or put them in `.env`,
which Compose reads automatically.

| Variable | Default | Purpose |
|---|---|---|
| `SITE_URL` | `http://localhost:8080` | Canonical URL, sitemap, Open Graph |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | empty | Optional multiplayer (public anon key only) |
| `GIT_SHA` | `dev` | Shown in `/healthz`, `/api/health` and logs |

Runtime (server only, never baked into the image): `.env.docker` or `environment:`.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Listen address |
| `TRUST_PROXY` | `1` in Compose | Use `X-Forwarded-For` / `-Proto` from Caddy. Leave off when the container is exposed directly. |
| `WEB_REPLICAS` | `2` | Number of app containers (Compose) |
| `WEB_CONCURRENCY` | `1` | Worker processes inside one container. Usually keep 1 and add containers instead. |
| `DRAIN_DELAY_MS` / `SHUTDOWN_TIMEOUT_MS` | `2000` / `10000` | Graceful shutdown timing |
| `MAX_BODY_BYTES` | `65536` | Largest API request body |
| `LOG_REQUESTS` | on | One JSON line per request |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | empty | Shared rate limits (real Upstash, or `http://redis-rest:80` with the profile) |
| `RATE_LIMIT_SALT` | placeholder | Long random string for hashing client IPs. Change it in production. |
| `ALERT_WEBHOOK_URL` | empty | Slack or Discord alert for client errors |
| `SITE_ADDRESS` | `:80` | Caddy site address. Set your domain for automatic HTTPS. |
| `HTTP_PORT` / `HTTPS_PORT` | `8080` / `8443` | Host ports for Caddy. Use `80` / `443` on a server. |

## Scale

```bash
WEB_REPLICAS=4 docker compose up -d       # or: docker compose up -d --scale web=4
```

Caddy finds every `web` container through Docker DNS (refreshed every 5 seconds), so scaling up or
down needs no config change. The app is stateless: any container can answer any request. For
rate limits that are shared across containers, start the `ratelimit` profile:

```bash
echo 'UPSTASH_REDIS_REST_URL=http://redis-rest:80' >> .env
echo 'UPSTASH_REDIS_REST_TOKEN=local-dev-token'   >> .env
docker compose --profile ratelimit up -d --build
curl -s localhost:8080/api/health?deep=1        # "rateLimitStore":"redis", "redis":{"ok":true}
```

## Reliability

- **Health checks.** `/healthz` (process alive) and `/readyz` (ready for traffic). Docker marks a
  container unhealthy after 3 failed checks, and `restart: unless-stopped` brings it back.
- **Zero-downtime restarts.** On `SIGTERM` the server reports `draining` on `/readyz`, keeps
  answering for `DRAIN_DELAY_MS`, finishes open requests, then exits with code 0. Caddy retries a
  failed request on another container (`lb_retries`) and stops using a failing one for 30 seconds.
- **Limits.** Request timeout 15 s, header timeout 10 s, body limit 64 KB, CPU and memory limits per
  container, log rotation (10 MB x 3 files) so logs cannot fill the disk.
- **Crashes.** An uncaught error is logged and the process exits, so Docker starts a clean one.
  With `WEB_CONCURRENCY > 1`, a crashed worker is replaced in about a second.

## Durability

- Images are immutable and tagged by Git commit (`ghcr.io/dylan1011/dylans-island:sha-<commit>`).
  Rolling back means running the previous tag.
- Caddy's HTTPS certificates live in the `caddy_data` volume and survive restarts and redeploys.
- With the `ratelimit` profile, Redis writes an append-only file to the `redis_data` volume.
- There is no other server-side data: player progress lives in each visitor's browser.

## Security

- Non-root user, read-only root file system, all Linux capabilities dropped, `no-new-privileges`,
  a small `/tmp` in memory only.
- Only Caddy publishes ports. The app containers are reachable only on the internal network,
  which is why `TRUST_PROXY=1` is safe there.
- HSTS and `upgrade-insecure-requests` are only sent over HTTPS, so a plain-HTTP local run still works.
- Secrets are runtime-only (`.env.docker`), never build args, and `.dockerignore` keeps `.env*`
  files and `.git` out of the build context.
- CI (`.github/workflows/docker.yml`) runs the tests inside the image, smoke-tests the container
  with a read-only file system, scans it with Trivy (fails on fixable HIGH or CRITICAL issues), and
  on `main` pushes it to GHCR with an SBOM and build provenance. Dependabot updates the base images.

## Deploy on a server (any VM with Docker)

```bash
git clone https://github.com/dylan1011/dylans-island.git && cd dylans-island
cat > .env <<'ENV'
SITE_URL=https://example.com
SITE_ADDRESS=example.com
HTTP_PORT=80
HTTPS_PORT=443
RATE_LIMIT_SALT=<long random string>
ENV
docker compose up -d --build
```

Point the domain's DNS at the server and open ports 80 and 443. Caddy gets and renews the
certificate on its own. To use the image from GHCR instead of building on the server, set
`IMAGE=ghcr.io/dylan1011/dylans-island` and `TAG=sha-<commit>` and run `docker compose pull && docker compose up -d`.

## Test against Docker

```bash
docker compose up -d --build
npm run test:e2e:docker      # the same Playwright tests, against http://localhost:8080
```
