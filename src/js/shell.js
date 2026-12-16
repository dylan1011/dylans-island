/*
 * Page shell. Runs after the island engine.
 * - Text resume mode: /?static=1, no WebGL, or the engine failed to start.
 * - Share button (native share sheet, or copy link).
 * - Small banner API used by perf.js.
 * - Vercel Web Analytics / Speed Insights queues (scripts load from /_vercel/*).
 */
(function () {
  'use strict';

  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };

  var REASONS = {
    request: 'This is the text version of Dylan\'s Island.',
    webgl: 'Your browser cannot show the 3D island, so here is the text version.',
    boot_failed: 'The 3D island could not start, so here is the text version.'
  };
  var staticShown = false;

  function showStatic(reason) {
    if (staticShown) return;
    staticShown = true;
    document.documentElement.classList.add('static-mode');
    var r = document.getElementById('rsReason');
    if (r) r.textContent = REASONS[reason] || REASONS.request;
    var island = document.getElementById('rsIsland');
    if (island && reason !== 'request') island.hidden = true;
    if (reason !== 'request' && window.IslandMonitor) window.IslandMonitor.event('static_fallback', { reason: reason });
    window.scrollTo(0, 0);
  }

  function banner(text, actionLabel, onAction) {
    var old = document.querySelector('.island-banner');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'island-banner';
    el.setAttribute('role', 'status');
    var span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);
    if (actionLabel && onAction) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = actionLabel;
      b.addEventListener('click', onAction);
      el.appendChild(b);
    }
    document.body.appendChild(el);
    return el;
  }

  window.IslandShell = { showStatic: showStatic, banner: banner };

  var print = document.getElementById('rsPrint');
  if (print) print.addEventListener('click', function () { window.print(); });

  var share = document.getElementById('bShare');
  if (share) {
    share.addEventListener('click', function () {
      var url = location.origin + '/';
      var data = { title: document.title, text: 'Walk around Dylan Butelho\'s 3D portfolio island.', url: url };
      if (navigator.share) {
        navigator.share(data).catch(function () { /* user closed the sheet */ });
        return;
      }
      var done = function (msg) { var b = banner(msg); setTimeout(function () { b.remove(); }, 2200); };
      try {
        navigator.clipboard.writeText(url).then(function () { done('Link copied 🔗'); }, function () { done(url); });
      } catch (e) { done(url); }
    });
  }

  // app.js runs before this file (deferred scripts keep their order). If WebGL is missing,
  // or the engine did not finish starting, show the text resume instead of a blank page.
  if (/[?&]static=1(&|$)/.test(location.search)) showStatic('request');
  else if (window.__islandFallback) showStatic(window.__islandFallback);
  else if (!window.__islandBooted) showStatic('boot_failed');

  if (!navigator.onLine) banner('You are offline. The island still works, but other players will not show up.');
})();
