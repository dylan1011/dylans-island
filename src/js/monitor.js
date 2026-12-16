/*
 * Client monitoring.
 * - Catches JS errors, failed script/style loads, unhandled promise rejections
 *   and CSP violations, and sends a small JSON report to /api/log.
 * - Errors are always sent. Info events (timings, perf changes) are sampled.
 * - Reports are de-duplicated and capped per page view, so a crash loop
 *   cannot flood the endpoint.
 * - No personal data: no IP, no name, no query string. Only the path.
 */
(function () {
  'use strict';

  var MAX_PER_PAGE = 25;
  var MAX_BYTES = 7000;
  var sent = 0;
  var seen = Object.create(null);

  function cfg() { return (window.ISLAND_CONFIG && window.ISLAND_CONFIG.monitoring) || {}; }
  function rid() {
    try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  }
  function cut(v, n) {
    v = String(v == null ? '' : v);
    return v.length > n ? v.slice(0, n) + '...' : v;
  }

  var sessionId = rid();

  function send(level, type, data) {
    var c = cfg();
    if (c.enabled === false || sent >= MAX_PER_PAGE) return;
    data = data || {};
    var key = type + '|' + data.message + '|' + data.source + '|' + data.line;
    if (seen[key]) return;
    seen[key] = 1;
    if (level !== 'error') {
      var rate = typeof c.sampleRate === 'number' ? c.sampleRate : 1;
      if (Math.random() >= rate) return;
    }
    sent++;
    var body = {
      v: 1,
      level: level,
      type: type,
      sessionId: sessionId,
      release: (window.ISLAND_CONFIG && window.ISLAND_CONFIG.release) || 'dev',
      path: location.pathname,
      ts: Date.now(),
      ua: cut(navigator.userAgent, 160),
      data: data
    };
    var json = JSON.stringify(body);
    if (json.length > MAX_BYTES) {
      body.data = { message: cut(data.message, 400), truncated: true };
      json = JSON.stringify(body);
    }
    var url = c.endpoint || '/api/log';
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([json], { type: 'application/json' }))) return;
    } catch (e) { /* fall through to fetch */ }
    try {
      fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: json, keepalive: true, credentials: 'same-origin' })
        .catch(function () {});
    } catch (e) { /* nothing else to do */ }
  }

  // Runtime errors (target is window) and resource load errors (target is the element).
  window.addEventListener('error', function (e) {
    var t = e && e.target;
    if (t && t !== window && (t.src || t.href)) {
      send('error', 'resource_error', { message: 'Failed to load ' + String(t.tagName || '').toLowerCase(), source: cut(t.src || t.href, 300) });
      return;
    }
    send('error', 'js_error', {
      message: cut(e.message, 500),
      source: cut(e.filename, 300),
      line: e.lineno,
      col: e.colno,
      stack: cut(e.error && e.error.stack, 2000)
    });
  }, true);

  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    send('error', 'unhandled_rejection', { message: cut((r && r.message) || r, 500), stack: cut(r && r.stack, 2000) });
  });

  document.addEventListener('securitypolicyviolation', function (e) {
    send('warn', 'csp_violation', { message: e.violatedDirective, source: cut(e.blockedURI, 300), line: e.lineNumber });
  });

  window.IslandMonitor = {
    sessionId: sessionId,
    event: function (name, data) {
      var d = { message: cut(name, 80) };
      if (data) for (var k in data) if (Object.prototype.hasOwnProperty.call(data, k)) d[k] = data[k];
      send('info', 'event', d);
    },
    error: function (err, context) {
      send('error', 'handled_error', { message: cut((err && err.message) || err, 500), stack: cut(err && err.stack, 2000), context: cut(context, 120) });
    },
    mark: function (name) {
      try { send('info', 'timing', { message: cut(name, 80), ms: Math.round(performance.now()) }); } catch (e) { /* ignore */ }
    }
  };
})();
