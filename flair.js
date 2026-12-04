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
    const big = h.tagName === 'H1', rest = big ? 2.5 : 1.5;
    const scatter = amt => {
      let hot = 0;
      letters.forEach(s => {
        const dy = (r() - 0.5) * amt, rot = (r() - 0.5) * amt * 0.5;
        s.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
        const on = amt > 0 && r() < (big ? 0.06 : 0.05) && hot < 2; if (on) hot++;
        s.classList.toggle('hot', on);
      });
    };
    const shake = () => { if (still) return; scatter(big ? 22 : 14); setTimeout(() => scatter(rest), 600); };
    scatter(still ? 0 : (big ? 18 : 10));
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
    const PAGES = { education: 'projects/education.html', experience: 'projects/experience.html', papers: '/papers.html', heatcast: 'projects/heatcast.html', asklepion: 'projects/asklepion.html', crowdsim: 'projects/crowdsim.html', phd: 'projects/thesis.html' };
    const CMD = {
      help: () => 'Try: <b>whoami</b>, <b>ls</b>, <b>cd</b> &lt;place&gt;, <b>contact</b>, <b>hint</b>, <b>clear</b>. Some commands are not on this list.',
      whoami: () => 'Ayse SIMSEK. ML researcher and engineer. Applied AI / ML engineer. Teaches machines to say “I’m not sure”. Based in Istanbul.',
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
    ['home', 'Home', 'index.html'], ['education', 'Education', 'projects/education.html'], ['experience', 'Experience', 'projects/experience.html'], ['papers', 'Papers', 'papers.html'], ['hobbies', 'Hobbies', 'hobbies.html'],
    ['thesis', 'The PhD', 'projects/thesis.html'], ['heatcast', 'Heatcast', 'projects/heatcast.html'], ['asklepion', 'Stroke on CT', 'projects/asklepion.html'], ['crowdsim', 'CrowdSim', 'projects/crowdsim.html'],
    ['cyber', 'Cyber games', 'projects/cyber.html'], ['equity', 'Mind the gap', 'projects/equity.html'], ['pictures', 'Data as pictures', 'projects/pictures.html'], ['data', 'How much data', 'projects/data.html'], ['teaching', 'Teaching', 'projects/teaching.html']
  ];
  const file = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const here = file === 'index' ? 'home' : file;
  const seen = new Set(LS.get('rooms', []));
  const isRoom = ROOMS.some(r => r[0] === here);
  const fresh = isRoom && !seen.has(here);
  if (isRoom) { seen.add(here); LS.set('rooms', [...seen]); }
  const say = (m, k) => { if (window.__toast) window.__toast(m); };

  /* HUD: only on the Hobbies page, off the main professional path */
  if (here === 'hobbies') {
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
  }
  if (/^404/.test(document.title)) setTimeout(() => window.__toast && window.__toast('Secret room found: the 404. Statistically, you were always going to end up here eventually.'), 1200);
  if (fresh && ROOMS.every(r => seen.has(r[0]))) setTimeout(() => window.__toast && window.__toast('All ' + ROOMS.length + ' rooms explored. You read portfolios to the end. I would like to work with you: asimsek92@gmail.com'), 900);

  /* CV button, shown once the file exists */
  const cvSlot = document.getElementById('cv-slot');
  if (cvSlot) fetch(root + 'cv/Ayse_SIMSEK_CV.pdf', { method: 'HEAD' }).then(r => { if (r.ok) cvSlot.hidden = false; }).catch(() => {});
}

/* Brand: a die whose six pips are a Galton board; letters that roll; a subtitle that keeps changing */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FACES = { 1: [[32, 32]], 2: [[20, 20], [44, 44]], 3: [[18, 18], [32, 32], [46, 46]], 4: [[20, 20], [44, 20], [20, 44], [44, 44]], 5: [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]], G: [[32, 18], [23, 32], [41, 32], [14, 46], [32, 46], [50, 46]] };
  const pipsOf = k => FACES[k].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.2"/>`).join('');
  const b = document.querySelector('nav b');
  if (b) {
    const host = b.querySelector('a') || b;
    host.classList.add('brand');
    host.setAttribute('title', 'Six pips, arranged as a Galton board. Click the die.');
    const name = (w, cls) => `<span class="${cls}">${[...w].map((c, i) => `<span class="ch" style="--i:${i}">${c}</span>`).join('')}</span>`;
    host.innerHTML = `<svg class="brand-die" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="14"/><g class="pips">${pipsOf('G')}</g></svg><span class="brand-text"><span class="brand-name" aria-label="Ayse SIMSEK">${name('Ayse', 'bn-f')}${name('SIMSEK', 'bn-l')}</span><span class="bn-tag" aria-hidden="true"><span class="bn-t"></span><span class="bn-c">_</span></span></span>`;
    const die = host.querySelector('.brand-die'), pips = die.querySelector('.pips');
    let rolling = false;
    const roll = e => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      if (rolling) return; rolling = true;
      die.classList.remove('spin'); void die.getBoundingClientRect(); die.classList.add('spin');
      let n = 0; const keys = ['1', '2', '3', '4', '5'];
      const t = setInterval(() => { pips.innerHTML = pipsOf(keys[Math.floor(Math.random() * 5)]); if (++n > 7) { clearInterval(t); pips.innerHTML = pipsOf('G'); rolling = false; } }, 80);
      host.classList.remove('flip'); void host.offsetWidth; host.classList.add('flip');
    };
    die.addEventListener('click', roll);
    host.addEventListener('pointerenter', () => { if (still) return; host.classList.remove('flip'); void host.offsetWidth; host.classList.add('flip'); });
    if (!still) setTimeout(roll, 500);
    /* a subtitle that types itself */
    const LINES = ['trains models, then trains them again', 'rolls dice for science', 'forecasts winters', 'finds strokes on CT scans', 'herds simulated crowds', 'teaches machines to doubt', 'counts seeds, not sheep', 'turns data into pictures'];
    const out = host.querySelector('.bn-t');
    let li = Math.floor(Math.random() * LINES.length), ci = 0, del = false;
    const type = () => {
      const L = LINES[li];
      if (!del) { ci++; out.textContent = L.slice(0, ci); if (ci >= L.length) { del = true; return setTimeout(type, 2400); } return setTimeout(type, 45 + Math.random() * 40); }
      ci--; out.textContent = L.slice(0, ci); if (ci <= 0) { del = false; li = (li + 1) % LINES.length; return setTimeout(type, 300); }
      setTimeout(type, 22);
    };
    if (still) out.textContent = LINES[0]; else setTimeout(type, 900);
  }
  /* Nav: a sliding red ink under links, and a reading-progress line */
  const nav = document.querySelector('nav');
  if (nav) {
    const wrap = nav.querySelector('.wrap'), ink = document.createElement('span'); ink.className = 'nav-ink'; wrap.appendChild(ink);
    const links = [...wrap.querySelectorAll(':scope > a')];
    const cur = links.find(a => a.getAttribute('aria-current') === 'page');
    const place = a => { if (!a) { ink.style.opacity = 0; return; } const r = a.getBoundingClientRect(), w = wrap.getBoundingClientRect(); ink.style.opacity = 1; ink.style.width = r.width + 'px'; ink.style.transform = `translateX(${r.left - w.left + wrap.scrollLeft}px)`; };
    links.forEach(a => a.addEventListener('pointerenter', () => place(a)));
    wrap.addEventListener('pointerleave', () => place(cur));
    addEventListener('resize', () => place(cur)); setTimeout(() => place(cur), 300);
    const prog = () => { const h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); nav.style.setProperty('--prog', p.toFixed(4)); nav.classList.toggle('scrolled', h.scrollTop > 20); };
    addEventListener('scroll', prog, { passive: true }); prog();
  }
  const base = document.title;
  const AWAY = ['Come back, the run is not finished', 'Still training without you…', 'Your seed misses you', 'p(you return) = 0.97'];
  let backT = null;
  document.addEventListener('visibilitychange', () => {
    clearTimeout(backT);
    if (document.hidden) document.title = AWAY[Math.floor(Math.random() * AWAY.length)] + ' · Ayse SIMSEK';
    else { document.title = 'Welcome back, run #' + (window.SITE_SEED || 42); backT = setTimeout(() => { document.title = base; }, 1800); }
  });
}

/* Pair each slider or select with its label so rows wrap as units */
document.querySelectorAll('.controls').forEach(c => {
  [...c.querySelectorAll(':scope > label')].forEach(l => {
    const n = l.nextElementSibling;
    if (n && (n.matches('input[type=range]') || n.matches('select'))) { const f = document.createElement('span'); f.className = 'field'; c.insertBefore(f, l); f.appendChild(l); f.appendChild(n); }
  });
});
