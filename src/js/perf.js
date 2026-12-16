/*
 * Adaptive quality and GPU resilience.
 * - Low-end devices (few cores, little memory, data saver) start at pixel ratio 1.
 * - Dynamic resolution: if the median frame time stays slow, lower the render
 *   resolution in small steps; raise it again after a long smooth stretch.
 * - Handles WebGL context loss: shows a banner and reports it.
 */
(function () {
  'use strict';

  var nav = navigator;
  var lowEnd = (nav.hardwareConcurrency || 8) <= 4 ||
    (nav.deviceMemory || 8) <= 4 ||
    !!(nav.connection && nav.connection.saveData);

  function report(name, data) { if (window.IslandMonitor) window.IslandMonitor.event(name, data); }

  window.IslandPerf = {
    lowEnd: lowEnd,
    pixelRatio: function () { return 1; },
    attach: function (renderer, opts) {
      var max = (opts && opts.max) || 1;
      var min = 0.6;
      var pr = lowEnd ? Math.min(1, max) : max;
      renderer.setPixelRatio(pr);
      window.IslandPerf.pixelRatio = function () { return pr; };

      var samples = [], last = performance.now(), goodSince = 0, coolUntil = 0;
      function set(v, why, p50) {
        pr = Math.round(v * 100) / 100;
        renderer.setPixelRatio(pr);
        coolUntil = performance.now() + 3000;
        report(why, { pixelRatio: pr, p50: Math.round(p50) });
      }
      function tick(now) {
        var dt = now - last; last = now;
        if (!document.hidden && dt < 250) samples.push(dt);
        if (samples.length >= 90) {
          samples.sort(function (a, b) { return a - b; });
          var p50 = samples[45];
          samples.length = 0;
          if (now > coolUntil) {
            if (p50 > 34 && pr > min) { goodSince = 0; set(Math.max(min, pr - 0.25), 'perf_downscale', p50); }
            else if (p50 < 18 && pr < max) {
              if (!goodSince) goodSince = now;
              else if (now - goodSince > 10000) { goodSince = 0; set(Math.min(max, pr + 0.25), 'perf_upscale', p50); }
            } else goodSince = 0;
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);

      var canvas = renderer.domElement, lostTimer = null;
      canvas.addEventListener('webglcontextlost', function (e) {
        e.preventDefault();
        report('webgl_context_lost');
        lostTimer = setTimeout(function () {
          if (window.IslandShell) window.IslandShell.banner('The 3D view was paused by your browser.', 'Reload', function () { location.reload(); });
        }, 2500);
      }, false);
      canvas.addEventListener('webglcontextrestored', function () {
        if (lostTimer) { clearTimeout(lostTimer); lostTimer = null; }
        report('webgl_context_restored');
      }, false);
    }
  };
})();
