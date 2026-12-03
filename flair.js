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

/* Easter eggs: type 42, or "seed" */
{
  let buf = '', t = null;
  const eggs = {
    '42': 'Don’t panic. But seed 42 is not a strategy.',
    'seed': 'Rerolling the universe... it is still 0.3 points better. Probably noise.',
    'phd': 'Permanent head damage, now with minor corrections.'
  };
  const toast = msg => {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('in'); clearTimeout(t); t = setTimeout(() => el.classList.remove('in'), 3600);
    window.reseedTitle && window.reseedTitle();
  };
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    buf = (buf + e.key.toLowerCase()).slice(-8);
    for (const k in eggs) if (buf.endsWith(k)) { toast(eggs[k]); buf = ''; }
  });
}
