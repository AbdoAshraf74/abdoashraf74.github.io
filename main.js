// Light motion for the portfolio. The page is complete without this file:
// it only adds scroll reveals, count-up numbers, a card tilt and the terminal replay.
// Nothing loops, and none of it runs when the visitor prefers reduced motion.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return;

  const cards = [...document.querySelectorAll('.card')];
  const extras = [...document.querySelectorAll('.exp li, .more')];
  [...cards, ...extras].forEach((el) => el.classList.add('reveal'));

  // Numbers count up from zero; the final text is what the HTML already holds.
  const countUp = (el) => {
    const text = el.textContent;
    const m = text.match(/^([\d,]+(?:\.\d+)?)(.*)$/);
    if (!m || text.includes('/')) return;
    const target = parseFloat(m[1].replace(/,/g, ''));
    if (!target) return;
    const decimals = (m[1].split('.')[1] || '').length;
    const commas = m[1].includes(',');
    const fmt = (v) => {
      const s = v.toFixed(decimals);
      return commas ? Number(s).toLocaleString('en-US', { minimumFractionDigits: decimals }) : s;
    };
    const start = performance.now();
    const dur = 1100;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(target * eased) + m[2];
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = text;
    };
    el.textContent = fmt(0) + m[2];
    requestAnimationFrame(tick);
  };

  // The QueryPilot terminal shows its real red-team case one line at a time.
  const replay = (term) => {
    term.querySelectorAll('.ln').forEach((ln, i) => {
      setTimeout(() => ln.classList.add('on'), 300 + i * 520);
    });
  };

  const show = (el) => {
    el.classList.add('in');
    if (el.classList.contains('card')) {
      setTimeout(() => el.querySelectorAll('.stats b').forEach(countUp), 250);
      const term = el.querySelector('.term');
      if (term) replay(term);
    }
  };

  if (!('IntersectionObserver' in window)) {
    [...cards, ...extras].forEach(show);
  } else {
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.style.transitionDelay = `${n++ * 90}ms`;
        setTimeout(() => { el.style.transitionDelay = ''; }, 1200);
        show(el);
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    [...cards, ...extras].forEach((el) => io.observe(el));
  }

  // Cards lean a few degrees toward the cursor and light up under it (mouse only).
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cards.forEach((card) => {
      let frame = 0;
      card.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          card.classList.add('tilting');
          card.style.setProperty('--mx', `${x * 100}%`);
          card.style.setProperty('--my', `${y * 100}%`);
          card.style.setProperty('--ry', `${(x - 0.5) * 5}deg`);
          card.style.setProperty('--rx', `${(0.5 - y) * 4}deg`);
        });
      });
      card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        card.classList.remove('tilting');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
  }
})();
