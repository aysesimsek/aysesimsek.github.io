{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { ink: css('--ink'), soft: css('--soft'), red: css('--red'), sage: css('--sage') };
  const fit = cv => {
    const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g, W, H };
  };
  const font = (w, px) => `${w} ${px}px "Schibsted Grotesk",system-ui,sans-serif`;

  /* I. Orchestra on a Raspberry Pi */
  const oc = document.getElementById('orch-c'), ob = document.getElementById('orch-play');
  let O = fit(oc), playing = !still, tPrev = 0, simT = 0;
  const MODELS = [
    { name: 'PyTorch', size: 98, lat: 1.73, err: 0.003, acc: '99.7%' },
    { name: 'MNN', size: 97.6, lat: 0.58, err: 0.003, acc: '99.7%' },
    { name: 'Quantised MNN', size: 24.6, lat: 0.34, err: 0.052, acc: '94.8%' }
  ];
  const WRONG = ['sitar?', 'viola?', 'guitar?', 'cello?'];
  let seed = 9;
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  MODELS.forEach(m => { m.notes = []; m.next = 0; m.count = 0; });
  const drawOrch = now => {
    const { g, W, H } = O, narrow = W < 520, left = narrow ? 112 : 170, right = 18, win = narrow ? 6 : 9;
    if (playing) simT += Math.min(0.05, (now - tPrev) / 1000);
    tPrev = now;
    MODELS.forEach(m => {
      while (m.next <= simT) { m.notes.push({ t: m.next, pitch: Math.floor(r() * 9), wrong: r() < m.err, lab: WRONG[Math.floor(r() * 4)] }); m.next += m.lat; m.count++; }
      m.notes = m.notes.filter(n => simT - n.t < win + 1);
    });
    g.clearRect(0, 0, W, H);
    const rowH = H / 3;
    MODELS.forEach((m, i) => {
      const top = i * rowH + rowH * 0.28, gap = rowH * 0.1;
      g.strokeStyle = 'rgba(163,157,147,.28)'; g.lineWidth = 1;
      for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(left, top + l * gap); g.lineTo(W - right, top + l * gap); g.stroke(); }
      g.fillStyle = i === 2 ? C.red : C.ink; g.font = font(600, narrow ? 13 : 15); g.fillText(narrow && i === 2 ? 'Quantised' : m.name, 10, top + gap * 0.8);
      g.fillStyle = C.soft; g.font = font(400, 13);
      g.fillText(narrow ? `${m.size} MB` : `${m.size} MB · ${m.lat} s`, 10, top + gap * 2.8);
      g.fillStyle = i === 2 ? 'rgba(255,91,58,.65)' : 'rgba(143,179,165,.55)';
      g.fillRect(10, top + gap * 3.6, (left - 26) * m.size / 98, 5);
      m.notes.forEach(n => {
        const x = W - right - (simT - n.t) / win * (W - right - left);
        if (x < left) return;
        const y = top + n.pitch * gap / 2;
        g.save(); g.translate(x, y); g.rotate(-0.35);
        g.beginPath(); g.ellipse(0, 0, 6, 4.2, 0, 0, 6.29); g.fillStyle = n.wrong ? C.red : C.ink; g.fill(); g.restore();
        g.strokeStyle = n.wrong ? C.red : C.ink; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x + 5.5, y); g.lineTo(x + 5.5, y - gap * 2.6); g.stroke();
        if (n.wrong && !narrow) { g.fillStyle = C.red; g.font = font(600, 12); g.fillText(n.lab, x - 14, top - 8); }
      });
      g.fillStyle = C.soft; g.font = font(400, 13); g.textAlign = 'right';
      g.fillText(`${m.count} frames · ${m.acc}`, W - right, top + gap * 4 + 22); g.textAlign = 'left';
    });
  };
  if (still) { simT = 9; MODELS.forEach(m => { while (m.next <= simT) { m.notes.push({ t: m.next, pitch: Math.floor(r() * 9), wrong: r() < m.err * 3, lab: WRONG[Math.floor(r() * 4)] }); m.next += m.lat; m.count++; } }); }
  ob.addEventListener('click', () => { playing = !playing; ob.textContent = playing ? 'Pause' : 'Play'; ob.setAttribute('aria-pressed', playing); });

  /* II. Galileo's ball, with and without air */
  const pc = document.getElementById('proj-c'), ang = document.getElementById('ang'), spd = document.getElementById('spd');
  const thB = document.getElementById('throw'), airB = document.getElementById('air');
  let P = fit(pc), air = true, flyT0 = -1e9, paths = null;
  const sim = (v0, th, k) => {
    const dt = 0.008, pts = [[0, 0]]; let vx = v0 * Math.cos(th), vy = v0 * Math.sin(th), x = 0, y = 0, t = 0, hmax = 0;
    while (t < 60) {
      const v = Math.hypot(vx, vy); vx += -k * v * vx * dt; vy += (-9.81 - k * v * vy) * dt;
      const nx = x + vx * dt, ny = y + vy * dt; t += dt;
      if (ny < 0) { const f = y / (y - ny); x = x + (nx - x) * f; y = 0; pts.push([x, 0]); break; }
      x = nx; y = ny; hmax = Math.max(hmax, y); pts.push([x, y]);
    }
    return { pts, range: x, hmax, t };
  };
  const recompute = () => {
    const th = +ang.value * Math.PI / 180, v0 = +spd.value;
    paths = { ideal: sim(v0, th, 0), drag: sim(v0, th, 0.005) };
    const a = paths.ideal, b = paths.drag;
    document.getElementById('proj-read').innerHTML =
      `<b>${spd.value} m/s</b> at <b>${ang.value}°</b>. Without air: lands at <b>${a.range.toFixed(0)} m</b> after ${a.t.toFixed(1)} s. ` +
      (air ? `With air friction: <b>${b.range.toFixed(0)} m</b>, ${Math.round((1 - b.range / a.range) * 100)}% shorter.` : 'Turn air friction on to see what Galileo left out.');
  };
  const drawProj = now => {
    const { g, W, H } = P, ml = 40, mr = 18, top = 22, bot = H - 34;
    const a = paths.ideal, b = paths.drag;
    const xmax = a.range * 1.04, ymax = Math.max(a.hmax, 1) * 1.15;
    const sx = (W - ml - mr) / xmax, sy = (bot - top) / ymax, s = Math.min(sx, sy * 1.0 > sx ? sx : sy);
    const X = x => ml + x * sx, Y = y => bot - y * sy;
    g.clearRect(0, 0, W, H);
    g.font = font(400, 13); g.fillStyle = C.soft;
    const step = xmax > 400 ? 100 : xmax > 150 ? 50 : xmax > 60 ? 20 : 10;
    for (let x = 0; x <= xmax; x += step) { g.fillStyle = 'rgba(38,52,58,1)'; g.fillRect(X(x), top, 1, bot - top); g.fillStyle = C.soft; g.fillText(x + ' m', X(x) - 10, H - 12); }
    g.fillStyle = 'rgba(236,230,220,.5)'; g.fillRect(ml - 10, bot, W - ml - mr + 10, 2);
    const line = (pts, col, w, dash, upto) => {
      g.setLineDash(dash); g.beginPath();
      const n = Math.max(2, Math.floor(pts.length * upto));
      for (let i = 0; i < n; i++) i ? g.lineTo(X(pts[i][0]), Y(pts[i][1])) : g.moveTo(X(pts[i][0]), Y(pts[i][1]));
      g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]);
    };
    const prog = still ? 1 : Math.max(0, Math.min(1, (now - flyT0) / 2600));
    line(a.pts, 'rgba(143,179,165,.75)', 1.6, [5, 5], 1);
    if (W > 420) { g.fillStyle = C.sage; g.font = font(600, 13); const m = a.pts[Math.floor(a.pts.length * 0.5)]; g.fillText('no air', X(m[0]) + 6, Y(m[1]) - 8); }
    if (air) {
      line(b.pts, C.red, 2.6, [], prog);
      const i = Math.min(b.pts.length - 1, Math.floor(b.pts.length * prog)), p = b.pts[i];
      g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, 6.29); g.fillStyle = C.red; g.shadowColor = C.red; g.shadowBlur = 14; g.fill(); g.shadowBlur = 0;
      if (prog >= 1 && W > 420) { g.fillStyle = C.red; g.font = font(600, 13); g.fillText(`${b.range.toFixed(0)} m`, X(b.range) - 14, bot - 12); }
    } else {
      const i = Math.min(a.pts.length - 1, Math.floor(a.pts.length * prog)), p = a.pts[i];
      g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, 6.29); g.fillStyle = C.ink; g.fill();
    }
    g.fillStyle = C.soft; g.font = font(600, 13); g.fillText(`${a.range.toFixed(0)} m`, X(a.range) - 40, bot - 12);
    const th = +ang.value * Math.PI / 180;
    g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), bot); g.lineTo(X(0) + 26 * Math.cos(th), bot - 26 * Math.sin(th)); g.stroke();
  };
  const throwIt = () => { recompute(); flyT0 = performance.now(); };
  ang.addEventListener('input', throwIt); spd.addEventListener('input', throwIt);
  thB.addEventListener('click', throwIt);
  airB.addEventListener('click', () => { air = !air; airB.classList.toggle('on', air); airB.setAttribute('aria-pressed', air); airB.textContent = air ? 'Air friction on' : 'Air friction off'; throwIt(); });
  recompute();

  const loop = now => { drawOrch(now); drawProj(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target === pc) throwIt(); }), { threshold: 0.5 });
  io.observe(pc);
  new ResizeObserver(() => { O = fit(oc); P = fit(pc); }).observe(document.body);
}

/* PhD: forty runs forking like a river */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { ink: css('--ink'), soft: css('--soft'), red: css('--red'), sage: css('--sage') };
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * r()); };
  const fit = cv => { const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g, W, H }; };
  const font = (w, px) => `${w} ${px}px "Schibsted Grotesk",system-ui,sans-serif`;
  const frames = new Set();
  const tick = now => { frames.forEach(f => f(now)); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);

    const rc = document.getElementById('river-c'), CL = 'rgba(143,179,165,.38)';
    let R = fit(rc), runs = [], born = 0, seedN = (() => { try { let s = +JSON.parse(localStorage.getItem('siteSeed') || '0'); if (!s) { s = 1 + Math.floor(Math.random() * 99998); localStorage.setItem('siteSeed', JSON.stringify(s)); } return s; } catch (e) { return 1 + Math.floor(Math.random() * 99998); } })() % 9973, best = 0, vis = true;
    let once = false;
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !once) { once = true; born = performance.now(); } }).observe(rc);
    new ResizeObserver(() => { R = fit(rc); }).observe(rc);
    const makeRuns = () => {
      const r = rng(seedN * 7919 + 1);
      runs = [];
      for (let i = 0; i < 40; i++) {
        const fin = 0.78 + r() * 0.12, tau = 0.10 + r() * 0.16, pts = [];
        let w = 0;
        for (let k = 0; k <= 90; k++) {
          const t = k / 90;
          w = w * 0.8 + gauss(r) * 0.012 * (1 - 0.7 * t);
          pts.push([t, 0.12 + (fin - 0.12) * (1 - Math.exp(-t / tau)) + w]);
        }
        pts[90][1] = fin;
        runs.push({ fin, pts, ph: r() });
      }
      best = runs.reduce((b, x, i) => x.fin > runs[b].fin ? i : b, 0);
      born = performance.now();
      const f = runs.map(x => x.fin), lo = Math.min(...f), hi = Math.max(...f);
      document.getElementById('river-read').innerHTML = `Same model, same data, forty seeds. Best run <b>${(hi * 100).toFixed(1)}%</b>, worst <b>${(lo * 100).toFixed(1)}%</b>. Which one would you report?`;
    };
    const drawRiver = now => {
      if (!vis) return;
      const { g, W, H } = R, narrow = W < 560;
      const ml = narrow ? 16 : 40, mr = narrow ? 92 : 150, top = H * 0.1, bot = H * 0.92;
      const x = t => ml + t * (W - ml - mr), y = v => bot - (v - 0.1) / 0.82 * (bot - top);
      const grow = still ? 1 : Math.min(1, (now - born) / 2400), n = Math.max(2, Math.round(grow * 90));
      g.clearRect(0, 0, W, H);
      runs.forEach((r, i) => {
        if (i === best) return;
        g.beginPath(); r.pts.slice(0, n + 1).forEach(([t, v], k) => k ? g.lineTo(x(t), y(v)) : g.moveTo(x(t), y(v)));
        g.strokeStyle = CL; g.lineWidth = 1.1; g.stroke();
      });
      const b = runs[best];
      g.beginPath(); b.pts.slice(0, n + 1).forEach(([t, v], k) => k ? g.lineTo(x(t), y(v)) : g.moveTo(x(t), y(v)));
      g.strokeStyle = C.red; g.lineWidth = 2.4; g.shadowColor = C.red; g.shadowBlur = 12; g.stroke(); g.shadowBlur = 0;
      if (grow >= 1) {
        runs.forEach((r, i) => {
          const p = ((now / 5200 + r.ph) % 1), k = Math.floor(p * 90), [t, v] = r.pts[k];
          g.beginPath(); g.arc(x(t), y(v), i === best ? 3 : 1.8, 0, 6.29);
          g.fillStyle = i === best ? C.red : 'rgba(236,230,220,.7)'; g.fill();
        });
        const f = runs.map(r => r.fin), lo = Math.min(...f), hi = Math.max(...f), bx = W - mr + 14;
        g.strokeStyle = C.ink; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(bx - 5, y(hi)); g.lineTo(bx, y(hi)); g.lineTo(bx, y(lo)); g.lineTo(bx - 5, y(lo)); g.stroke();
        g.font = font(600, 14); g.fillStyle = C.ink; g.textAlign = 'left';
        g.fillText(((hi - lo) * 100).toFixed(1) + ' pts', bx + 8, (y(hi) + y(lo)) / 2);
        if (!narrow) { g.font = font(400, 13); g.fillStyle = C.soft; g.fillText('apart, by chance', bx + 8, (y(hi) + y(lo)) / 2 + 18); }
      }
    };
    makeRuns();
    frames.add(drawRiver);
    document.getElementById('retrain').addEventListener('click', () => { seedN++; makeRuns(); window.reseedTitle && window.reseedTitle(); });
}

/* BSc: Turkish as Lego */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { ink: css('--ink'), soft: css('--soft'), red: css('--red'), sage: css('--sage'), line: css('--line') };
  const fit = cv => { const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g, W, H }; };
  const WORDS = [
    [['kitap', 'book'], ['lar', 'books'], ['ım', 'my books'], ['dan', 'from my books']],
    [['çay', 'tea'], ['cı', 'tea maker'], ['lar', 'tea makers'], ['ımız', 'our tea makers'], ['dan', 'from our tea makers'], ['mış', 'apparently one of our tea makers']],
    [['öğren', 'learn'], ['ci', 'student'], ['ler', 'students'], ['im', 'my students'], ['den', 'from my students'], ['miş', 'apparently from my students']],
    [['göz', 'eye'], ['lük', 'glasses'], ['çü', 'optician'], ['ler', 'opticians'], ['imiz', 'our opticians'], ['den', 'from our opticians']],
    [['ölç', 'measure'], ['e', 'be able to measure'], ['me', 'be unable to measure'], ['dik', 'that we could not measure'], ['ler', 'the things we could not measure'], ['imiz', 'the things of ours we could not measure']],
    [['ev', 'house'], ['ler', 'houses'], ['imiz', 'our houses'], ['de', 'in our houses'], ['ki', 'the ones in our houses'], ['ler', 'the ones that are in our houses']],
    [['Çekoslovakya', 'Czechoslovakia'], ['lı', 'Czechoslovak'], ['laş', 'become Czechoslovak'], ['tır', 'make Czechoslovak'], ['ama', 'fail to make Czechoslovak'], ['dık', 'whom we failed to make Czechoslovak'], ['lar', 'those we failed to make Czechoslovak'], ['ımız', 'those of ours we failed to make Czechoslovak'], ['dan', 'one of those we failed to make Czechoslovak'], ['mış', 'reportedly one of those we failed to make Czechoslovak'], ['sınız', 'you are reportedly one of those we could not make Czechoslovak']]
  ];
  const COLS = ['#8fb3a5', '#ff5b3a', '#e7c46a', '#7fa7d9', '#c48fd1'];
  const cv = document.getElementById('bsc-c'), read = document.getElementById('bsc-read');
  let S = fit(cv), wi = 0, shown = 1, dropAt = 0, auto = !still, lastAuto = 0;
  const words = t => t.replace(/[?,]/g, '').split(/\s+/).filter(Boolean).length;
  const wrap = (g, text, maxW) => { const out = []; let cur = ''; text.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); out.push(cur); return out; };
  const setRead = () => {
    const parts = WORDS[wi], m = parts[shown - 1][1], n = words(m);
    read.innerHTML = shown >= parts.length
      ? `One Turkish word, <b>${n}</b> English word${n > 1 ? 's' : ''}. My first paper taught a computer to take these apart.`
      : `Piece <b>${shown}</b> of <b>${parts.length}</b>. One Turkish word so far, ${n} in English.`;
  };
  const snap = () => { const parts = WORDS[wi]; if (shown < parts.length) { shown++; dropAt = performance.now(); } else { wi = (wi + 1) % WORDS.length; shown = 1; dropAt = performance.now(); } setRead(); };
  const nextWord = () => { wi = (wi + 1) % WORDS.length; shown = 1; dropAt = performance.now(); setRead(); };
  const draw = now => {
    const { g, W, H } = S, parts = WORDS[wi], narrow = W < 420;
    const frac = still ? 1 : Math.max(0, Math.min(1, (now - dropAt) / 420)), ease = 1 - (1 - frac) ** 3;
    g.clearRect(0, 0, W, H);
    const base = narrow ? 22 : 26;
    g.font = `700 ${base}px "Schibsted Grotesk",system-ui`;
    const widths = parts.map(p => g.measureText(p[0]).width + (narrow ? 20 : 28)), total = widths.reduce((a, b) => a + b, 0), sc = Math.min(1, (W - 28) / total);
    let x = (W - total * sc) / 2;
    const h = 58 * sc, y = H * 0.24;
    parts.forEach((p, i) => {
      const w = widths[i] * sc - 4;
      if (i >= shown) {
        g.setLineDash([4, 4]); g.strokeStyle = C.line; g.lineWidth = 1.5; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 6) : g.rect(x, y, w, h); g.stroke(); g.setLineDash([]);
      } else {
        const last = i === shown - 1 && shown > 1, d = last ? ease : 1, yy = y - (1 - d) * 70;
        g.globalAlpha = 0.3 + 0.7 * d; g.fillStyle = COLS[i % COLS.length];
        g.beginPath(); g.roundRect ? g.roundRect(x, yy, w, h, 6) : g.rect(x, yy, w, h); g.fill();
        const studs = Math.max(1, Math.round(w / (30 * sc)));
        for (let k = 0; k < studs; k++) { const sx = x + (w / studs) * (k + 0.5) - 8 * sc; g.beginPath(); g.roundRect ? g.roundRect(sx, yy - 8 * sc, 16 * sc, 9 * sc, 2) : g.rect(sx, yy - 8 * sc, 16 * sc, 9 * sc); g.fill(); }
        g.fillStyle = '#0d1517'; g.font = `700 ${Math.round(base * sc)}px "Schibsted Grotesk",system-ui`; g.textAlign = 'center'; g.fillText(p[0], x + w / 2, yy + h * 0.66);
        g.globalAlpha = 1;
      }
      x += w + 4;
    });
    const word = parts.slice(0, shown).map(p => p[0]).join('');
    g.textAlign = 'center'; g.fillStyle = C.ink;
    let fs = narrow ? 24 : 30; g.font = `italic 400 ${fs}px "Fraunces",Georgia,serif`;
    while (g.measureText(word).width > W - 24 && fs > 12) { fs--; g.font = `italic 400 ${fs}px "Fraunces",Georgia,serif`; }
    const wy = y + h + (narrow ? 50 : 62);
    g.fillText(word, W / 2, wy);
    g.fillStyle = C.soft; g.font = `400 ${narrow ? 14 : 16}px "Schibsted Grotesk",system-ui`;
    wrap(g, `"${parts[shown - 1][1]}"`, W - 40).forEach((l, k) => g.fillText(l, W / 2, wy + 30 + k * 22));
    const n = words(parts[shown - 1][1]), done = shown >= parts.length;
    g.font = `600 ${narrow ? 11 : 12}px ui-monospace,Menlo,monospace`; g.fillStyle = done ? C.red : C.sage;
    g.fillText(`1 TURKISH WORD  =  ${n} ENGLISH WORD${n > 1 ? 'S' : ''}`, W / 2, H - 18);
    if (auto && now - lastAuto > (done ? 2600 : 1000)) { lastAuto = now; snap(); }
  };
  const loop = now => { draw(now); requestAnimationFrame(loop); };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); dropAt = lastAuto = performance.now(); requestAnimationFrame(loop); } }).observe(cv);
  document.getElementById('bsc-snap').addEventListener('click', () => { auto = false; snap(); });
  document.getElementById('bsc-next').addEventListener('click', () => { auto = false; nextWord(); });
  new ResizeObserver(() => { S = fit(cv); }).observe(cv);
  setRead();
}
