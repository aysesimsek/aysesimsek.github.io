{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  if (!still && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', e => { root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });
  }

  /* Quotes: split into words, reveal as they come into view */
  document.querySelectorAll('blockquote').forEach(q => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3 && n.textContent.trim()) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w, i) => {
            if (!w.trim()) { frag.appendChild(document.createTextNode(w)); return; }
            const s = document.createElement('span'); s.className = 'q-w'; s.textContent = w;
            s.style.transitionDelay = (i * 0.035).toFixed(2) + 's'; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'CITE') walk(n);
      });
    };
    walk(q);
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.3 });
  document.querySelectorAll('blockquote').forEach(q => still ? q.classList.add('in') : io.observe(q));

  /* Kinetic headlines: every letter is a seed */
  let seed = 3;
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const kin = h => {
    const text = h.textContent; h.textContent = ''; h.setAttribute('aria-label', text);
    const letters = [];
    text.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span'); w.style.whiteSpace = 'nowrap'; w.setAttribute('aria-hidden', 'true');
      [...word].forEach(ch => { const s = document.createElement('span'); s.className = 'k-l'; s.textContent = ch; w.appendChild(s); letters.push(s); });
      h.appendChild(w); if (wi < arr.length - 1) h.appendChild(document.createTextNode(' '));
    });
    const big = h.tagName === 'H1', rest = big ? 7 : 4;
    const scatter = amt => {
      let hot = 0;
      letters.forEach(s => {
        const dy = (r() - 0.5) * amt, rot = (r() - 0.5) * amt * 0.5;
        s.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
        const on = amt > 0 && r() < (big ? 0.06 : 0.05) && hot < 2; if (on) hot++;
        s.classList.toggle('hot', on);
      });
    };
    const shake = () => { if (still) return; scatter(big ? 26 : 16); setTimeout(() => scatter(rest), 600); };
    scatter(still ? 0 : (big ? 40 : 24));
    return { shake, settle: () => scatter(still ? 0 : rest) };
  };
  const heads = [...document.querySelectorAll('h1, h2')].filter(h => !h.closest('nav') && !h.querySelector('*'));
  const hio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target._k.settle(); hio.unobserve(e.target); } }), { threshold: 0.4 });
  heads.forEach(h => {
    h._k = kin(h);
    if (still) return;
    hio.observe(h);
    h.addEventListener('pointerenter', () => h._k.shake());
  });
  const main = document.querySelector('h1.kinetic');
  window.reseedTitle = () => main && main._k && main._k.shake();
}

/* Dice that follow the cursor: God may not play dice, but the cursor does */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still && matchMedia('(pointer: fine)').matches) {
    const FACES = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
    const dice = [0, 1, 2].map(i => {
      const el = document.createElement('div'); el.className = 'die' + (i === 0 ? ' lead' : ''); el.setAttribute('aria-hidden', 'true');
      for (let j = 0; j < 9; j++) el.appendChild(document.createElement('i'));
      document.body.appendChild(el);
      return { el, x: innerWidth / 2, y: innerHeight / 2, rot: 0, vr: 0, face: 1 + i * 2, k: 0.2 - i * 0.055 };
    });
    const show = (d, f) => { d.face = f; [...d.el.children].forEach((p, j) => p.classList.toggle('p', FACES[f].includes(j))); };
    dice.forEach(d => show(d, d.face));
    let mx = -100, my = -100, lastRoll = 0, moved = false;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!moved) { moved = true; dice.forEach(d => { d.x = mx; d.y = my; d.el.classList.add('on'); }); } }, { passive: true });
    document.addEventListener('pointerleave', () => dice.forEach(d => d.el.classList.remove('on')));
    document.addEventListener('pointerenter', () => moved && dice.forEach(d => d.el.classList.add('on')));
    addEventListener('pointerdown', () => dice.forEach(d => { d.vr += 30 + Math.random() * 30; show(d, 1 + Math.floor(Math.random() * 6)); }));
    const step = now => {
      let tx = mx + 18, ty = my + 16;
      dice.forEach((d, i) => {
        const dx = tx - d.x, dy = ty - d.y;
        d.x += dx * d.k; d.y += dy * d.k;
        const speed = Math.hypot(dx, dy);
        d.vr = d.vr * 0.9 + speed * 0.12;
        d.rot += d.vr * 0.2;
        if (speed > 6 && now - lastRoll > 140) show(d, 1 + Math.floor(Math.random() * 6));
        d.el.style.transform = `translate(${(d.x - 12).toFixed(1)}px,${(d.y - 12).toFixed(1)}px) rotate(${d.rot.toFixed(1)}deg)`;
        tx = d.x + 14; ty = d.y + 10;
      });
      if (now - lastRoll > 140) lastRoll = now;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

/* Easter eggs: typed anywhere, or in the terminal on the home page */
{
  const EGGS = ['42', 'seed', 'winter', 'panic', 'phd', 'coffee', 'sudo'];
  let buf = '', tt = null;
  const found = () => { try { return new Set(JSON.parse(localStorage.getItem('eggs') || '[]')); } catch (e) { return new Set(); } };
  const mark = k => { const f = found(); f.add(k); try { localStorage.setItem('eggs', JSON.stringify([...f])); } catch (e) {} return f.size; };
  const toast = (msg, k) => {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const n = k ? mark(k) : 0;
    el.innerHTML = msg + (k ? `<small>Secret ${n} of ${EGGS.length} found</small>` : '');
    el.classList.add('in'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('in'), 4200);
    window.reseedTitle && window.reseedTitle();
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const overlay = (ms, frame) => {
    if (still) return;
    const c = document.createElement('canvas'); c.className = 'egg-layer'; document.body.appendChild(c);
    const d = devicePixelRatio || 1, W = innerWidth, H = innerHeight; c.width = W * d; c.height = H * d;
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const t0 = performance.now();
    const go = now => { const t = now - t0; g.clearRect(0, 0, W, H); frame(g, W, H, t); if (t < ms) requestAnimationFrame(go); else c.remove(); };
    requestAnimationFrame(go);
  };
  const pip = (g, x, y, s, n, red) => {
    g.fillStyle = red ? '#ff5b3a' : 'rgba(13,21,23,.92)'; g.strokeStyle = red ? '#ff5b3a' : 'rgba(236,230,220,.8)'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect ? g.roundRect(-s / 2, -s / 2, s, s, s * 0.22) : g.rect(-s / 2, -s / 2, s, s); g.fill(); g.stroke();
    const P = { 2: [[-1, -1], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] }[n];
    g.fillStyle = red ? '#120a08' : '#ece6dc'; P.forEach(([a, b]) => { g.beginPath(); g.arc(a * s * 0.24, b * s * 0.24, s * 0.08, 0, 6.29); g.fill(); });
  };
  const ACT = {
    '42': () => {
      const D = Array.from({ length: 42 }, (_, i) => ({ x: Math.random() * innerWidth, y: -40 - Math.random() * 400, vx: (Math.random() - 0.5) * 3, vy: 0, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, n: i % 2 ? 2 : 4, red: i % 7 === 0, s: 18 + Math.random() * 14 }));
      overlay(5200, (g, W, H, t) => { D.forEach(d => { d.vy += 0.35; d.x += d.vx; d.y += d.vy; d.r += d.vr; if (d.y > H - d.s / 2) { d.y = H - d.s / 2; d.vy *= -0.45; d.vx *= 0.8; d.vr *= 0.6; } g.save(); g.globalAlpha = t > 4200 ? Math.max(0, 1 - (t - 4200) / 1000) : 1; g.translate(d.x, d.y); g.rotate(d.r); pip(g, 0, 0, d.s, d.n, d.red); g.restore(); }); });
      return 'Don’t panic. 42 dice, every one a 4 or a 2. Still not a valid seed strategy.';
    },
    'seed': () => {
      const h = Math.floor(Math.random() * 360), sd = Math.floor(Math.random() * 99999);
      document.documentElement.style.setProperty('--red', `hsl(${h} 95% 62%)`);
      return `Universe re-seeded with seed ${sd}. Same site, different run. Refresh to go back to the original.`;
    },
    'winter': () => {
      const F = Array.from({ length: 160 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * -innerHeight, r: 1 + Math.random() * 2.6, v: 0.6 + Math.random() * 1.4, ph: Math.random() * 6 }));
      overlay(7000, (g, W, H, t) => { F.forEach(f => { f.y += f.v; f.x += Math.sin(t / 700 + f.ph) * 0.6; if (f.y > H) f.y = -5; g.globalAlpha = t > 6000 ? 1 - (t - 6000) / 1000 : 0.85; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.29); g.fillStyle = '#ece6dc'; g.fill(); }); g.globalAlpha = 1; });
      return 'Winter is coming. Heat pump demand forecast: up, with a likely range.';
    },
    'panic': () => {
      const cx = innerWidth / 2, cy = innerHeight / 2, A = Array.from({ length: 140 }, () => { const a = Math.random() * 6.28, r = Math.random() * 60; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: 0, vy: 0, red: Math.random() < 0.15 }; });
      overlay(5200, (g, W, H, t) => { A.forEach(p => { const ex = p.x < cx ? 0 : W, dx = ex - p.x, dy = H / 2 - p.y, d = Math.hypot(dx, dy) || 1; p.vx += dx / d * 0.25 + (Math.random() - 0.5) * 0.6; p.vy += dy / d * 0.08 + (Math.random() - 0.5) * 0.6; p.vx *= 0.94; p.vy *= 0.94; p.x += p.vx; p.y += p.vy; g.globalAlpha = t > 4400 ? 1 - (t - 4400) / 800 : 1; g.beginPath(); g.arc(p.x, p.y, 3.2, 0, 6.29); g.fillStyle = p.red ? '#ff5b3a' : '#ece6dc'; g.fill(); }); g.globalAlpha = 1; });
      return 'Please walk calmly to the nearest exit. Faster is slower.';
    },
    'phd': () => {
      const C = Array.from({ length: 36 }, () => ({ x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight + 20, vx: (Math.random() - 0.5) * 6, vy: -12 - Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25 }));
      overlay(4600, (g, W, H, t) => { C.forEach(c => { c.vy += 0.3; c.x += c.vx; c.y += c.vy; c.r += c.vr; g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.globalAlpha = t > 3800 ? 1 - (t - 3800) / 800 : 1; g.fillStyle = '#ece6dc'; g.beginPath(); g.moveTo(-16, 0); g.lineTo(0, -7); g.lineTo(16, 0); g.lineTo(0, 7); g.closePath(); g.fill(); g.fillStyle = '#26343a'; g.fillRect(-8, 2, 16, 8); g.strokeStyle = '#ff5b3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(12, 10); g.stroke(); g.restore(); }); });
      return 'Permanent head damage, now with minor corrections.';
    },
    'coffee': () => 'Error 418: I’m a teapot. Try çay instead.',
    'sudo': () => 'Nice try. You do not have root on this portfolio. You do have my email.'
  };
  window.__egg = k => { if (ACT[k]) { toast(ACT[k](), k); return true; } return false; };
  window.__toast = m => toast(m);
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key.length !== 1) return;
    buf = (buf + e.key.toLowerCase()).slice(-10);
    for (const k of EGGS) if (buf.endsWith(k)) { window.__egg(k); buf = ''; break; }
  });

  /* The terminal */
  const term = document.getElementById('term');
  if (term) {
    const out = term.querySelector('.tout'), inp = term.querySelector('input');
    const print = h => { const d = document.createElement('div'); d.innerHTML = h; out.appendChild(d); while (out.children.length > 9) out.firstChild.remove(); out.scrollTop = out.scrollHeight; };
    const esc = x => x.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const PAGES = { education: 'projects/education.html', experience: 'projects/experience.html', papers: 'papers.html', heatcast: 'projects/heatcast.html', asklepion: 'projects/asklepion.html', crowdsim: 'projects/crowdsim.html', phd: 'projects/thesis.html' };
    const CMD = {
      help: () => 'Try: <b>whoami</b>, <b>ls</b>, <b>cd</b> &lt;place&gt;, <b>contact</b>, <b>hint</b>, <b>clear</b>. Some commands are not on this list.',
      whoami: () => 'Ayse SIMSEK. ML researcher and engineer. Teaches machines to say “I’m not sure”. Based in Istanbul.',
      ls: () => 'education/  experience/  papers/  heatcast/  asklepion/  crowdsim/  phd/',
      contact: () => 'asimsek92@gmail.com. Or type <b>sudo hire ayse</b>.',
      hint: () => { const left = EGGS.filter(k => !found().has(k)); const H = { '42': 'the answer to everything', seed: 'what every training run starts from', winter: 'what is coming, according to House Stark', panic: 'what you should not do in a crowd', phd: 'three letters, six years', coffee: 'what fuels a PhD, in HTTP terms', sudo: 'the command that grants everything, almost' }; return left.length ? `A hint: ${H[left[0]]}. ${left.length} secrets left.` : 'You found them all. Email me; you clearly read things to the end.'; },
      clear: () => { out.innerHTML = ''; return null; }
    };
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const raw = inp.value.trim(), v = raw.toLowerCase(); inp.value = ''; if (!raw) return;
      print(`<span class="pr">$</span> ${esc(raw)}`);
      if (v === 'sudo hire ayse') { print('Permission granted. Opening your email...'); mark('sudo'); setTimeout(() => { location.href = 'mailto:asimsek92@gmail.com?subject=Hello%20Ayse'; }, 700); return; }
      if (v.startsWith('cd ')) { const k = v.slice(3).replace(/\/$/, ''); if (PAGES[k]) { print(`Entering ${k}...`); setTimeout(() => { location.href = PAGES[k]; }, 500); } else print(`cd: ${esc(k)}: no such place. Try <b>ls</b>.`); return; }
      if (CMD[v]) { const r = CMD[v](); if (r) print(r); return; }
      if (window.__egg(v)) { print('<span class="hot">Something happened.</span>'); return; }
      print(`${esc(v.split(' ')[0])}: command not found. Not everything that counts can be counted, but <b>help</b> can.`);
    });
    term.addEventListener('click', () => inp.focus());
  }
}

/* Visitor seed, rooms explored, error bars, recruiter mode */
{
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  let seed = +LS.get('siteSeed', 0); if (!seed) { seed = 1 + Math.floor(Math.random() * 99998); LS.set('siteSeed', seed); }
  window.SITE_SEED = seed;
  const root = '/';
  const ROOMS = [
    ['home', 'Home', 'index.html'], ['education', 'Education', 'projects/education.html'], ['experience', 'Experience', 'projects/experience.html'], ['papers', 'Papers', 'papers.html'],
    ['thesis', 'The PhD', 'projects/thesis.html'], ['heatcast', 'Heatcast', 'projects/heatcast.html'], ['asklepion', 'Stroke on CT', 'projects/asklepion.html'], ['crowdsim', 'CrowdSim', 'projects/crowdsim.html'],
    ['cyber', 'Cyber games', 'projects/cyber.html'], ['equity', 'Mind the gap', 'projects/equity.html'], ['pictures', 'Data as pictures', 'projects/pictures.html'], ['teaching', 'Teaching', 'projects/teaching.html']
  ];
  const file = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const here = file === 'index' ? 'home' : file;
  const seen = new Set(LS.get('rooms', []));
  const isRoom = ROOMS.some(r => r[0] === here);
  const fresh = isRoom && !seen.has(here);
  if (isRoom) { seen.add(here); LS.set('rooms', [...seen]); }
  const say = (m, k) => { if (window.__toast) window.__toast(m); };

  /* HUD */
  const hud = document.createElement('div'); hud.className = 'hud';
  const nRooms = () => ROOMS.filter(r => seen.has(r[0])).length;
  hud.innerHTML = `<button type="button" class="hud-pill" aria-expanded="false"><span class="hud-dot"></span>Run #${seed}<span class="hud-sep"></span><span class="hud-rooms">${nRooms()}/${ROOMS.length} rooms</span></button>
  <div class="hud-panel" hidden>
    <p><b>Your visit is run #${seed} of this website.</b> The rivers, dice and Galton balls you see follow your seed. Other visitors saw something slightly different. That is the whole PhD in one sentence.</p>
    <button type="button" class="hud-reroll">Re-run me with a new seed</button>
    <h4>Rooms explored</h4>
    <ul>${ROOMS.map(r => `<li class="${seen.has(r[0]) ? 'done' : ''}${r[0] === here ? ' here' : ''}"><a href="${root}${r[2]}">${r[1]}</a></li>`).join('')}</ul>
    <p class="hud-foot">${nRooms() === ROOMS.length ? 'All rooms explored. There is one more, but you only find it by getting lost.' : 'Explore them all. Something happens.'}</p>
  </div>`;
  document.body.appendChild(hud);
  const pill = hud.querySelector('.hud-pill'), panel = hud.querySelector('.hud-panel');
  pill.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; pill.setAttribute('aria-expanded', open); });
  addEventListener('click', e => { if (!hud.contains(e.target)) { panel.hidden = true; pill.setAttribute('aria-expanded', false); } });
  hud.querySelector('.hud-reroll').addEventListener('click', () => { LS.set('siteSeed', 1 + Math.floor(Math.random() * 99998)); location.reload(); });
  if (/^404/.test(document.title)) setTimeout(() => window.__toast && window.__toast('Secret room found: the 404. Statistically, you were always going to end up here eventually.'), 1200);
  if (fresh && nRooms() === ROOMS.length) setTimeout(() => window.__toast && window.__toast('All 12 rooms explored. You read portfolios to the end. I would like to work with you: asimsek92@gmail.com'), 900);

  /* Nav toggles */
  const nav = document.querySelector('nav .wrap');
  if (nav) {
    const box = document.createElement('span'); box.className = 'modes';
    box.innerHTML = `<button type="button" class="mode" data-m="eb" aria-pressed="false" title="Show error bars on every number">±</button><button type="button" class="mode" data-m="rec" aria-pressed="false" title="Recruiter mode: the 30-second version">30s</button>`;
    nav.appendChild(box);
    box.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m, !document.body.classList.contains(b.dataset.m))));
  }

  /* Error bars */
  const JOKES = ['± 1 seed', '± Reviewer 2', '± coffee', '± a rerun', '± noise', '± 2 std', '± Tuesday', '± jet lag', '± a typo', '± p-hacking (none)', '± the weather', '± GPU mood'];
  const applyEB = on => {
    document.querySelectorAll('.ebx').forEach(x => x.remove());
    let bar = document.querySelector('.eb-bar'); if (bar) bar.remove();
    if (!on) return;
    let i = seed % JOKES.length;
    document.querySelectorAll('.facts .n, .cave .n, .trust .n, .levels b, .degrees b, .door b, h1.kinetic').forEach(el => { const s = document.createElement('span'); s.className = 'ebx'; s.textContent = JOKES[i++ % JOKES.length]; el.appendChild(s); });
    bar = document.createElement('div'); bar.className = 'eb-bar'; bar.innerHTML = 'Error bars on. Every headline number now carries its uncertainty. The real uncertainties are in the text; these ones are for fun. <button type="button">Remove</button>';
    bar.querySelector('button').addEventListener('click', () => setMode('eb', false));
    document.body.appendChild(bar);
  };

  /* Recruiter mode */
  const TLDR = {
    home: ['Machine learning researcher and engineer. PhD in Computing, Newcastle University (viva passed 2026). Based in Istanbul.', 'Speciality: models that are honest about uncertainty. Seed variability, probabilistic forecasting, calibration, careful evaluation.', 'Recent: heat pump forecasting (R² 0.93 on unseen homes, public app), CT stroke segmentation (Dice 0.687 on AISD, deployed on GCP), crowd safety simulation.'],
    education: ['PhD Computing, Newcastle University, 2021 to 2027: The structure of stochasticity in deep learning. Viva passed July 2026.', 'MSc Advanced Computer Science with Distinction, Newcastle University, 2021: deep learning on edge devices.', 'MSc and BSc Computer Engineering, Dokuz Eylül University: a VR physics lab, and the first papers.'],
    experience: ['Applied ML Research Engineer, Newcastle University, 2026 to now: cold-start heat pump forecasting and the Heatcast app.', 'AI Research Engineer, Asklepion.Health, 2024 to 2026: CT stroke segmentation, de-identified cohort of 247 patients, GCP deployment.', 'Also: Data Scientist (student equity, 2025), Research Assistant (multi-agent RL for cyber defence, 2024), Teaching Assistant (26 module runs), 3 years of software development.'],
    papers: ['2 journal papers: SN Computer Science (2020), Symmetry (2022, first author).', '4 conference papers, including IEEE BigData 2023 (first author, with Dr A. S. McGough).', '3 journal papers in preparation from the PhD on seed variability, its behavioural structure, and augmentation across seeds.'],
    thesis: ['Tens of thousands of trained models, including 31,600 runs in the largest study.', 'An exact law for how many seeds are enough, plus assurance levels for reporting results.', 'Correctness follows the image, not the seed; augmentation can hurt single models yet help ensembles.'],
    heatcast: ['Cold-start forecasting of half-hourly heat pump demand on 635 monitored systems, replicated on the UK Electrification of Heat trial.', 'Daily R² 0.93 on never-seen homes (0.61 without heat telemetry); reporting the predictive mean cut per-step bias 6.3-fold.', 'Public app: Flutter and Firebase front end, Dockerised FastAPI with PyTorch and LightGBM, auto-deployed. Cheapest tariff for 97.5% of households.'],
    asklepion: ['AI Research Engineer at a healthcare AI startup, 2024 to 2026, with neuroscientists and radiologists.', 'De-identified CT and MRI cohort of 247 patients (about 264k DICOM files); 3D nnU-Net with MRI-transferred labels.', 'Dice 0.687 on the official AISD test set (best published 0.62), 51/51 visible infarcts found; REST service on Vertex AI, about 140 s per study.'],
    crowdsim: ['Crowd simulator with a stigmergic affect field: panic stored in the environment, which becomes a crush-risk map.', 'Validated walking physics; reproduces the 2022 Itaewon crush location (11.1 vs 9.95 people per m²); a one-way rule halves the peak.', 'Early warning signal rises about 10× before panic tips. Next: world models and calibrated early warning for crowd disasters.'],
    cyber: ['Research Assistant on Playing Cyber Security Games, with the MoD, University of Kent and Newcastle University.', 'Turned PrimAITE into a two-agent environment where an AI attacker and an AI defender learn from each other.', 'Symptom-based approach that keeps the attacker harmless; PettingZoo, Ray RLlib, PPO.'],
    equity: ['Data Scientist, Student Outcome Equity Analytics, Newcastle University, 2025.', 'Attainment gap analysis with Mann-Whitney U, Cliff’s delta, Benjamini-Hochberg FDR and small-sample warnings.', 'Built the Inclusive Gap Checker, a Flask web tool for educators: upload, test, warn, plot.'],
    pictures: ['Two journal papers that turn data into images for CNNs.', 'SN Computer Science 2020: programming language from code screenshots vs text, above 93.5% on all datasets, 99.4% on 40,000 images.', 'Symmetry 2022 (first author): HARSI, activity recognition from signal images, 98% with VGG19 vs 90.9% published average.'],
    teaching: ['26 module runs across 15 modules at Newcastle University, 2021 to 2026, from first-year programming to MSc deep learning.', '3 runs on the module teaching team.', 'MSc dissertation supervision on language model calibration and fairness in federated learning.']
  };
  const applyRec = on => {
    document.querySelectorAll('.tldr').forEach(x => x.remove());
    if (!on || !TLDR[here]) return;
    const sec = document.createElement('section'); sec.className = 'band tldr';
    sec.innerHTML = `<div class="wrap"><span class="num">Recruiter mode</span><h2>The 30-second version.</h2><p class="soft" style="margin-top:6px">For people with 30 seconds and 200 CVs.</p><ul>${TLDR[here].map(t => `<li>${t}</li>`).join('')}</ul><p><button type="button" class="tl-off">Show me the full story</button> <a class="go" href="mailto:asimsek92@gmail.com">Email Ayse</a></p></div>`;
    sec.querySelector('.tl-off').addEventListener('click', () => setMode('rec', false));
    const n = document.querySelector('nav'); n.parentNode.insertBefore(sec, n.nextSibling);
    scrollTo(0, 0);
  };
  const setMode = (m, on) => {
    document.body.classList.toggle(m, on);
    document.querySelectorAll(`.mode[data-m="${m}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    LS.set('mode_' + m, on);
    if (m === 'eb') applyEB(on); else applyRec(on);
  };
  if (LS.get('mode_eb', false)) setMode('eb', true);
  if (LS.get('mode_rec', false)) setMode('rec', true);

  /* CV button, shown once the file exists */
  const cvSlot = document.getElementById('cv-slot');
  if (cvSlot) fetch(root + 'cv/Ayse_SIMSEK_CV.pdf', { method: 'HEAD' }).then(r => { if (r.ok) cvSlot.hidden = false; }).catch(() => {});
}
