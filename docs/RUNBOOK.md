# Runbook

Short, plain steps for when something goes wrong. Production runs on Vercel. Logs are in **Vercel > Project > Logs** (Runtime Logs). Every log line is JSON with a `msg` field.

## Rollback first, debug second

If production is broken after a deploy:
1. Vercel > Project > Deployments > pick the last good deploy > **Instant Rollback**. Takes seconds.
2. Then find the bad commit, fix it on a branch, check the preview URL, merge.

CLI version: `npx vercel rollback` (needs `vercel login`).

## Site down (uptime issue opened)

1. Open the live URL and `/api/health`. Check vercel-status.com for a platform incident.
2. If only `/api/health` fails: Logs > filter `api/health`. A bad env var or a crash shows there.
3. If the home page fails right after a deploy: roll back (above).
4. The `incident` issue closes by itself when the next check passes.

## Spike of client errors (alert in Slack/Discord, or many `client_js_error` lines)

1. Logs > search `client_js_error`. Group by `message` and `release`.
2. If one `release` causes it: roll back to the previous deploy.
3. If one browser causes it: check the `ua` field, reproduce with that browser, fix, add an e2e test.
4. `client_resource_error` with an `/assets/...` source usually means a stale tab after a deploy. It fixes itself on reload. Old assets stay available on old deploy URLs.

## CSP violations (`csp_violation` in logs)

1. Look at `directive` and `blocked`.
2. A browser extension (`chrome-extension://...`) is noise: ignore it.
3. If it is our own feature (for example a new font host), add that host to the CSP in `vercel.json`, run `npm run test:e2e` (it fails on any violation), deploy.
4. Never add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`.

## Multiplayer not working

1. In the browser console: `IslandRealtime.debug()` shows `enabled`, `joined`, `peers`.
2. `enabled: false`: `SUPABASE_URL` / `SUPABASE_ANON_KEY` are missing in this environment. Add them and redeploy.
3. `joined: false`: check the Supabase dashboard > Realtime > Reports. Quota errors (`too_many_connections`) mean the room is full: set `REALTIME_SHARDS` or upgrade the plan.
4. The island still works in single-player mode, so this is never an outage.

## Rate limiting too strict or too loose

- Limits are in `api/log.js` (30/min per client) and `api/csp-report.js` (20/min).
- Without Upstash, limits are per function instance. For real protection add a **Vercel Firewall** rate-limit rule on `/api/*`, and turn on **Attack Challenge Mode** during an attack.

## Rotate a secret

- `ALERT_WEBHOOK_URL`, `UPSTASH_*`, `RATE_LIMIT_SALT`: change in Vercel env vars, redeploy.
- Supabase anon key: it is public by design, but you can rotate it in Supabase > API, then update Vercel and redeploy.
- If a real secret was ever committed: rotate it first, then remove it from git history. Gitleaks in CI should catch this before merge.

## Update content

Edit `src/js/content.js` > `npm test` > open a PR > check the preview URL > merge.

## Upgrade three.js

Not planned. r128 is pinned on purpose (the engine uses r128 APIs). If you do: replace `src/vendor/three.min.js`, update `THREE_SHA256` in `scripts/build.mjs`, run `npm run verify` and test the island on a phone.

## Docker

- **Status:** `docker compose ps` (every service should say `healthy`). `curl -s localhost:8080/readyz`.
- **Logs:** `docker compose logs -f --tail=200 web`. Each request is one JSON line with a `reqId`; the same id is in the `X-Request-Id` response header.
- **A container keeps restarting:** `docker compose logs web | grep -E '"level":"error"'`. Look for `startup_failed` (missing `dist/`, bad `vercel.json`) or `uncaught_exception`.
- **Roll back:** set `TAG=sha-<previous commit>` (and `IMAGE=ghcr.io/dylan1011/dylans-island`), then `docker compose pull && docker compose up -d`.
- **More capacity:** `docker compose up -d --scale web=4`. No proxy change needed.
- **Restart without dropping requests:** `docker compose restart web` (each container drains, finishes open requests, then stops).
- **Certificates (server with a domain):** stored in the `caddy_data` volume. Never delete it, or Let's Encrypt rate limits can block new certificates for a while.

