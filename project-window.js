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
  async function open(name, from, history_) {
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
      growFrom(from);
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
  function growFrom(from) {
    if (reduceMotion.matches) return;
    const folder = from && from.closest('.folder');
    let start = 'translateY(40px) scale(0.96)';
    if (folder) {
      const a = folder.getBoundingClientRect();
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
})();
