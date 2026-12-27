/* Site scripts (index.html) */
// a project link may read "projects/naru.html" (GitHub Pages) or "/projects/naru" (Netlify rewrites links to pretty URLs): both give "naru"
const projectName = (href) => (href || "").replace(/^.*projects\//, "").replace(/\.html$/, "");
// on Netlify's free plan a "Powered by Netlify" badge sits in the bottom-right corner: new.css keeps buttons clear of it
if (location.hostname.endsWith(".netlify.app")) document.documentElement.classList.add("host-badge");
(function () {
  /* ---------- the dashed focus outline is only for keyboard users: a mouse click or tap hides it, a key press brings it back ---------- */
  const htmlEl = document.documentElement;
  htmlEl.dataset.input = "pointer";
  addEventListener("pointerdown", () => { htmlEl.dataset.input = "pointer"; }, true);
  addEventListener("keydown", (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) htmlEl.dataset.input = "keyboard"; }, true);

  /* ---------- the email: a click copies the address, and "+1 copied!" floats up ---------- */
  document.querySelectorAll("[data-copy]").forEach((link) => {
    const email = link.dataset.copy;
    link.title = "click to copy";
    link.setAttribute("aria-label", email + ", click to copy");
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

  /* ---------- little stars, squishy buttons ---------- */
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.9-4.7 4.5 1.2 6.4L12 17.4l-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.9z"/></svg>';

  // a handful of hand-drawn stars pop out of a point and fall away
  function burst(x, y, count = 7) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "star-bit";
      s.innerHTML = STAR;
      s.style.left = x + "px";
      s.style.top = y + "px";
      (document.querySelector("dialog[open]") || document.body).appendChild(s);   // inside an open level, or it hides behind it
      const angle = (-90 + (i - (count - 1) / 2) * (150 / count) + (Math.random() * 16 - 8)) * Math.PI / 180;
      const dist = 46 + Math.random() * 40;
      const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist;
      const size = 0.6 + Math.random() * 0.6, spin = Math.random() * 280 - 140;
      s.animate([
        { transform: "translate(-50%,-50%) scale(0) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${size}) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + 34}px)) scale(${size * 0.7}) rotate(${spin}deg)`, opacity: 0 }
      ], { duration: 750 + Math.random() * 250, easing: "cubic-bezier(.2,.8,.4,1)" }).onfinish = () => s.remove();
    }
  }
  const middleOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // stars when an email is copied (the copy code adds .is-on to the "+1 copied!" pop)
  document.querySelectorAll("[data-copy]").forEach((link) => {
    link.addEventListener("click", () => setTimeout(() => {
      if (link.querySelector(".copied-pop.is-on")) burst(...middleOf(link));
    }, 30));
  });
  // stars from the "next" buttons
  document.querySelectorAll(".go-next").forEach((a) => {
    a.addEventListener("click", () => burst(...middleOf(a.querySelector(".pixel-label") || a), 6));
  });

  // the pink buttons squish and puff back when pressed
  const SQUISHY = ".pill--pop, .contact-email, .go-next .pixel-label, .play, .start-button";
  document.addEventListener("pointerdown", (e) => {
    if (calm.matches || !(e.target instanceof Element)) return;
    const b = e.target.closest(".go-next") ? e.target.closest(".go-next").querySelector(".pixel-label") : e.target.closest(SQUISHY);
    if (!b) return;
    b.classList.remove("is-squish");
    void b.offsetWidth;
    b.classList.add("is-squish");
  });
  document.addEventListener("animationend", (e) => {
    if (e.animationName === "squish") e.target.classList.remove("is-squish");
  });

  /* ---------- the menu: WORK / ABOUT / CONTACT swap the screen on the right ---------- */
  const screens = [...document.querySelectorAll(".screen")];
  const menuLinks = [...document.querySelectorAll(".menu-link")];
  const narrow = window.matchMedia("(max-width: 860px)");

  // the dark pill behind the active menu link slides from link to link
  const menu = document.querySelector(".menu");
  const pill = document.createElement("span");
  pill.className = "menu-pill";
  pill.setAttribute("aria-hidden", "true");
  menu.prepend(pill);
  function movePill() {
    const a = menuLinks.find((l) => l.classList.contains("is-active"));
    if (!a) return;
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  new ResizeObserver(movePill).observe(menu);   // the menu changes size (phone rotated, fonts loaded): the pill follows at once
  document.fonts.ready.then(() => {
    movePill();
    requestAnimationFrame(() => menu.classList.add("is-ready"));   // no slide on the first paint
  });

  function showScreen(id, { scroll = false } = {}) {
    // a project address (#naru) belongs to WORK; no (or an unknown) #address: start with ABOUT, the first stop of the journey
    const isProject = id && [...document.querySelectorAll(".list-row")].some((r) => projectName(r.getAttribute("href")) === id);
    const target = screens.find((s) => s.id === id) || screens.find((s) => s.id === (isProject ? "work" : "about"));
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
    movePill();
    // on a phone the player card shrinks on WORK/CONTACT, so going to the top shows the menu, the card and the new screen
    if (scroll && narrow.matches) window.scrollTo({ top: 0, behavior: "smooth" });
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
  if (location.hash) window.addEventListener("load", () => window.scrollTo(0, 0), { once: true });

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

    let ghost = null;

    // the picture puffs up when it lands in the preview
    function puff() {
      if (calm.matches) return;
      pic.animate([
        { transform: "scale(0.9, 1.06)" },
        { transform: "scale(1.05, 0.95)", offset: 0.45 },
        { transform: "scale(0.98, 1.02)", offset: 0.75 },
        { transform: "none" }
      ], { duration: 420, easing: "ease-out" });
    }

    // the picture gets "inhaled" from the row into the preview
    function inhale(row, src, fit) {
      if (ghost) { ghost.remove(); ghost = null; }
      const from = row.querySelector(".list-title").getBoundingClientRect();
      const to = pic.getBoundingClientRect();
      if (!to.width) return false;                         // preview hidden (phone)
      const g = document.createElement("img");
      g.src = src;
      g.alt = "";
      g.className = "inhale-ghost " + fit;
      Object.assign(g.style, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px" });
      document.body.appendChild(g);
      ghost = g;
      const dx = from.left + 40 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const land = pic.querySelector("img");
      if (land) land.style.opacity = "0";
      g.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0.4 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45}px) scale(0.5, 0.3)`, opacity: 1, offset: 0.45 },
        { transform: "translate(0, 0) scale(1.06, 0.92)", offset: 0.85 },
        { transform: "none" }
      ], { duration: 380, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => {
        if (land) land.style.opacity = "";
        g.remove();
        if (ghost === g) ghost = null;
        puff();
      };
      return true;
    }

    function show(row, { suck = false } = {}) {
      if (row === current) return;
      current = row;
      rows.forEach((r) => r.classList.toggle("is-on", r === row));
      const thumb = row.querySelector(".list-thumb");
      const img = thumb.querySelector("img");
      const fit = thumb.classList.contains("fit-cover") ? "fit-cover" : "fit-contain";
      pic.className = "preview-picture " + fit;
      pic.innerHTML = (img ? `<img src="${img.getAttribute("src")}" alt="">` : `<span class="soon">picture coming soon</span>`) + doodle;
      titleEl.textContent = row.querySelector(".list-title").firstChild.textContent.trim();
      kindEl.textContent = row.querySelector(".list-kind").textContent;
      preview.classList.remove("is-new");
      void preview.offsetWidth;            // restart the doodle
      preview.classList.add("is-new");
      if (!(suck && img && !calm.matches && inhale(row, img.getAttribute("src"), fit))) puff();
    }
    rows.forEach((row) => {
      row.addEventListener("pointerenter", (e) => show(row, { suck: e.pointerType === "mouse" }));
      row.addEventListener("focus", () => show(row));
    });
    // clicking the preview opens the project that's showing
    preview.addEventListener("click", () => current && current.click());

    // dots under the grid: one per level, the chosen one is long and pink
    const dotBox = work.querySelector(".level-dots");
    const dots = rows.map(() => dotBox.appendChild(document.createElement("span")));
    rows.forEach((row) => row.addEventListener("pointerenter", () => markDot(row)));
    rows.forEach((row) => row.addEventListener("focus", () => markDot(row)));
    function markDot(row) { dots.forEach((d, k) => d.classList.toggle("is-on", rows[k] === row)); }

    // ← → choose a level (like a game menu); Enter opens it, because the chosen tile is a focused link
    document.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (document.body.dataset.screen !== "work" || document.querySelector("dialog[open]")) return;
      if (e.target.closest && e.target.closest("input, textarea, select")) return;
      const visible = rows.filter((r) => !r.closest(".is-out"));
      const at = Math.max(0, visible.indexOf(current));
      const next = visible[(at + (e.key === "ArrowRight" ? 1 : -1) + visible.length) % visible.length];
      e.preventDefault();
      show(next);
      markDot(next);
      next.focus();
    });

    show(rows[0]);
    markDot(rows[0]);

    // a star for every level played (remembered on this device)
    const counter = work.querySelector(".star-count");   // the counter next to "Select a level"
    let played = [];
    try { played = JSON.parse(localStorage.getItem("levels-played") || "[]"); } catch (e) {}
    const keyOf = (row) => "projects/" + projectName(row.getAttribute("href")) + ".html";   // the same key on every host
    function giveStar(row, fresh) {
      if (row.querySelector(".list-star")) return;
      const s = document.createElement("span");
      s.className = "list-star" + (fresh ? " is-fresh" : "");
      s.innerHTML = STAR + '<span class="visually-hidden"> (played)</span>';
      row.appendChild(s);   // sits on the tile's top-right corner
    }
    function updateCounter() {
      const got = rows.filter((r) => played.includes(keyOf(r))).length;
      const clear = got === rows.length;
      // one little star per level: the played ones are filled in
      counter.querySelector(".count-stars").innerHTML =
        rows.map((r, i) => `<span class="count-star${i < got ? " is-on" : ""}">${STAR}</span>`).join("") +
        (clear ? "<span>all clear!</span>" : "") + `<span class="visually-hidden">${got} of ${rows.length} played</span>`;
      counter.classList.toggle("is-clear", clear);
    }
    rows.forEach((row) => { if (played.includes(keyOf(row))) giveStar(row, false); });
    updateCounter();
    function collect(row) {
      if (played.includes(keyOf(row))) return false;
      played.push(keyOf(row));
      try { localStorage.setItem("levels-played", JSON.stringify(played)); } catch (e) {}
      giveStar(row, true);
      updateCounter();
      return true;
    }

    /* ---------- a project opens as a LEVEL: a full window over the page ---------- */
    const level = document.querySelector(".level");
    if (level && typeof level.showModal === "function") {
      const body = level.querySelector(".level-body");
      const bar = level.querySelector(".level-bar");
      const numberEl = level.querySelector(".level-number");
      const next = level.querySelector(".level-next");
      const progress = level.querySelector(".level-progress span");
      const endStar = level.querySelector(".level-star");   // the big star at the end of every level
      endStar.innerHTML = STAR;
      let armed = false;                // true once the level was seen from its start (so "next level" can't win on the way up)
      const homeTitle = document.title;
      const cache = new Map();          // project name -> { title, html }
      let openRow = null;               // the row of the open level
      let fromRow = null;               // the row it was opened from (focus returns there)
      let risers = null;                // watches the survey columns of the open level
      let newStar = false;              // did this visit earn a star?

      const nameOf = (row) => projectName(row.getAttribute("href"));
      const rowOf = (name) => rows.find((r) => nameOf(r) === name);

      async function load(name) {
        if (cache.has(name)) return cache.get(name);
        const url = new URL("projects/" + name + ".html", location.href);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Could not load " + url);
        const page = new DOMParser().parseFromString(await res.text(), "text/html");
        const main = page.querySelector("main");
        // the project file lives in /projects/, so its paths start with "../": fix them
        main.querySelectorAll("[src]").forEach((el) => el.setAttribute("src", new URL(el.getAttribute("src"), url).href));
        main.querySelectorAll('a[href^="../"]').forEach((el) => { el.href = new URL(el.getAttribute("href"), url).href; });   // the full-size screenshots
        main.querySelectorAll(".project-nav").forEach((el) => el.remove());   // the level has its own "next"
        const project = { title: page.title, html: main.innerHTML };
        cache.set(name, project);
        return project;
      }

      // the window grows out of the preview picture (or the row) it was opened from
      function grow(from) {
        if (calm.matches) return;
        let start = "translateY(40px) scale(0.97)";
        if (from) {
          const a = from.getBoundingClientRect(), b = level.getBoundingClientRect();
          if (a.width) {
            const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
            start = `translate(${dx}px, ${dy}px) scale(${Math.max(a.width / b.width, 0.15)}, ${Math.max(a.height / b.height, 0.1)})`;
          }
        }
        level.animate([
          { transform: start, opacity: 0.4, borderRadius: "28px" },
          { transform: "scale(1.01, 0.99)", opacity: 1, offset: 0.8 },
          { transform: "none", opacity: 1, borderRadius: "0px" }
        ], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
      }

      // history: "push" when a level opens, "replace" when going to the next level (one Exit always exits)
      async function open(name, how, from) {
        const row = rowOf(name);
        if (!row) return;
        let project;
        try { project = await load(name); }
        catch (e) { location.href = "projects/" + name + ".html"; return; }   // fall back to the page itself

        openRow = row;
        show(row);
        body.innerHTML = project.html;
        // videos in a project (like Naru's logo in motion): play muted, unless "reduce motion" is on;
        // a click pauses or plays them, so nothing has to keep moving
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        body.querySelectorAll("video").forEach(v => {
          v.muted = true;
          if (calm) { v.removeAttribute("autoplay"); v.pause(); } else v.play().catch(() => {});
          v.addEventListener("click", () => (v.paused ? v.play() : v.pause()));
        });
        // survey columns wait flat, then rise when they scroll into view
        if (risers) risers.disconnect();
        risers = calm ? null : new IntersectionObserver((seen) => seen.forEach((s) => {
          if (!s.isIntersecting) return;
          s.target.classList.remove("is-flat");
          risers.unobserve(s.target);
        }), { root: level, threshold: 0.5 });
        if (risers) body.querySelectorAll(".columns").forEach((c) => { c.classList.add("is-flat"); risers.observe(c); });

        const n = rows.indexOf(row);
        numberEl.textContent = "Level " + String(n + 1).padStart(2, "0");
        // the star is earned at the END of the level (see checkEnd); a level played before already has it
        newStar = armed = false;
        level.classList.remove("is-new-star");
        level.classList.toggle("is-earned", played.includes(keyOf(row)));

        // "next level": the next project in the list (after the last, back to the first)
        const nextRow = rows[(n + 1) % rows.length];
        next.href = nextRow.getAttribute("href");
        next.querySelector(".level-next-name").textContent = nextRow.querySelector(".list-title").firstChild.textContent.trim();
        const pic = next.querySelector(".level-next-picture");
        const thumb = nextRow.querySelector(".list-thumb");
        const img = thumb.querySelector("img");
        pic.className = "level-next-picture " + (thumb.classList.contains("fit-cover") ? "fit-cover" : "fit-contain");
        pic.innerHTML = img ? `<img src="${img.getAttribute("src")}" alt="">` : "";

        level.setAttribute("aria-label", project.title);
        document.title = project.title;
        if (how === "push") history.pushState({ level: name }, "", "#" + name);
        if (how === "replace") history.replaceState({ level: name }, "", "#" + name);

        if (!level.open) {
          fromRow = row;
          level.showModal();
          level.scrollTop = 0;
          grow(from);
        } else {
          level.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
        }
        updateProgress();
        setTimeout(checkEnd, 1500);     // a level short enough to fit the screen never scrolls
      }

      function finishClose(clearAddress) {
        const done = () => {
          level.close();
          body.innerHTML = "";
          document.title = homeTitle;
          if (clearAddress) history.replaceState(null, "", "#work");
          const back = openRow || fromRow;
          if (back) {
            show(back);
            back.focus({ preventScroll: true });
            // the star you just earned pops on the list, with a burst
            const star = back.querySelector(".list-star.is-fresh");
            if (star && newStar) {
              star.classList.remove("is-fresh");
              void star.offsetWidth;
              star.classList.add("is-fresh");
              setTimeout(() => burst(...middleOf(star), 6), calm.matches ? 0 : 450);
            }
          }
          openRow = fromRow = null;
        };
        if (calm.matches) return done();
        level.animate([
          { transform: "none", opacity: 1 },
          { transform: "translateY(30px) scale(0.97)", opacity: 0 }
        ], { duration: 220, easing: "ease-in" }).finished.then(done);
      }
      // exiting goes "back", so the browser's back button and Exit agree
      function exit() {
        if (history.state && history.state.level) history.back();
        else finishClose(true);
      }

      // clicking a row (or PLAY in the preview) enters the level; ctrl/cmd-click still opens the page in a new tab
      rows.forEach((row) => row.addEventListener("click", (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open(nameOf(row), "push", row);   // the level grows out of the tile
      }));
      next.addEventListener("click", (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open(projectName(next.getAttribute("href")), "replace");
      });
      // the step map in a case study: scroll inside the level (a real #jump would change the address and close it)
      body.addEventListener("click", (e) => {
        const step = e.target.closest(".step-map a");
        const stop = step && body.querySelector(step.getAttribute("href"));
        if (!stop) return;
        e.preventDefault();
        stop.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
        stop.tabIndex = -1;
        stop.focus({ preventScroll: true });
      });
      level.querySelector(".level-exit").addEventListener("click", exit);
      level.querySelector(".level-back").addEventListener("click", exit);
      level.addEventListener("cancel", (e) => { e.preventDefault(); exit(); });   // Esc

      // back / forward buttons
      window.addEventListener("popstate", () => {
        const name = location.hash.slice(1);
        if (rowOf(name)) open(name, null);
        else if (level.open) finishClose(false);
      });

      // the pink bar along the top fills up as you scroll through the level
      function updateProgress() {
        const max = level.scrollHeight - level.clientHeight;
        progress.style.transform = `scaleX(${max > 0 ? Math.min(level.scrollTop / max, 1) : 1})`;
        bar.classList.toggle("is-scrolled", level.scrollTop > 8);
        if (level.scrollTop < 200) armed = true;
      }
      // reached the big star at the end: it fills in, pops, and is added to the counter
      function checkEnd() {
        if (!level.open || !openRow || !armed || level.classList.contains("is-earned")) return;
        if (endStar.getBoundingClientRect().bottom > level.clientHeight) return;
        newStar = collect(openRow);
        level.classList.add("is-earned", "is-new-star");
        setTimeout(() => burst(...middleOf(endStar), 12), calm.matches ? 0 : 350);
      }
      level.addEventListener("scroll", () => { updateProgress(); checkEnd(); }, { passive: true });

      // opened from a shared link like index.html#naru
      const startName = location.hash.slice(1);
      if (rowOf(startName)) open(startName, null);
    }

    // filters (hidden for now): matching projects stay, the rest fade back (and can't be tabbed to)
    const filters = work.querySelector(".filters");
    if (filters) filters.addEventListener("click", (e) => {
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
  const toProject = location.hash && !/^#(about|work|contact)$/.test(location.hash);  // a link straight to a project
  if (seen || toProject || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.remove("start-pending");
    return;
  }

  const screen = document.createElement("div");
  screen.className = "start-screen";
  screen.setAttribute("role", "dialog");
  screen.setAttribute("aria-label", "Welcome");
  screen.innerHTML = `
    <canvas class="start-pencil" aria-hidden="true"></canvas>
    <div class="start-content">
      <p class="frame pixel-label">Player 1</p>
      <p class="start-name">MAYA G.</p>
      <p class="start-sub">Maya Gurevich · UI/UX Designer</p>
      <div class="start-bar" aria-hidden="true"><span class="start-fill"></span><span class="start-star">★</span></div>
      <p class="pixel-label start-percent" aria-hidden="true"><span>0</span>%</p>
      <button type="button" class="start-button pixel-label" disabled>Press start</button>
    </div>
    <button type="button" class="start-skip pixel-label">Skip</button>`;
  document.body.appendChild(screen);
  root.classList.add("has-start");
  root.classList.remove("start-pending");

  const percentEl = screen.querySelector(".start-percent span");
  const barEl = screen.querySelector(".start-bar");   // the fill and the riding star follow --p (0 to 1)
  const startBtn = screen.querySelector(".start-button");

  // the bar takes at least ~1.4s, and holds at 92% until the page (fonts, pictures) has loaded
  let pageLoaded = document.readyState === "complete";
  window.addEventListener("load", () => { pageLoaded = true; });
  const t0 = performance.now();
  const MIN = 1400;
  function tick(now) {
    let p = Math.min(Math.max(now - t0, 0) / MIN, 1);   // the first frame can be stamped a hair before t0
    p = 1 - Math.pow(1 - p, 2.4);
    let n = Math.round(p * 100);
    if (!pageLoaded) n = Math.min(n, 92);
    percentEl.textContent = n;
    barEl.style.setProperty("--p", n / 100);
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

  /* the star trail: little yellow and pink stars pop out behind the mouse (or a finger) and float away */
  const canvas = screen.querySelector(".start-pencil");
  const ctx = canvas.getContext("2d");
  const COLORS = ["#ffd84d", "#ffd84d", "#ff8fa3"];   // mostly yellow, some pink
  let stars = [];
  let raf = 0;
  let last = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  screen.addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (now - last < 28) return;                     // a steady sprinkle, not a flood
    last = now;
    stars.push({
      x: e.clientX, y: e.clientY,
      vx: (Math.random() - 0.5) * 1.2, vy: -0.4 - Math.random() * 1.1,
      size: 7 + Math.random() * 7,
      turn: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.08,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 1
    });
    screen.classList.add("is-doodling");
    if (!raf) raf = requestAnimationFrame(draw);
  });
  function starPath(x, y, r, turn) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = turn + (i * Math.PI) / 5 - Math.PI / 2;
      const d = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
  }
  function draw() {
    raf = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) {
      s.x += s.vx; s.y += s.vy; s.turn += s.spin; s.life -= 0.02;
      ctx.globalAlpha = Math.max(s.life, 0);
      ctx.fillStyle = s.color;
      starPath(s.x, s.y, 2 + s.size * s.life * 0.7, s.turn);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    stars = stars.filter((s) => s.life > 0);
    if (stars.length && !leaving) raf = requestAnimationFrame(draw);
  }
})();

/* Contact: the panda maze opens under the email on demand. The game (game/panda-maze.js) starts on the first open. */
(function () {
  const btn = document.querySelector(".contact-play-btn");
  const box = document.getElementById("panda-maze");
  if (!btn || !box) return;
  const label = btn.querySelector(".contact-play-label");
  btn.addEventListener("click", () => {
    const open = box.hidden;
    box.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    label.innerHTML = open ? 'Close the level <span aria-hidden="true">▲</span>' : 'Play a quick level <span aria-hidden="true">▶</span>';
    if (!open) return;
    if (!box.pandaMaze && window.PandaMaze) {
      box.pandaMaze = new window.PandaMaze(box, { assets: box.dataset.assets || "game/assets/", sprite: "alien", ext: ".webp", hero: "the alien", bugs: true, email: box.dataset.email || "" });
    }
    const play = box.querySelector(".pm-play");
    if (play) play.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  });
})();

/* About: a tap on the portrait swaps Maya's photo for her drawing and back (on a phone there is no hover) */
(function () {
  const avatar = document.querySelector(".player .avatar");
  if (!avatar) return;
  avatar.addEventListener("click", () => avatar.classList.toggle("is-drawn"));
  avatar.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); avatar.classList.toggle("is-drawn"); }
  });
})();
