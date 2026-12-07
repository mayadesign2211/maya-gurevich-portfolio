// Project pages as an open book (big screens, from 1240px wide).
// The intro is the first spread; after it, every two sections share a spread (left page | right page).
// Turn with the folded page corners or the ← → keys. On smaller screens the page simply scrolls.
(function () {
  const main = document.querySelector('.project-page main');
  if (!main) return;

  const notebook = main.closest('.notebook');
  const hero = main.querySelector('.project-hero');
  const nav = main.querySelector('.project-nav');
  const sections = [...main.querySelectorAll(':scope > .page')].filter((p) => p !== hero && p !== nav);

  // group the pages into spreads
  const groups = [];
  if (hero) groups.push([hero]);
  for (let i = 0; i < sections.length; i += 2) groups.push(sections.slice(i, i + 2));

  const spreads = groups.map((group) => {
    const spread = document.createElement('div');
    spread.className = 'spread';
    if (group[0] === hero) spread.classList.add('spread--hero');
    else if (group.length === 1) spread.classList.add('spread--half'); // only a left page: "the end" goes on the right
    group[0].before(spread);
    spread.append(...group);
    return spread;
  });

  // the links to the other projects sit at the bottom of the last spread
  if (nav) spreads[spreads.length - 1].append(nav);

  // the sheet that turns over (8 joined strips, so it can curve)
  const sheet = document.createElement('div');
  sheet.className = 'flip-sheet';
  sheet.setAttribute('aria-hidden', 'true');
  let strip = sheet;
  for (let i = 0; i < 8; i++) {
    const next = document.createElement('div');
    next.className = 'flip-seg';
    strip.append(next);
    strip = next;
  }
  main.prepend(sheet);

  // folded page corners
  function makeCorner(side, label, text) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'page-corner page-corner--' + side;
    button.setAttribute('aria-label', label);
    button.innerHTML = '<span class="page-corner-text">' + text + '</span>';
    notebook.append(button);
    return button;
  }
  const prevCorner = makeCorner('prev', 'Previous pages', '‹ back');
  const nextCorner = makeCorner('next', 'Next pages', 'next ›');

  notebook.classList.add('book');

  const LANDS_AT = 1060; // ms: when the turning sheet lies down on the other page
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bigScreen = window.matchMedia('(min-width: 1240px)');
  const turnClasses = ['is-current', 'keep-left', 'keep-right', 'show-left', 'show-right'];
  let current = 0;
  let landTimer;

  function updateCorners() {
    prevCorner.hidden = current === 0;
    nextCorner.hidden = current === spreads.length - 1;
  }

  function playSheet(name) {
    sheet.classList.remove('turn-next', 'turn-prev');
    void sheet.offsetWidth; // restart the animation
    sheet.classList.add(name);
  }

  function turn(step) {
    const to = current + step;
    if (to < 0 || to >= spreads.length) return;

    const leaving = spreads[current];
    const arriving = spreads[to];
    clearTimeout(landTimer);
    spreads.forEach((s) => s.classList.remove(...turnClasses));
    current = to;
    arriving.classList.add('is-current');
    updateCorners();

    if (reduceMotion.matches) return;

    // Turning forward, the right page lifts: the new right page shows at once,
    // and the old left page stays until the sheet lands on it. Turning back is the mirror image.
    leaving.classList.add(step > 0 ? 'keep-left' : 'keep-right');
    arriving.classList.add(step > 0 ? 'show-right' : 'show-left');
    playSheet(step > 0 ? 'turn-next' : 'turn-prev');

    landTimer = setTimeout(() => {
      leaving.classList.remove('keep-left', 'keep-right');
      arriving.classList.remove('show-left', 'show-right');
    }, LANDS_AT);
  }

  prevCorner.addEventListener('click', () => turn(-1));
  nextCorner.addEventListener('click', () => turn(1));

  document.addEventListener('keydown', (event) => {
    if (!bigScreen.matches || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.key === 'ArrowRight') turn(1);
    if (event.key === 'ArrowLeft') turn(-1);
  });

  spreads[0].classList.add('is-current');
  updateCorners();

  // arriving from the sketchbook: the page turns open
  if (bigScreen.matches && !reduceMotion.matches) playSheet('turn-next');
})();
