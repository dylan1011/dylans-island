# Architecture notes

## Goals

- Fast first visit on any device, including phones.
- Nothing to run or patch on a server. Static files on a CDN.
- Safe by default: strict CSP, no secrets in the browser, no third-party scripts except Google Fonts CSS.
- Content in one file, so updating the resume is one edit.

## Request flow

1. Browser asks for `/`. The Vercel CDN returns `index.html` with security headers from `vercel.json`.
2. HTML already contains the full text resume (hidden) and JSON-LD, so crawlers and no-JS visitors get everything.
3. Deferred scripts load from `/assets/*.{hash}.js` with SRI. They are cached for a year (`immutable`), because the name changes when the content changes.
4. `app.js` builds the 3D scene. If WebGL is missing or start-up fails, `shell.js` shows the text resume.
5. `monitor.js` sends errors to `/api/log` with `sendBeacon`. `perf.js` adjusts resolution. `realtime.js` joins the multiplayer room if configured.

## Two ways to run the same build

- **Vercel (main):** `dist/` on the CDN, `api/*.js` as Vercel Functions, headers from `vercel.json`.
- **Docker / any VM:** `server/index.mjs` serves the same `dist/`, runs the same `api/*.js` handlers and applies the same `vercel.json` headers. Caddy sits in front for HTTPS and load balancing. The e2e tests run against this server in CI, so both paths stay identical.

## Why these choices

| Choice | Why |
|---|---|
| No framework | The engine is plain JS and canvas. A framework would add weight and nothing else. |
| three.js r128 vendored | The engine uses r128 APIs. Vendoring with a checksum removes a CDN dependency and a supply-chain risk. |
| Classic scripts, not modules | The engine is one strict-mode IIFE. Keeping it a classic script keeps behavior identical to the tested artifact. |
| Supabase Broadcast for multiplayer | Vercel Functions cannot hold WebSockets. Broadcast is low latency, needs no tables, and has a free tier. Presence is not used for positions because it is rate limited per client. |
| Upstash REST for rate limits | Works from any region with plain `fetch`, no SDK. Optional. |
| Logs as JSON lines | Vercel keeps them and Log Drains can forward them to any tool. No vendor SDK in the page. |

## Data and privacy

- No cookies. No accounts.
- Player name, look and progress stay in the visitor's `localStorage`.
- With multiplayer on, the player name, look and position are sent to other visitors through Supabase. Nothing is stored.
- Error reports contain the page path, browser string, message and stack. No IP, no query string, no name.
- Vercel Web Analytics is cookie-free.

## Limits

- Multiplayer on the Supabase free plan: about 8 players per room (see README).
- `/api/log` accepts 30 reports per minute per client.
- three.js r128 is old but stable. Upgrading means testing the engine again.
