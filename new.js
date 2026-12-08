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
  const pop = document.querySelector(".copied-pop");
  let popTimer;
  document.querySelectorAll("[data-copy]").forEach((link) => {
    const email = link.dataset.copy;
    link.title = "click to copy";
    link.setAttribute("aria-label", link.classList.contains("email") ? email + ", click to copy" : "Press start: copy my email address");
    link.addEventListener("click", async (e) => {
      if (!navigator.clipboard) return;          // can't copy: the mail app opens as usual
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(email);
      } catch (err) {
        window.location.href = link.href;        // copying was blocked: open the mail app instead
        return;
      }
      if (!pop) return;
      pop.textContent = "+1 copied!";
      // float up from the thing that was clicked
      const line = pop.parentElement.getBoundingClientRect();
      const from = link.getBoundingClientRect();
      pop.style.left = from.left - line.left + from.width / 2 + "px";
      pop.classList.remove("is-on");
      void pop.offsetWidth;                      // restart the animation on every click
      pop.classList.add("is-on");
      clearTimeout(popTimer);
      popTimer = setTimeout(() => { pop.classList.remove("is-on"); pop.textContent = ""; }, 1400);
    });
  });

  /* ---------- the levels: a pile of project cards you flip through ---------- */
  const deck = document.querySelector(".levels-deck");
  if (deck) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stack = deck.querySelector(".level-stack");
    const cards = [...stack.querySelectorAll(".level-card")];
    const total = cards.length;
    const pad = (n) => String(n).padStart(2, "0");
    const countEl = document.querySelector(".level-count");
    const nextEl = deck.querySelector(".level-next");
    const dotsEl = deck.querySelector(".level-dots");
    const titleOf = (card) => card.querySelector(".level-title").textContent.trim();

    // a pencil squiggle on every picture (drawn when its card comes to the top)
    cards.forEach((card, i) => {
      card.setAttribute("aria-roledescription", "slide");
      card.setAttribute("aria-label", `Level ${i + 1} of ${total}: ${titleOf(card)}`);
      const pic = card.querySelector(".level-picture");
      pic.insertAdjacentHTML("beforeend",
        '<svg class="level-doodle" viewBox="0 0 180 64" aria-hidden="true">' +
        '<path pathLength="1" d="M4 54C20 30 36 26 50 40S74 58 88 34 104 0 118 20 128 62 146 46 160 18 168 12"/>' +
        '<path pathLength="1" d="M164 6l10 -4M168 12l8 3"/></svg>');
      dotsEl.appendChild(document.createElement("span"));
    });

    let order = cards.map((_, i) => i);   // order[0] is the card on top

    function layout() {
      order.forEach((cardIndex, depth) => {
        const card = cards[cardIndex];
        card.style.setProperty("--depth", depth);
        card.style.zIndex = total - depth;
        card.classList.toggle("is-top", depth === 0);
        card.classList.toggle("is-hidden", depth > 2);   // two card backs peek out behind
        card.inert = depth !== 0;                         // only the top card can be clicked or tabbed to
      });
      const top = order[0];
      countEl.textContent = `LVL ${pad(top + 1)} / ${pad(total)}`;
      [...dotsEl.children].forEach((d, i) => d.classList.toggle("is-on", i === top));
      nextEl.textContent = "Next: " + order.slice(1, 4).map((i) => titleOf(cards[i])).join(" · ");
    }

    let busy = false;
    // throw the top card away (in the direction it was dragged), then tuck it in at the back
    function next(dirX = 0, dirY = 1) {
      if (busy) return;
      busy = true;
      const card = cards[order[0]];
      card.style.setProperty("--fly-x", dirX * 120 + "%");
      card.style.setProperty("--fly-y", dirY * 60 + "%");
      card.style.setProperty("--fly-r", (dirX || 0.6) * -14 + "deg");
      card.classList.add("is-flying");
      setTimeout(() => {
        card.classList.remove("is-flying", "is-dragging");
        ["--drag-x", "--drag-y", "--drag-r"].forEach((p) => card.style.removeProperty(p));
        order.push(order.shift());
        layout();
        busy = false;
      }, reduceMotion ? 0 : 300);
    }
    // pull the bottom card out and lay it on top
    function prev() {
      if (busy) return;
      busy = true;
      const card = cards[order[order.length - 1]];
      card.style.setProperty("--fly-x", "0%");
      card.style.setProperty("--fly-y", "-60%");
      card.style.setProperty("--fly-r", "-6deg");
      card.classList.add("is-flying", "no-transition");
      order.unshift(order.pop());
      layout();
      card.getBoundingClientRect();             // start from above...
      card.classList.remove("no-transition", "is-flying");   // ...and drop onto the pile
      setTimeout(() => { busy = false; }, reduceMotion ? 0 : 300);
    }

    deck.querySelector(".level-next-btn").addEventListener("click", () => next());
    deck.querySelector(".level-prev").addEventListener("click", prev);

    // arrow keys, unless you're typing somewhere
    document.addEventListener("keydown", (e) => {
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { next(); e.preventDefault(); }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") { prev(); e.preventDefault(); }
    });

    /* dragging the top card: let go far enough (or flick it) and it's thrown to the back */
    let drag = null;
    let suppressClick = false;
    stack.addEventListener("pointerdown", (e) => {
      const card = e.target.closest(".level-card.is-top");
      if (!card || busy || e.button !== 0) return;
      drag = { card, x: e.clientX, y: e.clientY, dx: 0, dy: 0, moving: false, lastX: e.clientX, lastY: e.clientY, lastT: e.timeStamp, v: 0, id: e.pointerId, touch: e.pointerType !== "mouse" };
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moving) {
        if (Math.hypot(dx, dy) < 8) return;
        if (drag.touch && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }  // a finger going up/down is scrolling
        drag.moving = true;
        drag.card.classList.add("is-dragging");
      }
      const dt = Math.max(e.timeStamp - drag.lastT, 1);
      drag.v = Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY) / dt;   // px per ms
      drag.lastX = e.clientX; drag.lastY = e.clientY; drag.lastT = e.timeStamp;
      drag.dx = dx;
      drag.dy = drag.touch ? 0 : dy;
      drag.card.style.setProperty("--drag-x", drag.dx + "px");
      drag.card.style.setProperty("--drag-y", drag.dy + "px");
      drag.card.style.setProperty("--drag-r", drag.dx * 0.04 + "deg");
    });
    function endDrag() {
      if (!drag) return;
      const { card, dx, dy, v, moving } = drag;
      drag = null;
      if (!moving) return;
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      const dist = Math.hypot(dx, dy);
      if (dist > Math.min(140, card.offsetWidth * 0.22) || v > 0.7) {
        next(dx / (dist || 1), dy / (dist || 1));    // fly on the way it was going
      } else {
        card.classList.remove("is-dragging");        // not far enough: springs back
        ["--drag-x", "--drag-y", "--drag-r"].forEach((p) => card.style.removeProperty(p));
      }
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    // a drag isn't a click on PLAY
    stack.addEventListener("click", (e) => {
      if (suppressClick) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    // a click anywhere on the top card's picture plays it too
    stack.addEventListener("click", (e) => {
      const card = e.target.closest(".level-card.is-top");
      if (card && e.target.closest(".level-picture")) card.querySelector(".play").click();
    });

    layout();
  }
})();
