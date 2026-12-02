/* ==========================================================================
   WeAI — shared interactions
   Every feature checks that its elements exist, so each page only runs
   what it needs. Respects prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const PALETTE = ["#FF5E91", "#FF9437", "#22D3EE", "#A3E635", "#8A5CF5"];

  /* ---------- Page curtain ---------- */
  const curtain = document.createElement("div");
  curtain.className = "curtain";
  curtain.innerHTML = '<img src="assets/logo.png" alt="">';
  document.body.appendChild(curtain);
  requestAnimationFrame(() => setTimeout(() => curtain.classList.add("leave"), 60));

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || /^https?:/.test(href)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    curtain.classList.remove("leave");
    curtain.classList.add("cover");
    setTimeout(() => (window.location.href = href), reduce ? 0 : 560);
  });

  /* ---------- Active nav link ---------- */
  const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  $$(".nav-links a").forEach((a) => {
    const file = (a.getAttribute("href") || "").toLowerCase();
    if (file === here || (here === "" && file === "index.html")) a.classList.add("active");
  });

  /* ---------- Header: shrink/blur on scroll, hide on scroll down ---------- */
  const header = $(".site-header");
  const bar = $(".progress");
  let lastY = 0;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (header) {
      header.classList.toggle("scrolled", y > 24);
      header.classList.toggle("hide", y > lastY && y > 400 && !document.body.classList.contains("menu-open"));
    }
    lastY = y;
    $$("[data-parallax]").forEach((el) => {
      const speed = parseFloat(el.dataset.parallax) || 0.2;
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      el.style.transform = `translate3d(0, ${(-(r.top - window.innerHeight / 2) * speed).toFixed(1)}px, 0)`;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const menuBtn = $(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    $$(".nav-links a").forEach((a) =>
      a.addEventListener("click", () => document.body.classList.remove("menu-open"))
    );
  }

  /* ---------- Cursor glow ---------- */
  if (finePointer && !reduce) {
    document.body.classList.add("has-pointer");
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    document.body.appendChild(glow);
    let gx = 0, gy = 0, tx = 0, ty = 0;
    window.addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.left = gx + "px";
      glow.style.top = gy + "px";
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Magnetic buttons + 3D tilt cards ---------- */
  if (finePointer && !reduce) {
    $$(".btn").forEach((b) => {
      b.addEventListener("mousemove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1) + "px");
        b.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px");
      });
      b.addEventListener("mouseleave", () => { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
    });
    $$(".pillar, .stat, .step").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--gx", px * 100 + "%");
        card.style.setProperty("--gy", py * 100 + "%");
        if (card.classList.contains("pillar")) {
          card.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 8).toFixed(2)}deg) rotateY(${((px - 0.5) * 10).toFixed(2)}deg) translateY(-6px)`;
        }
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  // Split words for [data-split] (mission statements)
  $$("[data-split]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.classList.add("words");
    el.innerHTML = words.map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(" ");
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        if (en.target.hasAttribute("data-count")) countUp(en.target);
        io.unobserve(en.target);
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }
  );
  $$(".reveal, .reveal-left, .reveal-right, .reveal-scale, [data-split], .zone-art, [data-count]").forEach((el) => io.observe(el));

  /* ---------- Counters ---------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const decimals = (el.dataset.count.split(".")[1] || "").length;
    if (reduce) { el.textContent = prefix + target.toFixed(decimals) + suffix; return; }
    const dur = 1800;
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Typing effect ---------- */
  $$("[data-type]").forEach((el) => {
    const words = el.dataset.type.split("|");
    if (reduce) { el.textContent = words[0]; return; }
    let w = 0, c = 0, deleting = false;
    const target = $(".word", el) || el;
    (function step() {
      const word = words[w];
      if (!deleting) {
        c++;
        target.textContent = word.slice(0, c);
        if (c === word.length) { deleting = true; return setTimeout(step, 1800); }
        setTimeout(step, 110);
      } else {
        c--;
        target.textContent = word.slice(0, c);
        if (c === 0) { deleting = false; w = (w + 1) % words.length; return setTimeout(step, 350); }
        setTimeout(step, 55);
      }
    })();
  });

  /* ---------- Particle network canvas ---------- */
  $$("canvas[data-particles]").forEach((canvas) => {
    if (reduce) return;
    const ctx = canvas.getContext("2d");
    const host = canvas.parentElement;
    let W, H, dpr, pts = [];
    const mouse = { x: -9999, y: -9999 };
    const count = () => Math.round(Math.min(90, Math.max(26, (W * H) / 16000)));

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = host.clientWidth; H = host.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = Array.from({ length: count() }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.8 + 0.8, c: PALETTE[(Math.random() * PALETTE.length) | 0],
      }));
    }
    size();
    window.addEventListener("resize", size);
    host.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    host.addEventListener("mouseleave", () => { mouse.x = mouse.y = -9999; });

    let visible = true;
    new IntersectionObserver((es) => (visible = es[0].isIntersecting)).observe(canvas);

    (function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 22000) { const f = (22000 - d2) / 22000; p.vx += (dx / 300) * f; p.vy += (dy / 300) * f; }
        p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 130) {
            ctx.globalAlpha = (1 - d / 130) * 0.28;
            ctx.strokeStyle = "#8A5CF5";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const p of pts) {
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    })();
  });

  /* ---------- Pillars tabs ---------- */
  const tabs = $$(".tab-btn");
  const panels = $$(".tab-panel");
  const wrap = $(".tab-panel-wrap");
  function selectTab(i) {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, k) => p.classList.toggle("active", k === i));
    if (wrap) wrap.style.setProperty("--c", tabs[i].style.getPropertyValue("--tc"));
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(i));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); tabs[(i + 1) % tabs.length].focus(); selectTab((i + 1) % tabs.length); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); const n = (i - 1 + tabs.length) % tabs.length; tabs[n].focus(); selectTab(n); }
    });
  });
  if (tabs.length) {
    // Open the tab named in the URL hash, e.g. pillars.html#upskill
    const start = Math.max(0, tabs.findIndex((t) => t.dataset.key === location.hash.slice(1)));
    selectTab(start);
  }

  /* ---------- Chips and small hover tilt ---------- */
  $$("[data-tilt]").forEach((el) => {
    if (!finePointer || reduce) return;
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `rotate3d(1, -1, 0, ${((e.clientY - r.top) / r.height - 0.5) * -10}deg) rotate3d(0,1,0,${((e.clientX - r.left) / r.width - 0.5) * 10}deg)`;
    });
    el.addEventListener("mouseleave", () => (el.style.transform = ""));
  });

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Ambient confetti dots from logo palette (hero/other) ---------- */
  $$("[data-sparkle]").forEach((host) => {
    if (reduce) return;
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("i");
      const size = 6 + Math.random() * 10;
      s.style.cssText = `position:absolute;width:${size}px;height:${size}px;border-radius:50%;background:${PALETTE[i % PALETTE.length]};left:${Math.random() * 100}%;top:${Math.random() * 100}%;opacity:.7;animation:twinkle ${2.5 + Math.random() * 3}s ease-in-out ${Math.random() * 3}s infinite;pointer-events:none;`;
      host.appendChild(s);
    }
  });
})();
