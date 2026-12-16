// API functions, called the same way Vercel calls them: handler.fetch(Request).
import test from 'node:test';
import assert from 'node:assert/strict';
import health from '../api/health.js';
import logApi from '../api/log.js';
import csp from '../api/csp-report.js';
import { _resetMemory } from '../api/_lib/ratelimit.js';

const HOST = 'island.test';
const quiet = () => {
  const saved = [console.log, console.warn, console.error];
  const lines = [];
  console.log = console.warn = console.error = (l) => lines.push(l);
  return { lines, restore: () => { [console.log, console.warn, console.error] = saved; } };
};
const post = (path, body, headers = {}) => new Request(`https://${HOST}${path}`, {
  method: 'POST',
  headers: { host: HOST, origin: `https://${HOST}`, 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
const report = { v: 1, level: 'error', type: 'js_error', sessionId: 's1', release: 'abc1234', path: '/', ts: 1, ua: 'test', data: { message: 'boom', source: '/assets/app.js', line: 3 } };

test('health: GET ok, no-store, POST 405', async () => {
  const r = await health.fetch(new Request(`https://${HOST}/api/health`));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const j = await r.json();
  assert.equal(j.status, 'ok');
  assert.equal(j.checks.rateLimitStore, 'memory');
  const r2 = await health.fetch(new Request(`https://${HOST}/api/health`, { method: 'POST' }));
  assert.equal(r2.status, 405);
});

test('log: accepts a valid report and writes one structured line without the IP', async () => {
  _resetMemory();
  const q = quiet();
  const r = await logApi.fetch(post('/api/log', report));
  q.restore();
  assert.equal(r.status, 204);
  assert.equal(q.lines.length, 1);
  const line = JSON.parse(q.lines[0]);
  assert.equal(line.msg, 'client_js_error');
  assert.equal(line.message, 'boom');
  assert.ok(!q.lines[0].includes('203.0.113.7'), 'raw IP must not be logged');
});

test('log: rejects wrong method, other origins, bad JSON, unknown types and big bodies', async () => {
  _resetMemory();
  const q = quiet();
  assert.equal((await logApi.fetch(new Request(`https://${HOST}/api/log`))).status, 405);
  assert.equal((await logApi.fetch(post('/api/log', report, { origin: 'https://evil.example' }))).status, 403);
  assert.equal((await logApi.fetch(post('/api/log', '{nope'))).status, 400);
  assert.equal((await logApi.fetch(post('/api/log', { ...report, type: 'sql_injection' }))).status, 400);
  assert.equal((await logApi.fetch(post('/api/log', report, { 'content-type': 'application/xml' }))).status, 415);
  assert.equal((await logApi.fetch(post('/api/log', { ...report, data: { message: 'x'.repeat(9000) } }))).status, 413);
  q.restore();
});

test('log: strips control characters so log lines cannot be forged', async () => {
  _resetMemory();
  const q = quiet();
  await logApi.fetch(post('/api/log', { ...report, data: { message: 'a\n{"level":"info","msg":"fake"}\r\u0000b' } }));
  q.restore();
  assert.equal(q.lines.length, 1);
  assert.doesNotMatch(JSON.parse(q.lines[0]).message, /[\n\r\u0000]/);
});

test('log: rate limited to 30 per minute per client', async () => {
  _resetMemory();
  const q = quiet();
  let last;
  for (let i = 0; i < 31; i++) last = await logApi.fetch(post('/api/log', { ...report, data: { message: `e${i}` } }, { 'x-forwarded-for': '198.51.100.9' }));
  const other = await logApi.fetch(post('/api/log', report, { 'x-forwarded-for': '198.51.100.10' }));
  q.restore();
  assert.equal(last.status, 429);
  assert.ok(last.headers.get('retry-after'));
  assert.equal(other.status, 204, 'other clients are not affected');
});

test('csp-report: accepts legacy and Reporting API formats', async () => {
  _resetMemory();
  const q = quiet();
  const legacy = await csp.fetch(post('/api/csp-report', { 'csp-report': { 'violated-directive': 'script-src', 'blocked-uri': 'https://evil.example/x.js', 'document-uri': 'https://island.test/' } }, { 'content-type': 'application/csp-report' }));
  const modern = await csp.fetch(post('/api/csp-report', [{ type: 'csp-violation', body: { effectiveDirective: 'connect-src', blockedURL: 'wss://x.example' } }], { 'content-type': 'application/reports+json' }));
  q.restore();
  assert.equal(legacy.status, 204);
  assert.equal(modern.status, 204);
  const parsed = q.lines.map((l) => JSON.parse(l));
  assert.deepEqual(parsed.map((l) => l.directive), ['script-src', 'connect-src']);
});
