(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- "rewind": split into letters that assemble right-to-left ---------- */
  const rw = $('.rewind > span[aria-hidden]');
  if (rw) {
    const letters = rw.textContent.split('');
    rw.textContent = '';
    letters.forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.style.animationDelay = (0.28 + (letters.length - 1 - i) * 0.06) + 's';
      rw.appendChild(s);
    });
  }

  /* ---------- scroll direction, shared by the trace and the recorder ---------- */
  let lastY = window.scrollY, scrollVel = 0, rewinding = false, rewindTimer = 0;
  const rail = $('.rail');
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    scrollVel += dy;
    if (dy < -1) {
      rewinding = true;
      rail && rail.classList.add('rewinding');
      clearTimeout(rewindTimer);
      rewindTimer = setTimeout(() => { rewinding = false; rail && rail.classList.remove('rewinding'); }, 260);
    }
    updateRecorder();
  }, { passive: true });

  /* ---------- hero: an event trace that runs backwards when you scroll up ---------- */
  const canvas = $('.trace');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const lanes = ['wasm.exec', 'raft.log  n1', 'raft.log  n2', 'ledger.tx', 'model.eval', 'agent.sql'];
    let W = 0, H = 0, dpr = 1, t = 0, running = true, visible = true;
    let events = [];
    let mouseX = null;

    // deterministic PRNG so the trace is the same every visit (fitting, for a replay)
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

    const laneY = (i) => H * 0.16 + i * (H * 0.68 / (lanes.length - 1));
    const playX = () => W * (W < 680 ? 0.92 : 0.74);

    function seedEvents() {
      events = [];
      seed = 7;
      const span = W * 3;
      for (let i = 0; i < 160; i++) {
        const lane = Math.floor(rnd() * lanes.length);
        events.push({
          x: rnd() * span - W,
          lane,
          w: 6 + rnd() * 34,
          link: rnd() < 0.18 ? Math.min(lanes.length - 1, lane + 1 + Math.floor(rnd() * 2)) : -1,
          hot: 0
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedEvents();
    }

    function draw(speed) {
      ctx.clearRect(0, 0, W, H);
      const px = playX();
      const narrow = W < 680;

      // lanes
      ctx.font = '10px "JetBrains Mono", monospace';
      for (let i = 0; i < lanes.length; i++) {
        const y = laneY(i);
        ctx.strokeStyle = 'rgba(239,233,220,0.07)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 6]);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        ctx.setLineDash([]);
        if (!narrow) {
          ctx.fillStyle = 'rgba(141,134,120,0.55)';
          ctx.fillText(lanes[i], W - 92, y - 8);
        }
      }

      // events
      const span = W * 3;
      for (const e of events) {
        e.x -= speed;
        if (e.x < -W) e.x += span;
        if (e.x > 2 * W) e.x -= span;
        const y = laneY(e.lane);
        const crossing = e.x <= px && e.x + e.w >= px;
        if (crossing) e.hot = 1;
        e.hot *= 0.96;
        const past = e.x + e.w < px; // left of the playhead = already executed
        const a = past ? 0.42 : 0.2;
        ctx.fillStyle = e.hot > 0.05 ? `rgba(255,106,43,${0.35 + e.hot * 0.6})` : `rgba(239,233,220,${a})`;
        ctx.fillRect(e.x, y - 3, e.w, 6);
        if (e.link >= 0) {
          const y2 = laneY(e.link);
          ctx.strokeStyle = e.hot > 0.05 ? `rgba(255,106,43,${0.2 + e.hot * 0.5})` : `rgba(239,233,220,${past ? 0.16 : 0.07})`;
          ctx.beginPath();
          ctx.moveTo(e.x + e.w, y);
          ctx.bezierCurveTo(e.x + e.w + 24, y, e.x + e.w + 6, y2, e.x + e.w + 30, y2);
          ctx.stroke();
        }
      }

      // playhead
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(255,106,43,0)');
      g.addColorStop(0.5, 'rgba(255,106,43,0.55)');
      g.addColorStop(1, 'rgba(255,106,43,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 0.5, 0, 1, H);
      ctx.fillStyle = 'rgba(255,106,43,0.9)';
      ctx.font = '10px "JetBrains Mono", monospace';
      if (!narrow) ctx.fillText(rewinding ? '◀◀ REWIND' : '▶ LIVE', px + 8, H * 0.1);

      // hover preview line
      if (mouseX !== null && !narrow) {
        ctx.strokeStyle = 'rgba(239,233,220,0.18)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(mouseX, 0); ctx.lineTo(mouseX, H); ctx.stroke();
        ctx.setLineDash([]);
      }

      // fade the left side so the headline stays readable
      const fade = ctx.createLinearGradient(0, 0, W * 0.75, 0);
      fade.addColorStop(0, 'rgba(13,12,10,0.9)');
      fade.addColorStop(0.55, 'rgba(13,12,10,0.45)');
      fade.addColorStop(1, 'rgba(13,12,10,0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, W, H);
    }

    let smooth = 0.6;
    function frame() {
      if (!running) return;
      const base = 0.6;
      // scrolling adds momentum: down speeds it up, up runs it backwards
      const target = base + Math.max(-14, Math.min(14, scrollVel * 0.35));
      scrollVel *= 0.82;
      smooth += (target - smooth) * 0.12;
      t++;
      draw(smooth);
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', () => { resize(); if (reduce) draw(0); });
    if (reduce) {
      for (let i = 0; i < 120; i++) draw(2); // advance to a settled still frame
      draw(0);
    } else {
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        const shouldRun = visible && !document.hidden;
        if (shouldRun && !running) { running = true; requestAnimationFrame(frame); }
        else if (!shouldRun) running = false;
      });
      io.observe(canvas);
      document.addEventListener('visibilitychange', () => {
        const shouldRun = visible && !document.hidden;
        if (shouldRun && !running) { running = true; requestAnimationFrame(frame); }
        else if (!shouldRun) running = false;
      });
      if (finePointer) {
        const hero = $('.hero');
        hero.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouseX = e.clientX - r.left; });
        hero.addEventListener('pointerleave', () => { mouseX = null; });
      }
      requestAnimationFrame(frame);
    }
  }

  /* ---------- count-up numbers ---------- */
  const fmt = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const d = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    if (!target) return; // a zero stays a zero
    const dur = 1300, t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(target * e, d) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = fmt(0, d) + suffix;
    requestAnimationFrame(step);
  }

  /* ---------- reveal on scroll ---------- */
  const revealTargets = $$('.proj .body, .proj .viz, .more, .rules li, .about-grid > *, .contact h2, .aside');
  const charts = $$('.chart');
  const counters = $$('[data-count]');
  if (!reduce && 'IntersectionObserver' in window) {
    revealTargets.forEach((el) => el.classList.add('reveal'));
    $$('.rules li').forEach((el, i) => { el.style.transitionDelay = (i * 0.08) + 's'; });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.matches('[data-count]')) countUp(en.target);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealTargets.forEach((el) => io.observe(el));
    charts.forEach((el) => io.observe(el));
    counters.forEach((el) => io.observe(el));
  } else {
    charts.forEach((el) => el.classList.add('in'));
  }

  /* ---------- gentle tilt on screenshots ---------- */
  if (finePointer && !reduce) {
    $$('.shot').forEach((shot) => {
      shot.addEventListener('pointermove', (e) => {
        const r = shot.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        shot.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
        shot.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
      });
      shot.addEventListener('pointerleave', () => {
        shot.style.setProperty('--ry', '0deg');
        shot.style.setProperty('--rx', '0deg');
      });
    });
  }

  /* ---------- track filters ---------- */
  const chips = $$('.chip');
  const items = $$('.proj, .rows li');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    items.forEach((it) => {
      const tracks = (it.dataset.track || '').split(' ');
      const show = f === 'all' || tracks.includes(f);
      it.classList.toggle('is-hidden', !show);
      if (show) { it.querySelectorAll('.reveal').forEach((r) => r.classList.add('in')); it.querySelectorAll('.chart').forEach((c) => c.classList.add('in')); }
    });
    updateTicks();
    updateRecorder();
  }));

  /* ---------- recorder bar: scroll position as a recording you can scrub ---------- */
  const fill = $('.rail .fill');
  const knob = $('.rail .knob');
  const ticks = $('.rail .ticks');
  const stepEl = $('.step b');
  const TOTAL_STEPS = 83323561; // Pendulum's demo recording length, for fun
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  function updateTicks() {
    if (!ticks) return;
    ticks.innerHTML = '';
    [['work', 'work'], ['method', 'method'], ['about', 'about']].forEach(([id, label]) => {
      const sec = document.getElementById(id);
      if (!sec) return;
      const p = Math.min(1, sec.offsetTop / maxScroll());
      const i = document.createElement('i');
      i.style.left = (p * 100) + '%';
      i.dataset.label = label;
      ticks.appendChild(i);
    });
  }
  function updateRecorder() {
    if (!rail) return;
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
    fill.style.width = (p * 100) + '%';
    knob.style.left = (p * 100) + '%';
    rail.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    if (stepEl) stepEl.textContent = Math.round(p * TOTAL_STEPS).toLocaleString('en-US');
  }

  if (rail) {
    const seek = (clientX) => {
      const r = rail.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      window.scrollTo({ top: p * maxScroll(), behavior: 'auto' });
    };
    let dragging = false;
    rail.addEventListener('pointerdown', (e) => {
      dragging = true;
      rail.setPointerCapture(e.pointerId);
      document.documentElement.style.scrollBehavior = 'auto';
      seek(e.clientX);
    });
    rail.addEventListener('pointermove', (e) => { if (dragging) seek(e.clientX); });
    const end = () => { dragging = false; document.documentElement.style.scrollBehavior = ''; };
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
    rail.addEventListener('keydown', (e) => {
      const page = window.innerHeight * 0.8;
      const map = { ArrowRight: page / 4, ArrowDown: page / 4, ArrowLeft: -page / 4, ArrowUp: -page / 4, PageDown: page, PageUp: -page };
      if (e.key in map) { e.preventDefault(); window.scrollBy({ top: map[e.key] }); }
      else if (e.key === 'Home') { e.preventDefault(); window.scrollTo({ top: 0 }); }
      else if (e.key === 'End') { e.preventDefault(); window.scrollTo({ top: maxScroll() }); }
    });
    window.addEventListener('resize', () => { updateTicks(); updateRecorder(); });
    window.addEventListener('load', () => { updateTicks(); updateRecorder(); });
    updateTicks();
    updateRecorder();
  }
})();
