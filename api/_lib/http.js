// Shared helpers for the API functions. Files under api/_lib are not deployed as routes.
import crypto from 'node:crypto';

const API_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};

export function json(status, body, extra = {}) {
  return new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...API_HEADERS, ...extra } });
}

export function empty(status = 204, extra = {}) {
  return new Response(null, { status, headers: { 'cache-control': 'no-store', ...extra } });
}

export function requestId(req) {
  return req.headers.get('x-vercel-id') || req.headers.get('x-request-id') || crypto.randomUUID();
}

// Rate-limit key: a salted hash of the client IP. The raw IP is never logged or stored.
export function clientKey(req) {
  const fwd = req.headers.get('x-forwarded-for') || '';
  const ip = fwd.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
  const salt = process.env.RATE_LIMIT_SALT || 'dylans-island';
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 24);
}

// Browsers always send Origin on POST. Reject requests from other sites.
export function isSameOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin) return true; // sendBeacon from some browsers and server-to-server checks
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// Reads the body with a hard size limit, without trusting Content-Length.
export async function readBody(req, maxBytes) {
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > maxBytes) return { tooLarge: true };
  if (!req.body) return { text: '' };
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      try { await reader.cancel(); } catch { /* ignore */ }
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  return { text: Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8') };
}

// Strips control characters and limits length, so logs cannot be forged or flooded.
export function clean(v, max = 300) {
  if (v === undefined || v === null) return undefined;
  const s = String(v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  return s.length > max ? `${s.slice(0, max)}...` : s;
}

// One JSON line per event. Vercel keeps these in Runtime Logs and can forward them
// with a Log Drain (Datadog, Better Stack, Axiom, etc.).
// Works on Vercel and in Docker / any VM (APP_ENV, APP_REGION, RELEASE).
export function appEnv() {
  return process.env.VERCEL_ENV || process.env.APP_ENV || 'development';
}

export function appRegion() {
  return process.env.VERCEL_REGION || process.env.APP_REGION || 'local';
}

export function log(level, msg, fields = {}) {
  const line = JSON.stringify({ level, msg, time: new Date().toISOString(), env: appEnv(), region: appRegion(), ...fields });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export function release() {
  return (process.env.VERCEL_GIT_COMMIT_SHA || process.env.RELEASE || 'dev').slice(0, 7);
}
