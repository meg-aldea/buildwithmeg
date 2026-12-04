document.documentElement.classList.add("js");

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hero: split headline into words so they can stagger in
const hero = document.querySelector(".hero");
if (hero) {
  let i = 0;
  hero.querySelectorAll("h1 [data-split]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((w, n) => {
      const s = document.createElement("span");
      s.className = "w";
      s.style.setProperty("--i", i++);
      s.textContent = w;
      el.appendChild(s);
      if (n < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  });
  // Landing page: open on the dots alone, then after a beat the hero builds itself
  // (headline, photo, kicker, subline, buttons, nav rail). Any scroll, click, or key skips the wait.
  const delay = Number(hero.dataset.introDelay || 0);
  const canMask = CSS.supports("mask-image", "url(x)") || CSS.supports("-webkit-mask-image", "url(x)");
  if (delay && !reduce && canMask) {
    const b = document.body, q = (sel) => hero.querySelector(sel);
    const pieces = [q(".step"), q("h1"), q(".polaroid"), q(".tri"), q(".lede"), q(".ctas")].filter(Boolean);
    const CLEAR = "url(data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7)";
    pieces.forEach((el) => { el.style.webkitMaskImage = el.style.maskImage = CLEAR;
      el.style.webkitMaskSize = el.style.maskSize = "100% 100%"; el.style.webkitMaskRepeat = el.style.maskRepeat = "no-repeat"; });
    b.classList.add("intro-mat", "rail-off");
    hero.classList.add("go");
    let done = false;
    const finish = () => { b.classList.remove("rail-off"); };
    const start = () => {
      if (done) return; done = true;
      ["wheel", "touchstart", "keydown", "pointerdown"].forEach((ev) => removeEventListener(ev, start));
      // timed so the hero is fully visible at APPEAR ms after the page started loading:
      // fade runs LEAD ms and ends exactly at APPEAR; dots fly in over the same window
      if (window.bwmMaterialize) window.bwmMaterialize(pieces, finish, { fly: 600, spread: 300, stagger: 40, fadeAt: 0, fade: Math.max(300, APPEAR - performance.now()) });
      else { pieces.forEach((el) => { el.style.webkitMaskImage = el.style.maskImage = ""; }); finish(); }
    };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((ev) => addEventListener(ev, start, { passive: true }));
    // data-intro-delay = when the hero is fully visible, measured from page load (not script run)
    const APPEAR = delay, LEAD = 800;
    setTimeout(start, Math.max(0, APPEAR - LEAD - performance.now()));
  } else requestAnimationFrame(() => hero.classList.add("go"));
}

// Scroll reveal
const reveals = document.querySelectorAll(".reveal");
if (reduce || !("IntersectionObserver" in window)) {
  reveals.forEach((el) => el.classList.add("in"));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  reveals.forEach((el) => io.observe(el));
}

// Count-up numbers: <span data-count="28" data-decimals="0" data-suffix="%">28%</span>
// The real value stays in the DOM (visually hidden) so crawlers and screen readers
// always read the final number. The animated copy is drawn with CSS (attr), so it
// adds no text to the DOM and text extraction never sees a duplicate "0K".
const counters = document.querySelectorAll("[data-count]");
const fmt = (el, v) => v.toFixed(parseInt(el.dataset.decimals || "0", 10)) + (el.dataset.suffix || "");
const runCount = (el) => {
  const target = parseFloat(el.dataset.count);
  const start = performance.now();
  const dur = 1200;
  const step = (t) => {
    const p = Math.min((t - start) / dur, 1);
    const v = fmt(el, target * (1 - Math.pow(1 - p, 3)));
    if (el._anim) el._anim.dataset.v = v; else el.textContent = v;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
if (!reduce && "IntersectionObserver" in window) {
  counters.forEach((el) => {
    const real = document.createElement("span");
    real.className = "sr-only";
    real.textContent = el.textContent.trim() || fmt(el, parseFloat(el.dataset.count));
    const anim = document.createElement("span");
    anim.setAttribute("aria-hidden", "true");
    anim.className = "count-anim";
    anim.dataset.v = fmt(el, 0); // drawn via CSS ::before, so it never enters the page text
    el.replaceChildren(real, anim);
    el._anim = anim;
  });
  const cio = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          runCount(e.target);
          cio.unobserve(e.target);
        }
      });
    },
    { threshold: 0.4 }
  );
  counters.forEach((el) => cio.observe(el));
}

// About page: highlight current chapter in the side nav
const tocLinks = document.querySelectorAll(".toc a");
if (tocLinks.length && "IntersectionObserver" in window) {
  const map = new Map([...tocLinks].map((a) => [a.getAttribute("href").slice(1), a]));
  const tio = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove("on"));
          map.get(e.target.id)?.classList.add("on");
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  document.querySelectorAll(".chapter[id]").forEach((c) => tio.observe(c));
}

const yr = document.getElementById("yr");
if (yr) yr.textContent = new Date().getFullYear();

// Portfolio filters (also reads ?f=ai / ?f=edtech)
const filters = document.querySelectorAll(".filter");
if (filters.length) {
  const projects = document.querySelectorAll(".project[data-track]");
  const apply = (f) => {
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === f)));
    projects.forEach((p) => {
      p.hidden = f !== "all" && !p.dataset.track.split(" ").includes(f);
      if (!p.hidden) p.classList.add("in");
    });
    document.querySelectorAll(".pgroup").forEach((g) => {
      g.hidden = !g.querySelector(".project:not([hidden])");
      if (!g.hidden) g.querySelectorAll(".reveal").forEach((r) => r.classList.add("in"));
    });
  };
  filters.forEach((b) => b.addEventListener("click", () => apply(b.dataset.f)));
  const q = new URLSearchParams(location.search).get("f");
  if (q === "ai" || q === "edtech") apply(q);
}


// Email links: the address is assembled only on click (never in the page source).
// Clicking tries the visitor's mail app AND shows a small panel with copy + Gmail,
// because mailto: silently does nothing when no mail app is set up.
document.querySelectorAll(".email-link").forEach((a) => {
  a.setAttribute("aria-expanded", "false");
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const addr = a.dataset.u + "@" + a.dataset.d;
    let panel = a.parentElement.querySelector(".email-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "email-panel";
      panel.setAttribute("role", "status");
      panel.innerHTML =
        '<span class="addr"></span>' +
        '<button type="button" class="copy">Copy address</button>' +
        '<a class="gmail" target="_blank" rel="noopener">Open in Gmail ↗</a>';
      panel.querySelector(".addr").textContent = addr;
      panel.querySelector(".gmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(addr);
      const copy = panel.querySelector(".copy");
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(addr); copy.textContent = "Copied ✓"; }
        catch (err) {
          const r = document.createRange(); r.selectNodeContents(panel.querySelector(".addr"));
          const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); copy.textContent = "Press ⌘C to copy";
        }
        setTimeout(() => (copy.textContent = "Copy address"), 2500);
      });
      a.parentElement.appendChild(panel);
    }
    panel.hidden = false;
    a.setAttribute("aria-expanded", "true");
    window.location.href = "mailto:" + addr;
  });
});

// testimonials carousel
document.querySelectorAll('.carousel').forEach((car) => {
  const track = car.querySelector('.car-track');
  const slides = [...track.children];
  const dots = car.querySelector('.car-dots');
  let cur = 0, lock = 0;
  const go = (i) => { cur = (i + slides.length) % slides.length; lock = Date.now() + 700; mark(); track.scrollTo({ left: slides[cur].offsetLeft - track.offsetLeft }); };
  slides.forEach((_, i) => {
    const d = document.createElement('button');
    d.type = 'button'; d.setAttribute('role', 'tab'); d.setAttribute('aria-label', `Testimonial ${i + 1}`);
    d.addEventListener('click', () => go(i));
    dots.appendChild(d);
  });
  const mark = () => [...dots.children].forEach((d, i) => d.setAttribute('aria-selected', i === cur));
  track.addEventListener('scroll', () => { if (Date.now() < lock) return; cur = Math.round(track.scrollLeft / track.clientWidth); mark(); }, { passive: true });
  car.querySelector('.car-prev').addEventListener('click', () => go(cur - 1));
  car.querySelector('.car-next').addEventListener('click', () => go(cur + 1));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  mark();
});

// Left rail nav: scroll-progress line, phone menu toggle, and (landing only)
// hidden while the dots-only opening screen is showing.
(() => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const wrap = nav.querySelector(".wrap");
  const prog = document.createElement("div");
  prog.className = "rail-progress"; prog.setAttribute("aria-hidden", "true");
  prog.appendChild(document.createElement("i"));
  wrap.appendChild(prog);

  const btn = document.createElement("button");
  btn.className = "menu-btn"; btn.type = "button";
  btn.setAttribute("aria-label", "Menu"); btn.setAttribute("aria-expanded", "false");
  btn.appendChild(document.createElement("span"));
  wrap.insertBefore(btn, wrap.querySelector("nav"));
  const setOpen = (o) => { nav.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); document.documentElement.style.overflow = o ? "hidden" : ""; };
  btn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });

  const intro = document.querySelector(".intro-space");
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max) : 0);
    if (intro) document.body.classList.toggle("rail-off", scrollY < intro.offsetHeight * 0.6 && !nav.classList.contains("open"));
  };
  let queued = false;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  addEventListener("load", schedule);
  document.addEventListener("toggle", schedule, true); // portfolio Details open/close changes page height
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(document.body);
  update();
})();

// "Questions, comments, feedback?" form. Posts to Formspree; the form ID goes in
// data-formspree on the <form>. Name, email and message are required.
document.querySelectorAll(".ask-form").forEach((form) => {
  const status = form.querySelector(".form-status");
  const btn = form.querySelector("button[type=submit]");
  const say = (msg, cls) => { status.textContent = msg; status.className = "form-status" + (cls ? " " + cls : ""); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let bad = null;
    form.querySelectorAll("[required]").forEach((f) => {
      const ok = f.value.trim() !== "" && f.checkValidity();
      f.classList.toggle("invalid", !ok);
      if (!ok && !bad) bad = f;
    });
    if (bad) {
      say(bad.name === "email" && bad.value.trim() ? "That email doesn’t look quite right." : "Please fill in your name, email and message.", "err");
      bad.focus();
      return;
    }
    const id = form.dataset.formspree;
    if (!id) { say("This form isn’t connected yet. Please use the email button for now.", "err"); return; }
    btn.disabled = true; say("Sending…");
    try {
      const res = await fetch("https://formspree.io/f/" + id, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(res.status);
      form.reset(); say("Thank you!", "ok");
    } catch (err) {
      say("Something went wrong sending that. Please try again, or use the email button.", "err");
    } finally { btn.disabled = false; }
  });
  form.querySelectorAll("[required]").forEach((f) => f.addEventListener("input", () => f.classList.remove("invalid")));
});
