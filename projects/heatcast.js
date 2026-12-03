{
  const D = {"m":[0.693,0.717,0.752,0.779,0.809,0.828,0.858,0.91,0.976,1.006,1.022,1.028,1.055,1.042,1.009,0.982,0.958,0.941,0.926,0.892,0.86,0.825,0.798,0.772,0.756,0.752,0.795,0.819,0.81,0.791,0.779,0.765,0.728,0.703,0.699,0.699,0.701,0.723,0.771,0.779,0.765,0.747,0.72,0.701,0.667,0.631,0.627,0.662],"lo":[0.021,0.022,0.025,0.03,0.038,0.044,0.054,0.073,0.103,0.125,0.144,0.156,0.173,0.171,0.157,0.146,0.135,0.126,0.118,0.105,0.095,0.086,0.082,0.078,0.075,0.073,0.088,0.099,0.099,0.092,0.085,0.076,0.059,0.049,0.046,0.043,0.042,0.045,0.055,0.056,0.05,0.043,0.033,0.026,0.019,0.015,0.015,0.017],"hi":[1.468,1.506,1.561,1.599,1.642,1.678,1.73,1.801,1.887,1.91,1.911,1.913,1.944,1.916,1.856,1.808,1.765,1.738,1.716,1.668,1.621,1.565,1.52,1.481,1.465,1.477,1.571,1.625,1.605,1.553,1.52,1.491,1.433,1.387,1.373,1.374,1.38,1.42,1.498,1.514,1.494,1.473,1.444,1.431,1.402,1.364,1.365,1.427],"ag":[14.49,15.47,14.77,14.21,13.87,13.44,13.81,13.67,13.44,13.53,14.69,14.49,15.47,15.44,15.62,16.55,16.31,17.64,16.96,16.86,16.63,16.8,16.72,16.81,16.23,16.23,16.38,16.23,16.55,16.24,17.03,17.26,31.92,34.55,35.07,35.46,34.63,34.88,20.16,18.98,17.49,16.71,16.26,15.75,15.88,14.28,16.38,17.51],"co":[28.73,28.73,28.73,28.73,28.73,28.73,28.73,28.73,14.09,14.09,14.09,14.09,14.09,14.09,28.73,28.73,28.73,28.73,28.73,28.73,28.73,28.73,28.73,28.73,28.73,28.73,14.09,14.09,14.09,14.09,14.09,14.09,43.09,43.09,43.09,43.09,43.09,43.09,28.73,28.73,28.73,28.73,28.73,28.73,14.09,14.09,14.09,14.09],"t":[2.4,2.5,2.6,2.5,2.4,2.35,2.3,2.2,2.1,1.9,1.7,1.5,1.3,1.35,1.4,1.45,1.5,1.45,1.4,1.6,1.8,2.1,2.4,2.75,3.1,3.45,3.8,4.05,4.3,4.4,4.5,4.5,4.5,4.55,4.6,4.45,4.3,4.1,3.9,3.8,3.7,3.55,3.4,3.25,3.1,3.05,3.0,3.0]};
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
  const hh = i => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`;

  /* I. Price a winter day */
  {
    const cv = document.getElementById('price-c'), read = document.getElementById('price-read');
    let S = fit(cv), tar = 'ag', pos = 48, t0 = null;
    const NAME = { ag: 'Agile', co: 'Cosy' };
    const col = p => { const t = Math.max(0, Math.min(1, (p - 12) / 26)); return `rgb(${Math.round(143 + (255 - 143) * t)},${Math.round(179 + (91 - 179) * t)},${Math.round(165 + (58 - 165) * t)})`; };
    const draw = () => {
      const { g, W, H } = S, narrow = W < 520, L = narrow ? 30 : 40, R = 12, T = 34, B = H - 74;
      const x = i => L + i / 48 * (W - L - R), bw = (W - L - R) / 48, y = v => B - v / 3 * (B - T);
      const rates = D[tar];
      g.clearRect(0, 0, W, H);
      g.strokeStyle = C.line; g.lineWidth = 1; g.fillStyle = C.soft; g.font = font(400, 11); g.textAlign = 'right';
      for (let v = 0; v <= 3; v++) { g.beginPath(); g.moveTo(L, y(v)); g.lineTo(W - R, y(v)); g.stroke(); g.fillText(`${v} kW`, L - 4, y(v) + 4); }
      g.beginPath();
      D.hi.forEach((v, i) => { const X = x(i) + bw / 2; i ? g.lineTo(X, y(Math.min(3, v))) : g.moveTo(X, y(Math.min(3, v))); });
      for (let i = 47; i >= 0; i--) g.lineTo(x(i) + bw / 2, y(D.lo[i]));
      g.fillStyle = 'rgba(143,179,165,.13)'; g.fill();
      let cost = 0, kwh = 0;
      for (let i = 0; i < 48; i++) {
        const on = i < pos;
        g.fillStyle = col(rates[i]); g.globalAlpha = on ? 0.95 : 0.22;
        g.fillRect(x(i) + 1, y(D.m[i]), bw - 2, B - y(D.m[i]));
        g.globalAlpha = 1;
        if (on) { cost += D.m[i] * 0.5 * rates[i] / 100; kwh += D.m[i] * 0.5; }
      }
      const ry = p => H - 6 - p / 45 * 30;
      g.beginPath(); rates.forEach((p, i) => { const X = x(i) + bw / 2; i ? g.lineTo(X, ry(p)) : g.moveTo(X, ry(p)); }); g.strokeStyle = C.soft; g.lineWidth = 1.5; g.stroke();
      g.textAlign = 'left'; g.font = font(500, 11); g.fillStyle = C.soft; g.fillText(`${NAME[tar]} price, p/kWh`, L, H - 40);
      g.textAlign = 'center';
      for (const i of [0, 12, 24, 36]) g.fillText(hh(i), x(i) + bw / 2, B + 14);
      if (pos < 48) { g.strokeStyle = C.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x(pos), T - 6); g.lineTo(x(pos), B); g.stroke(); }
      g.textAlign = 'right'; g.font = font(400, 12); g.fillStyle = C.soft; g.fillText(`${kwh.toFixed(1)} kWh`, W - R, T - 14);
      g.font = font(600, 16); g.fillStyle = C.ink; g.fillText(`£${cost.toFixed(2)}`, W - R - (narrow ? 62 : 70), T - 14); g.textAlign = 'left';
      read.innerHTML = pos >= 48 ? `The whole day on <b>${NAME[tar]}</b>: <b>£${cost.toFixed(2)}</b> for ${kwh.toFixed(1)} kWh. ${tar === 'ag' ? 'Switch to Cosy and the same heat costs more.' : 'On Agile the same heat costs about £3.49.'} The shaded band is the likely range of demand.`
        : `${hh(pos)}. Running total <b>£${cost.toFixed(2)}</b>. Red bars are the expensive half hours.`;
    };
    const run = () => {
      if (still) { pos = 48; draw(); return; }
      t0 = performance.now();
      const go = now => { pos = Math.min(48, Math.floor((now - t0) / 70)); draw(); if (pos < 48) requestAnimationFrame(go); };
      requestAnimationFrame(go);
    };
    document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.seg button').forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); });
      tar = b.dataset.t; run();
    }));
    document.getElementById('price-run').addEventListener('click', run);
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.4 }).observe(cv);
    new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
    draw();
  }

  /* II. Cold start: with and without heat telemetry */
  {
    const cv = document.getElementById('cold-c'), btn = document.getElementById('cold-run');
    let S = fit(cv), without = false, cur = 0.93, raf = 0;
    const draw = () => {
      const { g, W, H } = S, L = 20, R = 20, T = 40, B = H - 60;
      g.clearRect(0, 0, W, H);
      const bars = [['With heat telemetry', 0.93, C.sage], ['What a new user has', cur, C.red]];
      const bw = Math.min(150, (W - L - R) / 4), gap = (W - L - R - 2 * bw) / 3;
      g.strokeStyle = C.line; g.lineWidth = 1;
      for (let v = 0; v <= 1; v += 0.25) { const yy = B - v * (B - T); g.beginPath(); g.moveTo(L, yy); g.lineTo(W - R, yy); g.stroke(); }
      bars.forEach(([lab, v, c], i) => {
        const X = L + gap + i * (bw + gap), top = B - v * (B - T);
        g.fillStyle = c; g.globalAlpha = i === 1 && !without ? 0.35 : 0.9; g.fillRect(X, top, bw, B - top); g.globalAlpha = 1;
        g.font = font(400, 28); g.fillStyle = C.ink; g.textAlign = 'center';
        g.font = '400 30px "Fraunces",Georgia,serif'; g.fillText(`R² ${v.toFixed(2)}`, X + bw / 2, top - 12);
        g.font = font(500, 13); g.fillStyle = C.soft; g.fillText(lab, X + bw / 2, B + 20);
      });
      g.textAlign = 'left';
    };
    const animate = to => {
      cancelAnimationFrame(raf);
      const from = cur, t0 = performance.now();
      const go = now => { const k = still ? 1 : Math.min(1, (now - t0) / 900), e = 1 - (1 - k) ** 3; cur = from + (to - from) * e; draw(); if (k < 1) raf = requestAnimationFrame(go); };
      raf = requestAnimationFrame(go);
    };
    btn.addEventListener('click', () => {
      without = !without; btn.textContent = without ? 'Give it back' : 'Take the telemetry away';
      btn.classList.toggle('on', without); animate(without ? 0.61 : 0.93);
    });
    new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
    draw();
  }

  /* III. Median against mean */
  {
    const cv = document.getElementById('med-c'), sl = document.getElementById('slot'), read = document.getElementById('med-read');
    let S = fit(cv);
    const Z = 1.2816;
    const par = i => { const a = Math.log(Math.max(0.005, D.lo[i])), b = Math.log(D.hi[i]); return { mu: (a + b) / 2, s: Math.max(0.05, (b - a) / (2 * Z)) }; };
    const medSum = D.lo.reduce((s, l, i) => s + Math.exp(par(i).mu) * 0.5, 0), meanSum = D.m.reduce((s, v) => s + v * 0.5, 0);
    const draw = () => {
      const { g, W, H } = S, i = +sl.value, { mu, s } = par(i), narrow = W < 520;
      const L = 16, R = 16, T = 30, B = H * 0.62, XM = 3;
      const x = v => L + v / XM * (W - L - R);
      const pdf = v => v <= 0 ? 0 : Math.exp(-((Math.log(v) - mu) ** 2) / (2 * s * s)) / (v * s * 2.5066);
      let pm = 0; for (let v = 0.01; v < XM; v += 0.01) pm = Math.max(pm, pdf(v));
      const y = p => B - Math.min(1, p / pm) * (B - T);
      g.clearRect(0, 0, W, H);
      g.beginPath(); g.moveTo(x(0), B);
      for (let v = 0.005; v <= XM; v += 0.005) g.lineTo(x(v), y(pdf(v)));
      g.lineTo(x(XM), B); g.closePath(); g.fillStyle = 'rgba(143,179,165,.22)'; g.fill(); g.strokeStyle = C.sage; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = C.line; g.beginPath(); g.moveTo(L, B); g.lineTo(W - R, B); g.stroke();
      g.fillStyle = C.soft; g.font = font(400, 11); g.textAlign = 'center';
      for (let v = 0; v <= 3; v++) g.fillText(`${v} kW`, x(v), B + 14);
      const med = Math.exp(mu), mean = D.m[i];
      const mark = (v, c, lab, dy) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x(v), T - 4); g.lineTo(x(v), B); g.stroke(); g.fillStyle = c; g.font = font(600, 12); g.textAlign = v > 2.2 ? 'right' : 'left'; g.fillText(lab, x(v) + (v > 2.2 ? -6 : 6), T + dy); };
      mark(med, C.ink, `median ${med.toFixed(2)} kW`, 4); mark(mean, C.red, `mean ${mean.toFixed(2)} kW`, 22);
      g.textAlign = 'left'; g.font = font(600, 13); g.fillStyle = C.soft; g.fillText(`${hh(i)}, outside ${D.t[i]} °C`, L, T - 12);
      const by = B + 42, bh = narrow ? 20 : 24, bx = narrow ? 124 : 150, sc = (W - bx - R - 70) / meanSum;
      [['Sum of medians', medSum, C.ink], ['Sum of means', meanSum, C.red]].forEach(([lab, v, c], k) => {
        const yy = by + k * (bh + 12);
        g.fillStyle = C.soft; g.font = font(500, narrow ? 12 : 13); g.textAlign = 'left'; g.fillText(lab, L, yy + bh * 0.7);
        g.fillStyle = c; g.globalAlpha = 0.85; g.fillRect(bx, yy, v * sc, bh); g.globalAlpha = 1;
        g.fillStyle = C.ink; g.fillText(`${v.toFixed(1)} kWh`, bx + v * sc + 8, yy + bh * 0.7);
      });
      read.innerHTML = `At ${hh(i)} the median says <b>${med.toFixed(2)} kW</b>, the mean <b>${mean.toFixed(2)} kW</b>. Over the day, adding medians gives ${medSum.toFixed(1)} kWh; the honest total is ${meanSum.toFixed(1)}.`;
    };
    sl.addEventListener('input', draw);
    new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
    draw();
  }
}
