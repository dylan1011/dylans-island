// POST /api/log  <- client error and event reports from src/js/monitor.js
// Guards: same-origin only, JSON only, 8 KB max, rate limited per client,
// strict field allowlist, control characters stripped, no IP stored.
// Optional: ALERT_WEBHOOK_URL (Slack/Discord-compatible) gets a short message on new
// client errors, at most once a minute per instance.
import { json, empty, requestId, clientKey, isSameOrigin, readBody, clean, log, release, appEnv } from './_lib/http.js';
import { rateLimit } from './_lib/ratelimit.js';

const MAX_BYTES = 8 * 1024;
const LEVELS = new Set(['error', 'warn', 'info']);
const TYPES = new Set(['js_error', 'resource_error', 'unhandled_rejection', 'csp_violation', 'handled_error', 'event', 'timing']);
let lastAlert = 0;

async function alert(entry) {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url || entry.level !== 'error' || Date.now() - lastAlert < 60_000) return;
  lastAlert = Date.now();
  const text = `Dylan's Island ${entry.env} (${entry.release}): ${entry.type} on ${entry.path}: ${entry.message}`;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // "text" works for Slack incoming webhooks, "content" for Discord.
      body: JSON.stringify({ text, content: text }),
      signal: AbortSignal.timeout(1500),
    });
  } catch (err) {
    log('warn', 'alert_webhook_failed', { error: clean(err?.message, 120) });
  }
}

export default {
  async fetch(request) {
    const rid = requestId(request);
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' }, { allow: 'POST' });
    if (!isSameOrigin(request)) return json(403, { error: 'forbidden' });
    const type = (request.headers.get('content-type') || '').toLowerCase();
    if (!type.startsWith('application/json') && !type.startsWith('text/plain')) return json(415, { error: 'unsupported_media_type' });

    const rl = await rateLimit('log', clientKey(request), { limit: 30, windowSec: 60 });
    if (!rl.ok) return json(429, { error: 'rate_limited' }, { 'retry-after': String(rl.retryAfter) });

    const body = await readBody(request, MAX_BYTES);
    if (body.tooLarge) return json(413, { error: 'payload_too_large' });
    let data;
    try {
      data = JSON.parse(body.text);
    } catch {
      return json(400, { error: 'invalid_json' });
    }
    if (!data || typeof data !== 'object' || !LEVELS.has(data.level) || !TYPES.has(data.type)) return json(400, { error: 'invalid_report' });

    const d = data.data && typeof data.data === 'object' ? data.data : {};
    const entry = {
      requestId: rid,
      release: clean(data.release, 20) || release(),
      env: appEnv(),
      level: data.level,
      type: data.type,
      path: clean(data.path, 120),
      sessionId: clean(data.sessionId, 40),
      message: clean(d.message, 500),
      source: clean(d.source, 300),
      line: Number.isFinite(d.line) ? d.line : undefined,
      col: Number.isFinite(d.col) ? d.col : undefined,
      stack: clean(d.stack, 2000),
      ms: Number.isFinite(d.ms) ? Math.round(d.ms) : undefined,
      pixelRatio: Number.isFinite(d.pixelRatio) ? d.pixelRatio : undefined,
      reason: clean(d.reason, 120),
      ua: clean(data.ua, 160),
    };
    log(data.level === 'info' ? 'info' : data.level, `client_${data.type}`, entry);
    await alert(entry);
    return empty(204);
  },
};
