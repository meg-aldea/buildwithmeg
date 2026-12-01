// Landing page background: the page opens on nothing but dots; scrolling brings
// the hero up. The field stays behind everything, drifting up as you scroll,
// bright behind the hero and dimmed behind the sections below.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Robotic, not sparkly: white dots in a few quantized shades that switch in
  // discrete ticks, booting up row by row, with a slow scanline passing down.
  const SHADES = [0.12, 0.28, 0.5, 0.85];
  // Now and then a dot lights up in one of the two accent colors (shirt blue, pastel coral).
  let TINTS = ["255,255,255", "232,225,212", "192,138,98"];
  // AI / EdTech pages: same neutral dots as the landing page, minus the caramel accent
  // (the section color lives in the page accents; colored dots clashed with the photo)
  if (document.body.classList.contains("sec-ai") || document.body.classList.contains("sec-edtech")) TINTS = ["255,255,255", "232,225,212", "232,225,212"];
  const ACCENT = 0.035;
  function dotField(canvas, opts) {
    const ctx = canvas.getContext("2d");
    const o = Object.assign({ gap: 26, r: 2.1, gain: 1, scan: true, boot: true, depth: 0.55 }, opts);
    let w, h, cols, rows, grid = [], base = 0, raf, t0 = performance.now(), running = true;
    const cell = () => ({ s: (Math.random() * 2) | 0, c: 0, next: 0, rate: 0.6 + Math.random() * 2.4 });
    const row = () => Array.from({ length: cols }, cell);

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // The canvas covers the viewport; Safari can report its CSS size as 300x150 before
      // layout settles, so measure the window instead.
      w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight;
      if (w < innerWidth * 0.9 || h < innerHeight * 0.5) { w = innerWidth; h = innerHeight; }
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / o.gap); rows = Math.ceil(h / o.gap) + 2;
      grid = Array.from({ length: rows }, row);
    }

    function frame(now) {
      if (!running) return;
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      // travel: the field drifts up as the page scrolls, slower than the content
      const travel = scrollY * o.depth;
      const nb = Math.floor(travel / o.gap);
      if (nb !== base) {                                     // recycle rows that left the screen
        const d = nb - base; base = nb;
        if (Math.abs(d) >= rows) grid = Array.from({ length: rows }, row);
        else if (d > 0) { grid.splice(0, d); for (let i = 0; i < d; i++) grid.push(row()); }
        else { grid.splice(rows + d, -d); for (let i = 0; i < -d; i++) grid.unshift(row()); }
      }
      const oy = travel - base * o.gap;
      const scanY = o.scan ? ((t * 0.22) % 1.3 - 0.15) * h : -1e9;
      for (let r = 0; r < rows; r++) {
        if (o.boot && t * 14 < r) break;                     // rows switch on top to bottom
        const y = o.gap / 2 + r * o.gap - oy;
        if (y < -o.gap || y > h + o.gap) continue;
        const near = Math.max(0, 1 - Math.abs(y - scanY) / (o.gap * 1.5));
        const bump = near > 0.5 ? 2 : near > 0 ? 1 : 0;
        const line = grid[r];
        for (let c = 0; c < cols; c++) {
          const p = line[c];
          if (t > p.next) {                                    // discrete state change
            p.next = t + p.rate * (0.5 + Math.random());
            p.s = Math.random() < 0.7 ? (Math.random() * 2) | 0 : 2 + ((Math.random() * 2) | 0);
            p.c = Math.random() < ACCENT ? 1 + ((Math.random() * 2) | 0) : 0;
            if (p.c) p.s = 3;                                  // accent dots show at full shade
          }
          ctx.fillStyle = `rgba(${TINTS[p.c]},${SHADES[Math.min(3, p.s + bump)] * o.gain})`;
          ctx.fillRect(o.gap / 2 + c * o.gap - o.r, y - o.r, o.r * 2, o.r * 2);
        }
      }
      raf = requestAnimationFrame(frame);
    }

    size();
    addEventListener("resize", size);
    addEventListener("load", size);
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);
    raf = requestAnimationFrame(frame);
    return {
      setGain(g) { o.gain = g; },
      drawOnce() { const r = running; running = true; frame(performance.now()); cancelAnimationFrame(raf); running = r; },
      pause() { running = false; cancelAnimationFrame(raf); },
      play() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
      stop() { running = false; cancelAnimationFrame(raf); removeEventListener("resize", size); },
    };
  }

  // One fixed dot field behind the whole landing page: full strength behind the
  // hero, dimming as the hero scrolls away, then staying on, quietly, to the end.
  const canvas = document.querySelector(".bg-dots");
  const hero = document.querySelector(".hero");
  if (canvas) {
    const f = dotField(canvas, { boot: !reduce, scan: !reduce, depth: reduce ? 0 : 0.55 });
    if (reduce) setTimeout(() => f.pause(), 60);
    const DIM = 0.22, FULL = 0.8;
    const dim = () => {
      const vh = innerHeight, r = hero ? hero.getBoundingClientRect() : { top: 0, bottom: 0 };
      if (r.top > 0) f.setGain(FULL + (1 - FULL) * Math.min(1, r.top / vh));   // opening screen: full strength
      else {
        const k = Math.min(1, Math.max(0, (r.bottom - vh * 0.25) / (vh * 0.55)));
        f.setGain(DIM + (FULL - DIM) * k);
      }
      if (reduce) f.drawOnce();
    };
    addEventListener("scroll", dim, { passive: true });
    addEventListener("resize", dim);
    dim();
  }
})();

// Landing intro (2026-11-30): the hero materializes out of the dot field.
// Each hero element starts fully masked. Dots lift off the background grid and fly to
// spots on the text/photo; where a dot lands, the element's real pixels show through
// (the dot "becomes" those pixels). Everything between landed dots fades in from black
// over ~1s. site.js calls window.bwmMaterialize(elements, done).
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const TINT = ["232,225,212", "192,138,98"];
  const MASK = (el, url) => { el.style.webkitMaskImage = el.style.maskImage = url; };
  window.bwmMaterialize = (els, done, opt = {}) => {
    const W = innerWidth, H = innerHeight, GAP = 26, SQ = 5;
    const FLY = opt.fly ?? 850, SPREAD = opt.spread ?? 1150, FADE = opt.fade ?? 1000;
    const cv = document.createElement("canvas");
    cv.className = "bg-assemble"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const items = [], parts = [];
    els.forEach((el, idx) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > H) { MASK(el, ""); return; }
      const w = Math.ceil(r.width), h = Math.ceil(r.height);
      const mask = document.createElement("canvas"); mask.width = w; mask.height = h;
      const dots = document.createElement("canvas"); dots.width = w; dots.height = h;
      const it = { el, r, w, h, mask, mc: mask.getContext("2d"), dc: dots.getContext("2d"), dots };
      items.push(it);
      // aim dots at the ink: text line boxes for text, the whole frame for the photo
      let boxes = [r];
      if (!el.querySelector("img")) {
        const rg = document.createRange(); rg.selectNodeContents(el);
        const lines = [...rg.getClientRects()].filter((b) => b.width > 2 && b.height > 2);
        if (lines.length) boxes = lines;
      }
      const total = boxes.reduce((a, b) => a + b.width * b.height, 0);
      const n = Math.max(40, Math.min(2600, Math.round(total / 55)));
      for (let k = 0; k < n; k++) {
        let pick = Math.random() * total, b = boxes[0];
        for (const bx of boxes) { pick -= bx.width * bx.height; if (pick <= 0) { b = bx; break; } }
        const gx = b.left + Math.random() * b.width, gy = b.top + Math.random() * b.height;
        parts.push({
          it, lx: gx - r.left, ly: gy - r.top, tx: gx, ty: gy,
          sx: GAP / 2 + Math.floor(Math.random() * (W / GAP)) * GAP,
          sy: GAP / 2 + Math.floor(Math.random() * (H / GAP)) * GAP,
          t0: (opt.stagger ?? 110) * idx + Math.random() * SPREAD, c: Math.random() < 0.15 ? 1 : 0, landed: false,
        });
      }
    });
    if (!parts.length) { cv.remove(); done && done(); return; }
    // fade normally starts when the first dots land; opt.fadeAt lets the caller pin it (ms after start)
    const first = opt.fadeAt ?? (Math.min(...parts.map((p) => p.t0)) + FLY);
    const last = Math.max(...parts.map((p) => p.t0)) + FLY;
    const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const start = performance.now();
    let n = 0;
    const frame = (now) => {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        if (p.landed) continue;
        const k = (t - p.t0) / FLY;
        if (k < 0) { ctx.fillStyle = `rgba(${TINT[p.c]},.5)`; ctx.fillRect(p.sx - 2, p.sy - 2, 4, 4); continue; }
        if (k >= 1) { p.landed = true; p.it.dc.fillRect(p.lx - SQ / 2, p.ly - SQ / 2, SQ, SQ); continue; }
        const e = ease(k), x = p.sx + (p.tx - p.sx) * e, y = p.sy + (p.ty - p.sy) * e;
        ctx.fillStyle = `rgba(${TINT[p.c]},.92)`; ctx.fillRect(x - 2, y - 2, 4, 4);
      }
      const base = Math.max(0, Math.min(1, (t - first) / FADE));          // the rest fades in from black
      if (n++ % 2 === 0 || base >= 1) for (const it of items) {
        it.mc.clearRect(0, 0, it.w, it.h);
        it.mc.globalAlpha = base; it.mc.fillRect(0, 0, it.w, it.h);
        it.mc.globalAlpha = 1; it.mc.drawImage(it.dots, 0, 0);
        MASK(it.el, `url(${it.mask.toDataURL()})`);
      }
      if (t < Math.max(last, first + FADE) + 60) requestAnimationFrame(frame);
      else { items.forEach((it) => MASK(it.el, "")); cv.remove(); done && done(); }
    };
    requestAnimationFrame(frame);
  };
})();
