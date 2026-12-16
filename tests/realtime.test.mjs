// Multiplayer adapter (src/js/realtime.js) against a local mock of Supabase Realtime.
// Loads the real browser script into separate sandboxes, one per "player".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { startMockRealtime } from './helpers/mock-realtime.mjs';

const SRC = fs.readFileSync('src/js/realtime.js', 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Timers created by the sandboxed script must not keep the test process alive.
const unref = (fn) => (...args) => { const t = fn(...args); if (t && t.unref) t.unref(); return t; };
const TIMERS = { setTimeout: unref(setTimeout), setInterval: unref(setInterval), clearTimeout, clearInterval };
async function until(fn, ms = 3000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return true; await wait(25); }
  return false;
}

function player(url, extra = {}) {
  const handlers = {};
  const window = {
    ISLAND_CONFIG: { realtime: { provider: 'supabase', url, anonKey: 'anon-test-key', channel: 'island-test', sendEveryMs: 100, ...extra } },
    addEventListener: (name, fn) => { handlers[name] = fn; },
  };
  const document = { hidden: false, addEventListener() {} };
  const ctx = vm.createContext({ window, document, WebSocket, crypto, ...TIMERS, Promise, JSON, Date, Math, encodeURIComponent, Object });
  vm.runInContext(SRC, ctx, { filename: 'realtime.js' });
  return { rt: window.IslandRealtime, leave: () => handlers.pagehide && handlers.pagehide() };
}

test('disabled without config: single player, no socket', async () => {
  const window = { ISLAND_CONFIG: {}, addEventListener() {} };
  const ctx = vm.createContext({ window, document: { hidden: false, addEventListener() {} }, WebSocket, crypto, ...TIMERS, Promise, JSON, Date, Math, encodeURIComponent, Object });
  vm.runInContext(SRC, ctx);
  assert.equal(window.IslandRealtime.enabled(), false);
  assert.equal(await window.IslandRealtime.use('room'), null);
});

test('two players see each other, then the leaver disappears', async () => {
  const mock = await startMockRealtime();
  const a = player(mock.url);
  const b = player(mock.url);
  try {
    const roomA = await a.rt.use('room');
    const roomB = await b.rt.use('room');
    let seenByA = [];
    roomA.onPeers((ch) => { seenByA = ch.peers.filter((p) => !p.isMe); });
    roomA.presence({ v: 1, n: 'Ana', p: [0, 0, 0] });
    roomB.presence({ v: 1, n: 'Bea', p: [1, 0, 2] });

    assert.ok(await until(() => seenByA.some((p) => p.presence && p.presence.n === 'Bea')), 'A sees B');
    assert.equal(seenByA[0].kind, 'viewer');

    // Protocol details Supabase expects.
    assert.ok(mock.seen.urls.every((u) => u.startsWith('/realtime/v1/websocket?apikey=anon-test-key&vsn=1.0.0')));
    const join = mock.seen.joins[0];
    assert.equal(join.topic, 'realtime:island-test');
    assert.equal(join.payload.config.broadcast.self, false);

    b.leave();
    assert.ok(await until(() => seenByA.length === 0), 'B is removed after "bye"');
  } finally {
    a.leave(); b.leave();
    await mock.close();
  }
});

test('hostile peers: oversized, malformed and flooding messages are dropped', async () => {
  const mock = await startMockRealtime();
  const a = player(mock.url, { maxPeers: 3 });
  try {
    const room = await a.rt.use('room');
    let peers = [];
    room.onPeers((ch) => { peers = ch.peers.filter((p) => !p.isMe); });
    await until(() => a.rt.debug().joined);
    const topic = 'realtime:island-test';

    mock.inject(topic, 's', { id: 'big', d: { n: 'x'.repeat(5000) } });
    mock.inject(topic, 's', { id: 42, d: { n: 'bad id' } });
    mock.inject(topic, 's', { id: 'nod' });
    await wait(200);
    assert.equal(peers.length, 0, 'bad messages ignored');

    for (let i = 0; i < 6; i++) mock.inject(topic, 's', { id: `p${i}`, d: { n: `P${i}` } });
    await wait(200);
    assert.equal(peers.length, 3, 'peer cap holds');

    // 40 updates in one burst from one peer: only the first few per second are accepted.
    for (let i = 0; i < 40; i++) mock.inject(topic, 's', { id: 'p0', d: { n: `flood${i}` } });
    await wait(200);
    const p0 = peers.find((p) => p.peer === 'p0');
    assert.ok(p0 && Number(p0.presence.n.replace('flood', '')) < 15, `flood was capped (last=${p0 && p0.presence.n})`);
  } finally {
    a.leave();
    await mock.close();
  }
});
