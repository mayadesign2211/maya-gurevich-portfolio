/* NEW DESIGN scripts (new.html) */
(function () {
  /* ---------- the name's letters: scattered; a click tidies them, another click scatters them again ---------- */
  const name = document.querySelector(".player-hello .name");
  if (name) {
    const word = name.textContent.trim();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "name-letters";
    button.setAttribute("aria-label", word);
    button.title = "click me";
    [...word].forEach((ch) => {
      const span = document.createElement("span");
      span.className = "name-letter";
      span.setAttribute("aria-hidden", "true");
      span.textContent = ch;
      button.appendChild(span);
    });
    name.textContent = "";
    name.appendChild(button);

    const letters = [...button.children];
    const rand = (min, max) => min + Math.random() * (max - min);
    let tidy = false;

    function scatter() {
      letters.forEach((l, i) => {
        const side = i % 2 ? 1 : -1;   // neighbours lean different ways
        l.style.setProperty("--x", rand(-3, 6).toFixed(1) + "px");
        l.style.setProperty("--y", rand(-12, 2).toFixed(1) + "px");  // mostly up, off the line below
        l.style.setProperty("--r", (side * rand(6, 18)).toFixed(1) + "deg");
      });
      tidy = false;
    }
    function line_up() {
      letters.forEach((l) => {
        l.style.setProperty("--x", "0px");
        l.style.setProperty("--y", "0px");
        l.style.setProperty("--r", "0deg");
      });
      tidy = true;
    }

    scatter();
    button.addEventListener("click", () => (tidy ? scatter() : line_up()));
  }

  /* ---------- PRESS START / the email: a click copies the address, and "+1 copied!" floats up ---------- */
  document.querySelectorAll("[data-copy]").forEach((link) => {
    const email = link.dataset.copy;
    link.title = "click to copy";
    link.setAttribute("aria-label", link.classList.contains("press-start") ? "Press start: copy my email address" : email + ", click to copy");
    // each copy button gets its own little "+1 copied!" that floats up from it
    const pop = document.createElement("span");
    pop.className = "copied-pop pixel-label";
    pop.setAttribute("role", "status");
    link.appendChild(pop);
    let popTimer;
    link.addEventListener("click", async (e) => {
      if (!navigator.clipboard) return;          // can't copy: the mail app opens as usual
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(email);
      } catch (err) {
        window.location.href = link.href;        // copying was blocked: open the mail app instead
        return;
      }
      pop.textContent = "+1 copied!";
      pop.classList.remove("is-on");
      void pop.offsetWidth;                      // restart the animation on every click
      pop.classList.add("is-on");
      clearTimeout(popTimer);
      popTimer = setTimeout(() => { pop.classList.remove("is-on"); pop.textContent = ""; }, 1400);
    });
  });

  /* ---------- the menu: WORK / ABOUT / CONTACT swap the screen on the right ---------- */
  const screens = [...document.querySelectorAll(".screen")];
  const menuLinks = [...document.querySelectorAll(".menu-link")];
  const narrow = window.matchMedia("(max-width: 860px)");
  function showScreen(id, { scroll = false } = {}) {
    // no (or an unknown) #address: start with ABOUT, the first stop of the journey
    const target = screens.find((s) => s.id === id) || screens.find((s) => s.id === "about");
    // the page knows which screen is open (the footer hides on CONTACT, which already has the email)
    document.body.dataset.screen = target.id;
    screens.forEach((s) => {
      const on = s === target;
      s.hidden = !on;
      s.classList.toggle("is-entering", on);
    });
    menuLinks.forEach((a) => {
      const on = a.getAttribute("href") === "#" + target.id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    // on a phone the screen sits under the player card, so bring it into view
    if (scroll && narrow.matches) target.scrollIntoView({ block: "start" });
  }
  [...menuLinks, ...document.querySelectorAll(".go-screen")].forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const id = a.getAttribute("href").slice(1);
      if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
      showScreen(id, { scroll: true });
    });
  });
  window.addEventListener("popstate", () => showScreen(location.hash.slice(1)));
  showScreen(location.hash.slice(1));
  // the screens are switched, not scrolled to: stay at the top when a link like #work is opened
  if (location.hash && !narrow.matches) window.addEventListener("load", () => window.scrollTo(0, 0), { once: true });

  /* ---------- the work list: the row you're on shows big in the preview; filters fade the rest ---------- */
  const work = document.getElementById("work");
  if (work) {
    const rows = [...work.querySelectorAll(".list-row")];
    const preview = work.querySelector(".list-preview");
    const pic = preview.querySelector(".preview-picture");
    const titleEl = preview.querySelector(".preview-title");
    const kindEl = preview.querySelector(".preview-kind");
    const doodle =
      '<svg class="doodle" viewBox="0 0 180 64" aria-hidden="true">' +
      '<path pathLength="1" d="M4 54C20 30 36 26 50 40S74 58 88 34 104 0 118 20 128 62 146 46 160 18 168 12"/>' +
      '<path pathLength="1" d="M164 6l10 -4M168 12l8 3"/></svg>';
    let current = null;

    function show(row) {
      if (row === current) return;
      current = row;
      rows.forEach((r) => r.classList.toggle("is-on", r === row));
      const thumb = row.querySelector(".list-thumb");
      const img = thumb.querySelector("img");
      const fit = thumb.classList.contains("fit-cover") ? "fit-cover" : "fit-contain";
      pic.className = "preview-picture " + fit;
      pic.innerHTML = (img ? `<img src="${img.getAttribute("src")}" alt="">` : `<span class="soon">picture coming soon</span>`) + doodle;
      titleEl.textContent = row.querySelector(".list-title").textContent;
      kindEl.textContent = row.querySelector(".list-kind").textContent;
      preview.classList.remove("is-new");
      void preview.offsetWidth;            // restart the little pop-in
      preview.classList.add("is-new");
    }
    rows.forEach((row) => {
      row.addEventListener("pointerenter", () => show(row));
      row.addEventListener("focus", () => show(row));
    });
    // clicking the preview opens the project that's showing
    preview.addEventListener("click", () => current && current.click());
    show(rows[0]);

    // filters: matching projects stay, the rest fade back (and can't be tabbed to)
    const filters = work.querySelector(".filters");
    filters.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const key = b.dataset.filter;
      filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      let first = null;
      work.querySelectorAll(".list-item").forEach((item) => {
        const match = key === "all" || item.dataset.cats.split(" ").includes(key);
        item.classList.toggle("is-out", !match);
        const link = item.querySelector("a");
        if (match) { link.removeAttribute("tabindex"); first = first || link; }
        else link.setAttribute("tabindex", "-1");
      });
      if (first) show(first);
    });
  }


  /* ---------- start screen: loading bar, a pencil to doodle with, then PRESS START ---------- */
  const root = document.documentElement;
  let seen = false;
  try { seen = sessionStorage.getItem("start-seen") === "1"; } catch (e) {}
  if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.remove("start-pending");
    return;
  }

  const SEGMENTS = 12;
  const screen = document.createElement("div");
  screen.className = "start-screen";
  screen.setAttribute("role", "dialog");
  screen.setAttribute("aria-label", "Welcome");
  screen.innerHTML = `
    <canvas class="start-pencil" aria-hidden="true"></canvas>
    <div class="start-content">
      <p class="frame pixel-label">Player 1</p>
      <p class="start-name">MAYA G.</p>
      <p class="pixel-label start-sub">Illustration · Branding · UX/UI</p>
      <div class="start-bar" aria-hidden="true">${"<span></span>".repeat(SEGMENTS)}</div>
      <p class="pixel-label start-percent" aria-hidden="true"><span>0</span>%</p>
      <button type="button" class="start-button pixel-label" disabled>Press start</button>
      <p class="start-hint" aria-hidden="true">psst, doodle with your mouse</p>
    </div>
    <button type="button" class="start-skip pixel-label">Skip</button>`;
  document.body.appendChild(screen);
  root.classList.add("has-start");
  root.classList.remove("start-pending");

  const percentEl = screen.querySelector(".start-percent span");
  const segs = [...screen.querySelectorAll(".start-bar span")];
  const startBtn = screen.querySelector(".start-button");

  // the bar takes at least ~1.4s, and holds at 92% until the page (fonts, pictures) has loaded
  let pageLoaded = document.readyState === "complete";
  window.addEventListener("load", () => { pageLoaded = true; });
  const t0 = performance.now();
  const MIN = 1400;
  function tick(now) {
    let p = Math.min((now - t0) / MIN, 1);
    p = 1 - Math.pow(1 - p, 2.4);
    let n = Math.round(p * 100);
    if (!pageLoaded) n = Math.min(n, 92);
    percentEl.textContent = n;
    const filled = Math.floor((n / 100) * SEGMENTS);
    segs.forEach((s, i) => s.classList.toggle("is-on", i < filled));
    if (n < 100) requestAnimationFrame(tick);
    else {
      screen.classList.add("is-ready");
      startBtn.disabled = false;
      startBtn.focus({ preventScroll: true });
    }
  }
  requestAnimationFrame(tick);

  let leaving = false;
  function leave(how) {
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem("start-seen", "1"); } catch (e) {}
    screen.classList.add(how === "start" ? "is-leaving" : "is-skipping");
    const done = () => {
      screen.remove();
      root.classList.remove("has-start");
      window.removeEventListener("keydown", onKey);
    };
    screen.addEventListener("animationend", (e) => { if (e.target === screen) done(); });
    setTimeout(done, 1200);   // just in case
  }
  function onKey(e) {
    if (e.key === "Escape") leave("skip");
    if (e.key === "Enter" && !startBtn.disabled && document.activeElement !== startBtn) leave("start");
  }
  startBtn.addEventListener("click", () => leave("start"));
  screen.querySelector(".start-skip").addEventListener("click", () => leave("skip"));
  window.addEventListener("keydown", onKey);

  /* the pencil: the line follows the mouse (or a finger) and fades away behind it */
  const canvas = screen.querySelector(".start-pencil");
  const ctx = canvas.getContext("2d");
  const LIFE = 900;   // ms a bit of line stays
  let points = [];
  let raf = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  screen.addEventListener("pointermove", (e) => {
    points.push({ x: e.clientX + (Math.random() - 0.5) * 1.2, y: e.clientY + (Math.random() - 0.5) * 1.2, t: performance.now() });
    screen.classList.add("is-doodling");
    if (!raf) raf = requestAnimationFrame(draw);
  });
  function draw(now) {
    raf = 0;
    points = points.filter((p) => now - p.t < LIFE);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const life = 1 - (now - b.t) / LIFE;
      ctx.strokeStyle = `rgba(74, 56, 72, ${(life * 0.85).toFixed(3)})`;
      ctx.lineWidth = 1.4 + life * 2.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (points.length && !leaving) raf = requestAnimationFrame(draw);
  }
})();
