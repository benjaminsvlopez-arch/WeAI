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
})();
