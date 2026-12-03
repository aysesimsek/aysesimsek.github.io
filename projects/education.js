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
    const prog = still ? 1 : Math.min(1, (now - flyT0) / 2600);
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
