/* The arena: Unit 42 plays tennis, snowboards and lifts. Tap, click or press Space. */
(function () {
  var C = { red: '#ff5b3a', ink: '#ece6dc', sage: '#8fb3a5', soft: '#a39d93', line: '#26343a', bg2: '#121d20', body: '#1f2d32', dark: '#0d1517' };
  var PIPS = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] };
  var cv = document.getElementById('arena-c'), read = document.getElementById('arena-read');
  if (!cv) return;
  var g = cv.getContext('2d'), W = 0, H = 0, DPR = 1;
  function fit() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  fit();
  new ResizeObserver(fit).observe(cv);
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function say(html) { read.innerHTML = html; }
  function best(k, v) { try { if (v === undefined) return +(localStorage.getItem('u42-' + k) || 0); localStorage.setItem('u42-' + k, v); } catch (e) { return 0; } }

  /* Unit 42, drawn with its feet at (x, y). Arm angles: 0 = hanging down, positive = raised outwards. */
  function bot(x, y, s, o) {
    o = o || {};
    g.save(); g.translate(x, y); g.scale(s, s); if (o.rot) g.rotate(o.rot);
    g.fillStyle = C.line; g.fillRect(-14, -22, 8, 20); g.fillRect(6, -22, 8, 20);
    g.fillStyle = C.soft; rr(-18, -4, 15, 6, 3); g.fill(); rr(3, -4, 15, 6, 3); g.fill();
    var arm = function (sx, ang, side) {
      var hx = sx + side * Math.sin(ang) * 24, hy = -56 + Math.cos(ang) * 24;
      if (o.hands) { hx = o.hands[side < 0 ? 0 : 1][0]; hy = o.hands[side < 0 ? 0 : 1][1]; }
      g.strokeStyle = C.soft; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(sx, -56); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = C.soft; g.beginPath(); g.arc(hx, hy, 5, 0, 6.29); g.fill();
      return [hx, hy];
    };
    rr(-22, -62, 44, 40, 7); g.fillStyle = C.body; g.fill(); g.strokeStyle = C.red; g.lineWidth = 2; g.stroke();
    g.fillStyle = C.dark; g.fillRect(-15, -56, 30, 13);
    g.fillStyle = C.sage; g.font = '600 8px ui-monospace,Menlo,monospace'; g.textAlign = 'center'; g.fillText(o.screen || 'seed 42', 0, -46.5);
    g.fillStyle = C.red; g.beginPath(); g.arc(-11, -32, 3, 0, 6.29); g.fill();
    g.fillStyle = C.sage; g.beginPath(); g.arc(-2, -32, 3, 0, 6.29); g.fill();
    var lh = arm(-22, o.la === undefined ? 0.25 : o.la, -1), rh = arm(22, o.ra === undefined ? 0.25 : o.ra, 1);
    g.fillStyle = C.line; g.fillRect(-5, -67, 10, 6);
    g.save(); g.translate(0, -88); if (o.headRot) g.rotate(o.headRot);
    g.strokeStyle = C.soft; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -20); g.lineTo(-3, -26); g.lineTo(3, -30); g.lineTo(-1, -36); g.stroke();
    rr(-20, -20, 40, 40, 8); g.fillStyle = C.ink; g.fill(); g.strokeStyle = C.red; g.lineWidth = 2; g.stroke();
    g.fillStyle = C.dark;
    (PIPS[o.face || 2]).forEach(function (p) { g.beginPath(); g.arc(-20 + p[0] * 0.4, -20 + p[1] * 0.4, 3.6, 0, 6.29); g.fill(); });
    if (o.sweat) { g.fillStyle = '#7fc4e8'; for (var i = 0; i < 2; i++) { var t = (o.sweat + i * 0.5) % 1; g.beginPath(); g.arc(22 + i * 4, -10 + t * 30, 2.4, 0, 6.29); g.fill(); } }
    g.restore();
    g.restore();
    return { lh: lh, rh: rh };
  }

  var mode = 'tennis', last = performance.now(), visible = true, t0 = 0;
  var T, S, G;

  /* ---------- Tennis ---------- */
  function tennisReset() {
    T = { ball: null, speed: 300, rally: 0, swing: 0, wait: 0.6, started: false, msg: '' };
  }
  function ground() { return H - 34; }
  function launch() {
    var gy = ground(), rx = W * 0.16, mx = W - 64, x0 = mx - 22, y0 = gy - 62, vx = -T.speed;
    var xb = rx + 0.32 * (mx - rx), t1 = (x0 - xb) / T.speed, G0 = 600;
    T.ball = { x: x0, y: y0, vx: vx, vy: (gy - y0 - 0.5 * G0 * t1 * t1) / t1, trail: [] };
  }
  function tennisAction() {
    if (!T.started) { T.started = true; T.wait = 0.3; say('Serve-O-Tron 3000 is warming up. Swing when the ball reaches Unit 42.'); return; }
    if (T.swing > 0) return;
    T.swing = 0.28;
    var b = T.ball, rx = W * 0.16, gy = ground();
    if (b && b.vx < 0 && b.x > rx - 8 && b.x < rx + 80 && b.y > gy - 200) {
      var mx = W - 64, vx = T.speed * 1.15, t = Math.max(0.5, (mx - 40 - b.x) / vx);
      b.vx = vx; b.vy = (gy - 10 - b.y - 0.5 * 600 * t * t) / t;
      b.hit = true;
    }
  }
  function tennisStep(dt) {
    var gy = ground(), rx = W * 0.16, mx = W - 64;
    if (T.swing > 0) T.swing = Math.max(0, T.swing - dt);
    if (T.started && !T.ball) { T.wait -= dt; if (T.wait <= 0) launch(); }
    var b = T.ball;
    if (b) {
      b.vy += 600 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > gy - 6) { b.y = gy - 6; b.vy = -Math.abs(b.vy) * 0.72; }
      b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift();
      if (b.vx > 0 && b.x > mx - 40) {
        T.rally++; T.speed = Math.min(720, T.speed * 1.07); T.ball = null; T.wait = 0.5;
        var lines = ['Clean return.', 'Nice.', 'Unit 42 is in the zone.', 'The machine is sweating. Machines do not sweat.', 'Somebody call Wimbledon.'];
        say('<b>Rally ' + T.rally + '.</b> ' + lines[Math.min(lines.length - 1, Math.floor(T.rally / 3))]);
      } else if (b.x < -20) {
        var r = T.rally, bt = best('tennis');
        if (r > bt) best('tennis', r);
        say(r === 0 ? '<b>Missed.</b> Unit 42 blames the random seed. Tap to try again.' :
          r < 5 ? '<b>Rally of ' + r + '.</b> Promising mean, high variance. Best: ' + Math.max(r, bt) + '.' :
          '<b>Rally of ' + r + '!</b> Unit 42 thanks its training data. Best: ' + Math.max(r, bt) + '.');
        T.rally = 0; T.speed = 300; T.ball = null; T.wait = 1.2;
      }
    }
  }
  function tennisDraw(now) {
    var gy = ground(), rx = W * 0.16, mx = W - 64, cx = W / 2;
    g.fillStyle = 'rgba(143,179,165,.08)'; g.fillRect(0, gy, W, H - gy);
    g.strokeStyle = 'rgba(236,230,220,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke();
    g.strokeStyle = 'rgba(236,230,220,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, gy); g.lineTo(cx, gy - 46); g.stroke();
    g.strokeStyle = 'rgba(236,230,220,.22)'; g.lineWidth = 1;
    for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(cx - 3, gy - 44 + i * 8); g.lineTo(cx + 3, gy - 44 + i * 8); g.stroke(); }
    rr(mx - 30, gy - 78, 56, 78, 6); g.fillStyle = C.body; g.fill(); g.strokeStyle = C.sage; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = C.dark; g.beginPath(); g.arc(mx - 22, gy - 62, 8, 0, 6.29); g.fill();
    g.fillStyle = C.sage; g.font = '700 8px "Schibsted Grotesk",system-ui'; g.textAlign = 'center';
    g.fillText('SERVE-O-', mx - 2, gy - 34); g.fillText('TRON 3000', mx - 2, gy - 24);
    var sw = T.swing > 0 ? 1 - T.swing / 0.28 : 0, ang = T.swing > 0 ? -0.6 + sw * 3.2 : 0.9 + Math.sin(now / 400) * 0.08;
    var face = T.rally >= 10 ? 6 : T.rally >= 5 ? 5 : T.rally >= 2 ? 3 : 2;
    var hands = bot(rx, gy, 1.15, { ra: ang, la: 0.35, face: face, screen: 'rally ' + T.rally });
    var hx = rx + hands.rh[0] * 1.15, hy = gy + hands.rh[1] * 1.15;
    g.save(); g.translate(hx, hy); g.rotate(-ang);
    g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 16); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.ellipse(0, 30, 11, 15, 0, 0, 6.29); g.stroke();
    g.strokeStyle = 'rgba(236,230,220,.35)'; g.lineWidth = 1;
    for (var k = -6; k <= 6; k += 4) { g.beginPath(); g.moveTo(k, 18); g.lineTo(k, 42); g.stroke(); g.beginPath(); g.moveTo(-10, 30 + k); g.lineTo(10, 30 + k); g.stroke(); }
    g.restore();
    var b = T.ball;
    if (b) {
      b.trail.forEach(function (p, i) { g.fillStyle = 'rgba(214,232,90,' + (i / b.trail.length * 0.35) + ')'; g.beginPath(); g.arc(p[0], p[1], 4, 0, 6.29); g.fill(); });
      g.fillStyle = '#d6e85a'; g.beginPath(); g.arc(b.x, b.y, 6, 0, 6.29); g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(b.x, gy + 2, 6, 2, 0, 0, 6.29); g.fill();
    }
    if (!T.started) banner('Tap the court or press Space to start');
  }

  /* ---------- Snowboarding ---------- */
  function snowReset() {
    S = { y: 0, vy: 0, obs: [], speed: 320, dist: 0, spawn: 1, crashed: false, crashT: 0, started: false, flakes: S ? S.flakes : null };
    if (!S.flakes) { S.flakes = []; for (var i = 0; i < 50; i++) S.flakes.push([Math.random(), Math.random(), 0.5 + Math.random()]); }
  }
  function snowAction() {
    if (!S.started) { S.started = true; say('Dropping in. Jump over trees, rocks and NaNs.'); return; }
    if (S.crashed) { if (S.crashT > 0.6) { snowReset(); S.started = true; say('Second run. Same mountain, new seed.'); } return; }
    if (S.y >= 0) S.vy = -620;
  }
  function snowStep(dt) {
    if (!S.started || S.crashed) { if (S.crashed) S.crashT += dt; return; }
    S.speed = Math.min(760, S.speed + 14 * dt); S.dist += S.speed * dt / 40;
    S.vy += 1700 * dt; S.y += S.vy * dt; if (S.y > 0) { S.y = 0; S.vy = 0; }
    S.spawn -= dt;
    if (S.spawn <= 0) {
      var r = Math.random(), tp = r < 0.45 ? 'tree' : r < 0.8 ? 'rock' : 'nan';
      S.obs.push({ x: W + 30, t: tp, w: tp === 'tree' ? 24 : tp === 'rock' ? 30 : 30, h: tp === 'tree' ? 44 : tp === 'rock' ? 16 : 38 });
      S.spawn = (0.75 + Math.random() * 1.1) * (360 / S.speed) + 0.35;
    }
    var rx = W * 0.2;
    S.obs.forEach(function (o) { o.x -= S.speed * dt; });
    S.obs = S.obs.filter(function (o) { return o.x > -60; });
    S.obs.forEach(function (o) {
      if (!S.crashed && Math.abs(o.x - rx) < o.w / 2 + 12 && -S.y < o.h - 4) {
        S.crashed = true; S.crashT = 0;
        var m = Math.floor(S.dist), bt = best('snow'); if (m > bt) best('snow', m);
        var why = o.t === 'nan' ? 'Hit a NaN, every ML engineer’s natural predator.' : o.t === 'tree' ? 'Hit a tree. Gradient descent, taken too literally.' : 'Hit a rock. A very local minimum.';
        say('<b>' + m + ' m.</b> ' + why + ' Best: ' + Math.max(m, bt) + ' m. Tap to ride again.');
      }
    });
  }
  function snowDraw(now) {
    var gy = H - 58, rx = W * 0.2;
    S.flakes.forEach(function (f) {
      if (S.started && !S.crashed) f[0] -= (S.speed / W) * 0.016 * f[2] * 0.6;
      f[1] += 0.0015 * f[2]; if (f[0] < 0) f[0] += 1; if (f[1] > 1) f[1] -= 1;
      g.fillStyle = 'rgba(236,230,220,' + (0.2 + f[2] * 0.25) + ')'; g.beginPath(); g.arc(f[0] * W, f[1] * gy, f[2] * 1.6, 0, 6.29); g.fill();
    });
    g.save(); g.translate(W / 2, gy); g.rotate(0.04); g.translate(-W / 2, -gy);
    g.fillStyle = 'rgba(236,230,220,.09)'; g.fillRect(-40, gy, W + 80, H);
    g.strokeStyle = 'rgba(236,230,220,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-40, gy); g.lineTo(W + 40, gy); g.stroke();
    S.obs.forEach(function (o) {
      if (o.t === 'tree') {
        g.fillStyle = '#4f7d6a'; g.beginPath(); g.moveTo(o.x, gy - o.h); g.lineTo(o.x + 13, gy - 10); g.lineTo(o.x - 13, gy - 10); g.fill();
        g.fillStyle = C.ink; g.beginPath(); g.moveTo(o.x, gy - o.h); g.lineTo(o.x + 5, gy - o.h + 10); g.lineTo(o.x - 5, gy - o.h + 10); g.fill();
        g.fillStyle = '#6b5440'; g.fillRect(o.x - 3, gy - 10, 6, 10);
      } else if (o.t === 'rock') {
        g.fillStyle = '#6d7479'; g.beginPath(); g.ellipse(o.x, gy - 4, 15, 12, 0, Math.PI, 0); g.fill();
      } else {
        g.fillStyle = '#6b5440'; g.fillRect(o.x - 2, gy - 22, 4, 22);
        rr(o.x - 17, gy - 40, 34, 20, 3); g.fillStyle = C.red; g.fill();
        g.fillStyle = C.dark; g.font = '700 11px ui-monospace,Menlo,monospace'; g.textAlign = 'center'; g.fillText('NaN', o.x, gy - 26);
      }
    });
    var by = gy + S.y, rot = S.crashed ? Math.min(1.5, S.crashT * 6) : (S.y < 0 ? -0.25 : -0.08 + Math.sin(now / 300) * 0.03);
    g.save(); g.translate(rx, by); g.rotate(rot);
    rr(-30, -2, 60, 7, 3.5); g.fillStyle = C.red; g.fill();
    bot(0, -2, 0.95, { la: 1.4, ra: 1.25, face: S.crashed ? 1 : S.y < -40 ? 6 : 4, screen: Math.floor(S.dist) + ' m', headRot: S.crashed ? 0.4 : 0 });
    g.restore();
    if (S.started && !S.crashed && S.y > -2) {
      for (var i = 0; i < 3; i++) { g.fillStyle = 'rgba(236,230,220,' + (0.5 - i * 0.15) + ')'; g.beginPath(); g.arc(rx - 34 - i * 10 - Math.random() * 6, gy - 3 - Math.random() * 6, 2.5 - i * 0.6, 0, 6.29); g.fill(); }
    }
    g.restore();
    if (!S.started) banner('Tap or press Space to drop in, then to jump');
  }

  /* ---------- Gym ---------- */
  function gymReset() { G = { h: 0, reps: 0, lower: 0, started: false, flash: 0 }; }
  var GYM = { 1: 'One rep. Logged as a personal record.', 3: 'Progressive overload engaged.', 5: 'Robots do not sweat. Unit 42 is making an exception.', 8: 'Rest days are early stopping. Not today.', 12: 'This is overfitting to the gym.', 20: 'Unit 42 has achieved convergence. And biceps.' };
  function gymAction() {
    if (!G.started) { G.started = true; say('Tap fast to push the bar up. It gets heavier every rep.'); }
    if (G.lower > 0) return;
    G.h = Math.min(1, G.h + 0.11);
  }
  function gymStep(dt) {
    if (G.lower > 0) { G.lower -= dt; G.h = Math.max(0, G.lower / 0.45); return; }
    if (G.h < 1) G.h = Math.max(0, G.h - (0.22 + G.reps * 0.045) * dt);
    else {
      G.reps++; G.lower = 0.45; G.flash = 0.8;
      var bt = best('gym'); if (G.reps > bt) best('gym', G.reps);
      var m = GYM[G.reps];
      say('<b>' + G.reps + (G.reps === 1 ? ' rep.' : ' reps.') + '</b> ' + (m || 'Plates: ' + plates() + ' a side. Best: ' + Math.max(G.reps, bt) + '.'));
    }
    if (G.flash > 0) G.flash -= dt;
  }
  function plates() { return Math.min(5, 1 + Math.floor(G.reps / 2)); }
  function gymDraw(now) {
    var gy = ground(), cx = W / 2;
    g.fillStyle = 'rgba(143,179,165,.06)'; g.fillRect(cx - 160, gy - 4, 320, 8);
    g.strokeStyle = 'rgba(236,230,220,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke();
    var s = 1.5, hy = -38 - G.h * 84, shake = G.h > 0.6 && G.lower <= 0 ? (Math.random() - 0.5) * 2 * G.h : 0;
    bot(cx, gy, s, { hands: [[-30 + shake, hy], [30 + shake, hy]], face: G.h > 0.7 ? 5 : G.reps > 4 ? 3 : 2, screen: 'reps ' + G.reps, sweat: G.reps >= 5 ? (now / 700) % 1 : 0 });
    var by = gy + hy * s, n = plates();
    g.strokeStyle = C.ink; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - 95, by); g.lineTo(cx + 95, by); g.stroke();
    for (var i = 0; i < n; i++) {
      var off = 58 + i * 9, ph = 44 - i * 4;
      [-1, 1].forEach(function (d) { rr(cx + d * off - 3.5, by - ph / 2, 7, ph, 2); g.fillStyle = i % 2 ? C.sage : C.red; g.fill(); });
    }
    if (G.flash > 0) {
      g.globalAlpha = Math.min(1, G.flash * 2); g.fillStyle = C.red; g.font = '700 22px "Fraunces",Georgia,serif'; g.textAlign = 'center';
      g.fillText(G.reps === 1 ? 'PR!' : '+1 rep', cx, by - 40 - (0.8 - G.flash) * 30); g.globalAlpha = 1;
    }
    if (!G.started) banner('Tap fast or mash Space to lift');
  }

  function banner(text) {
    g.font = '600 15px "Schibsted Grotesk",system-ui'; g.textAlign = 'center';
    var w = g.measureText(text).width + 36;
    rr(W / 2 - w / 2, 18, w, 36, 18); g.fillStyle = 'rgba(13,21,23,.8)'; g.fill(); g.strokeStyle = C.red; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = C.ink; g.fillText(text, W / 2, 41);
  }

  var M = {
    tennis: { reset: tennisReset, act: tennisAction, step: tennisStep, draw: tennisDraw, intro: 'Tennis against Serve-O-Tron 3000. Tap or press Space when the ball reaches Unit 42.' },
    snow: { reset: snowReset, act: snowAction, step: snowStep, draw: snowDraw, intro: 'Snowboarding: gradient descent on an actual gradient. Tap or press Space to jump.' },
    gym: { reset: gymReset, act: gymAction, step: gymStep, draw: gymDraw, intro: 'The gym: tap as fast as you can. Every rep adds a plate.' }
  };
  function setMode(m) {
    mode = m;
    M[m].reset();
    document.querySelectorAll('[data-mode]').forEach(function (b) { if (b.closest('.modes')) { var on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } });
    say(M[m].intro);
  }
  tennisReset(); snowReset(); gymReset();
  setMode('tennis');

  function act(e) { if (e) e.preventDefault(); cv.focus({ preventScroll: true }); M[mode].act(); }
  cv.addEventListener('pointerdown', act);
  cv.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') act(e); });
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      setMode(b.dataset.mode);
      if (!b.closest('.modes')) document.getElementById('arena').scrollIntoView({ behavior: 'smooth' });
      cv.focus({ preventScroll: true });
    });
  });

  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (visible && W > 0) {
      M[mode].step(dt);
      g.clearRect(0, 0, W, H);
      M[mode].draw(now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
