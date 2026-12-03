{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { ink: css('--ink'), soft: css('--soft'), red: css('--red'), sage: css('--sage'), bg2: css('--bg2') };
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * r()); };
  const fit = cv => {
    const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g, W, H };
  };
  const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
  const font = (w, px) => `${w} ${px}px "Schibsted Grotesk",system-ui,sans-serif`;
  const frames = new Set();
  const tick = now => { frames.forEach(f => f(now)); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);

  /* I. Is your +2 real? */
  const LV = [
    ['Bronze', '1–2', '+8.3', '−13.0', '82.3%', 'Exploratory runs', 1, 2],
    ['Silver', '3–4', '+6.8', '−10.1', '85.4%', 'Ablations, internal comparisons', 3, 4],
    ['Gold', '5–11', '+5.2', '−6.9', '92.0%', 'Standard publications', 5, 11],
    ['Platinum', '12–31', '+3.3', '−3.8', '95.8%', 'High-stakes claims (default 21)', 12, 31],
    ['Diamond', '32+', '+2.6', '−2.7', '97.2%', 'Safety or regulation critical', 32, 100]
  ];
  const tb = document.querySelector('#levels tbody');
  tb.innerHTML = LV.map(r => `<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="r">${r[2]}</td><td class="r">${r[3]}</td><td class="r">${r[4]}</td><td>${r[5]}</td></tr>`).join('');
  const lc = document.getElementById('lab-c'), kk = document.getElementById('kk'), dom = document.getElementById('dom');
  const runB = document.getElementById('run'), chB = document.getElementById('cherry');
  let L = fit(lc), cherry = false, A = [], B = [], born = 0, labSeed = 7;
  const lr = rng(91);
  const draw1 = (r, sd) => Math.min(100, Math.max(0, r() < 0.12 ? 80 - 2.2 * sd + gauss(r) * 0.8 * sd : 80 + 0.3 * sd + gauss(r) * 0.75 * sd));
  const stat = xs => cherry ? Math.max(...xs) : xs.reduce((a, b) => a + b, 0) / xs.length;
  const chance = (k, sd) => {
    const r = rng(1234 + k), N = 1500; let hit = 0;
    for (let i = 0; i < N; i++) {
      const a = Array.from({ length: k }, () => draw1(r, sd)), b = Array.from({ length: k }, () => draw1(r, sd));
      if (Math.abs(stat(a) - stat(b)) >= 2) hit++;
    }
    return Math.round(hit / N * 100);
  };
  const runLab = () => {
    const k = +kk.value, sd = +dom.value, r = rng(labSeed++ * 7907);
    A = Array.from({ length: k }, () => ({ v: draw1(r, sd), d: r() * 0.6 }));
    B = Array.from({ length: k }, () => ({ v: draw1(r, sd), d: r() * 0.6 }));
    born = performance.now();
    const lv = LV.find(x => k >= x[6] && k <= x[7]);
    [...tb.rows].forEach((tr, i) => tr.classList.toggle('on', LV[i] === lv));
    const gap = stat(A.map(x => x.v)) - stat(B.map(x => x.v)), p = chance(k, sd);
    document.getElementById('lab-read').innerHTML =
      `You would report: Method A ${gap >= 0 ? 'beats' : 'trails'} B by <b>${Math.abs(gap).toFixed(1)} pts</b>. They are the same network. ` +
      `With ${k} seed${k > 1 ? 's' : ''} per method${cherry ? ', reporting the best' : ''}, <b>${p}%</b> of such comparisons show a gap of 2 points or more. Level: ${lv[0]}.`;
  };
  const drawLab = now => {
    const { g, W, H } = L, sd = +dom.value, narrow = W < 520;
    const lo = Math.max(0, 80 - 4.6 * sd), hi = Math.min(100, 80 + 2.6 * sd), ml = narrow ? 64 : 92, mr = 18;
    const x = v => ml + (v - lo) / (hi - lo) * (W - ml - mr);
    const lanes = [H * 0.3, H * 0.66];
    g.clearRect(0, 0, W, H);
    g.font = font(400, 13); g.fillStyle = C.soft;
    const step = sd < 3 ? 2 : sd < 6 ? 5 : 10;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) { g.fillStyle = 'rgba(38,52,58,1)'; g.fillRect(x(v), 14, 1, H - 44); g.fillStyle = C.soft; g.fillText(v + '%', x(v) - 10, H - 12); }
    [['Method A', A], ['Method B', B]].forEach(([name, pts], li) => {
      const y0 = lanes[li];
      g.font = font(600, 14); g.fillStyle = C.ink; g.fillText(name, 8, y0 + 5);
      g.fillStyle = 'rgba(236,230,220,.08)'; g.fillRect(ml, y0 - 26, W - ml - mr, 52);
      let done = true;
      pts.forEach((p, i) => {
        const t = still ? 1 : ease((now - born) / 650 - p.d);
        if (t < 1) done = false;
        const yy = y0 - 120 * (1 - t) + ((i * 37) % 11 - 5) * 3;
        g.beginPath(); g.arc(x(p.v), yy, 5, 0, 6.29); g.fillStyle = `rgba(143,179,165,${0.35 + 0.55 * t})`; g.fill();
      });
      if (done && pts.length) {
        const m = stat(pts.map(p => p.v));
        g.fillStyle = C.red; g.fillRect(x(m) - 1.5, y0 - 30, 3, 60);
        g.font = font(600, 13); g.fillText((cherry ? 'best ' : 'mean ') + m.toFixed(1), Math.min(x(m) + 6, W - 80), y0 - 32);
      }
    });
    const tAll = still ? 1 : (now - born) / 650 - 0.6;
    if (tAll >= 1 && A.length) {
      const ma = stat(A.map(p => p.v)), mb = stat(B.map(p => p.v)), y1 = lanes[0] + 30, y2 = lanes[1] - 30;
      g.strokeStyle = C.red; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x(ma), y1); g.lineTo(x(mb), y2); g.stroke(); g.setLineDash([]);
      g.font = font(700, 15); g.fillStyle = C.ink;
      const lab = (ma - mb >= 0 ? '+' : '−') + Math.abs(ma - mb).toFixed(1) + ' pts';
      g.fillText(lab, Math.min(Math.max((x(ma) + x(mb)) / 2 + 8, ml), W - 80), (y1 + y2) / 2 + 5);
    }
  };
  frames.add(drawLab);
  runB.addEventListener('click', runLab);
  chB.addEventListener('click', () => { cherry = !cherry; chB.classList.toggle('on', cherry); chB.setAttribute('aria-pressed', cherry); chB.textContent = cherry ? 'Report the mean' : 'Report only the best seed'; runLab(); });
  kk.addEventListener('change', runLab); dom.addEventListener('change', runLab);
  kk.addEventListener('input', () => { const k = +kk.value, lv = LV.find(x => k >= x[6] && k <= x[7]); [...tb.rows].forEach((tr, i) => tr.classList.toggle('on', LV[i] === lv)); });
  runLab();

  /* II. Trust or refer */
  const tc = document.getElementById('tri-c'), thr = document.getElementById('thr');
  let T = fit(tc);
  const tr = rng(2026), scans = [];
  for (let i = 0; i < 120; i++) {
    const u = tr();
    const f = u < 0.368 ? 1 : u < 0.641 ? 0.76 + tr() * 0.23 : 0.3 + tr() * 0.45;
    const p = f === 1 ? 0.862 : 0.40 + 0.46 * (f - 0.3) / 0.7;
    scans.push({ f, ok: tr() < p, s: 0, ph: tr() * 6.28 });
  }
  const triRead = () => {
    const t = +thr.value / 100, auto = scans.filter(c => c.f >= t - 1e-9), ok = auto.filter(c => c.ok).length;
    document.getElementById('thr-v').innerHTML = `<b>${thr.value}%</b> of seeds agree`;
    document.getElementById('tri-read').innerHTML = auto.length
      ? `Trusted <b>${Math.round(auto.length / scans.length * 100)}%</b> of scans, <b>${Math.round(ok / auto.length * 100)}%</b> of them correct. Sent <b>${Math.round((1 - auto.length / scans.length) * 100)}%</b> to a radiologist. Trusting one model alone: about 68% correct.`
      : 'Every scan goes to a radiologist.';
  };
  const drawTri = now => {
    const { g, W, H } = T, cols = W < 520 ? 10 : 15, rows = Math.ceil(scans.length / cols);
    const cw = W / cols, ch = (H - 8) / rows, R = Math.min(cw, ch) * 0.36, t = +thr.value / 100;
    g.clearRect(0, 0, W, H);
    scans.forEach((c, i) => {
      const target = c.f >= t - 1e-9 ? 1 : 0;
      c.s += (target - c.s) * (still ? 1 : 0.16);
      const cx = (i % cols + 0.5) * cw, cy = Math.floor(i / cols) * ch + ch / 2 + 4, pulse = still ? 0 : Math.sin(now / 700 + c.ph) * 0.6;
      g.lineWidth = 2.4;
      g.beginPath(); g.arc(cx, cy, R + pulse * (1 - c.s), -1.5708, -1.5708 + 6.2832 * c.f); g.strokeStyle = C.ink; g.stroke();
      if (c.f < 1) { g.beginPath(); g.arc(cx, cy, R + pulse * (1 - c.s), -1.5708 + 6.2832 * c.f, 4.7124); g.strokeStyle = C.red; g.stroke(); }
      if (c.s > 0.02) {
        g.beginPath(); g.arc(cx, cy, R * 0.72 * c.s, 0, 6.29);
        g.fillStyle = c.ok ? `rgba(143,179,165,${0.85 * c.s})` : `rgba(255,91,58,${0.9 * c.s})`; g.fill();
        if (!c.ok && c.s > 0.6) { g.strokeStyle = '#120a08'; g.lineWidth = 2; const q = R * 0.32; g.beginPath(); g.moveTo(cx - q, cy - q); g.lineTo(cx + q, cy + q); g.moveTo(cx + q, cy - q); g.lineTo(cx - q, cy + q); g.stroke(); }
      } else { g.setLineDash([2, 3]); g.beginPath(); g.arc(cx, cy, R * 0.55, 0, 6.29); g.strokeStyle = 'rgba(163,157,147,.7)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]); }
    });
  };
  thr.addEventListener('input', triRead);
  triRead();
  frames.add(drawTri);

  /* III. How many models should vote? */
  const ac = document.getElementById('aug-c'), ab = document.getElementById('augb'), ek = document.getElementById('ek');
  let AC = fit(ac), aug = false, flipT = -1e9;
  const build = (probs, seed) => {
    const r = rng(seed);
    return probs.map(p => Array.from({ length: 100 }, () => r() < p ? 1 : 0));
  };
  const hard0 = [27, 28, 29, 30, 31, 32];
  const M0 = build(Array.from({ length: 33 }, (_, i) => hard0.includes(i) ? 0.2 : 0.95), 11);
  const M1 = build(Array.from({ length: 33 }, (_, i) => i === 31 || i === 32 ? 0.38 : 0.84), 12);
  const perm = Array.from({ length: 100 }, (_, i) => i); { const r = rng(77); for (let i = 99; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } }
  const vote = (M, k) => M.map(col => { let s = 0; for (let i = 0; i < k; i++) s += col[perm[i]]; return s * 2 > k ? 1 : 0; });
  const vacc = (M, k) => vote(M, k).reduce((a, b) => a + b, 0) / 33;
  const curve0 = Array.from({ length: 100 }, (_, i) => vacc(M0, i + 1)), curve1 = Array.from({ length: 100 }, (_, i) => vacc(M1, i + 1));
  const augRead = () => {
    const k = +ek.value;
    document.getElementById('aug-read').innerHTML = `In this sketch, <b>${k}</b> model${k > 1 ? 's' : ''} voting: <b>${(curve1[k - 1] * 100).toFixed(1)}%</b> correct with augmentation, <b>${(curve0[k - 1] * 100).toFixed(1)}%</b> without.`;
  };
  const drawAug = now => {
    const { g, W, H } = AC, M = aug ? M1 : M0, k = +ek.value, ml = 6, chartH = Math.min(150, H * 0.34);
    const gridH = H - chartH - 46, cw = (W - ml * 2) / 33, rh = gridH / 100;
    const reveal = still ? 1 : ease((now - flipT) / 900);
    g.clearRect(0, 0, W, H);
    for (let row = 0; row < 100; row++) {
      const s = perm[row], on = row < k, rowShown = reveal >= row / 100;
      for (let i = 0; i < 33; i++) {
        const okc = M[i][s];
        g.globalAlpha = (on ? 1 : 0.18) * (rowShown ? 1 : 0.05);
        g.fillStyle = okc ? 'rgba(143,179,165,.6)' : C.red;
        g.fillRect(ml + i * cw, row * rh, cw - 1, Math.max(1, rh));
      }
    }
    g.globalAlpha = 1;
    const v = vote(M, k), ys = gridH + 6;
    for (let i = 0; i < 33; i++) { g.fillStyle = v[i] ? C.ink : C.red; g.fillRect(ml + i * cw, ys, cw - 1, 14); }
    g.font = font(400, 13); g.fillStyle = C.soft; g.fillText(`vote of ${k} model${k > 1 ? 's' : ''}`, ml, ys + 30);
    const top = H - chartH + 8, bot = H - 6, cl = ml + 34, cr = W - 84;
    const x = kk2 => cl + (kk2 - 1) / 99 * (cr - cl), y = a => bot - (Math.max(0.6, a) - 0.6) / 0.4 * (bot - top);
    g.fillStyle = 'rgba(38,52,58,1)'; [0.7, 0.8, 0.9, 1].forEach(a => g.fillRect(cl, y(a), cr - cl, 1));
    g.fillStyle = C.soft; [0.7, 0.8, 0.9, 1].forEach(a => g.fillText(Math.round(a * 100) + '%', ml, y(a) + 4));
    [[curve0, 'rgba(236,230,220,.75)', 'no aug.'], [curve1, C.red, 'augmented']].forEach(([cv, col, lab], j) => {
      g.beginPath(); cv.forEach((a, i) => i ? g.lineTo(x(i + 1), y(a)) : g.moveTo(x(1), y(a)));
      g.strokeStyle = col; g.lineWidth = j === (aug ? 1 : 0) ? 2.4 : 1.2; g.stroke();
      g.fillStyle = col; g.fillText(lab, cr + 6, y(cv[99]) + (j ? -4 : 12));
    });
    g.fillStyle = C.ink; g.fillRect(x(k), top, 1.5, bot - top);
  };
  ab.addEventListener('click', () => { aug = !aug; flipT = performance.now(); ab.classList.toggle('on', aug); ab.setAttribute('aria-pressed', aug); ab.textContent = aug ? 'Back to no augmentation' : 'Train with augmentation'; });
  ek.addEventListener('input', augRead);
  augRead();
  frames.add(drawAug);

  const ro = new ResizeObserver(() => { L = fit(lc); T = fit(tc); AC = fit(ac); });
  [lc, tc, ac].forEach(c => ro.observe(c));

  /* Prologue: forty runs forking like a river */
  {
    const rc = document.getElementById('river-c'), CL = 'rgba(143,179,165,.38)';
    let R = fit(rc), runs = [], born = 0, seedN = (() => { try { let s = +JSON.parse(localStorage.getItem('siteSeed') || '0'); if (!s) { s = 1 + Math.floor(Math.random() * 99998); localStorage.setItem('siteSeed', JSON.stringify(s)); } return s; } catch (e) { return 1 + Math.floor(Math.random() * 99998); } })() % 9973, best = 0, vis = true;
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(rc);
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

}

/* Galton board: one ball per seed */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.getElementById('galton-c'), dropB = document.getElementById('drop'), skewB = document.getElementById('skew');
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const RED = css('--red'), INK = css('--ink'), SOFT = css('--soft');
  let G, ROWS = 12, BINS = ROWS + 1, balls = [], bins = new Array(BINS).fill(0), spawned = 0, medical = false, seed = (() => { try { let s = +JSON.parse(localStorage.getItem('siteSeed') || '0'); if (!s) { s = 1 + Math.floor(Math.random() * 99998); localStorage.setItem('siteSeed', JSON.stringify(s)); } return s; } catch (e) { return 1 + Math.floor(Math.random() * 99998); } })() % 9973 + 5, last = 0, bestIdx = -1;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const fitG = () => { const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); G = { g, W, H }; };
  fitG();
  const path = () => {
    const unlucky = medical ? rnd() < 0.16 : rnd() < 0.06;
    const pr = medical ? (unlucky ? 0.22 : 0.6) : (unlucky ? 0.35 : 0.55);
    const steps = []; let pos = 0;
    for (let r = 0; r < ROWS; r++) { const right = rnd() < pr; steps.push(right); if (right) pos++; }
    return { steps, bin: pos };
  };
  const reset = () => { balls = []; bins = new Array(BINS).fill(0); spawned = 0; bestIdx = -1; last = 0; document.getElementById('galton-read').textContent = 'Each ball is one training run of the same network. Each peg is a random choice the seed makes.'; };
  const finish = () => {
    const lo = bins.findIndex(v => v > 0), hi = BINS - 1 - [...bins].reverse().findIndex(v => v > 0);
    document.getElementById('galton-read').innerHTML = `100 seeds, one network: the best landed in bin <b>${hi + 1}</b>, the worst in bin <b>${lo + 1}</b> of ${BINS}. ${medical ? 'Medical images: wider, with a long unlucky tail.' : 'Natural images: tighter, but still not one answer.'} The red ball is the one a paper would report.`;
  };
  const geom = () => {
    const { W, H } = G, top = 26, binH = H * 0.36, pegBot = H - binH - 12;
    const sx = Math.min((W - 40) / (BINS + 1), 66), cx = W / 2;
    return { top, binH, pegBot, sx, sy: (pegBot - top) / ROWS, cx };
  };
  const xAt = (r, k, m) => m.cx + (k - r / 2) * m.sx;
  const drawG = now => {
    const { g, W, H } = G, m = geom();
    if (spawned < 100 && dropping && now - last > (still ? 0 : 55)) { const p = path(); balls.push({ ...p, t0: now, done: false }); spawned++; last = now; }
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(236,230,220,.35)';
    for (let r = 0; r < ROWS; r++) for (let k = 0; k <= r; k++) { g.beginPath(); g.arc(xAt(r, k, m), m.top + r * m.sy, 2.2, 0, 6.29); g.fill(); }
    const binW = m.sx, x0 = m.cx - (BINS / 2) * binW, by = H - 8;
    g.strokeStyle = 'rgba(163,157,147,.35)'; g.lineWidth = 1;
    for (let b = 0; b <= BINS; b++) { g.beginPath(); g.moveTo(x0 + b * binW, by); g.lineTo(x0 + b * binW, by - m.binH); g.stroke(); }
    g.font = '13px "Schibsted Grotesk",system-ui'; g.fillStyle = SOFT;
    const dot = Math.max(2.2, Math.min(4.6, binW / 7));
    const stack = new Array(BINS).fill(0);
    const dur = still ? 0 : 1300;
    balls.forEach((b, i) => {
      const t = dur ? (now - b.t0) / dur : 1;
      let x, y;
      if (t >= 1) {
        if (!b.done) { b.done = true; bins[b.bin]++; if (bestIdx < 0 || b.bin > balls[bestIdx].bin) bestIdx = i; if (balls.length === 100 && balls.every(z => z.done)) finish(); }
        const s = stack[b.bin]++, perRow = Math.max(1, Math.floor(binW / (dot * 2.1)));
        x = x0 + b.bin * binW + dot * 1.1 + (s % perRow) * dot * 2.1 + (binW - perRow * dot * 2.1) / 2;
        y = by - dot - Math.floor(s / perRow) * dot * 2.05;
      } else {
        const fr = t * ROWS, r = Math.floor(fr), f = fr - r;
        let k = 0; for (let j = 0; j < r; j++) if (b.steps[j]) k++;
        const xa = xAt(r, k, m), xb = r + 1 <= ROWS ? xAt(r + 1, k + (b.steps[r] ? 1 : 0), m) : xa;
        x = xa + (xb - xa) * f; y = m.top + (r + f) * m.sy - Math.sin(f * Math.PI) * m.sy * 0.35;
      }
      g.beginPath(); g.arc(x, y, dot, 0, 6.29);
      g.fillStyle = i === bestIdx && balls.every(z => z.done) && balls.length === 100 ? RED : 'rgba(143,179,165,.9)';
      g.fill();
    });
    g.fillStyle = SOFT; g.textAlign = 'left'; g.fillText(W < 520 ? 'worse' : 'lower accuracy', x0, by - m.binH - 6);
    g.textAlign = 'right'; g.fillText(W < 520 ? 'better' : 'higher accuracy', x0 + BINS * binW, by - m.binH - 6); g.textAlign = 'left';
  };
  let dropping = false;
  const go = () => { reset(); dropping = true; };
  dropB.addEventListener('click', go);
  skewB.addEventListener('click', () => { medical = !medical; skewB.classList.toggle('on', medical); skewB.setAttribute('aria-pressed', medical); skewB.textContent = medical ? 'Natural images' : 'Medical images'; go(); });
  new ResizeObserver(fitG).observe(cv);
  const loop = now => { drawG(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting && !dropping) { go(); io.disconnect(); } });
  io.observe(cv);
}
