# Security policy

## Reporting a vulnerability

Please email **dylanbutelho@gmail.com** with the details and steps to reproduce. Do not open a public issue for security problems. I will reply within 3 days.

`/.well-known/security.txt` on the live site has the same contact.

## What is in place

- **Content Security Policy:** `script-src 'self'` with no inline scripts and no `eval`; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'none'`; violations reported to `/api/csp-report`.
- **Headers:** HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`.
- **Subresource Integrity** on all scripts and styles.
- **Supply chain:** no runtime npm dependencies. three.js vendored and pinned by SHA-256. Dependabot for dev tools and Actions. CodeQL and Gitleaks in CI.
- **Secrets:** server-only secrets are never in the bundle (tested). The build refuses Supabase `service_role` and `sb_secret_` keys.
- **API hardening:** same-origin check, method and content-type allowlists, body size limits, schema allowlist, control characters stripped, rate limits, salted IP hashes only.
- **Escaping:** all content is HTML-escaped at build time and at render time. Multiplayer data from other visitors is size-checked, rate limited, clamped and sanitized before use.

## Container

- Runs as the unprivileged `node` user, with a read-only root file system, all Linux capabilities dropped and `no-new-privileges`.
- No npm, npx, corepack or yarn in the runtime image, and no `node_modules` (Node built-ins only).
- Only the Caddy proxy publishes ports; app containers sit on an internal network.
- Secrets are passed at runtime only. `.dockerignore` keeps `.env*` and `.git` out of the build.
- CI scans every image with Trivy and blocks fixable HIGH or CRITICAL issues. Pushed images carry an SBOM and build provenance.

## Supported versions

Only the latest deploy of `main` is supported.
