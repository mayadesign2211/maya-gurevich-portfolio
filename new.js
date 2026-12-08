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
})();
