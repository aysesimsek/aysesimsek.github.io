{
  const s = document.getElementById('seedsvg');
  const N = 40;
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const runs = [];
  for (let i = 0; i < N; i++) {
    const fin = 0.78 + rnd() * 0.12;
    const tau = 0.12 + rnd() * 0.14;
    const pts = [];
    let wob = 0;
    for (let k = 0; k <= 60; k++) {
      const t = k / 60;
      wob = wob * 0.7 + (rnd() - 0.5) * 0.03 * (1 - t * 0.6);
      pts.push([t, 0.1 + (fin - 0.1) * (1 - Math.exp(-t / tau)) + wob]);
    }
    pts[60][1] = fin;
    runs.push({ fin, pts });
  }
  const fins = runs.map(r => r.fin);
  const lo = Math.min(...fins), hi = Math.max(...fins);
  const hiIdx = fins.indexOf(hi);
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight;
    if (!W || !H) return;
    const narrow = W < 520;
    const m = { l: narrow ? 40 : 52, r: narrow ? 78 : 140, t: 22, b: 40 };
    const x = t => m.l + t * (W - m.l - m.r);
    const y = v => m.t + (1 - (v - 0.05) / 0.9) * (H - m.t - m.b);
    let g = '';
    [0.2, 0.4, 0.6, 0.8].forEach(v => {
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`;
      g += `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    });
    g += `<text x="${m.l}" y="${H - 12}">Training</text>`;
    g += `<text x="${W - m.r}" y="${H - 12}" text-anchor="end">End</text>`;
    const path = p => 'M' + p.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('L');
    runs.forEach((r, i) => {
      if (i !== hiIdx) g += `<path d="${path(r.pts)}" fill="none" stroke="var(--curve)" stroke-width="1.2" opacity=".55"/>`;
    });
    g += `<path class="hl" d="${path(runs[hiIdx].pts)}" fill="none" stroke="var(--brick)" stroke-width="2.6"/>`;
    const bx = W - m.r + 12;
    g += `<path d="M${bx - 4},${y(hi)}H${bx}V${y(lo)}H${bx - 4}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`;
    const spread = ((hi - lo) * 100).toFixed(1);
    g += `<text x="${bx + 8}" y="${(y(hi) + y(lo)) / 2 - 2}" style="fill:var(--ink);font-weight:700">${spread} pts</text>`;
    g += `<text x="${bx + 8}" y="${(y(hi) + y(lo)) / 2 + 15}">${narrow ? 'spread' : 'seed spread'}</text>`;
    if (!narrow) g += `<text x="${x(0.42)}" y="${y(hi) - 12}" style="fill:var(--brick);font-weight:700">best single seed</text>`;
    s.innerHTML = g;
  };
  const ro = new ResizeObserver(draw);
  ro.observe(s);
}
