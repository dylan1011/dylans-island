// Turns environment variables into the public runtime config (dist/assets/config.*.js).
// Everything returned here is shipped to browsers, so it must never hold a secret.
// The build fails fast if a value looks wrong or looks like a secret key.

const SUPABASE_URL_RE = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/;

function decodeJwtRole(token) {
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  try {
    const json = Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    return JSON.parse(json).role || null;
  } catch {
    return null;
  }
}

function num(v, lo, hi, d) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
}

export function siteUrlFromEnv(env = process.env) {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, '');
  if (env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export function buildRuntimeConfig(env = process.env) {
  const errors = [];
  const appEnv = env.VERCEL_ENV || env.APP_ENV || 'development';
  const release = (env.VERCEL_GIT_COMMIT_SHA || env.GITHUB_SHA || 'dev').slice(0, 7);
  const siteUrl = siteUrlFromEnv(env);
  if (!/^https?:\/\/[^\s/]+$/.test(siteUrl)) errors.push(`SITE_URL must look like https://example.com (got "${siteUrl}")`);

  let realtime = { provider: 'none' };
  const url = (env.SUPABASE_URL || '').trim();
  const key = (env.SUPABASE_ANON_KEY || '').trim();
  if (url || key) {
    if (!url || !key) errors.push('Set both SUPABASE_URL and SUPABASE_ANON_KEY, or neither.');
    if (url && !SUPABASE_URL_RE.test(url)) errors.push('SUPABASE_URL must look like https://<project-ref>.supabase.co (the CSP only allows *.supabase.co).');
    if (key.startsWith('sb_secret_')) errors.push('SUPABASE_ANON_KEY is a SECRET key. Use the publishable (anon) key. Never ship a secret key to browsers.');
    if (decodeJwtRole(key) === 'service_role') errors.push('SUPABASE_ANON_KEY is a service_role key. Use the anon key. Never ship a service_role key to browsers.');
    if (!errors.length) {
      realtime = {
        provider: 'supabase',
        url: url.replace(/\/+$/, ''),
        anonKey: key,
        // Previews and production never share a room.
        channel: `${env.REALTIME_CHANNEL || 'island'}-${appEnv}`,
        shards: Math.round(num(env.REALTIME_SHARDS, 1, 50, 1)),
        maxPeers: Math.round(num(env.REALTIME_MAX_PEERS, 2, 100, 24)),
        sendEveryMs: Math.round(num(env.REALTIME_SEND_MS, 100, 2000, 250)),
      };
    }
  }

  const config = {
    release,
    env: appEnv,
    builtAt: new Date().toISOString(),
    siteUrl,
    monitoring: {
      enabled: env.MONITORING_ENABLED !== 'false',
      endpoint: '/api/log',
      // Errors are always sent. Info events (timings, perf changes) are sampled.
      sampleRate: num(env.MONITORING_SAMPLE_RATE, 0, 1, 0.2),
    },
    realtime,
  };
  return { config, errors };
}
