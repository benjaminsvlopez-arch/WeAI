/* WeAI mobile — touch-first interactions. Each feature runs only if its markup exists. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const buzz = (ms = 12) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const COLORS = ["#FF5E91", "#FF9437", "#22D3EE", "#A3E635", "#8A5CF5"];

  /* Scroll progress */
  const bar = $(".progress");
  const onScroll = () => {
    if (!bar) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Reveal on scroll + count-up */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    if (e.target.dataset.count) count(e.target);
    if (e.target.classList.contains("zone-card")) e.target.classList.add("in");
    io.unobserve(e.target);
  }), { threshold: 0.2 });
  $$(".rise, [data-count], .zone-card").forEach((el) => io.observe(el));

  function count(el) {
    const to = parseFloat(el.dataset.count);
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = pre + to + suf; return; }
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / 1300, 1);
      el.textContent = pre + Math.round(to * (1 - Math.pow(1 - p, 3))) + suf;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* Tap the logo: it waves and throws confetti dots */
  const logo = $(".logo-stage img");
  if (logo) {
    logo.addEventListener("click", () => {
      buzz(18);
      logo.classList.remove("wave"); void logo.offsetWidth; logo.classList.add("wave");
      if (reduce) return;
      const stage = logo.parentElement;
      for (let i = 0; i < 16; i++) {
        const d = document.createElement("i");
        d.className = "burst";
        const a = (i / 16) * Math.PI * 2, r = 80 + Math.random() * 50;
        d.style.background = COLORS[i % COLORS.length];
        d.style.left = "50%"; d.style.top = "50%";
        d.style.setProperty("--x", Math.cos(a) * r + "px");
        d.style.setProperty("--y", Math.sin(a) * r + "px");
        stage.appendChild(d);
        setTimeout(() => d.remove(), 950);
      }
    });
  }

  /* Hero: particle network that drifts and links up, plus twinkling stars (same as desktop) */
  const heroCanvas = $(".hero-canvas");
  if (heroCanvas && !reduce) {
    const hero = heroCanvas.parentElement;
    const ctx = heroCanvas.getContext("2d");
    let W, H, dpr, pts = [];
    const count = () => Math.round(Math.min(90, Math.max(26, (W * H) / 16000)));
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      heroCanvas.width = W * dpr; heroCanvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = Array.from({ length: count() }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.8 + 0.8, c: COLORS[(Math.random() * COLORS.length) | 0],
      }));
    }
    size();
    addEventListener("resize", size);

    let visible = true;
    new IntersectionObserver((es) => (visible = es[0].isIntersecting)).observe(heroCanvas);

    (function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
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

    // Twinkling confetti stars scattered over the hero
    for (let i = 0; i < 10; i++) {
      const s = document.createElement("i");
      const size = 6 + Math.random() * 8;
      s.className = "twinkle";
      s.style.cssText = `width:${size}px;height:${size}px;background:${COLORS[i % COLORS.length]};left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-duration:${2.5 + Math.random() * 3}s;animation-delay:${Math.random() * 3}s;`;
      hero.appendChild(s);
    }
  }

  /* Pillar carousel: highlight the centred card and drive the dots */
  const rail = $(".rail");
  if (rail) {
    const cards = $$(".card", rail);
    const dots = $$(".dots i");
    const mark = () => {
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      let best = 0, dist = Infinity;
      cards.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < dist) { dist = d; best = i; }
      });
      cards.forEach((c, i) => c.classList.toggle("current", i === best));
      dots.forEach((d, i) => d.classList.toggle("on", i === best));
    };
    rail.addEventListener("scroll", mark, { passive: true });
    dots.forEach((d, i) => d.addEventListener("click", () => {
      cards[i].scrollIntoView({ behavior: reduce ? "auto" : "smooth", inline: "center", block: "nearest" });
      buzz(8);
    }));
    mark();
  }

  /* Accordion (pillars page) */
  $$(".acc-item").forEach((item) => {
    const btn = $(".acc-btn", item);
    btn.addEventListener("click", () => {
      const open = !item.classList.contains("open");
      $$(".acc-item").forEach((i) => { i.classList.remove("open"); $(".acc-btn", i).setAttribute("aria-expanded", "false"); });
      item.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      buzz(10);
    });
  });
  // Open the pillar named in the hash, e.g. pillars.html#empower
  const hashItem = $(`.acc-item[data-key="${location.hash.slice(1)}"]`);
  if (hashItem) { hashItem.classList.add("open"); $(".acc-btn", hashItem).setAttribute("aria-expanded", "true"); }

  /* Bottom tab bar: sliding pill */
  const tabbar = $(".tabbar");
  if (tabbar) {
    const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const links = $$("a", tabbar);
    const pill = $(".pill", tabbar);
    const place = (i) => { if (pill) pill.style.transform = `translateX(${i * 100}%)`; };
    links.forEach((a, i) => {
      const file = (a.getAttribute("href") || "").toLowerCase();
      if (file === here) { a.classList.add("on"); place(i); }
      a.addEventListener("click", () => buzz(6));
    });
  }

  /* Follow CTA: haptic buzz on tap */
  const follow = $("#follow-link");
  if (follow) follow.addEventListener("click", () => buzz(12));

  /* Home: press and hold the icon to reveal the announcement */
  const soon = $("#soon");
  if (soon) {
    const hold = $(".hold", soon);
    const fill = $(".fill", soon);
    const reveal = $(".reveal", soon);
    const LEN = 339.3, HOLD_MS = 1400;
    let raf = 0, t0 = 0, done = false;
    const setP = (p) => { fill.style.strokeDashoffset = LEN * (1 - p); };

    function finish() {
      done = true;
      cancelAnimationFrame(raf);
      setP(1);
      soon.classList.add("done");
      reveal.classList.add("open");
      buzz([20, 40, 20]);
      if (reduce) return;
      const cx = hold.offsetLeft + hold.offsetWidth / 2, cy = hold.offsetTop + hold.offsetHeight / 2;
      for (let i = 0; i < 26; i++) {
        const d = document.createElement("i");
        d.className = "burst";
        const a = (i / 26) * Math.PI * 2, r = 80 + Math.random() * 90;
        d.style.background = COLORS[i % COLORS.length];
        d.style.left = cx + "px"; d.style.top = cy + "px";
        d.style.setProperty("--x", Math.cos(a) * r + "px");
        d.style.setProperty("--y", Math.sin(a) * r + "px");
        soon.appendChild(d);
        setTimeout(() => d.remove(), 950);
      }
    }
    function tick(now) {
      const p = Math.min((now - t0) / HOLD_MS, 1);
      setP(p);
      if (p >= 1) return finish();
      raf = requestAnimationFrame(tick);
    }
    function start(e) {
      if (done) return;
      e.preventDefault();
      if (reduce) return finish();
      t0 = performance.now();
      buzz(5);
      raf = requestAnimationFrame(tick);
    }
    function cancel() {
      if (done) return;
      cancelAnimationFrame(raf);
      setP(0);
    }
    hold.addEventListener("pointerdown", start);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => hold.addEventListener(ev, cancel));
    hold.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /* Follow page quiz: three taps, then your pillar, with a confetti burst */
  const quiz = $("#quiz");
  if (quiz) {
    const PILLARS = {
      connect:   { name: "Connector", color: "var(--coral)",  desc: "You're here for the people. Mixers and events are your home turf." },
      upskill:   { name: "Builder",   color: "var(--orange)", desc: "You learn by doing. Hands-on AI workshops were made for you." },
      empower:   { name: "Opener",    color: "var(--cyan)",   desc: "You want doors open for others. Opportunity is your thing." },
      influence: { name: "Voice",     color: "var(--purple)", desc: "You want a say in where AI goes. The policy table is yours." },
    };
    const steps = $$(".q-step", quiz);
    const dots = $$(".q-progress i", quiz);
    const result = $(".q-result", quiz);
    let score, cur;

    function show(i) {
      steps.forEach((s, k) => s.classList.toggle("on", k === i));
      dots.forEach((d, k) => d.classList.toggle("on", k === i));
    }
    function reveal() {
      // Most picks wins; ties go to the pillar listed first
      const win = Object.keys(PILLARS).reduce((a, k) => (score[k] > score[a] ? k : a));
      const p = PILLARS[win];
      result.style.setProperty("--c", p.color);
      $(".q-name", result).textContent = p.name;
      $(".q-desc", result).textContent = p.desc;
      steps.forEach((s) => s.classList.remove("on"));
      dots.forEach((d) => d.classList.remove("on"));
      result.hidden = false;
      buzz([20, 40, 20]);
      if (reduce) return;
      for (let i = 0; i < 22; i++) {
        const d = document.createElement("i");
        d.className = "burst";
        const a = (i / 22) * Math.PI * 2, r = 70 + Math.random() * 90;
        d.style.background = COLORS[i % COLORS.length];
        d.style.left = "50%"; d.style.top = "38%";
        d.style.setProperty("--x", Math.cos(a) * r + "px");
        d.style.setProperty("--y", Math.sin(a) * r + "px");
        result.appendChild(d);
        setTimeout(() => d.remove(), 950);
      }
    }
    function start() {
      score = { connect: 0, upskill: 0, empower: 0, influence: 0 };
      cur = 0;
      result.hidden = true;
      $$(".q-opt", quiz).forEach((o) => o.classList.remove("picked"));
      show(0);
    }

    $$(".q-step", quiz).forEach((step, si) => {
      $$(".q-opt", step).forEach((opt) => opt.addEventListener("click", () => {
        if (si !== cur) return;
        score[opt.dataset.p]++;
        $$(".q-opt", step).forEach((o) => o.classList.toggle("picked", o === opt));
        buzz(8);
        cur++;
        setTimeout(() => (cur < steps.length ? show(cur) : reveal()), 380);
      }));
    });
    $(".q-again", quiz).addEventListener("click", () => { buzz(6); start(); });
    start();
  }

})();
