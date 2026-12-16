// Fixed-window rate limiter.
// - With UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN set, counts are shared across
//   every function instance and region (Upstash Redis REST API, no SDK needed).
// - Without them, it falls back to an in-memory window per instance. That is best effort,
//   so also add a Vercel Firewall rate-limit rule for /api/* in production (see README).
// If Redis is slow or down, requests are allowed (fail open) and a warning is logged,
// because blocking all error reports during a Redis outage would hide real problems.

const memory = new Map();

function memoryHit(key, limit, windowSec) {
  const now = Date.now();
  const bucket = Math.floor(now / (windowSec * 1000));
  const k = `${key}:${bucket}`;
  const n = (memory.get(k) || 0) + 1;
  memory.set(k, n);
  if (memory.size > 10000) {
    for (const old of memory.keys()) {
      if (!old.endsWith(`:${bucket}`)) memory.delete(old);
    }
  }
  return n;
}

async function redisHit(key, windowSec) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const bucket = Math.floor(Date.now() / (windowSec * 1000));
  const k = `rl:${key}:${bucket}`;
  const res = await fetch(`${url.replace(/\/+$/, '')}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify([['INCR', k], ['EXPIRE', k, String(windowSec * 2)]]),
    signal: AbortSignal.timeout(800),
  });
  if (!res.ok) throw new Error(`upstash ${res.status}`);
  const out = await res.json();
  return Number(out?.[0]?.result);
}

export function rateLimitStore() {
  return process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? 'redis' : 'memory';
}

export async function rateLimit(name, key, { limit, windowSec }) {
  let count;
  if (rateLimitStore() === 'redis') {
    try {
      count = await redisHit(`${name}:${key}`, windowSec);
    } catch (err) {
      console.warn(JSON.stringify({ level: 'warn', msg: 'rate_limit_store_unavailable', error: String(err?.message || err) }));
      count = memoryHit(`${name}:${key}`, limit, windowSec);
    }
  } else {
    count = memoryHit(`${name}:${key}`, limit, windowSec);
  }
  const ok = Number.isFinite(count) ? count <= limit : true;
  return { ok, remaining: Math.max(0, limit - (count || 0)), retryAfter: windowSec };
}

// For tests.
export function _resetMemory() {
  memory.clear();
}
