// Projects open in a scrolling window on top of the sketchbook, instead of a new page.
// The window shows the same content as the project's own page (projects/<name>.html),
// so there is still only one place to edit each project.
// Every project gets its own address (index.html#naru), so a link can be shared.
// Without JavaScript the folders simply open the project pages.
(function () {
  const dialog = document.querySelector('.project-window');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const content = dialog.querySelector('.project-window-body');
  const closeButton = dialog.querySelector('.project-window-close');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const homeTitle = document.title;
  const loaded = new Map(); // project name -> { title, html }
  let openedFrom = null;    // the folder link, to return focus to it

  // "projects/naru.html" (or a full address of it) -> "naru"
  function projectName(href) {
    const match = new URL(href, location.href).pathname.match(/\/projects\/([\w-]+)\.html$/);
    return match ? match[1] : null;
  }

  const projects = new Set(
    [...document.querySelectorAll('.folder a[href]')].map((a) => projectName(a.href)).filter(Boolean)
  );

  async function load(name) {
    if (loaded.has(name)) return loaded.get(name);
    const url = new URL('projects/' + name + '.html', location.href);
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load ' + url);
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const main = page.querySelector('main');

    // the project file lives in /projects/, so its image and link paths start with "../": fix them
    main.querySelectorAll('[src]').forEach((el) => el.setAttribute('src', new URL(el.getAttribute('src'), url).href));
    main.querySelectorAll('[href]').forEach((el) => {
      const href = el.getAttribute('href');
      if (!href.startsWith('#')) el.setAttribute('href', new URL(href, url).href);
    });

    const project = { title: page.title, html: main.innerHTML };
    loaded.set(name, project);
    return project;
  }

  // history: "push" when the window opens, "replace" when moving to another project inside it
  // (so one "close" always closes), nothing when the browser itself changed the address
  async function open(name, from, history_, fromRect) {
    let project;
    try {
      project = await load(name);
    } catch (error) {
      location.href = 'projects/' + name + '.html'; // fall back to the normal page
      return;
    }

    content.innerHTML = project.html;
    addNextCard();
    content.scrollTop = 0;
    dialog.setAttribute('aria-label', project.title);
    document.title = project.title;
    if (history_ === 'push') history.pushState({ project: name }, '', '#' + name);
    if (history_ === 'replace') history.replaceState(history.state, '', '#' + name);

    if (!dialog.open) {
      if (from) openedFrom = from;
      dialog.showModal();
      growFrom(from, fromRect);
    }
  }

  // the folder of a project on the sketchbook page
  function folderOf(name) {
    return [...document.querySelectorAll('.folder')].find((folder) => {
      const link = folder.querySelector('a[href]');
      return link && projectName(link.href) === name;
    });
  }

  // At the end of a project: a big "up next" card with the next project's picture,
  // taken from its folder, in place of the small "next" link.
  function addNextCard() {
    const nextLink = content.querySelector('.project-nav-link--next');
    const name = nextLink && projectName(nextLink.href);
    const folder = name && folderOf(name);
    if (!folder) return;

    const card = document.createElement('a');
    card.className = 'next-project';
    card.href = nextLink.getAttribute('href');
    card.innerHTML =
      '<span class="next-project-picture" aria-hidden="true"></span>' +
      '<span class="next-project-text">' +
        '<span class="next-project-label">up next</span>' +
        '<span class="next-project-name"></span>' +
        '<span class="next-project-arrow" aria-hidden="true">→</span>' +
      '</span>';
    card.querySelector('.next-project-name').textContent = folder.querySelector('.project-title').textContent.trim();

    const picture = folder.querySelector('.folder-paper .project-image');
    if (picture) {
      const copy = picture.cloneNode(true);
      copy.removeAttribute('role');
      copy.removeAttribute('aria-label');
      if (copy.tagName === 'IMG') copy.alt = '';
      card.querySelector('.next-project-picture').append(copy);
    }

    nextLink.closest('.project-nav').before(card);
    nextLink.remove();
  }

  // the window grows out of the folder that was clicked
  function growFrom(from, fromRect) {
    if (reduceMotion.matches) return;
    const folder = from && from.closest('.folder');
    let start = 'translateY(40px) scale(0.96)';
    if (folder) {
      const a = fromRect || folder.getBoundingClientRect(); // fromRect: where a dragged folder was let go
      const b = dialog.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      start = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + Math.max(a.width / b.width, 0.15) + ')';
    }
    dialog.animate(
      [{ transform: start, opacity: 0.3 }, { transform: 'none', opacity: 1 }],
      { duration: 480, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    );
  }

  function finishClose(clearAddress) {
    const done = () => {
      dialog.close();
      content.innerHTML = '';
      document.title = homeTitle;
      if (clearAddress) history.replaceState(null, '', location.pathname + location.search);
      if (openedFrom) openedFrom.focus({ preventScroll: true });
      openedFrom = null;
    };
    if (reduceMotion.matches) return done();
    dialog.animate(
      [{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px) scale(0.98)', opacity: 0 }],
      { duration: 220, easing: 'ease-in' }
    ).finished.then(done);
  }

  // closing goes "back", so the browser's back button and the close button agree
  function requestClose() {
    if (history.state && history.state.project) history.back();
    else finishClose(true);
  }

  // clicks on a folder, or on another project's link inside the window
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // new tab etc. stays normal
    const name = projectName(link.href);
    if (!name || !projects.has(name)) return;
    event.preventDefault();
    if (dialog.open) open(name, null, 'replace');
    else open(name, link, 'push');
  });

  closeButton.addEventListener('click', requestClose);

  // Esc
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    requestClose();
  });

  // a click on the dimmed area around the window closes it
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) requestClose();
  });

  // back / forward buttons
  window.addEventListener('popstate', () => {
    const name = location.hash.slice(1);
    if (projects.has(name)) open(name, null, null);
    else if (dialog.open) finishClose(false);
  });

  // opened from a shared link like index.html#naru
  const startName = location.hash.slice(1);
  if (projects.has(startName)) open(startName, null, null);

  // ----- Drag a folder (mouse only) -----
  // The folder lifts and follows the mouse, and its sheet slides out the further you pull.
  // Pull far enough and let go: the project opens. Let go sooner: the folder springs back.
  // A plain click still opens the project; on phones, dragging stays scrolling.
  const DRAG_STARTS_AT = 6;  // px of movement before it counts as a drag
  const PULL_FULL_AT = 160;  // px of pulling until the sheet is all the way out
  let drag = null;
  let ignoreNextClick = false;

  // the "psst… try dragging one" hint shows until the visitor has dragged a folder once
  const DRAGGED_KEY = 'maya-portfolio-dragged-folder';
  function rememberDragged() {
    document.documentElement.classList.add('has-dragged-folder');
    try { localStorage.setItem(DRAGGED_KEY, '1'); } catch (error) { /* private mode: fine */ }
  }
  try {
    if (localStorage.getItem(DRAGGED_KEY)) document.documentElement.classList.add('has-dragged-folder');
  } catch (error) { /* private mode: fine */ }

  // the dashed tray that slides up while you drag: drop a folder on it to open the project
  const dropZone = document.createElement('div');
  dropZone.className = 'drop-zone';
  dropZone.setAttribute('aria-hidden', 'true');
  dropZone.innerHTML = '<span class="drop-zone-idle">drop it here to open</span><span class="drop-zone-hot">let go!</span>';
  document.body.append(dropZone);

  function overDropZone(x, y) {
    const r = dropZone.getBoundingClientRect();
    const slack = 24; // a little forgiving around the edges
    return x > r.left - slack && x < r.right + slack && y > r.top - slack && y < r.bottom + slack;
  }

  // the folder swings like paper on a spring: fast moves tip it over, then it settles
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function swing() {
    if (!drag || !drag.moving) return;
    const target = Math.max(-18, Math.min(18, drag.speed * 9));
    drag.spin += (target - drag.tilt) * 0.12; // spring pulls toward the target
    drag.spin *= 0.8;                          // and friction calms it down
    drag.tilt += drag.spin;
    drag.speed *= 0.85;                        // a still hand means no lean
    drag.folder.style.setProperty('--drag-tilt', drag.tilt.toFixed(2) + 'deg');
    drag.frame = requestAnimationFrame(swing);
  }

  document.querySelectorAll('.folder').forEach((folder) => {
    folder.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || dialog.open) return;
      drag = {
        folder, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, moving: false,
        lastX: event.clientX, lastTime: event.timeStamp, speed: 0, tilt: 0, spin: 0, hot: false,
      };
    });
    // no ghost image from the browser's own link/image dragging
    folder.addEventListener('dragstart', (event) => event.preventDefault());
  });

  window.addEventListener('pointermove', (event) => {
    if (!drag) return;
    drag.dx = event.clientX - drag.startX;
    drag.dy = event.clientY - drag.startY;
    const distance = Math.hypot(drag.dx, drag.dy);
    if (!drag.moving) {
      if (distance < DRAG_STARTS_AT) return;
      drag.moving = true;
      rememberDragged();
      drag.folder.classList.remove('is-returning');
      drag.folder.classList.add('is-dragging');
      document.body.classList.add('is-dragging-folder');
      if (!calm.matches) drag.frame = requestAnimationFrame(swing);
    }
    // how fast the hand moves sideways (px per ms), smoothed
    const dt = Math.max(event.timeStamp - drag.lastTime, 1);
    drag.speed = drag.speed * 0.6 + ((event.clientX - drag.lastX) / dt) * 0.4;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;

    const style = drag.folder.style;
    style.setProperty('--drag-x', drag.dx + 'px');
    style.setProperty('--drag-y', drag.dy + 'px');
    style.setProperty('--pull', Math.min(distance / PULL_FULL_AT, 1));

    drag.hot = overDropZone(event.clientX, event.clientY);
    dropZone.classList.toggle('is-hot', drag.hot);
    drag.folder.classList.toggle('will-open', drag.hot);
  });

  function endDrag() {
    if (!drag) return;
    const { folder, moving, hot, frame } = drag;
    drag = null;
    if (!moving) return; // just a click: the link opens the project as usual
    cancelAnimationFrame(frame);

    document.body.classList.remove('is-dragging-folder');
    dropZone.classList.remove('is-hot');
    ignoreNextClick = true; // the click that follows a drag shouldn't open anything by itself
    setTimeout(() => { ignoreNextClick = false; }, 0);

    if (hot) {
      const link = folder.querySelector('.project-title a');
      open(projectName(link.href), link, "push", folder.getBoundingClientRect()); // grows out of the folder where you let go
    }

    // spring back into place
    folder.classList.remove('is-dragging', 'will-open');
    folder.classList.add('is-returning');
    ['--drag-x', '--drag-y', '--drag-tilt', '--pull'].forEach((name) => folder.style.removeProperty(name));
    setTimeout(() => folder.classList.remove('is-returning'), 600);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);


  document.addEventListener('click', (event) => {
    if (!ignoreNextClick) return;
    ignoreNextClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
})();
