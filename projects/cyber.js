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
  const R = 5, lines = [];
  for (let r = 0; r < R; r++) lines.push([0, 1, 2, 3].map(c => r * 4 + c));
  for (let c = 0; c < 4; c++) for (let r = 0; r <= 1; r++) lines.push([0, 1, 2, 3].map(k => (r + k) * 4 + c));
  for (let r = 0; r <= 1; r++) { lines.push([0, 1, 2, 3].map(k => (r + k) * 4 + k)); lines.push([0, 1, 2, 3].map(k => (r + k) * 4 + 3 - k)); }
  const LI = Array.from({ length: 20 }, (_, i) => lines.filter(l => l.includes(i)));
  const ORD = [2, 1, 3, 0, 4];
  const negamax = (b, fill, p, n, a, be) => {
    let best = -99, any = false;
    for (const r of ORD) {
      if (fill[r] >= 4) continue; any = true;
      const i = r * 4 + fill[r]; b[i] = p; fill[r]++;
      const v = LI[i].some(l => l.every(j => b[j] === p)) ? 100 - n - 1 : -negamax(b, fill, 3 - p, n + 1, -be, -a);
      fill[r]--; b[i] = 0;
      if (v > best) best = v; if (best > a) a = best; if (a >= be) break;
    }
    return any ? best : 0;
  };

  const cv = document.getElementById('c4-c'), log = document.getElementById('c4-log');
  let S = fit(cv), firstBlue = 0, b, fill, over, mode = 'rookie', winLine = null, thinking = false, hover = -1, lastMove = -1, moves;
  const RED = 1, BLUE = 2;
  const say = h => { log.innerHTML = h; };
  const geo = () => { const { W, H } = S, cell = Math.min((W - 40) / 4, (H - 50) / R), ox = (W - cell * 4) / 2, oy = 30; return { cell, ox, oy }; };
  const draw = () => {
    const { g, W, H } = S, { cell, ox, oy } = geo();
    g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(236,230,220,.14)'; g.lineWidth = 1.2;
    const ctr = i => [ox + (i % 4 + 0.5) * cell, oy + (Math.floor(i / 4) + 0.5) * cell];
    for (const l of lines) { const [x1, y1] = ctr(l[0]), [x2, y2] = ctr(l[3]); g.setLineDash([3, 5]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    g.setLineDash([]);
    for (let r = 0; r < R; r++) {
      if (r === hover && !over && !thinking) { g.fillStyle = 'rgba(143,179,165,.08)'; g.fillRect(ox, oy + r * cell, cell * 4, cell); }
      g.fillStyle = C.soft; g.font = font(500, 11); g.textAlign = 'right'; g.fillText('→', ox - 8, oy + (r + 0.55) * cell);
    }
    for (let i = 0; i < 20; i++) {
      const [x, y] = ctr(i), v = b[i], rad = cell * 0.3;
      g.beginPath(); g.arc(x, y, rad, 0, 6.29);
      g.fillStyle = v === RED ? C.red : v === BLUE ? C.sage : '#24323a'; g.fill();
      if (i === lastMove) { g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); }
      if (!v) { g.fillStyle = 'rgba(236,230,220,.25)'; g.beginPath(); g.arc(x, y, 3, 0, 6.29); g.fill(); }
    }
    if (winLine) { const [x1, y1] = ctr(winLine[0]), [x2, y2] = ctr(winLine[3]); g.strokeStyle = C.ink; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.lineCap = 'butt'; }
    g.textAlign = 'left'; g.font = font(600, 12); g.fillStyle = C.soft;
    g.fillText(thinking ? 'Red is thinking...' : over ? 'Game over' : 'Your move: click a row', ox, 18);
  };
  const place = (r, p) => {
    const i = r * 4 + fill[r]; b[i] = p; fill[r]++; lastMove = i; moves++;
    const w = LI[i].find(l => l.every(j => b[j] === p));
    if (w) { winLine = w; over = true; return 'win'; }
    if (fill.every(f => f >= 4)) { over = true; return 'draw'; }
    return null;
  };
  const redMove = () => {
    thinking = true; draw();
    setTimeout(() => {
      let r;
      const legal = [0, 1, 2, 3, 4].filter(k => fill[k] < 4), full = [0, 1, 2, 3, 4].filter(k => fill[k] >= 4);
      if (mode === 'rookie') {
        if (full.length && Math.random() < 0.18) {
          r = full[Math.floor(Math.random() * full.length)];
          thinking = false; over = true; draw();
          say(`Interval: 5\n<b>[WARNING]</b>: Illegal move made, game terminating with current player losing.\nRed tried row ${r + 1}, which is full. Red forfeits. A rookie, as promised.`);
          return;
        }
        const win = legal.find(k => { const i = k * 4 + fill[k]; b[i] = RED; const ok = LI[i].some(l => l.every(j => b[j] === RED)); b[i] = 0; return ok; });
        r = win !== undefined && Math.random() < 0.6 ? win : legal[Math.floor(Math.random() * legal.length)];
      } else if (moves === 0) r = 2;
      else if (moves === 2) r = [1, 1, 2, 3, 1][firstBlue];
      else {
        let best = -999;
        for (const k of ORD) {
          if (fill[k] >= 4) continue;
          const i = k * 4 + fill[k]; b[i] = RED; fill[k]++;
          const v = LI[i].some(l => l.every(j => b[j] === RED)) ? 100 - moves - 1 : -negamax(b, fill, BLUE, moves + 1, -99, 99);
          fill[k]--; b[i] = 0;
          if (v > best) { best = v; r = k; }
        }
      }
      const res = place(r, RED); thinking = false; draw();
      if (res === 'win') say(mode === 'perfect' ? 'Red wins. You made one mistake, and the solver never forgives.' : 'Red wins. Even a rookie gets lucky.');
      else if (res === 'draw') say('A draw. With perfect play from both sides, this is where every game ends.');
      else say(`Red compromised a node in row ${r + 1}. Your turn.`);
    }, mode === 'perfect' ? 60 : 380);
  };
  const reset = () => {
    b = new Array(20).fill(0); fill = [0, 0, 0, 0, 0]; over = false; winLine = null; lastMove = -1; moves = 0;
    say(mode === 'perfect' ? 'Red is a perfect solver and moves first. The best you can do is a draw. Good luck.' : 'Red is an agent early in training and moves first. It still breaks the rules sometimes.');
    redMove();
  };
  const rowAt = e => { const bb = cv.getBoundingClientRect(), { cell, ox, oy } = geo(), y = e.clientY - bb.top, x = e.clientX - bb.left; const r = Math.floor((y - oy) / cell); return r >= 0 && r < R && x > ox - 20 && x < ox + cell * 4 + 10 ? r : -1; };
  cv.addEventListener('pointermove', e => { const r = rowAt(e); if (r !== hover) { hover = r; draw(); } });
  cv.addEventListener('pointerleave', () => { hover = -1; draw(); });
  cv.addEventListener('click', e => {
    if (over || thinking) return;
    const r = rowAt(e); if (r < 0) return;
    if (fill[r] >= 4) { say(`Row ${r + 1} is full. In training, that move would have cost you the game. Here, try another row.`); return; }
    if (moves === 1) firstBlue = r;
    const res = place(r, BLUE); draw();
    if (res === 'win') { say('Blue wins. The network holds. Tell the Ministry.'); return; }
    if (res === 'draw') { say('A draw. With perfect play from both sides, this is where every game ends.'); return; }
    redMove();
  });
  document.querySelectorAll('.seg button').forEach(bt => bt.addEventListener('click', () => {
    document.querySelectorAll('.seg button').forEach(o => { o.classList.toggle('on', o === bt); o.setAttribute('aria-pressed', o === bt); });
    mode = bt.dataset.m; reset();
  }));
  document.getElementById('c4-new').addEventListener('click', reset);
  new ResizeObserver(() => { S = fit(cv); draw(); }).observe(cv);
  reset();
}
