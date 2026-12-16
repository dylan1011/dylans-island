// Production server (server/index.mjs): static files, caching, compression, health,
// graceful shutdown, limits and proxy handling. Runs against a tiny fake dist/ folder
// and the real api/ handlers and vercel.json.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let tmp; let app; let base; let proxied; let proxiedBase;

function makeDist() {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'island-server-'));
  const dist = path.join(tmp, 'dist');
  fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Island</title><h1>Hi</h1>');
  fs.writeFileSync(path.join(dist, '404.html'), '<!doctype html><title>Not found</title>');
  fs.writeFileSync(path.join(dist, 'assets', 'app.abc123.js'), `console.log(${JSON.stringify('x'.repeat(5000))});`);
  fs.writeFileSync(path.join(tmp, 'secret.txt'), 'do not serve');
  return dist;
}

before(async () => {
  const dist = makeDist();
  const common = { dist, apiDir: path.join(ROOT, 'api'), vercelFile: path.join(ROOT, 'vercel.json'), logRequests: false, maxBodyBytes: 2048, shutdownTimeoutMs: 2000 };
  app = await createApp({ ...common, trustProxy: false });
  const a = await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${a.port}`;
  proxied = await createApp({ ...common, trustProxy: true });
  const b = await proxied.listen(0, '127.0.0.1');
  proxiedBase = `http://127.0.0.1:${b.port}`;
});

after(async () => {
  await app.close();
  await proxied.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('serves the home page with the vercel.json security headers and a request id', async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(res.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(res.headers.get('x-request-id'));
  assert.match(await res.text(), /<h1>Hi<\/h1>/);
});

test('HSTS and upgrade-insecure-requests only over HTTPS', async () => {
  const plain = await fetch(`${base}/`);
  assert.equal(plain.headers.get('strict-transport-security'), null);
  assert.doesNotMatch(plain.headers.get('content-security-policy'), /upgrade-insecure-requests/);
  // A client cannot fake HTTPS when the server does not trust a proxy.
  const faked = await fetch(`${base}/`, { headers: { 'x-forwarded-proto': 'https' } });
  assert.equal(faked.headers.get('strict-transport-security'), null);
  // Behind a trusted proxy that terminated TLS, the full headers are sent.
  const secure = await fetch(`${proxiedBase}/`, { headers: { 'x-forwarded-proto': 'https' } });
  assert.match(secure.headers.get('strict-transport-security'), /max-age=/);
  assert.match(secure.headers.get('content-security-policy'), /upgrade-insecure-requests/);
});

test('immutable assets are cached, compressed and answer 304 to a repeat visit', async () => {
  const res = await fetch(`${base}/assets/app.abc123.js`, { headers: { 'accept-encoding': 'br' }, decompress: false });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control'), /immutable/);
  assert.equal(res.headers.get('vary'), 'Accept-Encoding');
  const etag = res.headers.get('etag');
  assert.ok(etag);
  const again = await fetch(`${base}/assets/app.abc123.js`, { headers: { 'if-none-match': etag } });
  assert.equal(again.status, 304);
});

test('brotli and gzip bodies decode to the original file', async () => {
  const http = await import('node:http');
  const get = (enc) => new Promise((resolve, reject) => {
    http.get(`${base}/assets/app.abc123.js`, { headers: { 'accept-encoding': enc } }, (r) => {
      const chunks = []; r.on('data', (c) => chunks.push(c)); r.on('end', () => resolve({ enc: r.headers['content-encoding'], body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
  const br = await get('br');
  assert.equal(br.enc, 'br');
  assert.match(zlib.brotliDecompressSync(br.body).toString(), /console\.log/);
  const gz = await get('gzip');
  assert.equal(gz.enc, 'gzip');
  assert.match(zlib.gunzipSync(gz.body).toString(), /console\.log/);
});

test('HEAD has headers and no body', async () => {
  const res = await fetch(`${base}/`, { method: 'HEAD' });
  assert.equal(res.status, 200);
  assert.equal((await res.text()).length, 0);
});

test('files outside dist/ are never served', async () => {
  for (const p of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt']) {
    const res = await fetch(`${base}${p}`);
    assert.notEqual(res.status, 200, p);
    assert.doesNotMatch(await res.text(), /do not serve/, p);
  }
});

test('unknown paths get the 404 page; writes to static paths get 405', async () => {
  const nf = await fetch(`${base}/no-such-page`);
  assert.equal(nf.status, 404);
  assert.match(await nf.text(), /Not found/);
  const post = await fetch(`${base}/`, { method: 'POST', body: 'x' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
});

test('liveness, readiness and the API health check', async () => {
  assert.equal((await fetch(`${base}/healthz`)).status, 200);
  const ready = await fetch(`${base}/readyz`);
  assert.equal(ready.status, 200);
  assert.equal((await ready.json()).status, 'ready');
  const h = await fetch(`${base}/api/health`);
  assert.equal(h.status, 200);
  assert.equal((await h.json()).service, 'dylans-island');
  assert.equal((await fetch(`${base}/api/nope`)).status, 404);
});

test('request bodies over the limit are rejected with 413', async () => {
  const res = await fetch(`${base}/api/log`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ msg: 'x'.repeat(5000) }) });
  assert.equal(res.status, 413);
});

test('redirects from vercel.json work', async () => {
  const res = await fetch(`${base}/resume`, { redirect: 'manual' });
  assert.equal(res.status, 307);
  assert.equal(res.headers.get('location'), '/?static=1');
});

test('graceful shutdown: readiness turns to 503 (draining) while closing', async () => {
  const dist = path.join(tmp, 'dist');
  const extra = await createApp({ dist, apiDir: path.join(ROOT, 'api'), vercelFile: path.join(ROOT, 'vercel.json'), logRequests: false, drainDelayMs: 300, shutdownTimeoutMs: 2000 });
  const a = await extra.listen(0, '127.0.0.1');
  const url = `http://127.0.0.1:${a.port}`;
  assert.equal((await fetch(`${url}/readyz`)).status, 200);
  const closing = extra.close();
  const during = await fetch(`${url}/readyz`);
  assert.equal(during.status, 503);
  assert.equal((await during.json()).status, 'draining');
  await closing;
  await assert.rejects(fetch(`${url}/healthz`));
});
