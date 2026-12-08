/* Playful bits:
   1. the letters of the name are scattered; a click snaps them into place, another click scatters them again
   2. a notebook-cover loading screen (first visit in a session only), with a counter and an "open" button
   3. on that cover, a pencil line follows the mouse and slowly fades */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Name letters ---------- */
  const name = document.querySelector(".name");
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

    function scatter() {
      letters.forEach((l, i) => {
        // alternate the tilt so neighbours lean different ways
        const side = i % 2 ? 1 : -1;
        l.style.setProperty("--x", rand(-6, 10).toFixed(1) + "px");
        l.style.setProperty("--y", rand(-14, 3).toFixed(1)   /* mostly upward, so they don't land on the line below */ + "px");
        l.style.setProperty("--r", (side * rand(8, 24)).toFixed(1) + "deg");
      });
      button.classList.remove("is-tidy");
    }
    function tidy() {
      letters.forEach((l) => {
        l.style.setProperty("--x", "0px");
        l.style.setProperty("--y", "0px");
        l.style.setProperty("--r", "0deg");
      });
      button.classList.add("is-tidy");
    }

    scatter();
    button.addEventListener("click", () => {
      button.classList.contains("is-tidy") ? scatter() : tidy();
    });
  }

  /* ---------- 4. Email: a click copies it, and a "copied!" sticker pops up ---------- */
  document.querySelectorAll('.contact-link[href^="mailto:"]').forEach((link) => {
    const email = link.getAttribute("href").replace("mailto:", "");
    link.title = "click to copy";
    link.setAttribute("aria-label", email + ", click to copy");
    const sticker = document.createElement("span");
    sticker.className = "copied-sticker";
    sticker.setAttribute("role", "status");   // screen readers hear "copied!"
    link.appendChild(sticker);
    let timer;
    link.addEventListener("click", async (e) => {
      if (!navigator.clipboard) return;       // no clipboard: just open the mail app
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(email);
      } catch (err) {
        window.location.href = link.href;      // copying was blocked: open the mail app instead
        return;
      }
      sticker.textContent = "copied!";
      link.classList.remove("is-copied");
      void link.offsetWidth;                   // restart the pop if clicked again
      link.classList.add("is-copied");
      clearTimeout(timer);
      timer = setTimeout(() => {
        link.classList.remove("is-copied");
        sticker.textContent = "";
      }, 1800);
    });
  });

  /* ---------- 2 + 3. Loading cover with the pencil line ---------- */
  let seen = false;
  try { seen = sessionStorage.getItem("cover-seen") === "1"; } catch (e) {}
  if (seen || reduceMotion) {
    document.documentElement.classList.remove("cover-pending");
    return;
  }

  const cover = document.createElement("div");
  cover.className = "cover";
  cover.setAttribute("role", "dialog");
  cover.setAttribute("aria-label", "Welcome");
  cover.innerHTML = `
    <canvas class="cover-pencil" aria-hidden="true"></canvas>
    <div class="cover-content">
      <p class="cover-label">Maya's sketchbook</p>
      <p class="cover-count" aria-hidden="true"><span>0</span></p>
      <button type="button" class="cover-open" disabled>open</button>
      <p class="cover-hint" aria-hidden="true">psst, doodle with your mouse</p>
    </div>
    <button type="button" class="cover-skip">skip</button>`;
  document.body.appendChild(cover);
  document.documentElement.classList.add("has-cover");
  document.documentElement.classList.remove("cover-pending");

  const countEl = cover.querySelector(".cover-count span");
  const openBtn = cover.querySelector(".cover-open");
  const skipBtn = cover.querySelector(".cover-skip");

  // counter: at least ~1.3s, and it waits for the page (fonts, images) to finish loading
  let loaded = document.readyState === "complete";
  window.addEventListener("load", () => { loaded = true; });
  const start = performance.now();
  const MIN = 1300;
  function tick(now) {
    let p = Math.min((now - start) / MIN, 1);
    p = 1 - Math.pow(1 - p, 3);             // slows down near the end
    let n = Math.round(p * 100);
    if (!loaded) n = Math.min(n, 92);        // hold at 92 until the page is ready
    countEl.textContent = n;
    if (n < 100) requestAnimationFrame(tick);
    else {
      cover.classList.add("is-ready");
      openBtn.disabled = false;
      openBtn.focus({ preventScroll: true });
    }
  }
  requestAnimationFrame(tick);

  let closing = false;
  function close(turn) {
    if (closing) return;
    closing = true;
    try { sessionStorage.setItem("cover-seen", "1"); } catch (e) {}
    cover.classList.add(turn ? "is-opening" : "is-skipping");
    const done = () => {
      cover.remove();
      document.documentElement.classList.remove("has-cover");
      window.removeEventListener("keydown", onKey);
    };
    cover.addEventListener("animationend", (e) => { if (e.target === cover) done(); });
    setTimeout(done, 1400); // just in case
  }
  function onKey(e) { if (e.key === "Escape") close(false); }
  openBtn.addEventListener("click", () => close(true));
  skipBtn.addEventListener("click", () => close(false));
  window.addEventListener("keydown", onKey);

  /* pencil line: keeps the last points for a moment, older parts fade out */
  const canvas = cover.querySelector(".cover-pencil");
  const ctx = canvas.getContext("2d");
  const LIFE = 900;          // ms a bit of line stays before it's gone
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

  cover.addEventListener("pointermove", (e) => {
    // a tiny wobble, so it looks hand-drawn and not like a perfect vector line
    points.push({ x: e.clientX + (Math.random() - 0.5) * 1.2, y: e.clientY + (Math.random() - 0.5) * 1.2, t: performance.now() });
    cover.classList.add("is-doodling");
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
      const life = 1 - (now - b.t) / LIFE;   // 1 = fresh, 0 = gone
      ctx.strokeStyle = `rgba(84, 72, 106, ${(life * 0.85).toFixed(3)})`;
      ctx.lineWidth = 1.2 + life * 2.2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (points.length && !closing) raf = requestAnimationFrame(draw);
  }
})();
