// Runs the real build into a temp folder and checks the output.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'island-build-'));
const run = (env) => spawnSync(process.execPath, ['scripts/build.mjs'], { env: { PATH: process.env.PATH, BUILD_OUT: OUT, ...env }, encoding: 'utf8' });

test('build succeeds and writes hashed assets with SRI', () => {
  const r = run({ SITE_URL: 'https://island.example' });
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  const assets = fs.readdirSync(path.join(OUT, 'assets'));
  assert.ok(assets.some((f) => /^app\.[0-9a-f]{10}\.js$/.test(f)));
  assert.ok(assets.some((f) => /^three-r128\.[0-9a-f]{10}\.js$/.test(f)));
  for (const m of html.matchAll(/<script defer src="(\/assets\/[^"]+)" integrity="(sha384-[^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(OUT, m[1])), `${m[1]} exists`);
  }
  assert.ok((html.match(/integrity="sha384-/g) || []).length >= 10, 'every script and style has SRI');
});

test('html has no inline executable scripts and no external script hosts', () => {
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  assert.equal(html.match(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/g), null);
  for (const m of html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)) assert.ok(m[1].startsWith('/'), `${m[1]} is same-origin`);
  assert.doesNotMatch(html, /cdnjs\.cloudflare\.com|<claude-/);
});

test('SEO: canonical, Open Graph, JSON-LD and the text resume are in the HTML', () => {
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  assert.match(html, /<link rel="canonical" href="https:\/\/island\.example\/">/);
  assert.match(html, /property="og:image" content="https:\/\/island\.example\/og\.png"/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld['@type'], 'Person');
  assert.equal(ld.name, 'Dylan Clement Butelho');
  assert.match(html, /<h2 id="rs-exp">Experience<\/h2>/);
  assert.match(fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8'), /<loc>https:\/\/island\.example\/<\/loc>/);
  assert.match(fs.readFileSync(path.join(OUT, 'robots.txt'), 'utf8'), /Disallow: \/api\//);
  assert.match(fs.readFileSync(path.join(OUT, '.well-known/security.txt'), 'utf8'), /^Contact: mailto:/m);
});

test('runtime config in the bundle holds no server secrets', () => {
  const r = run({ SITE_URL: 'https://island.example', UPSTASH_REDIS_REST_TOKEN: 'super-secret-token', ALERT_WEBHOOK_URL: 'https://hooks.example/secret', RATE_LIMIT_SALT: 'salt-secret' });
  assert.equal(r.status, 0, r.stderr);
  const cfgFile = fs.readdirSync(path.join(OUT, 'assets')).find((f) => f.startsWith('config.'));
  const all = fs.readdirSync(path.join(OUT, 'assets')).map((f) => fs.readFileSync(path.join(OUT, 'assets', f), 'utf8')).join('\n') + fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  assert.ok(cfgFile);
  for (const secret of ['super-secret-token', 'hooks.example/secret', 'salt-secret']) assert.ok(!all.includes(secret), `${secret} leaked`);
});

test('build fails on a service_role key', () => {
  const key = ['e30', Buffer.from('{"role":"service_role"}').toString('base64url'), 'sig'].join('.');
  const r = run({ SUPABASE_URL: 'https://abcd.supabase.co', SUPABASE_ANON_KEY: key });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /service_role/);
});

test('vercel.json CSP blocks inline scripts and framing', () => {
  const v = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  const all = v.headers.find((h) => h.source === '/(.*)').headers;
  const csp = all.find((h) => h.key === 'Content-Security-Policy').value;
  const scriptSrc = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src'));
  assert.equal(scriptSrc, "script-src 'self'");
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  for (const k of ['Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) assert.ok(all.some((h) => h.key === k), k);
});

test.after(() => fs.rmSync(OUT, { recursive: true, force: true }));
