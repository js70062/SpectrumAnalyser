// Eye candy: album colours, phosphor trails, glow and reflection, ridgeline and ambient views.
(function () {
  var opt = { art: false, trails: false, glow: false, view: 'normal' };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('saCandy') || '{}')); } catch (e) {}
  var trail = document.createElement('canvas'), ridge = [], lastRidge = 0, artSrc = '', target = null, pulse = 0;
  var drawer = document.getElementById('sa-drawer'), info = document.getElementById('sa-track-info');

  // Three vivid colours from the cover: the strongest pixel in each third of the colour wheel.
  function palette(img) {
    var c = document.createElement('canvas'); c.width = c.height = 24;
    var g = c.getContext('2d'); g.drawImage(img, 0, 0, 24, 24);
    var d = g.getImageData(0, 0, 24, 24).data, best = [null, null, null], score = [-1, -1, -1];
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i], gr = d[i + 1], b = d[i + 2], max = Math.max(r, gr, b), s = max - Math.min(r, gr, b) + max * 0.3;
      var third = r === max ? 0 : gr === max ? 1 : 2;
      if (s > score[third]) { score[third] = s; var lift = 220 / Math.max(max, 1); best[third] = [r * lift, gr * lift, b * lift]; }
    }
    var found = best.filter(Boolean);
    return [0, 1, 2].map(function (i) { return best[i] || found[i % found.length]; });
  }
  function colours(s) {
    if (!opt.art || !s.art) { window.saPal = null; return; }
    if (s.art.src !== artSrc) { artSrc = s.art.src; try { target = palette(s.art); } catch (e) { target = null; } }
    if (!target) return;
    var now = window.saPal || target;
    window.saPal = target.map(function (c, i) { return c.map(function (v, j) { return now[i][j] + (v - now[i][j]) * 0.04; }); });
  }
  // Spectrum as n heights from 0 to 1, on a log frequency scale.
  function levels(s, an, lMin, lMax, n) {
    var d = new Float32Array(an.frequencyBinCount), out = []; an.getFloatFrequencyData(d);
    var at = function (i) { return Math.round(Math.pow(10, lMin + i / n * (lMax - lMin)) / (s.ac.sampleRate / 2) * d.length); };
    for (var i = 0; i < n; i++) {
      var lo = Math.min(d.length - 1, at(i)), hi = Math.min(d.length - 1, at(i + 1)), m = -200;
      for (var j = lo; j <= Math.max(lo, hi); j++) m = Math.max(m, d[j]);
      var db = m + Math.log2(Math.pow(10, lMin + i / n * (lMax - lMin)) / 500) * s.cfg.tiltDb;
      out.push(Math.max(0, Math.min(1, (db - s.cfg.minDb) / (s.cfg.maxDb - s.cfg.minDb))));
    }
    return out;
  }
  function path(g, v, x, base, w, h) {
    g.beginPath();
    for (var i = 0; i < v.length; i++) g[i ? 'lineTo' : 'moveTo'](x + i / (v.length - 1) * w, base - v[i] * h);
  }
  function tint(t) {
    var p = window.saPal || [[0, 223, 216], [90, 130, 255], [190, 80, 235]], a = t < 0.5 ? p[0] : p[1], b = t < 0.5 ? p[1] : p[2], f = (t % 0.5) * 2;
    if (t >= 1) f = 1;
    return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * f); }).join(',') + ')';
  }
  function sweep(g, x, w) {
    var gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, tint(0)); gr.addColorStop(0.5, tint(0.5)); gr.addColorStop(1, tint(1));
    return gr;
  }
  function trails(s) {
    var src = s.ctx.canvas;
    if (trail.width !== src.width || trail.height !== src.height) { trail.width = src.width; trail.height = src.height; }
    var g = trail.getContext('2d'), r = src.width / s.w;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(0, 0, trail.width, trail.height);
    g.globalCompositeOperation = 'source-over'; g.setTransform(r, 0, 0, r, 0, 0); g.lineWidth = 1.5;
    s.bands.forEach(function (b) {
      if (/mirror|wing/.test(b.mode)) return;
      var an = b.lbl === 'L' ? s.L : b.lbl === 'R' ? s.R : s.mono;
      path(g, levels(s, an, b.lMin, b.lMax, 240), b.pL, b.pT + b.uH, b.uW, b.uH);
      g.strokeStyle = sweep(g, b.pL, b.uW); g.stroke();
    });
    s.ctx.save(); s.ctx.globalCompositeOperation = 'lighter'; s.ctx.drawImage(trail, 0, 0, s.w, s.h); s.ctx.restore();
  }
  function glow(s, floor) {
    var c = s.ctx, src = c.canvas, r = src.width / s.w;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55; c.filter = 'blur(9px) contrast(1.5)';
    c.drawImage(src, 0, 0, src.width, floor * r, 0, 0, s.w, floor); c.restore();
    var room = window.saMirrorRoom || 0;
    if (!room) return;
    // Reflect the foot of each row of graphs, starting just below its frequency labels.
    var bottoms = s.bands.map(function (b) { return b.pT + b.uH; }).filter(function (y, i, all) { return all.indexOf(y) === i; });
    bottoms.forEach(function (y) {
      c.save(); c.translate(0, y + 18); c.scale(1, -1);
      c.globalAlpha = 0.28; c.filter = 'blur(2px)';
      c.drawImage(src, 0, (y - room) * r, src.width, room * r, 0, -room, s.w, room); c.restore();
    });
  }
  function ridgeline(s, floor) {
    var c = s.ctx, b = s.bands[0], now = performance.now();
    if (s.playing && now - lastRidge > 90) { lastRidge = now; ridge.push(levels(s, s.mono, b.lMin, b.lMax, 180)); if (ridge.length > 45) ridge.shift(); }
    c.fillStyle = '#05060a'; c.fillRect(0, 0, s.w, floor);
    ridge.forEach(function (v, i) {
      var age = (i + 1) / ridge.length, w = s.w * (0.55 + 0.4 * age), x = (s.w - w) / 2, base = floor * (0.3 + 0.66 * age);
      path(c, v, x, base, w, floor * 0.28);
      c.lineTo(x + w, base + 8); c.lineTo(x, base + 8); c.fillStyle = '#05060a'; c.fill();
      path(c, v, x, base, w, floor * 0.28);
      c.globalAlpha = 0.15 + 0.85 * age; c.strokeStyle = sweep(c, x, w); c.lineWidth = 1.6; c.stroke(); c.globalAlpha = 1;
    });
  }
  function ambient(s) {
    var c = s.ctx, v = levels(s, s.mono, Math.log10(30), Math.log10(16000), 96);
    var bass = v.slice(4, 20).reduce(function (a, b) { return a + b; }, 0) / 16;
    pulse = Math.max(bass, pulse * 0.92);
    c.fillStyle = '#04050a'; c.fillRect(0, 0, s.w, s.h);
    var glowing = c.createRadialGradient(s.w / 2, s.h / 2, 0, s.w / 2, s.h / 2, s.w * 0.6);
    glowing.addColorStop(0, tint(0.5)); glowing.addColorStop(1, '#04050a');
    c.globalAlpha = 0.08 + 0.3 * pulse * pulse; c.fillStyle = glowing; c.fillRect(0, 0, s.w, s.h);
    c.globalAlpha = 0.45; path(c, v, 0, s.h, s.w, s.h * 0.3); c.lineTo(s.w, s.h); c.lineTo(0, s.h); c.fillStyle = sweep(c, 0, s.w); c.fill(); c.globalAlpha = 1;
    if (s.art) {
      var size = Math.min(s.w, s.h) * (0.68 + 0.025 * pulse);
      c.shadowColor = tint(0); c.shadowBlur = 30 + 50 * pulse;
      c.drawImage(s.art, (s.w - size) / 2, (s.h - size) / 2, size, size); c.shadowBlur = 0;
    }
  }
  window.saCandy = function (s) {
    colours(s);
    var stacked = s.bands.some(function (b) { return b.pT > s.h * 0.25; });
    window.saMirrorRoom = opt.glow && opt.view === 'normal' ? Math.round(s.h * (stacked ? 0.09 : 0.14)) : 0;
    info.style.display = opt.view === 'ambient' ? 'none' : '';
    if (!s.bands.length) return;
    var floor = s.h - (window.saReserve || 0);
    s.ctx.save();
    if (opt.view === 'ambient') ambient(s);
    else if (opt.view === 'ridge') ridgeline(s, floor);
    else { if (opt.trails) trails(s); if (opt.glow) glow(s, floor); }
    s.ctx.restore();
  };

  function row(label, html, key, prop) {
    var d = document.createElement('div'); d.className = 'sa-row'; d.innerHTML = '<label>' + label + '</label>' + html; drawer.appendChild(d);
    var el = d.lastChild; el[prop] = opt[key];
    el.onchange = function () { opt[key] = el[prop]; ridge = []; try { localStorage.setItem('saCandy', JSON.stringify(opt)); } catch (e) {} };
  }
  row('Album Colours', '<input type="checkbox">', 'art', 'checked');
  row('Phosphor Trails', '<input type="checkbox">', 'trails', 'checked');
  row('Glow &amp; Reflection', '<input type="checkbox">', 'glow', 'checked');
  row('View', '<select><option value="normal">Analyser</option><option value="ridge">Ridgeline</option><option value="ambient">Ambient</option></select>', 'view', 'value');
})();
