// POST /api/csp-report  <- Content-Security-Policy violation reports from browsers.
// Accepts both formats: legacy "report-uri" (application/csp-report) and the
// Reporting API "report-to" (application/reports+json, a list of reports).
import { json, empty, requestId, clientKey, readBody, clean, log } from './_lib/http.js';
import { rateLimit } from './_lib/ratelimit.js';

const MAX_BYTES = 16 * 1024;
const TYPES = ['application/csp-report', 'application/reports+json', 'application/json'];

function normalize(r) {
  // Legacy: { "csp-report": { "violated-directive": ..., "blocked-uri": ... } }
  // Reporting API: { type: "csp-violation", body: { effectiveDirective, blockedURL, ... } }
  const legacy = r && r['csp-report'];
  const b = legacy || (r && r.body) || {};
  return {
    directive: clean(b['effective-directive'] || b['violated-directive'] || b.effectiveDirective, 80),
    blocked: clean(b['blocked-uri'] || b.blockedURL, 300),
    document: clean(b['document-uri'] || b.documentURL, 300),
    source: clean(b['source-file'] || b.sourceFile, 300),
    line: Number.isFinite(b['line-number']) ? b['line-number'] : (Number.isFinite(b.lineNumber) ? b.lineNumber : undefined),
    disposition: clean(b.disposition, 20),
  };
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' }, { allow: 'POST' });
    const type = (request.headers.get('content-type') || '').toLowerCase();
    if (!TYPES.some((t) => type.startsWith(t))) return json(415, { error: 'unsupported_media_type' });

    const rl = await rateLimit('csp', clientKey(request), { limit: 20, windowSec: 60 });
    if (!rl.ok) return json(429, { error: 'rate_limited' }, { 'retry-after': String(rl.retryAfter) });

    const body = await readBody(request, MAX_BYTES);
    if (body.tooLarge) return json(413, { error: 'payload_too_large' });
    let data;
    try {
      data = JSON.parse(body.text);
    } catch {
      return json(400, { error: 'invalid_json' });
    }
    const reports = (Array.isArray(data) ? data : [data]).slice(0, 10);
    const rid = requestId(request);
    for (const r of reports) {
      if (r && r.type && r.type !== 'csp-violation') continue;
      log('warn', 'csp_violation', { requestId: rid, ...normalize(r) });
    }
    return empty(204);
  },
};
