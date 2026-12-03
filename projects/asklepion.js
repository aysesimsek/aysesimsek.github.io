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

  /* I. Find the stroke: a simulated CT slice */
  const N = 200;
  const DELTA = { 1: -6, 2: -3, 3: -1.1, 4: 0.6 };
  const GWLOSS = { 1: 0.6, 2: 0.35, 3: 0.15, 4: 0 };
  const ct = document.getElementById('ct-c'), ctRead = document.getElementById('ct-read');
  const off = document.createElement('canvas'); off.width = off.height = N;
  const og = off.getContext('2d'), img = og.createImageData(N, N);
  let CT = fit(ct), patient = 3, level = 2, win = false, mir = false, mri = false, guesses = [], found = false;
  let hu, tis, diff, les;

  const build = () => {
    const r = rng(patient * 7919 + 13);
    const a1 = r() * 6.28, a2 = r() * 6.28;
    hu = new Float32Array(N * N); tis = new Uint8Array(N * N);
    const side = r() < 0.5 ? -1 : 1;
    les = { x: side * (0.36 + r() * 0.14), y: -0.4 + r() * 0.7, rx: 0.1 + r() * 0.07, ry: 0.13 + r() * 0.08, a: (r() - 0.5) * 1.2 };
    const d = DELTA[level], loss = GWLOSS[level];
    let spare = null;
    const gauss = () => {
      if (spare !== null) { const s = spare; spare = null; return s; }
      const u = Math.max(1e-9, r()), v = r(), m = Math.sqrt(-2 * Math.log(u));
      spare = m * Math.sin(6.2832 * v); return m * Math.cos(6.2832 * v);
    };
    const ell = (u, v, cx, cy, rx, ry) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, au = Math.abs(u), i = y * N + x;
      const q = Math.hypot(au / 0.74, v / 0.9);
      let h, t;
      if (q > 1) { h = -1000; t = 0; }
      else if (q > 0.915) { h = 900; t = 1; }
      else {
        t = 2;
        const e = 0.915 - q, ang = Math.atan2(v, au);
        const gy = Math.sin(ang * 15 + a1) * 0.6 + Math.sin(ang * 31 + a2) * 0.4;
        h = 28;
        if (e < 0.075 + 0.03 * gy) h = 37;
        if (e > 0.008 && e < 0.07 && Math.abs(Math.sin(ang * 15 + a1)) < 0.09) { h = 7; t = 3; }
        if (e < 0.008) { h = 9; t = 3; }
        if (ell(au, v, 0.23, 0.04, 0.07, 0.12) < 1) h = 35;
        if (ell(au, v, 0.075, -0.03, 0.045, 0.19) < 1 || ell(au, v, 0.12, 0.2, 0.03, 0.08) < 1) { h = 5; t = 3; }
        if (au < 0.007 && Math.abs(v) > 0.42) { h = 10; t = 3; }
      }
      if (t === 2) {
        const cu = u - les.x, cv = v - les.y, ca = Math.cos(les.a), sa = Math.sin(les.a);
        const lu = (cu * ca + cv * sa) / les.rx, lv = (-cu * sa + cv * ca) / les.ry, rr = Math.hypot(lu, lv);
        const m = rr < 0.75 ? 1 : rr < 1.15 ? 1 - (rr - 0.75) / 0.4 : 0;
        if (m > 0) h += d * m - (h - 28) * loss * m;
      }
      hu[i] = h + (t >= 2 ? gauss() * 3.2 : 0); tis[i] = t;
    }
    const B = Float32Array.from(hu, (h, i) => tis[i] === 2 ? h : 28);
    const blur = (src, rad) => {
      const out = new Float32Array(N * N), tmp = new Float32Array(N * N);
      for (let y = 0; y < N; y++) { let s = 0; for (let x = -rad; x <= rad; x++) s += src[y * N + Math.min(N - 1, Math.max(0, x))]; for (let x = 0; x < N; x++) { tmp[y * N + x] = s / (2 * rad + 1); s += src[y * N + Math.min(N - 1, x + rad + 1)] - src[y * N + Math.max(0, x - rad)]; } }
      for (let x = 0; x < N; x++) { let s = 0; for (let y = -rad; y <= rad; y++) s += tmp[Math.min(N - 1, Math.max(0, y)) * N + x]; for (let y = 0; y < N; y++) { out[y * N + x] = s / (2 * rad + 1); s += tmp[Math.min(N - 1, y + rad + 1) * N + x] - tmp[Math.max(0, y - rad) * N + x]; } }
      return out;
    };
    const S = blur(blur(B, 4), 4);
    diff = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, j = y * N + (N - 1 - x);
      diff[i] = tis[i] === 2 && tis[j] === 2 ? S[i] - S[j] : 0;
    }
    guesses = []; found = false;
  };

  const paint = () => {
    const lo = win ? 10 : 0, hi = win ? 60 : 80, D = img.data;
    for (let i = 0; i < N * N; i++) {
      let gr = Math.max(0, Math.min(1, (hu[i] - lo) / (hi - lo))) * 255, R = gr, G = gr, Bc = gr;
      if (mir && tis[i] >= 2) {
        R = G = Bc = gr * 0.5;
        const t = Math.max(0, Math.min(1, (-diff[i] - 0.7) / 3.5));
        if (t > 0) { R += (57 - R) * t; G += (135 - G) * t; Bc += (229 - Bc) * t; }
      }
      D[i * 4] = R; D[i * 4 + 1] = G; D[i * 4 + 2] = Bc; D[i * 4 + 3] = 255;
    }
    og.putImageData(img, 0, 0);
  };

  const geom = () => { const { W, H } = CT, s = Math.min(W, H); return { s, ox: (W - s) / 2, oy: (H - s) / 2 }; };
  const toPx = (u, v) => { const { s, ox, oy } = geom(); return [ox + (u + 1) / 2 * s, oy + (v + 1) / 2 * s]; };
  const inLesion = (u, v, tol) => {
    const cu = u - les.x, cv = v - les.y, ca = Math.cos(les.a), sa = Math.sin(les.a);
    return Math.hypot((cu * ca + cv * sa) / les.rx, (-cu * sa + cv * ca) / les.ry) < tol;
  };

  const drawCT = () => {
    const { g, W, H } = CT, { s, ox, oy } = geom();
    g.clearRect(0, 0, W, H);
    g.imageSmoothingEnabled = true; g.drawImage(off, ox, oy, s, s);
    if (mri || found) {
      const [cx, cy] = toPx(les.x, les.y);
      g.save(); g.translate(cx, cy); g.rotate(les.a);
      g.beginPath(); g.ellipse(0, 0, les.rx * s / 2 * 0.95, les.ry * s / 2 * 0.95, 0, 0, 6.29);
      g.setLineDash([5, 4]); g.strokeStyle = C.sage; g.lineWidth = 2; g.stroke(); g.restore();
      g.font = font(600, 13); g.fillStyle = C.sage;
      const lx = les.x > 0 ? cx - les.rx * s / 2 - 76 : cx + les.rx * s / 2 + 10;
      g.fillText('MRI lesion', lx, cy - les.ry * s / 2);
    }
    for (const q of guesses) {
      const [x, y] = toPx(q.u, q.v);
      g.strokeStyle = q.hit ? C.sage : C.red; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.stroke();
      g.beginPath(); g.arc(x, y, 11, 0, 6.29); g.stroke();
    }
    g.font = font(500, 12); g.fillStyle = 'rgba(236,230,220,.7)';
    g.fillText(win ? 'window 10 to 60 HU' : 'window 0 to 80 HU', ox + 10, oy + 20);
    if (mir) { g.fillStyle = 'rgb(120,170,240)'; g.fillText('blue: darker than the same spot on the other side', ox + 10, oy + s - 12); }
  };

  const say = () => {
    const d = DELTA[level];
    const what = d < 0 ? `about ${Math.abs(d).toFixed(0)} HU darker than its mirror` : 'not darker than its mirror at all';
    if (found) ctRead.textContent = `Found it${guesses.length > 1 ? ` in ${guesses.length} tries` : ' on the first try'}. This lesion is ${what}.`;
    else if (mri) ctRead.textContent = `The MRI shows it. On this CT it is ${what}.`;
    else if (guesses.length) ctRead.textContent = `Not there. ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'} so far. Try the stroke window or the mirror.`;
    else ctRead.textContent = 'Click on the slice where you think the stroke is.';
  };
  const render = () => { paint(); drawCT(); say(); };
  const newPatient = () => { patient++; build(); render(); };

  ct.addEventListener('click', e => {
    const b = ct.getBoundingClientRect(), { s, ox, oy } = geom();
    const u = (e.clientX - b.left - ox) / s * 2 - 1, v = (e.clientY - b.top - oy) / s * 2 - 1;
    if (Math.abs(u) > 1 || Math.abs(v) > 1 || found) return;
    const hit = inLesion(u, v, 1.15);
    guesses.push({ u, v, hit }); if (hit) found = true;
    drawCT(); say();
  });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.seg button').forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); });
    level = +b.dataset.l; build(); render();
  }));
  const toggle = (id, on, off2, fn) => {
    const b = document.getElementById(id);
    b.addEventListener('click', () => { const v = fn(); b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); b.textContent = v ? on : off2; render(); });
  };
  toggle('ct-win', 'Stroke window on', 'Stroke window', () => (win = !win));
  toggle('ct-mir', 'Mirror on', 'Mirror', () => (mir = !mir));
  toggle('ct-mri', 'Hide the MRI', 'Show the MRI', () => (mri = !mri));
  document.getElementById('ct-new').addEventListener('click', newPatient);
  build(); render();

  /* II. What the CT knows: 205 lesions by HU difference */
  const DHU = [-16.7,-15.1,-13.3,-12.6,-10.1,-10.0,-9.2,-9.2,-9.0,-9.0,-8.7,-8.5,-8.5,-8.1,-8.1,-7.5,-7.4,-7.2,-7.2,-6.8,-6.3,-6.1,-6.0,-6.0,-6.0,-5.9,-5.9,-5.8,-5.8,-5.8,-5.7,-5.7,-5.6,-5.6,-5.5,-5.5,-5.4,-5.4,-5.4,-5.2,-5.2,-5.2,-5.2,-5.1,-5.0,-4.9,-4.9,-4.9,-4.8,-4.8,-4.7,-4.7,-4.6,-4.6,-4.5,-4.5,-4.3,-4.3,-4.2,-4.2,-4.2,-3.9,-3.9,-3.9,-3.9,-3.9,-3.8,-3.7,-3.6,-3.6,-3.5,-3.5,-3.4,-3.3,-3.2,-3.1,-3.1,-3.1,-3.0,-2.9,-2.9,-2.9,-2.8,-2.7,-2.7,-2.6,-2.6,-2.6,-2.5,-2.5,-2.4,-2.4,-2.3,-2.2,-2.1,-2.1,-2.1,-2.1,-2.0,-2.0,-2.0,-1.8,-1.7,-1.7,-1.6,-1.5,-1.5,-1.4,-1.4,-1.3,-1.3,-1.2,-1.2,-1.1,-1.1,-1.0,-1.0,-0.9,-0.9,-0.9,-0.9,-0.9,-0.9,-0.9,-0.8,-0.8,-0.7,-0.6,-0.6,-0.5,-0.5,-0.4,-0.4,-0.4,-0.4,-0.4,-0.3,-0.2,-0.1,-0.1,0.1,0.1,0.1,0.2,0.2,0.2,0.2,0.3,0.3,0.5,0.5,0.5,0.5,0.5,0.6,0.8,0.8,0.9,0.9,1.0,1.2,1.2,1.2,1.3,1.4,1.7,1.7,1.8,2.0,2.1,2.1,2.2,2.2,2.3,2.3,2.5,2.8,3.4,3.5,3.6,3.7,4.0,4.2,4.3,4.5,4.7,4.8,5.0,5.7,5.8,6.3,6.4,6.8,7.1,7.1,8.4,10.9,12.3,12.9,13.7,14.5,15.1,15.1,15.5,15.6];
  const hc = document.getElementById('hu-c');
  let HC = fit(hc), t0 = null;
  const XMIN = -17, XMAX = 16, BIN = 0.5;
  const dots = []; { const cnt = {}, r = rng(5); for (const d of DHU) { const b = Math.floor((d - XMIN) / BIN); cnt[b] = (cnt[b] || 0) + 1; dots.push({ d, b, k: cnt[b] - 1, delay: r() * 1400 }); } }
  const lvlOf = d => d <= -4 ? 1 : d <= -2 ? 2 : d <= 0 ? 3 : 4;
  const drawHU = now => {
    const { g, W, H } = HC, narrow = W < 520, L = 14, R = 14, top = 56, bot = H - 40;
    const sx = d => L + (d - XMIN) / (XMAX - XMIN) * (W - L - R);
    const dr = Math.max(1.6, Math.min((W - L - R) / ((XMAX - XMIN) / BIN) / 2 - 0.3, (bot - top) / 15 / 2 - 0.5));
    g.clearRect(0, 0, W, H);
    const bands = [[XMIN, -4, 'L1'], [-4, -2, 'L2'], [-2, 0, 'L3'], [0, XMAX, 'L4']];
    bands.forEach(([a, b, n], i) => {
      g.fillStyle = i % 2 ? 'rgba(236,230,220,.035)' : 'rgba(236,230,220,0)'; g.fillRect(sx(a), top - 26, sx(b) - sx(a), bot - top + 26);
      g.font = font(600, 12); g.fillStyle = n === 'L4' ? C.red : C.soft; g.textAlign = 'center'; g.fillText(n, (sx(a) + sx(b)) / 2, top - 30);
    });
    g.strokeStyle = 'rgba(236,230,220,.5)'; g.lineWidth = 1; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(sx(0), top - 20); g.lineTo(sx(0), bot); g.stroke(); g.setLineDash([]);
    g.font = font(500, 12); g.fillStyle = C.ink; g.textAlign = 'left';
    g.fillText(narrow ? '0: same as mirror' : '0 HU: same as the healthy side', sx(0) + 6, top - 8);
    const el = t0 === null ? 0 : now - t0;
    for (const p of dots) {
      const tt = still ? 1 : Math.max(0, Math.min(1, (el - p.delay) / 700));
      if (tt <= 0) continue;
      const e = 1 - (1 - tt) ** 3, x = sx(XMIN + (p.b + 0.5) * BIN), y = bot - dr - p.k * (2 * dr + 1);
      g.beginPath(); g.arc(x, top + (y - top) * e, dr, 0, 6.29);
      const lv = lvlOf(p.d);
      g.fillStyle = lv === 4 ? C.red : lv === 1 ? C.ink : lv === 2 ? 'rgba(236,230,220,.72)' : 'rgba(236,230,220,.45)'; g.fill();
    }
    g.strokeStyle = C.line; g.beginPath(); g.moveTo(L, bot + 2); g.lineTo(W - R, bot + 2); g.stroke();
    g.fillStyle = C.soft; g.font = font(400, 12); g.textAlign = 'center';
    for (let v = -15; v <= 15; v += 5) g.fillText(v > 0 ? `+${v}` : `${v}`, sx(v), bot + 18);
    g.fillText('HU difference from the mirrored side', W / 2, bot + 34);
    g.textAlign = 'left';
    g.fillStyle = C.soft; g.fillText('darker', L, bot + 34); g.textAlign = 'right'; g.fillText('brighter', W - R, bot + 34); g.textAlign = 'left';
    return el < 2300;
  };
  const huLoop = now => { if (drawHU(now)) requestAnimationFrame(huLoop); };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { t0 = performance.now(); requestAnimationFrame(huLoop); o.disconnect(); } }, { threshold: 0.3 }).observe(hc);
  drawHU(0);

  /* III. Where to look: 18 regions and the top-k curve */
  const CUM = [0.407, 0.512, 0.599, 0.685, 0.728, 0.772, 0.802, 0.821, 0.84, 0.877, 0.901, 0.932, 0.944, 0.969, 0.981, 0.994, 1, 1];
  const rc = document.getElementById('reg-c'), kIn = document.getElementById('k'), regRead = document.getElementById('reg-read');
  let RC = fit(rc), rp = 1, regs, lesionRank;
  const genRegs = () => {
    const r = rng(rp * 4421 + 7), u = r();
    lesionRank = CUM.findIndex(c => u <= c) + 1;
    const ps = Array.from({ length: 18 }, () => r()).sort((a, b) => b - a).map((p, i) => Math.max(0.04, 0.92 * Math.exp(-i * 0.28) * (0.75 + p * 0.25)));
    const order = Array.from({ length: 18 }, (_, i) => i);
    for (let i = 17; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    regs = Array(18);
    order.forEach((reg, rank) => { regs[reg] = { p: ps[rank], rank: rank + 1, lesion: rank + 1 === lesionRank }; });
  };
  const drawReg = () => {
    const { g, W, H } = RC, k = +kIn.value, narrow = W < 520;
    g.clearRect(0, 0, W, H);
    const mapH = H * 0.46, names = ['upper', 'middle', 'lower'];
    const cw = W / 3, rx = Math.min(cw * 0.36, mapH * 0.3), ry = rx * 1.2;
    names.forEach((nm, s) => {
      const cx = cw * s + cw / 2, cy = mapH * 0.48;
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx * (s === 2 ? 0.88 : 1), ry * (s === 2 ? 0.88 : 1), 0, 0, 6.29); g.clip();
      for (let side = 0; side < 2; side++) for (let ap = 0; ap < 3; ap++) {
        const reg = regs[s * 6 + side * 3 + ap], x = side ? cx : cx - rx, y = cy - ry + ap * (2 * ry / 3);
        const top = reg.rank <= k;
        g.fillStyle = `rgba(255,91,58,${(reg.p * 0.7).toFixed(3)})`; g.fillRect(x, y, rx, 2 * ry / 3);
        g.strokeStyle = top ? C.ink : 'rgba(13,21,23,.9)'; g.lineWidth = top ? 2.5 : 1.5; g.strokeRect(x + 1.5, y + 1.5, rx - 3, 2 * ry / 3 - 3);
        if (reg.lesion) { g.beginPath(); g.arc(x + rx / 2, y + ry / 3, 5, 0, 6.29); g.fillStyle = C.sage; g.fill(); g.strokeStyle = '#0d1517'; g.lineWidth = 1.5; g.stroke(); }
      }
      g.restore();
      g.beginPath(); g.ellipse(cx, cy, rx * (s === 2 ? 0.88 : 1), ry * (s === 2 ? 0.88 : 1), 0, 0, 6.29); g.strokeStyle = 'rgba(236,230,220,.5)'; g.lineWidth = 1.5; g.stroke();
      g.font = font(500, 12); g.fillStyle = C.soft; g.textAlign = 'center'; g.fillText(nm, cx, cy + ry + 18);
    });
    g.textAlign = 'left'; g.font = font(500, 12); g.fillStyle = C.sage; g.fillText('● true lesion region', 4, 14);
    const L = narrow ? 36 : 44, R2 = 16, T = mapH + 34, B = H - 34;
    const px = kk => L + (kk - 1) / 17 * (W - L - R2), py = v => B - v * (B - T);
    g.strokeStyle = C.line; g.lineWidth = 1;
    for (let v = 0; v <= 1; v += 0.25) { g.beginPath(); g.moveTo(L, py(v)); g.lineTo(W - R2, py(v)); g.stroke(); g.fillStyle = C.soft; g.font = font(400, 11); g.textAlign = 'right'; g.fillText(`${v * 100}%`, L - 6, py(v) + 4); }
    g.textAlign = 'center';
    for (const kk of [1, 3, 6, 9, 12, 15, 18]) g.fillText(kk, px(kk), B + 16);
    g.fillText('regions checked, best first', (L + W - R2) / 2, B + 30);
    g.setLineDash([4, 4]); g.strokeStyle = C.soft; g.lineWidth = 1.5; g.beginPath();
    for (let kk = 1; kk <= 18; kk++) { const x = px(kk), y = py(kk / 18); kk === 1 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke(); g.setLineDash([]);
    g.strokeStyle = C.red; g.lineWidth = 2.5; g.beginPath();
    CUM.forEach((v, i) => { const x = px(i + 1), y = py(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.textAlign = 'left'; g.font = font(600, 12);
    g.fillStyle = C.red; g.fillText('detector', px(narrow ? 5 : 4) + 4, py(CUM[narrow ? 4 : 3]) + 18);
    g.fillStyle = C.soft; g.fillText('random order', px(12) + 8, py(12 / 18) + 16);
    const x = px(k), y = py(CUM[k - 1]);
    g.strokeStyle = 'rgba(236,230,220,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, B); g.lineTo(x, y); g.stroke();
    g.beginPath(); g.arc(x, y, 6, 0, 6.29); g.fillStyle = C.red; g.fill();
    g.beginPath(); g.arc(x, py(k / 18), 4, 0, 6.29); g.fillStyle = C.soft; g.fill();
    const hit = lesionRank <= k;
    regRead.textContent = `Checking the top ${k} ${k === 1 ? 'region' : 'regions'} finds the lesion in ${Math.round(CUM[k - 1] * 100)}% of patients; a random order would find it in ${Math.round(k / 18 * 100)}%. This patient's lesion was ranked ${lesionRank}${hit ? ', so you found it.' : ', so keep looking.'}`;
  };
  kIn.addEventListener('input', drawReg);
  document.getElementById('reg-new').addEventListener('click', () => { rp++; genRegs(); drawReg(); });
  genRegs(); drawReg();

  new ResizeObserver(() => { CT = fit(ct); HC = fit(hc); RC = fit(rc); drawCT(); drawHU(t0 === null ? 0 : performance.now()); drawReg(); }).observe(document.body);
}
