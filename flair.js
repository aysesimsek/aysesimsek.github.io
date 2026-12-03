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

  /* Kinetic headline: every letter is a seed */
  const h = document.querySelector('h1.kinetic');
  if (h) {
    const text = h.textContent; h.textContent = ''; h.setAttribute('aria-label', text);
    const letters = [];
    text.split(' ').forEach((word, wi, arr) => {
      const wspan = document.createElement('span'); wspan.style.whiteSpace = 'nowrap'; wspan.setAttribute('aria-hidden', 'true');
      [...word].forEach(ch => { const s = document.createElement('span'); s.className = 'k-l'; s.textContent = ch; wspan.appendChild(s); letters.push(s); });
      h.appendChild(wspan); if (wi < arr.length - 1) h.appendChild(document.createTextNode(' '));
    });
    let seed = 3;
    const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const scatter = amt => letters.forEach(s => {
      const dy = (r() - 0.5) * amt, rot = (r() - 0.5) * amt * 0.5;
      s.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
      s.classList.toggle('hot', amt > 0 && r() < 0.06);
    });
    window.reseedTitle = () => {
      if (still) return;
      scatter(26);
      setTimeout(() => scatter(7), 650);
    };
    if (!still) { scatter(40); requestAnimationFrame(() => setTimeout(() => scatter(7), 60)); }
  }
}
