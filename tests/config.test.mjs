// Build-time config: public values only, and secrets are refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRuntimeConfig, siteUrlFromEnv } from '../scripts/lib/config.mjs';

const jwt = (payload) => ['e30', Buffer.from(JSON.stringify(payload)).toString('base64url'), 'sig'].join('.');

test('no env: single player, sane defaults', () => {
  const { config, errors } = buildRuntimeConfig({});
  assert.deepEqual(errors, []);
  assert.equal(config.realtime.provider, 'none');
  assert.equal(config.monitoring.endpoint, '/api/log');
  assert.equal(config.siteUrl, 'http://localhost:3000');
});

test('production URL comes from Vercel system env', () => {
  assert.equal(siteUrlFromEnv({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'dylanbutelho.vercel.app' }), 'https://dylanbutelho.vercel.app');
  assert.equal(siteUrlFromEnv({ SITE_URL: 'https://example.com/' }), 'https://example.com');
});

test('valid Supabase settings enable realtime, with a per-environment channel', () => {
  const { config, errors } = buildRuntimeConfig({ SUPABASE_URL: 'https://abcd1234.supabase.co', SUPABASE_ANON_KEY: jwt({ role: 'anon' }), VERCEL_ENV: 'preview' });
  assert.deepEqual(errors, []);
  assert.equal(config.realtime.provider, 'supabase');
  assert.equal(config.realtime.channel, 'island-preview');
});

test('service_role key is refused', () => {
  const { errors } = buildRuntimeConfig({ SUPABASE_URL: 'https://abcd1234.supabase.co', SUPABASE_ANON_KEY: jwt({ role: 'service_role' }) });
  assert.ok(errors.some((e) => /service_role/.test(e)));
});

test('sb_secret_ key is refused', () => {
  const { errors } = buildRuntimeConfig({ SUPABASE_URL: 'https://abcd1234.supabase.co', SUPABASE_ANON_KEY: 'sb_secret_abc' });
  assert.ok(errors.some((e) => /SECRET/.test(e)));
});

test('non-Supabase URL is refused (the CSP would block it anyway)', () => {
  const { errors } = buildRuntimeConfig({ SUPABASE_URL: 'https://evil.example.com', SUPABASE_ANON_KEY: jwt({ role: 'anon' }) });
  assert.ok(errors.some((e) => /supabase\.co/.test(e)));
});

test('only one of the two Supabase values is an error', () => {
  const { errors } = buildRuntimeConfig({ SUPABASE_URL: 'https://abcd1234.supabase.co' });
  assert.ok(errors.length > 0);
});

test('numbers are clamped', () => {
  const { config } = buildRuntimeConfig({ SUPABASE_URL: 'https://a.supabase.co', SUPABASE_ANON_KEY: jwt({ role: 'anon' }), REALTIME_SEND_MS: '5', REALTIME_MAX_PEERS: '9999', MONITORING_SAMPLE_RATE: '7' });
  assert.equal(config.realtime.sendEveryMs, 100);
  assert.equal(config.realtime.maxPeers, 100);
  assert.equal(config.monitoring.sampleRate, 1);
});
