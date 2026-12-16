# Dylan's Island

A portfolio for **Dylan Clement Butelho**, Software Engineer, with a playable 3D island.

- **Portfolio page first.** Visitors land on a normal portfolio page (light and dark mode). **Visit my island** opens a short guide: joystick help on phones and tablets, WASD + mouse help on laptops.
- **The island.** Make a character, walk around, and open each part of the resume at a themed place: fountain (About), snack cart (Skills), ice cream cart (Projects), car park (Experience), bus station (Education), coffee and chai cart (Contact).
- **The cottage room.** Press E at the cottage door: a square, cozy room with a bed and a sleeping cat, a desk with a computer (opens the portfolio), a standing mirror with live reflections, a wall clock and a watch, posters, a half-done painting, fairy lights, a window that shows the live time and weather, and a ball that rolls slowly for a long time when kicked. Look around the room in 3D; walls hide when they block the view.
- **DylanOS.** The room computer opens a macOS-style desktop: Code (IDE with a working terminal: whoami, projects, open <project>, search, contact, coffee, matrix, dice, music, weather...), Music, Finder (socials, projects, documents) and a Contact Me page.
- **Open-world controls.** WASD to walk, click for mouse look, Esc frees the cursor, arrow keys look around. Joystick and drag on touch screens.
- **Sound.** Four built-in music tracks, weather ambience (wind, rain, thunder, snow, birds only when clear), separate on/off and volume for music and effects. See [docs/MUSIC.md](docs/MUSIC.md).
- **Text resume** at `/resume` works with no JavaScript and no 3D.
- **Cottage room.** Press E at the cottage door. The computer runs DylanOS with Code, Music, Finder, Contact Me and a Resume.pdf viewer with Download PDF.

- Static site on the Vercel CDN, plus 3 small Vercel Functions (`/api/health`, `/api/log`, `/api/csp-report`).
- **Or run it anywhere with Docker:** one small non-root image behind a Caddy reverse proxy, 2 app containers by default. See [docs/DOCKER.md](docs/DOCKER.md).
- No framework and no runtime npm dependencies. three.js r128 is vendored and checksum-pinned.
- Optional live multiplayer through Supabase Realtime (other visitors show up as characters).

---

## Quick start

Full list of what to install (and a no-install option with GitHub Codespaces): [REQUIREMENTS.md](REQUIREMENTS.md).

```bash
# Node 24 (see .nvmrc). Node 22 also works locally.
npm install          # creates package-lock.json: commit it
npm run build        # writes dist/
npm start            # http://localhost:3000 with the same headers as production
npm run verify       # lint + unit tests + build + size budget + e2e (desktop and phone)
```

### Or with Docker

```bash
docker compose up -d --build     # http://localhost:8080 (Caddy + 2 app containers)
docker compose ps                # all services healthy
npm run test:e2e:docker          # e2e tests against the containers
docker compose down
```

Details, scaling, HTTPS on a server and every setting: [docs/DOCKER.md](docs/DOCKER.md).

### With an AI coding agent

[AGENT_TASK.md](AGENT_TASK.md) is a step-by-step task for Cursor (Agent mode) or Claude Code: install, verify, Docker checks, GitHub, Vercel preview, and production only after you say yes.

To edit any text on the site (resume, projects, jobs, skills, education, About): change **`src/js/content.js`** only, then `npm run build`. To update the PDF resume, replace the files in `public/resume/` (the PDF and `page-1.png` to `page-6.png`; keep the same names or update `CONTENT.resume` in `content.js`). The island, the quick view, the text resume, SEO tags and JSON-LD all read from that one file. `npm test` checks it.

---

## Deploy: GitHub, then Vercel

1. **Create the GitHub repo.** Name it `dylans-island` (the security.txt link expects that name). Then:
   ```bash
   git init && git add . && git commit -m "Dylan's Island v1"
   git branch -M main
   git remote add origin https://github.com/dylan1011/dylans-island.git
   git push -u origin main
   ```
2. **Import into Vercel.** vercel.com > Add New > Project > pick the repo. Framework preset: **Other**. Vercel reads `vercel.json`, so build command and output folder are already set. Click Deploy.
3. **Turn on monitoring** in the Vercel project: **Analytics** (Web Analytics) and **Speed Insights**. The script tags are already in the build.
4. **Domain (optional).** Project > Settings > Domains. If you move the portfolio here, point `dylanbutelho.vercel.app` (or your own domain) at this project.
5. **Protect `main` in GitHub.** Settings > Branches > add a rule for `main`: require a pull request, require the **CI** and **CodeQL** checks, block force pushes.
6. **Turn on GitHub security features.** Settings > Code security: Dependabot alerts, secret scanning, push protection.
7. **Uptime checks.** Settings > Secrets and variables > Actions > Variables: add `PRODUCTION_URL` = your live URL. The Uptime workflow then runs every 15 minutes.

Every pull request gets its own Vercel **preview URL**. Merging to `main` deploys production.

### Environment variables (all optional)

Set in Vercel > Project > Settings > Environment Variables. For local builds, put them in `.env.local` (git-ignored).

| Variable | Where it goes | Purpose |
|---|---|---|
| `SITE_URL` | public | Canonical URL, sitemap, Open Graph. Defaults to the Vercel production URL. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | public | Turns on multiplayer. Use the **anon / publishable** key only. The build **fails** if you paste a `service_role` or `sb_secret_` key. |
| `REALTIME_CHANNEL`, `REALTIME_SHARDS`, `REALTIME_MAX_PEERS`, `REALTIME_SEND_MS` | public | Multiplayer tuning (see Scaling). |
| `MONITORING_ENABLED`, `MONITORING_SAMPLE_RATE` | public | Client error reports (errors always sent; info events sampled, default 20%). |
| `ALERT_WEBHOOK_URL` | server secret | Slack or Discord webhook: pings you on new client errors (max 1 per minute per instance). |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | server secret | Shared rate limits across all function instances and regions. |
| `RATE_LIMIT_SALT` | server secret | Salt for hashing client IPs. Raw IPs are never stored or logged. |

"Public" values are built into the page and every visitor can read them. A test checks that server secrets never end up in the bundle.

### Multiplayer setup (optional, about 5 minutes)

1. Create a free project at supabase.com.
2. Project Settings > API: copy the **Project URL** and the **anon / publishable** key.
3. Add them in Vercel as `SUPABASE_URL` and `SUPABASE_ANON_KEY`, then redeploy.
4. Open the site in two browsers. The "here" counter goes to 2 and you see each other walk.

No database tables are needed: positions go over Realtime Broadcast and are never stored.

---

## Architecture

```mermaid
flowchart LR
  V[Visitor browser] -->|HTML, JS, CSS<br/>immutable hashed assets| CDN[Vercel CDN]
  V -->|errors and events| LOG["/api/log"]
  V -->|CSP reports| CSP["/api/csp-report"]
  UP[GitHub Actions uptime] -->|every 15 min| H["/api/health"]
  LOG & CSP & H --> FN[Vercel Functions<br/>Node 24]
  FN -->|JSON log lines| VL[Vercel Runtime Logs<br/>and Log Drains]
  FN -.->|optional| RL[(Upstash Redis<br/>rate limits)]
  FN -.->|optional| AL[Slack or Discord alert]
  V <-.->|optional WebSocket<br/>Broadcast| SB[Supabase Realtime]
  V -->|page views, Web Vitals| VA[Vercel Analytics<br/>and Speed Insights]
```

**Page load order** (all `defer`, all same-origin, all with SRI hashes):
`config` (built from env) > `monitor` (error capture, first so it sees everything) > `content` (resume data) > `three-r128` > `realtime` > `perf` > `app` (the island engine) > `shell` (text resume fallback, share button).

| Folder | What it is |
|---|---|
| `src/js/content.js` | All site text. Single source of truth. |
| `src/js/app.js` | The 3D island engine (three.js r128). |
| `src/js/monitor.js` | Client error and event reporting. |
| `src/js/realtime.js` | Multiplayer adapter (Supabase Broadcast over one WebSocket). |
| `src/js/perf.js` | Adaptive resolution, low-end device mode, WebGL context loss. |
| `src/js/shell.js` | Text resume mode, share button, banners, analytics queues. |
| `src/index.html` | Page template: meta tags, JSON-LD, text resume, island markup. |
| `api/` | Vercel Functions. `api/_lib` is shared code, not deployed as routes. |
| `server/` | Production Node server (used by `npm start`, the e2e tests and Docker). |
| `deploy/` | Caddy reverse proxy config for Docker. |
| `Dockerfile`, `docker-compose.yml` | Container image and the local / VM stack. |
| `scripts/` | Build, size budget. |
| `tests/` | Unit, API, realtime (with a mock server), build and e2e tests. |
| `docs/` | Runbook and architecture notes. |

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Incidents: [docs/RUNBOOK.md](docs/RUNBOOK.md). Security: [SECURITY.md](SECURITY.md).

---

## What is in place

**Security**
- Strict CSP: `script-src 'self'` with no inline scripts, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`. Violations are reported to `/api/csp-report`.
- HSTS, `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy (camera, mic, location and more turned off), COOP.
- Subresource Integrity on every script and stylesheet. A changed file is refused by the browser.
- three.js is vendored and pinned by SHA-256. The build fails if the file changes.
- Build refuses secret Supabase keys. Tests check that no server secret reaches the bundle.
- API: same-origin only, JSON only, body size limits, field allowlists, control characters stripped (no log forging), rate limits, no raw IPs stored.
- All content is HTML-escaped. Peer data from multiplayer is size-checked, rate limited and clamped.
- CI: CodeQL, Gitleaks secret scan, npm audit, Dependabot for npm, Actions and Docker images.
- Container: non-root user, read-only file system, all capabilities dropped, no npm in the image, Trivy scan in CI, SBOM and provenance on every pushed image.

**Reliability and durability**
- No WebGL, or the engine fails to start: the page switches to the text resume automatically.
- `/resume` and `/?static=1` give a printable text resume. Crawlers and screen readers get full HTML.
- Every deploy is immutable on Vercel. **Instant Rollback** goes back to any earlier deploy in seconds.
- Multiplayer is optional. If Supabase is down, the island keeps working in single-player mode and reconnects with backoff.
- Redis outage: rate limiting falls back to memory, so error reports keep flowing.
- Player progress is saved in the visitor's browser only. Nothing to back up server-side.
- Docker: health and readiness checks, automatic restarts, graceful shutdown (finish open requests, then exit), request timeouts and body limits, log rotation, images tagged by commit for rollback.

**Scalability and performance**
- Static files are served by the Vercel CDN with `immutable` caching (content-hashed file names).
- Functions scale automatically and are short (10 s max).
- Docker: stateless app containers behind Caddy. `docker compose up -d --scale web=4` adds capacity with no config change. Files are served from memory, pre-compressed (brotli, gzip), with ETag and 304 responses.
- Adaptive resolution lowers the render size on slow devices and raises it again when smooth.
- Multiplayer send rate adapts to room size, caps peers, disconnects hidden tabs, and can shard rooms.
- Size budget in CI (gzip): JS 320 KB, CSS 30 KB, HTML 40 KB.

**Monitoring**
- Vercel Web Analytics (visitors) and Speed Insights (Core Web Vitals).
- Client errors, failed asset loads and CSP violations go to `/api/log` as JSON log lines in Vercel Runtime Logs. Add a Log Drain to send them to Datadog, Better Stack, Axiom, etc.
- Optional Slack or Discord alert on client errors.
- `/api/health` (and `?deep=1` to also ping Redis). `version.json` shows the live release.
- GitHub Actions uptime check every 15 minutes opens an `incident` issue on failure and closes it on recovery.

### Scaling numbers (multiplayer)

Supabase free plan limits are 200 concurrent connections and 100 messages per second per project. Each player sends 4 updates per second by default, and fewer as the room fills (250 ms + 60 ms per other player). Rough guide:

- Up to about 8 players in one room: fine on the free plan.
- More: set `REALTIME_SHARDS=4` (players spread over 4 rooms), or move to the Pro plan.
- Hidden tabs disconnect after 1 minute, so idle visitors do not hold connections.

The static site itself has no practical visitor limit.

---

## Honest scope

This is a portfolio. The main deploy is a static site on a CDN (Vercel), and the Docker setup is a production-ready way to run the same build on any container host. There is no Kubernetes and no database, on purpose: they would add cost and failure points without helping visitors. The serious parts here are the ones that matter for a public site: security headers, supply-chain checks, tests in CI, monitoring, alerting, safe fallbacks, health checks and fast rollback.

## License

Code: MIT (see [LICENSE](LICENSE)). Resume text and content: © Dylan Clement Butelho, all rights reserved. three.js: MIT, © three.js authors (`src/vendor/three.LICENSE`).
