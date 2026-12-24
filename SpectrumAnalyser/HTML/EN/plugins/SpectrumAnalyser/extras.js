// Studio extras: hover readout, track average, spectrogram, meters, image export.
(function () {
  var opt = { meters: false, avg: false, gram: 'off' };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('saExtras') || '{}')); } catch (e) {}
  var mouse = null, nodes = null, k = [], avg = {}, blocks = [], clip = 0, track = null;
  var gram = document.createElement('canvas'), last = 0, lastX = 0, head = '', previous = null, st = null;
  gram.width = 900; gram.height = 256;

  // ITU-R BS.1770 K-weighting, derived for the context's sample rate.
  function kChain(ac, from) {
    var K = Math.tan(Math.PI * 1681.974450955533 / ac.sampleRate), Q = 0.7071752369554196;
    var Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
    var shelf = ac.createIIRFilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0],
      [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]);
    K = Math.tan(Math.PI * 38.13547087602444 / ac.sampleRate); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K;
    var high = ac.createIIRFilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]);
    var an = ac.createAnalyser(); an.fftSize = 32768;
    from.connect(shelf); shelf.connect(high); high.connect(an);
    return an;
  }
  function samples(an) { var a = new Float32Array(an.fftSize); an.getFloatTimeDomainData(a); return a; }
  function power(an) { var a = samples(an), s = 0; for (var i = 0; i < a.length; i++) s += a[i] * a[i]; return s / a.length; }
  function lufs(p) { return -0.691 + 10 * Math.log10(p + 1e-12); }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function integrated() {
    var g = blocks.filter(function (p) { return lufs(p) > -70; });
    if (!g.length) return -Infinity;
    var gate = lufs(mean(g)) - 10;
    return lufs(mean(g.filter(function (p) { return lufs(p) > gate; })));
  }
  function spectrum(an) { var a = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(a); return a; }
  function bin(data, f) { return Math.min(data.length - 1, Math.max(1, Math.round(f / (st.ac.sampleRate / 2) * data.length))); }
  function num(v) { return isFinite(v) ? v.toFixed(1) : '-'; }

  // Ten times a second: averages, loudness blocks and one spectrogram slice.
  function sample() {
    [['', st.mono], ['L', st.L], ['R', st.R]].forEach(function (c) {
      var d = spectrum(c[1]), a = avg[c[0]] || (avg[c[0]] = { sum: new Float64Array(d.length), n: 0 });
      for (var i = 0; i < d.length; i++) a.sum[i] += Math.pow(10, Math.max(d[i], -160) / 10);
      a.n++;
    });
    blocks.push(power(k[0]) + power(k[1]));
    var g = gram.getContext('2d'), d = spectrum(st.mono), top = Math.min(st.cfg.hiResRange ? 48000 : 22050, st.ac.sampleRate / 2);
    var x = st.dur > 0 ? Math.floor(st.pos / st.dur * gram.width) : gram.width - 2, w = 2;
    if (st.dur > 0) { if (x > lastX && x - lastX < 12) { w = x - lastX; x = lastX; } lastX = x + w; }
    else g.drawImage(gram, -2, 0);
    for (var y = 0; y < gram.height; y++) {
      var hi = bin(d, 20 * Math.pow(top / 20, 1 - y / gram.height)), lo = bin(d, 20 * Math.pow(top / 20, 1 - (y + 1) / gram.height)), m = -200;
      for (var i = lo; i <= hi; i++) m = Math.max(m, d[i]);
      var v = Math.max(0, Math.min(1, (m - st.cfg.minDb) / (st.cfg.maxDb - st.cfg.minDb)));
      g.fillStyle = 'hsl(' + (260 - 220 * v) + ',90%,' + (v * 62) + '%)';
      g.fillRect(x, y, w, 1);
    }
  }
  function box(ctx, lines, x, y) {
    ctx.font = '12px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    var w = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; })) + 16;
    x = Math.min(x, st.w - w - 4);
    ctx.fillStyle = 'rgba(8,12,18,0.85)'; ctx.fillRect(x, y, w, lines.length * 16 + 10);
    ctx.fillStyle = '#e8f4ff'; lines.forEach(function (l, i) { ctx.fillText(l, x + 8, y + 6 + i * 16); });
  }
  function averageLine(ctx, b) {
    var a = avg[b.lbl];
    if (!a || /mirror|wing/.test(b.mode)) return;
    ctx.beginPath(); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1.5;
    for (var x = 0; x <= b.uW; x += 3) {
      var f = Math.pow(10, b.lMin + x / b.uW * (b.lMax - b.lMin));
      var db = 10 * Math.log10(a.sum[bin(a.sum, f)] / a.n) + Math.log2(f / 500) * st.cfg.tiltDb;
      var y = b.pT + b.uH * (1 - Math.max(0, Math.min(1, (db - st.cfg.minDb) / (st.cfg.maxDb - st.cfg.minDb))));
      if (x) ctx.lineTo(b.pL + x, y); else ctx.moveTo(b.pL, y);
    }
    ctx.stroke();
  }
  function readout(ctx) {
    var b = st.bands.filter(function (b) { return mouse.x >= b.pL && mouse.x <= b.pL + b.uW && mouse.y >= b.pT && mouse.y <= b.pT + b.uH; })[0];
    if (!b || /mirror|wingL|wingR/.test(b.mode)) return;
    var t = (mouse.x - b.pL) / b.uW, f = Math.pow(10, b.lMin + t * (b.lMax - b.lMin));
    var an = b.lbl === 'L' ? st.L : b.lbl === 'R' ? st.R : st.mono, d = spectrum(an), a = avg[b.lbl];
    var lines = [f < 1000 ? f.toFixed(0) + ' Hz' : (f / 1000).toFixed(2) + ' kHz', 'now  ' + num(d[bin(d, f)]) + ' dB'];
    if (a) lines.push('avg  ' + num(10 * Math.log10(a.sum[bin(a.sum, f)] / a.n)) + ' dB');
    var n = st.cfg.numBars === 8192 ? 0 : st.cfg.numBars, p = n && b.pk[Math.min(n - 1, Math.floor(t * n))];
    if (p > 0) lines.push('peak ' + num(st.cfg.minDb + p * (st.cfg.maxDb - st.cfg.minDb) - Math.log2(f / 500) * st.cfg.tiltDb) + ' dB');
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(mouse.x, b.pT, 1, b.uH);
    box(ctx, lines, mouse.x + 12, Math.min(mouse.y, st.h - 80));
  }
  function meters(ctx) {
    var l = samples(st.L), r = samples(st.R), lr = 0, ll = 0, rr = 0, pk = 0;
    for (var i = 0; i < l.length; i++) {
      lr += l[i] * r[i]; ll += l[i] * l[i]; rr += r[i] * r[i];
      pk = Math.max(pk, Math.abs(l[i]), Math.abs(r[i]));
    }
    clip = Math.max(clip, pk);
    box(ctx, ['Momentary  ' + num(lufs(power(k[0]) + power(k[1]))) + ' LUFS', 'Integrated ' + num(integrated()) + ' LUFS',
      'Max peak   ' + num(20 * Math.log10(clip)) + ' dBFS' + (clip >= 0.999 ? '  CLIP' : ''),
      'Correlation ' + (ll && rr ? (lr / Math.sqrt(ll * rr)).toFixed(2) : '-')], st.w, 8);
  }
  // The spectrogram has its own panel, lined up with the graphs above it.
  function gramPanel(ctx) {
    if (!st.bands.length) return;
    var x = Math.min.apply(null, st.bands.map(function (b) { return b.pL; }));
    var w = Math.max.apply(null, st.bands.map(function (b) { return b.pL + b.uW; })) - x;
    var full = opt.gram === 'full', y = full ? 8 : st.h - window.saReserve + 6, h = st.h - y - 6;
    ctx.fillStyle = '#000'; ctx.fillRect(x, y, w, h);
    ctx.drawImage(gram, x, y, w, h);
    if (st.dur > 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + w * Math.min(1, st.pos / st.dur), y, 1, h); }
    var top = Math.min(st.cfg.hiResRange ? 48000 : 22050, st.ac.sampleRate / 2);
    ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.6)';
    [100, 1000, 10000].forEach(function (f) { ctx.fillText(f < 1000 ? f + 'Hz' : f / 1000 + 'kHz', x + 4, y + h * (1 - Math.log(f / 20) / Math.log(top / 20))); });
  }
  function snapshot() {
    var c = document.createElement('canvas'), src = st.ctx.canvas; c.width = src.width; c.height = src.height + 60;
    var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, 0, 60); g.fillStyle = '#fff'; g.font = '24px sans-serif'; g.fillText(head, 16, 38);
    return c;
  }
  function save(c) {
    if (!c) return;
    var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'spectrum-' + Date.now() + '.png'; a.click();
  }
  window.saExtras = function (s) {
    st = s;
    if (!nodes) { nodes = true; k = [kChain(s.ac, s.L), kChain(s.ac, s.R)]; }
    if (s.track !== null && s.track !== track) {
      if (track !== null) previous = snapshot();
      track = s.track; avg = {}; blocks = []; clip = 0; lastX = 0;
      gram.getContext('2d').clearRect(0, 0, gram.width, gram.height);
    }
    var now = performance.now();
    if (s.playing && now - last >= 100) {
      last = now; sample();
      head = ['sa-title', 'sa-artist', 'sa-fmt'].map(function (id) { return (document.getElementById(id) || {}).textContent; }).join('  |  ');
    }
    var ctx = s.ctx; ctx.save();
    window.saReserve = opt.gram === 'strip' ? Math.round(s.h * 0.28) : 0;
    if (opt.gram !== 'off') gramPanel(ctx);
    if (opt.avg && opt.gram !== 'full') s.bands.forEach(function (b) { averageLine(ctx, b); });
    if (opt.meters) meters(ctx);
    if (mouse && opt.gram !== 'full') readout(ctx);
    ctx.restore();
  };

  var drawer = document.getElementById('sa-drawer'), canvas = document.getElementById('sa-visualizer');
  function row(label, html) {
    var d = document.createElement('div'); d.className = 'sa-row'; d.innerHTML = '<label>' + label + '</label>' + html;
    drawer.appendChild(d); return d.lastChild;
  }
  function bind(el, key, prop) {
    el[prop] = opt[key];
    el.onchange = function () { opt[key] = el[prop]; try { localStorage.setItem('saExtras', JSON.stringify(opt)); } catch (e) {} };
  }
  bind(row('Studio Meters', '<input type="checkbox">'), 'meters', 'checked');
  bind(row('Track Average', '<input type="checkbox">'), 'avg', 'checked');
  bind(row('Spectrogram', '<select><option value="off">Off</option><option value="strip">Strip</option><option value="full">Full</option></select>'), 'gram', 'value');
  row('Save Image (S)', '<button type="button" class="sa-btn">Save</button>').onclick = function () { if (st) save(snapshot()); };
  row('Last Track (Shift+S)', '<button type="button" class="sa-btn">Save</button>').onclick = function () { save(previous); };
  canvas.addEventListener('mousemove', function (e) { var r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
  canvas.addEventListener('mouseleave', function () { mouse = null; });
  document.addEventListener('keydown', function (e) {
    if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT/.test(e.target.tagName) && st) save(e.shiftKey ? previous : snapshot());
  });
})();
