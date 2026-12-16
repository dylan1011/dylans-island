# Requirements

This is a Node.js project, not Python, so there is no `requirements.txt` and no `pip install`.
The Node version of that file is `package.json`. `npm install` reads it and installs everything.

## Option A: no install (runs in your browser)

1. Push the repo to GitHub.
2. On the repo page: **Code > Codespaces > Create codespace on main**.
3. Wait for setup (it runs `npm install` and the build for you, see `.devcontainer/devcontainer.json`).
4. In the Codespace terminal: `npm start`. The site opens in a new browser tab.

## Option B: run it on your own computer

### What to install (once)

| Tool | Version | Why | Get it |
|---|---|---|---|
| Node.js | 24 LTS (22 also works) | Runs the build, tests and local server. Includes `npm`. | nodejs.org |
| Git | any recent | Clone and push the repo. | git-scm.com |
| A browser | Chrome, Edge, Firefox or Safari | View the site. | |

Check:

```bash
node -v    # v24.x (or v22.x)
npm -v     # 10.x or newer
git --version
```

### What `npm install` downloads (dev tools only)

| Package | Version | Used for |
|---|---|---|
| `esbuild` | ^0.28.2 | Minifies JS and CSS in the build. Optional: the build still works without it. |
| `eslint` | ^10.1.0 | `npm run lint` |
| `@playwright/test` | ^1.63.0 | `npm run test:e2e` (browser tests). Also run `npx playwright install chromium` once. |

The site itself has **no runtime dependencies**. three.js r128 is already inside `src/vendor/`.

### Run it

```bash
npm install                      # once; commit the package-lock.json it creates
npm run build                    # builds into dist/
npm start                        # http://localhost:3000
```

### Test it

```bash
npm run lint
npm test                         # unit, API, realtime, build tests
npx playwright install chromium  # once, for browser tests
npm run test:e2e                 # desktop + phone browser tests
npm run verify                   # everything above in one go
```

### Docker (optional)

To run the containers locally you need Docker Desktop (Mac, Windows) or Docker Engine (Linux), with Compose v2.24 or newer. GitHub Codespaces already has Docker, so you can skip this install and run `docker compose up -d --build` there.

### Optional extras

| Tool | When you need it |
|---|---|
| Vercel CLI (`npx vercel`) | Deploy or roll back from the terminal. The Vercel website does the same. |
| `.env.local` file | Only for multiplayer, alerts or shared rate limits. Copy `.env.example`. |
