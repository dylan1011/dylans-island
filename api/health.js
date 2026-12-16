// GET /api/health  -> liveness + basic readiness, used by the uptime workflow.
// GET /api/health?deep=1 also pings the shared rate-limit store (Upstash), if configured.
import { json, release, appEnv, appRegion } from './_lib/http.js';
import { rateLimitStore } from './_lib/ratelimit.js';

const startedAt = Date.now();

async function pingRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const t0 = Date.now();
  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/ping`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(1000) });
    return { ok: res.ok, ms: Date.now() - t0 };
  } catch {
    return { ok: false, ms: Date.now() - t0 };
  }
}

export default {
  async fetch(request) {
    if (!['GET', 'HEAD'].includes(request.method)) return json(405, { error: 'method_not_allowed' }, { allow: 'GET, HEAD' });
    const deep = new URL(request.url).searchParams.get('deep') === '1';
    const checks = {
      rateLimitStore: rateLimitStore(),
      realtimeConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
    };
    let status = 'ok';
    if (deep && checks.rateLimitStore === 'redis') {
      checks.redis = await pingRedis();
      if (!checks.redis.ok) status = 'degraded';
    }
    return json(200, {
      status,
      service: 'dylans-island',
      release: release(),
      env: appEnv(),
      region: appRegion(),
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
      time: new Date().toISOString(),
      checks,
    });
  },
};
