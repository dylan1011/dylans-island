# Agent task: Dylan's Island, from the beginning

This is the complete task for an AI coding agent (Cursor Agent mode or Claude Code).
It replaces every earlier version of AGENT_TASK.md.

**How Dylan uses this file**

1. Paste this whole file into the agent on your Mac (the one that already started).
   It does **Part A** (clean up the earlier attempt), then stops and tells you to do **Part B**.
2. **Part B** is 5 minutes of clicks in your browser. Nothing gets installed on your Mac.
3. In the Codespace from Part B, paste this same file into Claude Code and say: **"Start at Part C."**
   Part C does all the real work in the cloud: install, tests, Docker, GitHub and Vercel.

---

## Rules for the agent (every part)

1. **Ask Dylan before anything public, paid or hard to undo.** That means: the first Vercel deploy,
   any domain change (his current portfolio is live at `dylanbutelho.vercel.app`, never move it
   without a clear "yes"), deleting a GitHub repo or Vercel project, and any paid plan.
2. **Never install Xcode, the Xcode Command Line Tools or Homebrew, and never trigger the Xcode window.**
   Do not run `xcode-select --install` or `softwareupdate`. On Dylan's Mac, do not run `git`, `python3`,
   `make`, `cc`, `clang` or `gcc`: each one can open the "install developer tools" window. If that window
   appears, tell Dylan to click **Cancel**.
3. **Install nothing on Dylan's Mac.** All installs happen in the Codespace (Part C), which is a cloud machine.
4. **Never run `sudo` yourself.** If something needs his password, give Dylan the exact command to run.
5. **No secrets in git, logs or chat.** Never commit `.env`, `.env.local` or `.env.docker`, and never print
   token or key values. Secrets go into Vercel or GitHub settings only.
6. **Never weaken a test to make it pass.** Do not delete, skip or loosen tests, lint rules, the size budget,
   the CSP or the security headers. Find and fix the real cause.
7. **Do not change resume content** (`src/js/content.js`, `public/resume/`) unless Dylan asks. These must stay true:
   - The word "reconciliation" (or "reconcile") appears nowhere in the site text.
   - No job shows "Present". iConsult Collaborative is **Jan 2026 – Jul 2026**, Vervali Systems is
     **Jan 2024 – Jul 2024**, and both titles are exactly **Software Engineer**.
   - **AWS Developer Associate** is always "(In Progress)", in italic grey.
   - **LedgerBull** is always "In progress".
   - There is no GitHub link for **OrangeBot**.
   - The email, LinkedIn and GitHub links already in `src/js/content.js` stay exactly as they are.
   - No trademarked logos or crests.
8. **No force pushes and no history rewrites.** Small commits with clear messages.
9. **If a step fails twice the same way, stop** and report what you tried. Do not loop.
10. **Talk to Dylan in short, plain bullets.** No long logs.

---

## Part A: clean up the earlier attempt (on Dylan's Mac)

Only do Part A if `uname -s` prints `Darwin`. If you are already in a Codespace (Linux), skip to Part C.

All commands in Part A are safe on a Mac without developer tools. Run them from the unzipped
`dylans-island` folder. **Remove only what the earlier attempt created.** If something existed before
today, leave it.

### A1. Stop what is running

```bash
# servers on ports 3000 / 4173 / 8080 started by the earlier attempt
for p in 3000 4173 8080; do
  for pid in $(lsof -ti tcp:$p 2>/dev/null); do
    cmd=$(ps -p $pid -o command= 2>/dev/null)
    case "$cmd" in *server/index.mjs*|*scripts/serve.mjs*|*playwright*) echo "stopping $pid: $cmd"; kill $pid ;; esac
  done
done
pkill -f "playwright test" 2>/dev/null || true
# Docker containers of this project (only if Docker Desktop is already installed)
command -v docker >/dev/null && docker compose -p dylans-island down --remove-orphans -v 2>/dev/null || true
```

### A2. Xcode check (most important)

```bash
TODAY=$(date +%Y-%m-%d)
xcode-select -p 2>/dev/null || echo "no developer tools (good)"
for d in /Library/Developer/CommandLineTools /Applications/Xcode.app; do
  [ -e "$d" ] && echo "$d created: $(stat -f '%SB' -t '%Y-%m-%d' "$d")"
done
echo "today: $TODAY"
```

- If the "Install Command Line Developer Tools" window is open or downloading: tell Dylan to click **Cancel**.
- If `/Library/Developer/CommandLineTools` was created today: tell Dylan to run this himself (it asks for his password):
  `sudo rm -rf /Library/Developer/CommandLineTools`
- If full Xcode is downloading in the App Store: tell Dylan to cancel it there. If `/Applications/Xcode.app`
  was created today: tell him to move it to the Trash and empty it.
- If either existed before today, leave it alone and just tell Dylan.

### A3. Delete what the earlier attempt downloaded

```bash
TODAY=$(date +%Y-%m-%d)
born() { stat -f '%SB' -t '%Y-%m-%d' "$1" 2>/dev/null; }

# 1) Files the earlier attempt made inside the project folder (all of them are rebuilt later)
[ -f .vercel/project.json ] && echo "Vercel link found:" && cat .vercel/project.json
[ -f .git/config ] && echo "git repo found:" && grep -A2 '\[remote' .git/config
rm -rf node_modules dist test-results playwright-report .vercel package-lock.json .git
[ -f .env.local ] && echo ".env.local exists (variable names only):" && cut -d= -f1 .env.local | grep -v '^#'

# 2) Playwright browsers, only if created today
d=~/Library/Caches/ms-playwright; [ -e "$d" ] && [ "$(born "$d")" = "$TODAY" ] && rm -rf "$d" && echo "removed $d"

# 3) npx download cache (vercel, playwright). Cache only, safe to remove
rm -rf ~/.npm/_npx

# 4) Global npm packages installed today
if command -v npm >/dev/null; then
  G=$(npm root -g)
  for pkg in vercel playwright @playwright/test eslint esbuild; do
    [ -e "$G/$pkg" ] && [ "$(born "$G/$pkg")" = "$TODAY" ] && npm uninstall -g "$pkg" && echo "uninstalled global $pkg"
  done
fi

# 5) Homebrew: report only, never remove it yourself
for d in /opt/homebrew /usr/local/Homebrew; do [ -e "$d" ] && echo "Homebrew at $d, created $(born "$d")"; done

# 6) Docker images (only if Docker Desktop is already installed)
if command -v docker >/dev/null; then
  docker image ls --format '{{.Repository}}:{{.Tag}}' | grep '^dylans-island' | xargs -r docker image rm
  echo "other images from this project (ask Dylan before removing):"
  docker image ls --format '{{.Repository}}:{{.Tag}}  {{.Size}}' | grep -E '^(node:24-alpine|caddy:2-alpine|redis:7-alpine|hiett/serverless-redis-http)' || true
fi
```

Notes:
- `.env.local` is not deleted, because Dylan may have typed real values into it. Tell him the variable names
  and let him decide.
- If a Homebrew folder was created today, tell Dylan. Removing Homebrew is his decision (its official uninstall
  script), not yours.
- If `.git/config` showed a GitHub remote, or `.vercel/project.json` showed a project, tell Dylan the names.
  Do not delete them. Part C reuses or replaces them with his OK.

### A4. Report to Dylan, then stop

Short bullets:
- what you stopped and removed (paths)
- what he must do by hand (Cancel button, the `sudo` command, App Store, Docker images to keep or remove)
- any GitHub repo or Vercel project the earlier attempt created

Then tell him: **"Cleanup done. Now do Part B in your browser."** Do nothing more on the Mac.

---

## Part B: Dylan's browser steps (about 5 minutes, nothing installed on the Mac)

1. **Create the repo.** Go to github.com/new. Name: `dylans-island`. Pick **Public** or **Private**.
   Tick **Add a README file** (the Codespace needs at least one file). Click **Create repository**.
   (If Part A found an existing `dylans-island` repo, use that one instead.)
2. **Open a Codespace.** On the repo page: **Code > Codespaces > Create codespace on main**.
   It opens VS Code in the browser.
3. **Upload the project.** Drag `dylans-island.zip` into the file list on the left of the Codespace.
4. **Start Claude Code in the Codespace** (this installs it on the cloud machine, not on your Mac).
   In the Codespace terminal:
   ```bash
   curl -fsSL https://claude.ai/install.sh | bash
   ```
   Open a new terminal tab, then run `claude` and sign in with your Claude account.
5. **Paste this same file** into Claude Code and say: **"Start at Part C."**

---

## Part C: full setup (inside the Codespace)

You are in a Linux Codespace at `/workspaces/dylans-island`. Installing tools here is fine: it is a
cloud machine, not Dylan's Mac.

### C1. Unpack the project

```bash
cd /workspaces/dylans-island
ls -la
unzip -q dylans-island.zip || python3 -m zipfile -e dylans-island.zip .
shopt -s dotglob
cp -a dylans-island/. .          # project files to the repo root (replaces the GitHub README)
rm -rf dylans-island dylans-island.zip
shopt -u dotglob
ls -a                            # expect: api, server, src, tests, Dockerfile, docker-compose.yml, .github, ...
```

Save the text of this task as `AGENT_TASK.md` in the repo root, overwriting the old copy from the zip.

### C2. Check the tools

```bash
node -v                       # need v24.x
command -v nvm >/dev/null || . "$NVM_DIR/nvm.sh" 2>/dev/null
node -v | grep -q '^v24' || (nvm install 24 && nvm use 24)
npm -v
docker version && docker compose version     # Codespaces has Docker; Compose v2.24+
git --version
gh --version && gh auth status || echo "gh not ready: use the GitHub website for settings"
```

### C3. Install

```bash
npm install                                   # creates package-lock.json (commit it)
npx playwright install --with-deps chromium   # browser for the e2e tests
npm audit --omit=dev --audit-level=high       # expect nothing: there are no runtime npm dependencies
```

### C4. Verify the code

```bash
npm run verify
```

This runs lint, unit tests (content, config, API, build, realtime, server), the production build,
the size budget and the Playwright e2e tests (desktop and Pixel 7). Everything must pass.
If only Google Fonts fail to load, rerun with `E2E_OFFLINE_FONTS=1 npm run test:e2e`. For any
other failure, read `playwright-report/index.html`, fix the real cause and rerun.

Quick look:

```bash
npm start &        # Codespaces shows a link for port 3000
sleep 3
curl -fsS localhost:3000/healthz; curl -fsS localhost:3000/readyz; curl -fsS localhost:3000/api/health
kill %1
```

Ask Dylan to open the port 3000 link and check: the portfolio page loads first, light and dark mode work,
**Visit my island** (with the animated arrow) opens the guide and then the 3D island, and `/resume` shows
the text resume.

### C5. Content and safety checks (also before every commit)

```bash
grep -rniE 'reconcil' src/ public/*.html scripts/ api/ server/ && echo "FIX: forbidden word" || echo ok
grep -rnE '\bPresent\b' src/js/content.js && echo "FIX: no Present dates" || echo ok
grep -A6 '"t": "AWS Developer Associate"' src/js/content.js | grep -q '(In Progress)' && echo ok || echo "FIX: AWS Developer Associate must be (In Progress)"
git status --porcelain | grep -E '\.env($|\.)' | grep -vE '\.env(\.docker)?\.example' && echo "FIX: env file staged" || echo ok
```

### C6. Docker

```bash
docker build --target test .            # lint + unit tests inside the image
docker compose up -d --build            # Caddy on :8080 + 2 app containers
docker compose ps                       # wait until both "web" and "proxy" are healthy
curl -fsS localhost:8080/healthz
curl -fsS localhost:8080/api/health
curl -fsSI localhost:8080/ | grep -i content-security-policy
npm run test:e2e:docker                 # the same e2e tests against the containers
```

Hardening (all must be true):

```bash
docker compose exec web id -u                                  # not 0
docker compose exec web sh -c 'touch /app/x'; echo "exit=$?"   # must fail: read-only
docker compose exec web sh -c 'command -v npm || echo no-npm'  # prints no-npm
```

Scaling, shared rate limits and clean shutdown:

```bash
docker compose up -d --scale web=3 && docker compose ps        # 3 healthy web containers
printf 'UPSTASH_REDIS_REST_URL=http://redis-rest:80\nUPSTASH_REDIS_REST_TOKEN=local-dev-token\n' > .env
docker compose --profile ratelimit up -d --build
curl -fsS "localhost:8080/api/health?deep=1"                   # "rateLimitStore":"redis", "redis":{"ok":true}
docker compose stop -t 15 web && docker compose ps -a          # web exited with code 0
rm .env && docker compose --profile ratelimit down -v
```

### C7. Commit and push

```bash
git add -A
git status            # no .env files, no node_modules, no dist
git commit -m "feat: Dylan's Island portfolio with Docker, CI and security hardening"
git push origin main
gh run list --limit 10 && gh run watch     # or ask Dylan to open the Actions tab
```

The **CI**, **Docker**, **CodeQL** and **Secret scan** workflows must all go green. If one fails, read
its log, fix the cause, commit and push again (no force push).

### C8. GitHub settings

Use `gh api` if it has permission. Otherwise give Dylan the exact clicks:
- **Branch protection** (Settings > Branches > Add rule for `main`): require a pull request, require the
  `CI` and `Docker` checks, block force pushes.
- **Security** (Settings > Code security): Dependabot alerts and security updates, secret scanning, push protection.
- **Container image:** after the Docker workflow passes on `main`, the image is at
  `ghcr.io/dylan1011/dylans-island` (Your profile > Packages). Keep it private unless Dylan wants it public.

### C9. Vercel (ask first)

Ask Dylan: **"Ready to put it on Vercel? Importing it creates a new address like
`dylans-island.vercel.app`. Your current site at `dylanbutelho.vercel.app` stays as it is."**

Only after he says yes, give him these clicks:
1. vercel.com > **Add New > Project** > import `dylan1011/dylans-island`.
2. Framework preset: **Other**. Leave the build settings alone (they come from `vercel.json`). Click **Deploy**.
3. Project > **Analytics**: turn on Web Analytics and Speed Insights.
4. Optional environment variables (Settings > Environment Variables), only if he has the accounts:
   `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`, `SUPABASE_URL`,
   `SUPABASE_ANON_KEY` (anon or publishable key only, never `service_role`), `ALERT_WEBHOOK_URL`.

Then check the new address:

```bash
URL=https://YOUR-NEW-ADDRESS.vercel.app     # replace with the real address Vercel shows
curl -fsSI $URL | grep -iE 'content-security-policy|strict-transport-security|x-frame-options'
curl -fsS $URL/api/health
curl -fsS $URL/version.json
E2E_BASE_URL=$URL npx playwright test --project=desktop
```

If Vercel Deployment Protection blocks curl, ask Dylan to check the page in his browser instead.

### C10. Domain (only with a clear yes)

Ask: **"Do you want `dylanbutelho.vercel.app` to show the new site now, or keep the old site there for now?"**
If yes, give him the exact clicks: in the **old** project, remove the `dylanbutelho.vercel.app` domain
(or rename the old project), then in the **new** project, Settings > Domains > add `dylanbutelho.vercel.app`.
Do not do this step without his yes. Rollback: Vercel > Deployments > previous deploy > **Instant Rollback**.

Then set the GitHub Actions variable `PRODUCTION_URL` (Settings > Secrets and variables > Actions >
Variables) to the live address. The uptime check then runs every 15 minutes.

### C11. Final report to Dylan

Short bullets:
- Links: GitHub repo, Vercel address, GHCR image.
- What passed: verify, Docker checks, the GitHub workflows.
- What he still needs to click (settings the API could not change, optional accounts).
- Anything you could not do, and why.
- Remind him to stop the Codespace when finished (github.com/codespaces > ... > **Stop codespace**) so it does
  not use his free hours.

---

## Definition of done

- Part A: nothing from the earlier attempt is left running or downloaded on Dylan's Mac (except things he chose to keep).
- `npm run verify` passes in the Codespace.
- `docker compose up -d --build` is healthy, and the e2e tests pass against it.
- The code is on GitHub `main`, and CI, Docker, CodeQL and Secret scan are green.
- The Vercel deploy exists and passes the C9 checks, only if Dylan said yes.
- `dylanbutelho.vercel.app` changed only if Dylan said yes.
- Dylan has the final report.
