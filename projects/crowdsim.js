{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { ink: css('--ink'), soft: css('--soft'), red: css('--red'), sage: css('--sage'), line: css('--line') };
  const fit = cv => {
    const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g, W, H };
  };
  const font = (w, px) => `${w} ${px}px "Schibsted Grotesk",system-ui,sans-serif`;
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const vis = new Map();
  const io = new IntersectionObserver(es => es.forEach(e => vis.set(e.target, e.isIntersecting)));
  const loop = (cv, f) => { io.observe(cv); const t = now => { if (vis.get(cv) !== false) f(now); requestAnimationFrame(t); }; requestAnimationFrame(t); };

  /* shared walking physics: drive to goal, push apart, a short relaxation time */
  const walk = (A, dt, goal, v0of) => {
    const cell = new Map(), key = (x, y) => (Math.floor(x) * 4096 + Math.floor(y));
    A.forEach(a => { const k = key(a.x, a.y); (cell.get(k) || cell.set(k, []).get(k)).push(a); });
    for (const a of A) {
      const [gx, gy] = goal(a), dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy) || 1, v0 = v0of(a);
      let fx = (v0 * dx / d - a.vx) / 0.5, fy = (v0 * dy / d - a.vy) / 0.5;
      a.n = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const L = cell.get(key(a.x + i, a.y + j)); if (!L) continue;
        for (const b of L) {
          if (b === a) continue;
          const ex = a.x - b.x, ey = a.y - b.y, r = Math.hypot(ex, ey) || 0.01;
          if (r < 1) a.n++;
          if (r < 0.75) { const f = 14 * (0.75 - r) / r + 2.5 * Math.exp((0.45 - r) / 0.12) / r; fx += ex * f; fy += ey * f; }
        }
      }
      a.vx += fx * dt; a.vy += fy * dt;
      const sp = Math.hypot(a.vx, a.vy), mx = 2.6; if (sp > mx) { a.vx *= mx / sp; a.vy *= mx / sp; }
    }
    for (const a of A) { a.x += a.vx * dt; a.y += a.vy * dt; }
  };

  /* I. The room: a stigmergic affect field */
  {
    const cv = document.getElementById('room-c'), read = document.getElementById('room-read');
    const WW = 24, HH = 15, GX = 48, GY = 30;
    let S = fit(cv), A = [], field = new Float32Array(GX * GY), wide = false, panic = true, t = 0, out = 0, last = 0, seed = 3, done = null, n0 = 90;
    const off = document.createElement('canvas'); off.width = GX; off.height = GY;
    const og = off.getContext('2d'), img = og.createImageData(GX, GY);
    const spawn = () => {
      const r = rng(seed++ * 977); A = [];
      while (A.length < n0) { const x = 1 + r() * 12, y = 1 + r() * (HH - 2); if (A.every(b => Math.hypot(b.x - x, b.y - y) > 0.7)) A.push({ x, y, vx: 0, vy: 0, n: 0 }); }
      t = 0; out = 0; done = null;
    };
    const half = () => wide ? 1.2 : 0.55;
    const fieldAt = (x, y) => { const i = Math.min(GX - 1, Math.max(0, Math.floor(x / WW * GX))), j = Math.min(GY - 1, Math.max(0, Math.floor(y / HH * GY))); return field[j * GX + i]; };
    const goal = a => [WW + 2, Math.max(HH / 2 - half() + 0.3, Math.min(HH / 2 + half() - 0.3, a.y))];
    const v0of = a => 1.34 * (panic ? 1 + 1.6 * Math.min(1, fieldAt(a.x, a.y)) : 1);
    const step = dt => {
      walk(A, dt, goal, v0of);
      for (const a of A) {
        if (a.x < 0.3) a.x = 0.3; if (a.y < 0.3) a.y = 0.3; if (a.y > HH - 0.3) a.y = HH - 0.3;
        const inDoor = Math.abs(a.y - HH / 2) < half() - 0.2;
        if (a.x > WW - 0.3 && !inDoor && a.x < WW + 0.2) { a.x = WW - 0.3; a.vx = Math.min(0, a.vx); }
      }
      const before = A.length; A = A.filter(a => a.x < WW + 1.5); out += before - A.length;
      const src = new Float32Array(GX * GY);
      for (const a of A) { if (a.x >= WW) continue; const i = Math.floor(a.x / WW * GX), j = Math.floor(a.y / HH * GY); src[j * GX + i] += Math.max(0, a.n - 2) * 0.3; }
      const nf = new Float32Array(GX * GY), D = 0.18, k = 0.05;
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
        const c = field[j * GX + i], l = field[j * GX + Math.max(0, i - 1)], r2 = field[j * GX + Math.min(GX - 1, i + 1)], u = field[Math.max(0, j - 1) * GX + i], d2 = field[Math.min(GY - 1, j + 1) * GX + i];
        nf[j * GX + i] = Math.max(0, c + dt * 4 * (D * (l + r2 + u + d2 - 4 * c) - k * c + src[j * GX + i]));
      }
      field = nf; t += dt;
      if (!A.length && done === null && out) done = t;
    };
    const draw = () => {
      const { g, W, H } = S, s = Math.min((W - 40) / (WW + 2), (H - 20) / HH), ox = (W - s * (WW + 2)) / 2 + 4, oy = (H - s * HH) / 2;
      const D = img.data;
      for (let i = 0; i < GX * GY; i++) { const v = Math.min(1, field[i]); D[i * 4] = 255; D[i * 4 + 1] = 91; D[i * 4 + 2] = 58; D[i * 4 + 3] = v * 210; }
      og.putImageData(img, 0, 0);
      g.clearRect(0, 0, W, H);
      g.imageSmoothingEnabled = true; g.drawImage(off, ox, oy, WW * s, HH * s);
      g.strokeStyle = 'rgba(236,230,220,.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ox + WW * s, oy + (HH / 2 - half()) * s); g.lineTo(ox + WW * s, oy); g.lineTo(ox, oy); g.lineTo(ox, oy + HH * s); g.lineTo(ox + WW * s, oy + HH * s); g.lineTo(ox + WW * s, oy + (HH / 2 + half()) * s); g.stroke();
      for (const a of A) { g.beginPath(); g.arc(ox + a.x * s, oy + a.y * s, Math.max(2, 0.24 * s), 0, 6.29); g.fillStyle = a.n > 4 ? C.ink : 'rgba(236,230,220,.6)'; g.fill(); }
      g.font = font(600, 12); g.fillStyle = C.soft; g.save(); g.translate(ox + WW * s + 14, oy + HH * s / 2); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.fillText('door', 0, 0); g.restore();
    };
    const say = () => {
      if (done !== null) read.innerHTML = `Everyone out in <b>${done.toFixed(1)} s</b>${panic ? ', feeling the field' : ', ignoring the field'}${wide ? ', wide door' : ''}. The red is what they left behind.`;
      else if (!A.length) read.innerHTML = 'Nobody left. The field remembers anyway, and fades at its own pace.';
      else read.innerHTML = `<b>${out}</b> of ${n0} out after <b>${t.toFixed(1)} s</b>.`;
    };
    spawn();
    loop(cv, now => {
      const n = still ? 60 : 1;
      for (let i = 0; i < n; i++) step(0.03);
      draw();
      if (now - last > 200) { say(); last = now; }
    });
    const btn = (id, fn) => document.getElementById(id).addEventListener('click', fn);
    btn('room-run', () => { field.fill(0); spawn(); });
    btn('room-wide', e => { wide = !wide; e.currentTarget.classList.toggle('on', wide); e.currentTarget.setAttribute('aria-pressed', wide); e.currentTarget.textContent = wide ? 'Narrow the door' : 'Widen the door'; field.fill(0); spawn(); });
    btn('room-panic', e => { panic = !panic; e.currentTarget.classList.toggle('on', panic); e.currentTarget.setAttribute('aria-pressed', panic); e.currentTarget.textContent = panic ? 'People feel the field' : 'People ignore the field'; field.fill(0); spawn(); });
    btn('room-empty', () => { A = []; done = null; out = 0; });
    new ResizeObserver(() => { S = fit(cv); }).observe(cv);
  }

  /* II. The alley: counter-flow and a one-way rule */
  {
    const cv = document.getElementById('alley-c'), read = document.getElementById('alley-read');
    const WW = 40, HH = 3.2, GX = 40, GY = 4;
    let S = fit(cv), A = [], oneWay = false, acc = 0, peak = 0, r = rng(71), dens = new Float32Array(GX * GY), last = 0;
    const add = dir => { const y = 0.4 + r() * (HH - 0.8), x = dir > 0 ? -0.5 : WW + 0.5; A.push({ x, y, vx: dir, vy: 0, dir, n: 0 }); };
    const goal = a => [a.dir > 0 ? WW + 5 : -5, a.y];
    const v0of = () => 1.2;
    const step = dt => {
      acc += dt;
      while (acc > 0.3) { acc -= 0.3; add(1); if (!oneWay) add(-1); }
      walk(A, dt, goal, v0of);
      for (const a of A) { if (a.y < 0.25) { a.y = 0.25; a.vy = Math.max(0, a.vy); } if (a.y > HH - 0.25) { a.y = HH - 0.25; a.vy = Math.min(0, a.vy); } }
      A = A.filter(a => a.x > -1.5 && a.x < WW + 1.5);
      if (A.length > 420) A.splice(0, A.length - 420);
      const d = new Float32Array(GX * GY);
      for (const a of A) { const i = Math.floor(a.x / WW * GX), j = Math.floor(a.y / HH * GY); if (i >= 0 && i < GX && j >= 0 && j < GY) d[j * GX + i] += 1 / ((WW / GX) * (HH / GY)); }
      for (let i = 0; i < d.length; i++) dens[i] = dens[i] * 0.93 + d[i] * 0.07;
    };
    const col = v => { const t = Math.min(1, v / 6); return `rgba(255,${Math.round(91 + 140 * Math.max(0, t - 0.6) / 0.4)},${Math.round(58 + 120 * Math.max(0, t - 0.8) / 0.2)},${(0.08 + 0.85 * t).toFixed(3)})`; };
    const draw = () => {
      const { g, W, H } = S, s = Math.min((W - 24) / WW, (H - 64) / HH), ox = (W - WW * s) / 2, oy = (H - HH * s) / 2 - 4;
      g.clearRect(0, 0, W, H);
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { g.fillStyle = col(dens[j * GX + i]); g.fillRect(ox + i * WW / GX * s, oy + j * HH / GY * s, WW / GX * s + 0.5, HH / GY * s + 0.5); }
      g.fillStyle = 'rgba(236,230,220,.5)'; g.fillRect(ox, oy - 3, WW * s, 3); g.fillRect(ox, oy + HH * s, WW * s, 3);
      for (const a of A) { g.beginPath(); g.arc(ox + a.x * s, oy + a.y * s, Math.max(1.4, 0.18 * s), 0, 6.29); g.fillStyle = a.dir > 0 ? C.ink : C.sage; g.fill(); }
      g.font = font(500, 12); g.textAlign = 'left'; g.fillStyle = C.ink; g.fillText('→ uphill stream', ox, oy + HH * s + 24);
      if (!oneWay) { g.textAlign = 'right'; g.fillStyle = C.sage; g.fillText('downhill stream ←', ox + WW * s, oy - 12); }
      g.textAlign = 'left';
    };
    loop(cv, now => {
      for (let i = 0; i < (still ? 40 : 2); i++) step(0.03);
      draw();
      if (now - last > 400) {
        last = now; let m = 0; for (const v of dens) m = Math.max(m, v);
        read.innerHTML = oneWay ? `One way. The collision is gone; peak density in the sketch <b>${m.toFixed(1)}</b> per m².` : `Two streams meet in the middle; peak density in the sketch <b>${m.toFixed(1)}</b> per m².`;
      }
    });
    document.getElementById('alley-one').addEventListener('click', e => { oneWay = !oneWay; const b = e.currentTarget; b.classList.toggle('on', oneWay); b.setAttribute('aria-pressed', oneWay); b.textContent = oneWay ? 'Back to two ways' : 'Make it one way'; if (oneWay) A = A.filter(a => a.dir > 0); });
    new ResizeObserver(() => { S = fit(cv); }).observe(cv);
  }

  /* III. The tipping point: stress and the spread between runs */
  {
    const cv = document.getElementById('tip-c'), tt = document.getElementById('tt'), read = document.getElementById('tip-read');
    let S = fit(cv);
    const TIP = 19.6, TMAX = 44;
    const M = t => 0.94 / (1 + Math.exp(-(t - 17) / 5.2)) - 0.03 * Math.exp(-t / 3);
    const X = t => 0.02 + 0.22 * Math.exp(-(((t - 7.6) / 1.6) ** 2)) + 0.75 * Math.exp(-(((t - 16.6) / 1.4) ** 2)) + 0.95 * Math.exp(-(((t - 19.5) / 0.9) ** 2)) + 0.17 * Math.exp(-(((t - 27) / 2) ** 2)) + 0.07 * (t > 22 ? 1 : 0);
    const XM = 1.05;
    const draw = () => {
      const { g, W, H } = S, t = +tt.value / 10, narrow = W < 520;
      const L = narrow ? 34 : 46, R = 16, T = 28, B = H - 40;
      const x = v => L + v / TMAX * (W - L - R), y = v => B - v * (B - T);
      g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,91,58,.13)'; g.fillRect(x(13.5), T, x(TIP) - x(13.5), B - T);
      g.strokeStyle = C.line; g.lineWidth = 1;
      for (let v = 0; v <= 1; v += 0.25) { g.beginPath(); g.moveTo(L, y(v)); g.lineTo(W - R, y(v)); g.stroke(); }
      g.fillStyle = C.soft; g.font = font(400, 11); g.textAlign = 'center';
      for (let s = 0; s <= 40; s += 10) g.fillText(`${s} s`, x(s), B + 16);
      const curve = (f, colr, w, upto, scale = 1) => { g.beginPath(); for (let s = 0; s <= upto; s += 0.1) { const yy = y(f(s) / scale); s ? g.lineTo(x(s), yy) : g.moveTo(x(s), yy); } g.strokeStyle = colr; g.lineWidth = w; g.stroke(); };
      curve(M, 'rgba(236,230,220,.18)', 2, TMAX); curve(X, 'rgba(255,91,58,.18)', 2, TMAX, XM);
      curve(M, C.ink, 2.4, t); curve(X, C.red, 2.6, t, XM);
      g.setLineDash([4, 4]); g.strokeStyle = 'rgba(236,230,220,.6)'; g.beginPath(); g.moveTo(x(TIP), T); g.lineTo(x(TIP), B); g.stroke(); g.setLineDash([]);
      g.textAlign = 'left'; g.font = font(600, 12); g.fillStyle = C.ink; g.fillText(narrow ? 'tip' : 'tipping point', x(TIP) + 6, T + 12);
      g.fillStyle = C.red; g.fillText(narrow ? 'warn' : 'warning window', x(13.5) + 4, T + 12);
      g.textAlign = 'left'; g.font = font(600, 12);
      g.fillStyle = C.ink; g.fillText('mean stress', x(31), y(M(31)) - 10);
      g.fillStyle = C.red; g.fillText('spread between runs', x(narrow ? 22.5 : 21.5), y(X(16.6) / XM) + 4);
      g.beginPath(); g.arc(x(t), y(M(t)), 5, 0, 6.29); g.fillStyle = C.ink; g.fill();
      g.beginPath(); g.arc(x(t), y(X(t) / XM), 5, 0, 6.29); g.fillStyle = C.red; g.fill();
      const m = M(t);
      read.innerHTML = t < 13.5 ? `At ${t.toFixed(0)} s the crowd looks fine: mean stress <b>${Math.round(m * 100)}%</b>. Nothing to see. Yet.`
        : t < TIP ? `At ${t.toFixed(0)} s mean stress is only <b>${Math.round(m * 100)}%</b>, but the spread between runs is already at <b>${Math.round(X(t) / XM * 100)}%</b> of its peak. This is the moment to act.`
        : `Past the tipping point. Stress at <b>${Math.round(m * 100)}%</b> and climbing; everyone agrees now, which is the bad news.`;
    };
    tt.addEventListener('input', draw);
    let p = 0;
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting || still) return; o.disconnect();
      const t0 = performance.now(), go = now => { const v = Math.min(220, 120 + (now - t0) / 30); tt.value = v; draw(); if (v < 220) requestAnimationFrame(go); };
      requestAnimationFrame(go);
    }, { threshold: 0.4 }).observe(cv);
    new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
    draw();
  }
}
