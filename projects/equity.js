{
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
  const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * r()); };
  const ncdf = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const mark = (r, mu) => Math.max(0, Math.min(100, Math.round(mu + gauss(r) * 13 - (r() < 0.06 ? 30 + r() * 20 : 0))));
  const test = (a, b) => {
    let gt = 0, lt = 0;
    for (const x of a) for (const y of b) { if (x > y) gt++; else if (x < y) lt++; }
    const n1 = a.length, n2 = b.length, U = gt + (n1 * n2 - gt - lt) / 2, mu = n1 * n2 / 2, sd = Math.sqrt(n1 * n2 * (n1 + n2 + 1) / 12);
    const z = (U - mu) / sd, p = 2 * (1 - ncdf(Math.abs(z)));
    return { p, delta: (gt - lt) / (n1 * n2) };
  };
  const med = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  /* I. One module, two groups */
  {
    const cv = document.getElementById('gap-c'), gIn = document.getElementById('g'), nIn = document.getElementById('n'), read = document.getElementById('gap-read');
    let S = fit(cv), seed = 7, A, B;
    const gen = () => { const r = rng(seed * 4001 + 1), gap = +gIn.value, n = +nIn.value; A = Array.from({ length: 160 }, () => mark(r, 64)); B = Array.from({ length: n }, () => mark(r, 64 - gap)); };
    const swarm = (g, arr, cy, h, x, col) => {
      const bins = new Map(), r = Math.max(2.2, Math.min(4, 260 / Math.max(arr.length, 60)));
      [...arr].sort((p, q) => p - q).forEach(v => {
        const k = Math.round(x(v) / (2 * r + 0.5)), c = bins.get(k) || 0; bins.set(k, c + 1);
        const off = (c % 2 ? 1 : -1) * Math.ceil(c / 2) * (2 * r + 0.5);
        if (Math.abs(off) > h / 2) return;
        g.beginPath(); g.arc(x(v), cy + off, r, 0, 6.29); g.fillStyle = col; g.fill();
      });
    };
    const draw = () => {
      const { g, W, H } = S, L = 16, R2 = 16, x = v => L + v / 100 * (W - L - R2), narrow = W < 520;
      const t = test(A, B), small = B.length < 10, flag = t.p < 0.05;
      g.clearRect(0, 0, W, H);
      const rows = [[A, 'Group A', H * 0.3, 'rgba(236,230,220,.65)'], [B, 'Group B', H * 0.68, small ? 'rgba(255,91,58,.55)' : C.red]];
      rows.forEach(([arr, lab, cy, col]) => {
        swarm(g, arr, cy, H * 0.3, x, col);
        const m = med(arr); g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(x(m), cy - H * 0.15); g.lineTo(x(m), cy + H * 0.15); g.stroke();
        g.fillStyle = C.soft; g.font = font(600, 12); g.textAlign = 'left'; g.fillText(`${lab}, n = ${arr.length}, median ${m}`, L, cy - H * 0.15 - 6);
      });
      g.fillStyle = C.soft; g.font = font(400, 11); g.textAlign = 'center';
      for (let v = 0; v <= 100; v += 20) g.fillText(v, x(v), H - 8);
      const size = Math.abs(t.delta) < 0.147 ? 'negligible' : Math.abs(t.delta) < 0.33 ? 'small' : Math.abs(t.delta) < 0.474 ? 'medium' : 'large';
      read.innerHTML = `p = <b>${t.p < 0.001 ? '< 0.001' : t.p.toFixed(3)}</b>${flag ? ' (significant)' : ''}, Cliff's delta <b>${t.delta.toFixed(2)}</b> (${size}).` + (small ? ' <b style="color:var(--red)">Warning: group too small to trust.</b>' : '');
    };
    const go = () => { gen(); draw(); };
    gIn.addEventListener('input', go); nIn.addEventListener('input', go);
    document.getElementById('gap-new').addEventListener('click', () => { seed++; go(); });
    new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
    go();
  }

  /* II. Forty modules and the false discovery rate */
  {
    const cv = document.getElementById('fdr-c'), read = document.getElementById('fdr-read'), fixB = document.getElementById('fdr-fix');
    let S = fit(cv), seed = 22, fix = false, mods = [];
    const REAL = new Set([3, 14, 22, 35]);
    const gen = () => {
      const r = rng(seed * 7919 + 3);
      mods = Array.from({ length: 40 }, (_, i) => { const n = 20 + Math.floor(r() * 50), a = Array.from({ length: 80 }, () => mark(r, 63)), b = Array.from({ length: n }, () => mark(r, 63 - (REAL.has(i) ? 11 : 0))); return { real: REAL.has(i), p: test(a, b).p }; });
      const ord = mods.map((m, i) => [m.p, i]).sort((x, y) => x[0] - y[0]);
      let k = 0; ord.forEach(([p], j) => { if (p <= 0.05 * (j + 1) / 40) k = j + 1; });
      mods.forEach(m => { m.raw = m.p < 0.05; m.bh = false; });
      ord.slice(0, k).forEach(([, i]) => { mods[i].bh = true; });
    };
    const draw = () => {
      const { g, W, H } = S, cols = W < 520 ? 5 : 8, rowsN = 40 / cols, cell = Math.min((W - 20) / cols, (H - 30) / rowsN), ox = (W - cell * cols) / 2, oy = (H - cell * rowsN) / 2;
      g.clearRect(0, 0, W, H);
      let tp = 0, fp = 0;
      mods.forEach((m, i) => {
        const x = ox + (i % cols) * cell, y = oy + Math.floor(i / cols) * cell, flag = fix ? m.bh : m.raw;
        if (flag) { m.real ? tp++ : fp++; }
        g.fillStyle = flag ? (m.real ? C.sage : C.red) : '#1c272c'; g.fillRect(x + 4, y + 4, cell - 8, cell - 8);
        if (m.real) { g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, cell - 8, cell - 8); }
        g.fillStyle = flag ? '#0d1517' : C.soft; g.font = font(500, Math.min(12, cell * 0.22)); g.textAlign = 'center';
        g.fillText(flag && !m.real ? 'wolf!' : `M${i + 1}`, x + cell / 2, y + cell / 2 + 4);
      });
      read.innerHTML = `${fix ? 'With Benjamini-Hochberg' : 'Each test on its own at 5%'}: <b>${tp}</b> of 4 real gaps found, <b>${fp}</b> false ${fp === 1 ? 'alarm' : 'alarms'}.`;
    };
    document.getElementById('fdr-new').addEventListener('click', () => { seed++; gen(); draw(); });
    fixB.addEventListener('click', () => { fix = !fix; fixB.classList.toggle('on', fix); fixB.setAttribute('aria-pressed', fix); fixB.textContent = fix ? 'Corrected' : 'Correct for multiple testing'; draw(); });
    new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
    gen(); draw();
  }
}
