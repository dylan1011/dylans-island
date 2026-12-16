/*
 * Multiplayer adapter.
 *
 * The island engine talks to a tiny "room" API (the same one it uses inside claude.ai):
 *   IslandRealtime.use('room')  -> Promise<room | null>
 *   room.presence(state)        -> Promise   (my latest position, look, animation)
 *   room.onPeers(cb, onError)   cb({ peers: [{ peer, isMe, sameTab, kind, presence, guest }] })
 *
 * Backend: Supabase Realtime "Broadcast" over one WebSocket (Phoenix protocol, vsn 1.0.0).
 * Positions go over Broadcast, not Presence, because Presence updates are rate limited
 * per client and are meant for slow-changing state.
 *
 * Built to stay inside free-tier limits and degrade quietly:
 * - Send rate adapts to the room size (more players = fewer updates each).
 * - Hard caps on peers, message size and incoming rate per peer.
 * - Players drop out after a few seconds of silence; "bye" on tab close.
 * - Hidden tabs disconnect after a minute to free the connection slot.
 * - Reconnects with exponential backoff and jitter.
 * - Optional sharding: REALTIME_SHARDS splits players over N channels.
 * If anything fails, the island keeps working in single-player mode.
 */
(function () {
  'use strict';

  var C = (window.ISLAND_CONFIG && window.ISLAND_CONFIG.realtime) || {};
  var ENABLED = !!(C.provider === 'supabase' && C.url && C.anonKey && typeof WebSocket === 'function');

  var L = {
    baseSendMs: C.sendEveryMs || 250,
    maxSendMs: 1500,
    keepAliveMs: 2500,
    peerTimeoutMs: 8000,
    maxPeers: C.maxPeers || 24,
    maxMsgChars: 2048,
    maxInPerPeerPerSec: 12,
    heartbeatMs: 25000,
    hiddenDisconnectMs: 60000,
    maxBackoffMs: 30000
  };

  function rid() {
    try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function report(name, data) { if (window.IslandMonitor) window.IslandMonitor.event('realtime_' + name, data); }

  var me = rid();
  var shards = Math.max(1, C.shards || 1);
  var topic = 'realtime:' + (C.channel || 'island') + (shards > 1 ? '-s' + (hash(me) % shards) : '');

  var ws = null, ref = 0, joinRef = null, joined = false, wantOpen = false;
  var backoff = 1000, reconnectTimer = null, hbTimer = null, sweepTimer = null, sendTimer = null, hideTimer = null;
  var latest = null, lastSent = 0, lastSentJson = '';
  var peers = Object.create(null);
  var listeners = [];
  var emitQueued = false;

  function peerCount() { return Object.keys(peers).length; }
  function sendEvery() { return Math.min(L.maxSendMs, L.baseSendMs + 60 * peerCount()); }

  function wsUrl() {
    return C.url.replace(/\/+$/, '').replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(C.anonKey) + '&vsn=1.0.0';
  }

  function raw(msg) {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify(msg)); return true; } catch (e) { return false; }
  }
  function push(event, payload) {
    ref++;
    return raw({ topic: topic, event: event, payload: payload, ref: String(ref), join_ref: joinRef });
  }
  function broadcast(event, payload) {
    if (!joined) return false;
    return push('broadcast', { type: 'broadcast', event: event, payload: payload });
  }

  function connect() {
    if (!ENABLED || ws || document.hidden) return;
    wantOpen = true;
    try { ws = new WebSocket(wsUrl()); } catch (e) { ws = null; scheduleReconnect(); return; }
    ws.onopen = function () {
      backoff = 1000;
      ref++; joinRef = String(ref);
      raw({
        topic: topic, event: 'phx_join', ref: joinRef, join_ref: joinRef,
        payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false }, access_token: C.anonKey }
      });
      hbTimer = setInterval(function () { ref++; raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(ref) }); }, L.heartbeatMs);
    };
    ws.onmessage = function (ev) {
      if (typeof ev.data !== 'string' || ev.data.length > L.maxMsgChars * 2) return;
      var m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.ref === joinRef) {
        if (m.payload && m.payload.status === 'ok') { joined = true; flush(true); report('joined'); }
        else { report('join_failed', { reason: String(m.payload && m.payload.response && m.payload.response.reason || 'unknown').slice(0, 120) }); closeSocket(); scheduleReconnect(); }
        return;
      }
      if (m.event === 'broadcast' && m.payload) onBroadcast(m.payload.event, m.payload.payload, ev.data.length);
      else if (m.event === 'phx_error' || m.event === 'phx_close') { closeSocket(); scheduleReconnect(); }
    };
    ws.onclose = function () { var was = !!ws; cleanupSocket(); if (was && wantOpen) scheduleReconnect(); };
    ws.onerror = function () { /* onclose follows and handles reconnect */ };
  }

  function cleanupSocket() {
    if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
    ws = null; joined = false;
  }
  function closeSocket() {
    var s = ws; cleanupSocket();
    if (s) { s.onclose = null; try { s.close(); } catch (e) { /* ignore */ } }
  }
  function scheduleReconnect() {
    if (!wantOpen || reconnectTimer || document.hidden) return;
    var wait = backoff + Math.random() * backoff * 0.3;
    backoff = Math.min(L.maxBackoffMs, backoff * 2);
    reconnectTimer = setTimeout(function () { reconnectTimer = null; connect(); }, wait);
  }

  // Incoming state from other players. Everything is size-checked and rate limited here,
  // and the island engine also clamps every number and cleans names before use.
  function onBroadcast(event, p, size) {
    if (!p || typeof p.id !== 'string' || p.id.length > 64 || p.id === me) return;
    if (event === 'bye') { if (peers[p.id]) { delete peers[p.id]; queueEmit(); } return; }
    if (event !== 's' || size > L.maxMsgChars || !p.d || typeof p.d !== 'object') return;
    var now = Date.now(), cur = peers[p.id];
    if (!cur) {
      if (peerCount() >= L.maxPeers) return;
      cur = peers[p.id] = { presence: null, t: 0, win: now, n: 0 };
    }
    if (now - cur.win > 1000) { cur.win = now; cur.n = 0; }
    if (++cur.n > L.maxInPerPeerPerSec) return;
    cur.presence = p.d; cur.t = now;
    queueEmit();
  }

  function queueEmit() {
    if (emitQueued) return;
    emitQueued = true;
    setTimeout(function () { emitQueued = false; emit(); }, 80);
  }
  function emit() {
    var list = [{ peer: me, isMe: true, sameTab: true, kind: 'viewer', presence: latest, guest: false }];
    Object.keys(peers).forEach(function (id) {
      var q = peers[id];
      if (q.presence) list.push({ peer: id, isMe: false, sameTab: false, kind: 'viewer', presence: q.presence, guest: false });
    });
    listeners.forEach(function (l) { try { l.cb({ peers: list }); } catch (e) { if (l.err) l.err(e); } });
  }

  function flush(force) {
    if (sendTimer) { clearTimeout(sendTimer); sendTimer = null; }
    if (!latest || !joined) return;
    var json = JSON.stringify(latest);
    if (json.length > L.maxMsgChars - 200) return;
    if (!force && json === lastSentJson && Date.now() - lastSent < L.keepAliveMs) return;
    if (broadcast('s', { id: me, d: latest })) { lastSent = Date.now(); lastSentJson = json; }
  }

  function sweep() {
    var now = Date.now(), gone = false;
    Object.keys(peers).forEach(function (id) { if (now - peers[id].t > L.peerTimeoutMs) { delete peers[id]; gone = true; } });
    if (gone) queueEmit();
    if (joined && latest && now - lastSent > L.keepAliveMs) flush(true);
  }

  function goAway() {
    if (joined) broadcast('bye', { id: me });
    wantOpen = false;
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    closeSocket();
    peers = Object.create(null);
    queueEmit();
  }

  document.addEventListener('visibilitychange', function () {
    if (!ENABLED || !listeners.length) return;
    if (document.hidden) {
      hideTimer = setTimeout(function () { hideTimer = null; goAway(); }, L.hiddenDisconnectMs);
    } else {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      wantOpen = true; connect();
    }
  });
  window.addEventListener('pagehide', function () { if (ENABLED) goAway(); });

  var room = {
    presence: function (state) {
      latest = state;
      var wait = sendEvery() - (Date.now() - lastSent);
      if (wait <= 0) flush(false);
      else if (!sendTimer) sendTimer = setTimeout(function () { sendTimer = null; flush(false); }, wait);
      return Promise.resolve();
    },
    onPeers: function (cb, onError) {
      listeners.push({ cb: cb, err: onError });
      return function () { listeners = listeners.filter(function (l) { return l.cb !== cb; }); };
    }
  };

  window.IslandRealtime = {
    enabled: function () { return ENABLED; },
    use: function (name) {
      if (!ENABLED || name !== 'room') return Promise.resolve(null);
      wantOpen = true;
      connect();
      if (!sweepTimer) sweepTimer = setInterval(sweep, 1000);
      return Promise.resolve(room);
    },
    // For tests and the runbook: a quick look at the adapter state.
    debug: function () { return { enabled: ENABLED, topic: topic, joined: joined, peers: peerCount(), sendEveryMs: sendEvery() }; }
  };
})();
