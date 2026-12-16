#!/usr/bin/env node
// Production HTTP server for Dylan's Island.
//
// One server for every place the site runs outside Vercel: `npm start`, the e2e tests,
// the Docker image and any VM. It serves dist/ with the exact headers from vercel.json and
// runs api/*.js the same way Vercel does (default export with fetch(Request)).
//
// Built for running behind a load balancer:
// - Static files are read once at start, kept in memory with gzip and brotli copies, and
//   served with ETag / 304 so repeat visits cost almost nothing.
// - Hard timeouts and body limits, so slow or huge requests cannot tie up the process.
// - /healthz (alive) and /readyz (ready for traffic, 503 while shutting down) for Docker,
//   Kubernetes or any load balancer.
// - Graceful shutdown on SIGTERM: stop taking new work, finish open requests, then exit.
// - Client IP comes from X-Forwarded-For only when TRUST_PROXY=1 (behind Caddy, a load
//   balancer or a CDN). Otherwise the socket address is used, so the header cannot be spoofed.
// - One JSON log line per request with a request id (no IP addresses are logged).
// - Optional multi-process mode (WEB_CONCURRENCY) that restarts crashed workers.
// No npm dependencies: Node built-ins only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import cluster from 'node:cluster';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json; charset=utf-8',
};
const COMPRESSIBLE = /^(text\/|application\/(json|javascript|manifest\+json|xml)|image\/svg\+xml)/;
const MAX_CACHED_FILE = 8 * 1024 * 1024;

export function loadConfig(env = process.env) {
  const root = path.resolve(env.APP_ROOT || path.join(HERE, '..'));
  return {
    root,
    dist: path.resolve(root, env.BUILD_OUT || 'dist'),
    apiDir: path.resolve(root, 'api'),
    vercelFile: path.resolve(root, 'vercel.json'),
    port: Number(env.PORT ?? 3000),
    host: env.HOST || '0.0.0.0',
    trustProxy: /^(1|true|yes)$/i.test(env.TRUST_PROXY || ''),
    logRequests: !/^(0|false|no)$/i.test(env.LOG_REQUESTS || ''),
    maxBodyBytes: Number(env.MAX_BODY_BYTES || 64 * 1024),
    shutdownTimeoutMs: Number(env.SHUTDOWN_TIMEOUT_MS || 10_000),
    drainDelayMs: Number(env.DRAIN_DELAY_MS || 0),
    concurrency: Math.max(1, Number(env.WEB_CONCURRENCY || 1)),
    release: (env.RELEASE || env.VERCEL_GIT_COMMIT_SHA || env.GITHUB_SHA || 'dev').slice(0, 12),
  };
}

function log(level, msg, fields = {}) {
  const line = JSON.stringify({ level, msg, time: new Date().toISOString(), service: 'dylans-island', pid: process.pid, ...fields });
  if (level === 'error') console.error(line); else if (level === 'warn') console.warn(line); else console.log(line);
}

// vercel.json "source" patterns such as "/(.*)" and "/assets/(.*)".
const toRe = (src) => new RegExp(`^${src.split('(.*)').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*)')}$`);

function loadRoutes(vercelFile) {
  const v = JSON.parse(fs.readFileSync(vercelFile, 'utf8'));
  return {
    headers: (v.headers || []).map((r) => ({ re: toRe(r.source), headers: r.headers })),
    redirects: (v.redirects || []).map((r) => ({ re: toRe(r.source), to: r.destination, code: r.permanent ? 308 : 307 })),
  };
}

// Reads every file in dist/ once. The build output is immutable, so this is safe and fast.
function loadStatic(dist) {
  const files = new Map();
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) { walk(full); continue; }
      if (!ent.isFile()) continue;
      const rel = `/${path.relative(dist, full).split(path.sep).join('/')}`;
      const stat = fs.statSync(full);
      const type = TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream';
      const entry = { file: full, type, size: stat.size, mtime: stat.mtime.toUTCString() };
      if (stat.size <= MAX_CACHED_FILE) {
        const buf = fs.readFileSync(full);
        entry.body = buf;
        entry.etag = `"${crypto.createHash('sha256').update(buf).digest('base64url').slice(0, 22)}"`;
        if (COMPRESSIBLE.test(type) && buf.length > 1024) {
          entry.br = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } });
          entry.gzip = zlib.gzipSync(buf, { level: 9 });
        }
      } else {
        entry.etag = `"${stat.size.toString(36)}-${stat.mtimeMs.toString(36)}"`;
      }
      files.set(rel, entry);
    }
  };
  walk(dist);
  return files;
}

async function loadApis(apiDir) {
  const apis = new Map();
  if (!fs.existsSync(apiDir)) return apis;
  for (const name of fs.readdirSync(apiDir)) {
    if (!/^[a-z0-9-]+\.js$/.test(name)) continue;
    const mod = await import(pathToFileURL(path.join(apiDir, name)).href);
    if (mod?.default?.fetch) apis.set(name.slice(0, -3), mod.default);
  }
  return apis;
}

function isHttps(req, cfg) {
  if (req.socket.encrypted) return true;
  return cfg.trustProxy && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function clientIp(req, cfg) {
  if (cfg.trustProxy) {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress || 'unknown';
}

export async function createApp(options = {}) {
  const cfg = { ...loadConfig(), ...options };
  const routes = loadRoutes(cfg.vercelFile);
  if (!fs.existsSync(cfg.dist)) throw new Error(`Build output not found at ${cfg.dist}. Run "npm run build" first.`);
  const files = loadStatic(cfg.dist);
  const apis = await loadApis(cfg.apiDir);
  let shuttingDown = false;
  let inflight = 0;

  function headersFor(pathname, secure) {
    const out = {};
    for (const r of routes.headers) if (r.re.test(pathname)) for (const h of r.headers) out[h.key] = h.value;
    // HSTS and upgrade-insecure-requests only make sense over HTTPS. Over plain HTTP
    // (local Docker, a LAN IP) they would break asset loading, so they are dropped.
    if (!secure) {
      delete out['Strict-Transport-Security'];
      if (out['Content-Security-Policy']) out['Content-Security-Policy'] = out['Content-Security-Policy'].replace(/;\s*upgrade-insecure-requests/, '');
    }
    return out;
  }

  function lookup(pathname) {
    if (pathname.endsWith('/')) return files.get(`${pathname}index.html`);
    return files.get(pathname) || files.get(`${pathname}.html`) || files.get(`${pathname}/index.html`);
  }

  function sendStatic(req, res, entry, status, pathname, base) {
    const h = { ...base, 'Content-Type': entry.type, ETag: entry.etag, 'Last-Modified': entry.mtime, Vary: 'Accept-Encoding' };
    if (status === 200 && req.headers['if-none-match'] === entry.etag) { res.writeHead(304, h); return res.end(); }
    if (!entry.body) {
      res.writeHead(status, { ...h, 'Content-Length': entry.size });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(entry.file).on('error', () => res.destroy()).pipe(res);
    }
    const accept = String(req.headers['accept-encoding'] || '');
    let body = entry.body;
    if (entry.br && /\bbr\b/.test(accept)) { body = entry.br; h['Content-Encoding'] = 'br'; }
    else if (entry.gzip && /\bgzip\b/.test(accept)) { body = entry.gzip; h['Content-Encoding'] = 'gzip'; }
    h['Content-Length'] = body.length;
    res.writeHead(status, h);
    return res.end(req.method === 'HEAD' ? undefined : body);
  }

  async function runApi(req, res, name, pathname, base, reqId) {
    const handler = apis.get(name);
    if (!handler) return false;
    let body;
    if (!['GET', 'HEAD'].includes(req.method)) {
      const declared = Number(req.headers['content-length'] || 0);
      if (declared > cfg.maxBodyBytes) { res.writeHead(413, { ...base, 'content-type': 'application/json' }); res.end('{"error":"payload_too_large"}'); return true; }
      const chunks = []; let size = 0;
      for await (const c of req) {
        size += c.length;
        if (size > cfg.maxBodyBytes) { res.writeHead(413, { ...base, 'content-type': 'application/json', connection: 'close' }); res.end('{"error":"payload_too_large"}'); req.destroy(); return true; }
        chunks.push(c);
      }
      body = Buffer.concat(chunks);
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    headers.set('x-forwarded-for', clientIp(req, cfg)); // never trust a client-sent value unless TRUST_PROXY=1
    headers.set('x-request-id', reqId);
    const request = new Request(`http://${req.headers.host || 'localhost'}${req.url}`, { method: req.method, headers, body });
    const response = await handler.fetch(request);
    const h = { ...base };
    response.headers.forEach((v, k) => { h[k] = v; });
    const buf = Buffer.from(await response.arrayBuffer());
    res.writeHead(response.status, h);
    res.end(req.method === 'HEAD' ? undefined : buf);
    return true;
  }

  async function handle(req, res) {
    const started = process.hrtime.bigint();
    const incomingId = String(req.headers['x-request-id'] || '');
    const reqId = cfg.trustProxy && /^[\w.-]{8,80}$/.test(incomingId) ? incomingId : crypto.randomUUID();
    res.setHeader('X-Request-Id', reqId);
    inflight += 1;
    res.on('finish', () => {
      inflight -= 1;
      if (cfg.logRequests) log('info', 'request', { reqId, method: req.method, path: req.url.split('?')[0].slice(0, 200), status: res.statusCode, ms: Number(process.hrtime.bigint() - started) / 1e6, release: cfg.release });
    });
    res.on('close', () => { if (!res.writableFinished) inflight -= 1; });
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400); return res.end('Bad request');
    }
    if (pathname.includes('\0')) { res.writeHead(400); return res.end('Bad request'); }
    if (shuttingDown) res.setHeader('Connection', 'close');

    // Health endpoints: cheap, no dependencies, never cached.
    if (pathname === '/healthz') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ status: 'ok', release: cfg.release })); }
    if (pathname === '/readyz') {
      const ok = !shuttingDown;
      res.writeHead(ok ? 200 : 503, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ status: ok ? 'ready' : 'draining', inflight, files: files.size, apis: apis.size }));
    }

    const secure = isHttps(req, cfg);
    const base = headersFor(pathname, secure);
    for (const r of routes.redirects) if (r.re.test(pathname)) { res.writeHead(r.code, { Location: r.to }); return res.end(); }

    if (pathname.startsWith('/api/')) {
      const name = pathname.slice(5).replace(/\/+$/, '');
      if (/^[a-z0-9-]+$/.test(name) && await runApi(req, res, name, pathname, base, reqId)) return undefined;
      res.writeHead(404, { ...base, 'content-type': 'application/json' }); return res.end('{"error":"not_found"}');
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { ...base, Allow: 'GET, HEAD' }); return res.end(); }
    const entry = lookup(pathname);
    if (entry) return sendStatic(req, res, entry, 200, pathname, base);
    const nf = files.get('/404.html');
    if (nf) return sendStatic(req, res, nf, 404, pathname, { ...base, 'Cache-Control': 'no-store' });
    res.writeHead(404, base); return res.end('Not found');
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      log('error', 'unhandled_request_error', { error: String(err?.stack || err).slice(0, 2000), path: req.url });
      if (!res.headersSent) { res.writeHead(500, { 'content-type': 'application/json' }); res.end('{"error":"server_error"}'); } else res.destroy();
    });
  });
  // Slow or abusive clients cannot hold the process open.
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  server.maxHeadersCount = 100;
  server.maxRequestsPerSocket = 1_000;

  function listen(port = cfg.port, host = cfg.host) {
    return new Promise((resolve) => server.listen(port, host, () => resolve(server.address())));
  }

  // Graceful shutdown: report "draining" on /readyz so the load balancer stops sending
  // traffic, wait DRAIN_DELAY_MS, finish open requests, then close. Hard stop after
  // SHUTDOWN_TIMEOUT_MS so a stuck request cannot block a deploy.
  function close() {
    if (shuttingDown) return Promise.resolve();
    shuttingDown = true;
    return new Promise((resolve) => {
      const force = setTimeout(() => { server.closeAllConnections?.(); resolve(); }, cfg.shutdownTimeoutMs);
      force.unref();
      setTimeout(() => {
        server.close(() => { clearTimeout(force); resolve(); });
        server.closeIdleConnections?.();
      }, cfg.drainDelayMs).unref();
    });
  }

  return { server, listen, close, cfg, stats: () => ({ files: files.size, apis: apis.size, inflight, shuttingDown }) };
}

export async function start(env = process.env) {
  const cfg = loadConfig(env);
  if (cfg.concurrency > 1 && cluster.isPrimary) {
    log('info', 'primary_start', { workers: cfg.concurrency, release: cfg.release });
    let stopping = false;
    const fork = () => cluster.fork();
    for (let i = 0; i < cfg.concurrency; i += 1) fork();
    // A crashed worker is replaced after a short pause, so one bad request cannot take the site down.
    cluster.on('exit', (worker, code, signal) => {
      if (stopping) return;
      log('warn', 'worker_exit', { worker: worker.process.pid, code, signal });
      setTimeout(fork, 1000).unref();
    });
    const stop = () => {
      stopping = true;
      for (const w of Object.values(cluster.workers)) w?.process.kill('SIGTERM');
      setTimeout(() => process.exit(0), cfg.shutdownTimeoutMs + 2000).unref();
      cluster.on('exit', () => { if (!Object.keys(cluster.workers).length) process.exit(0); });
    };
    process.on('SIGTERM', stop); process.on('SIGINT', stop);
    return null;
  }
  const app = await createApp();
  const addr = await app.listen();
  log('info', 'listening', { port: addr.port, host: addr.address, files: app.stats().files, apis: app.stats().apis, trustProxy: app.cfg.trustProxy, release: app.cfg.release });
  const shutdown = (signal) => {
    log('info', 'shutdown_start', { signal });
    app.close().then(() => { log('info', 'shutdown_done', {}); process.exit(0); });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  // Unknown state after an uncaught error: log it and exit so Docker / the primary restarts a clean process.
  process.on('uncaughtException', (err) => { log('error', 'uncaught_exception', { error: String(err?.stack || err).slice(0, 2000) }); process.exit(1); });
  process.on('unhandledRejection', (err) => { log('error', 'unhandled_rejection', { error: String(err?.stack || err).slice(0, 2000) }); process.exit(1); });
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  start().catch((err) => { log('error', 'startup_failed', { error: String(err?.message || err) }); process.exit(1); });
}
