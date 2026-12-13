/*
  Panda Maze – a small maze mini-game for Maya Gurevich's portfolio.
  Original characters and maze. Help the panda collect every star and avoid the bugs.

  Usage:
    <link rel="stylesheet" href="panda-maze.css">
    <div data-panda-maze></div>
    <script src="panda-maze.js" defer></script>

  Options (data attributes on the container):
    data-assets="assets/"   folder that holds panda-default.svg, panda-squint.svg, panda-star.svg
                            and panda-blink.svg (the default face with the eyes closed, for a blink)
    data-bugs="false"       turn the bugs off (step 1: maze and stars only)
    data-email="you@site"   after a win, offer a "Copy my email" button
*/
(function () {
  'use strict';

  // Original maze. # wall, . star, P panda start, B bug start, space = empty floor
  const MAZE = [
    '###########',
    '#P...#...B#',
    '#.#.###.#.#',
    '#.........#',
    '#.#.###.#.#',
    '#....#...B#',
    '###########',
  ];

  const COLORS = {
    floor: '#FFFDF7',
    wall: '#CFC7EE',
    wallEdge: '#A89DDB', // a soft outline, so the paths read clearly on a phone
    navy: '#2B2D5C',
    pink: '#FF8FA3',
    star: '#FFD86B',
    white: '#FFFFFF',
  };

  const SPEED = { panda: 5.2, bug: 3.2 }; // cells per second
  const LIVES = 3;
  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    W: 'up', S: 'down', A: 'left', D: 'right',
  };
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

  // the same test the CSS uses to show the on-screen arrows
  const touchScreen = !!(window.matchMedia &&
    window.matchMedia('(hover: none), (pointer: coarse)').matches);

  const reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  class PandaMaze {
    constructor(root, options) {
      this.root = root;
      this.assets = options.assets;
      this.bugsOn = options.bugs;
      this.email = options.email || ''; // when set, a win offers "Copy my email"
      // the hero: picture files {sprite}-default/-squint/-star/-blink{ext} in the assets folder
      this.sprite = options.sprite || 'panda';
      this.ext = options.ext || '.svg';
      this.hero = options.hero || 'the panda';   // used in the title and the screen-reader labels
      this.state = 'ready'; // ready | playing | hurt | won | lost
      this.images = {};
      this.confetti = [];
      this.buildDom();
      this.loadImages().then(() => this.draw());
      this.reset(true);
      this.bindEvents();
      this.resize();
      this.loop = this.loop.bind(this);
      this.last = 0;
      this.running = false;
      document.addEventListener('visibilitychange', () => this.wake());
      this.wake();
    }

    // The loop runs only while the game can be seen: it sleeps when the game is closed,
    // hidden or in a background tab, and wakes when it shows again (no battery drain).
    visible() { return !document.hidden && this.canvas.clientWidth > 0; }

    wake() {
      if (this.running || !this.visible()) return;
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this.loop);
    }

    // ---------- setup ----------
    buildDom() {
      this.root.classList.add('pm');
      this.root.innerHTML = `
        <div class="pm-hud">
          <span class="pm-score"></span>
          <span class="pm-lives"></span>
        </div>
        <div class="pm-stage">
          <canvas class="pm-canvas" tabindex="0" role="img"
            aria-label="Maze game: guide ${this.hero} with the arrow keys to collect every star"></canvas>
          <div class="pm-overlay">
            <p class="pm-title">Help ${this.hero} catch every star!</p>
            <p class="pm-hint">${touchScreen ? 'Swipe on the maze or use the buttons below.' : 'Use the arrow keys or WASD.'}</p>
            <div class="pm-actions">
              <button type="button" class="pm-email" hidden>Copy my email &#9993;</button>
              <button type="button" class="pm-play">Play &#9654;</button>
            </div>
          </div>
        </div>
        <div class="pm-pad" aria-label="Move ${this.hero}">
          <button type="button" data-dir="up" aria-label="Move up">&#9650;</button>
          <button type="button" data-dir="left" aria-label="Move left">&#9664;</button>
          <button type="button" data-dir="down" aria-label="Move down">&#9660;</button>
          <button type="button" data-dir="right" aria-label="Move right">&#9654;</button>
        </div>
        <p class="pm-status" aria-live="polite"></p>`;
      this.canvas = this.root.querySelector('.pm-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.overlay = this.root.querySelector('.pm-overlay');
      this.titleEl = this.root.querySelector('.pm-title');
      this.hintEl = this.root.querySelector('.pm-hint');
      this.playBtn = this.root.querySelector('.pm-play');
      this.emailBtn = this.root.querySelector('.pm-email');
      this.scoreEl = this.root.querySelector('.pm-score');
      this.livesEl = this.root.querySelector('.pm-lives');
      this.statusEl = this.root.querySelector('.pm-status');
    }

    loadImages() {
      const names = ['default', 'squint', 'star', 'blink'];
      return Promise.all(names.map((n) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { this.images[n] = img; resolve(); };
        img.onerror = () => resolve(); // fall back to a drawn panda
        img.src = `${this.assets}${this.sprite}-${n}${this.ext}`;
      })));
    }

    reset(full) {
      this.stars = new Set();
      this.walls = [];
      this.bugs = [];
      MAZE.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch === '#') this.walls.push(`${x},${y}`);
          if (ch === '.') this.stars.add(`${x},${y}`);
          if (ch === 'P') this.start = { x, y };
          if (ch === 'B' && this.bugsOn) this.bugs.push(this.makeEntity(x, y, SPEED.bug));
        });
      });
      this.wallSet = new Set(this.walls);
      this.total = this.stars.size;
      this.panda = this.makeEntity(this.start.x, this.start.y, SPEED.panda);
      this.panda.face = 'right';
      this.expression = 'default';
      this.expressionUntil = 0;
      if (full) this.lives = LIVES;
      this.confetti = [];
      this.updateHud();
    }

    makeEntity(x, y, speed) {
      return { x, y, tx: x, ty: y, t: 0, moving: false, dir: null, next: null, speed, home: { x, y } };
    }

    bindEvents() {
      this.playBtn.addEventListener('click', () => this.start_());

      // After a win: copy the email (or open the mail app if copying isn't allowed)
      this.emailBtn.addEventListener('click', () => {
        const email = this.email;
        const done = () => {
          this.emailBtn.innerHTML = 'Copied! &#10003;';
          this.status(`Email copied: ${email}`);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(done, () => { window.location.href = `mailto:${email}`; });
        } else {
          window.location.href = `mailto:${email}`;
        }
      });

      // Arrow keys only work while the game canvas has focus, so page scrolling is never hijacked
      this.canvas.addEventListener('keydown', (e) => {
        const dir = KEYS[e.key];
        if (!dir) return;
        if (this.state !== 'playing' && this.state !== 'hurt') return;
        e.preventDefault();
        this.panda.next = dir;
      });

      this.root.querySelectorAll('.pm-pad button').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.state === 'ready' || this.state === 'won' || this.state === 'lost') this.start_();
          this.panda.next = btn.dataset.dir;
          this.canvas.focus({ preventScroll: true });
        });
      });

      let touch = null;
      this.canvas.addEventListener('touchstart', (e) => {
        const t = e.changedTouches[0];
        touch = { x: t.clientX, y: t.clientY };
      }, { passive: true });
      this.canvas.addEventListener('touchend', (e) => {
        if (!touch || this.state !== 'playing') return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touch.x;
        const dy = t.clientY - touch.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        this.panda.next = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }, { passive: true });

      if ('ResizeObserver' in window) {
        new ResizeObserver(() => this.resize()).observe(this.root.querySelector('.pm-stage'));
      } else {
        window.addEventListener('resize', () => this.resize());
      }
    }

    start_() {
      if (this.state === 'won' || this.state === 'lost') this.reset(true);
      this.state = 'playing';
      this.overlay.hidden = true;
      this.status('Go! Collect every star.');
      this.canvas.focus({ preventScroll: true });
    }

    resize() {
      const stage = this.root.querySelector('.pm-stage');
      const cols = MAZE[0].length;
      const rows = MAZE.length;
      const width = stage.clientWidth;
      this.cell = width / cols;
      const height = this.cell * rows;
      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.height = `${height}px`;
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
      if (this.running !== undefined) this.wake(); // not before the constructor has set up the loop
    }

    // ---------- game logic ----------
    open(x, y) { return !this.wallSet.has(`${x},${y}`); }

    canGo(e, dir) {
      if (!dir) return false;
      const d = DIRS[dir];
      return this.open(e.x + d.x, e.y + d.y);
    }

    beginMove(e, dir) {
      const d = DIRS[dir];
      e.dir = dir;
      e.tx = e.x + d.x;
      e.ty = e.y + d.y;
      e.t = 0;
      e.moving = true;
      if (e === this.panda && (dir === 'left' || dir === 'right')) e.face = dir;
    }

    choosePanda() {
      const p = this.panda;
      if (this.canGo(p, p.next)) this.beginMove(p, p.next);
      else if (this.canGo(p, p.dir)) this.beginMove(p, p.dir);
    }

    chooseBug(b) {
      const options = Object.keys(DIRS).filter((d) => this.canGo(b, d) && d !== OPPOSITE[b.dir]);
      const pick = options.length ? options : Object.keys(DIRS).filter((d) => this.canGo(b, d));
      if (pick.length) this.beginMove(b, pick[Math.floor(Math.random() * pick.length)]);
    }

    advance(e, dt, choose) {
      if (!e.moving) choose(e);
      if (!e.moving) return;
      e.t += dt * e.speed;
      if (e.t >= 1) {
        e.x = e.tx;
        e.y = e.ty;
        e.t = 0;
        e.moving = false;
        if (e === this.panda) this.arrive();
        choose(e); // keep moving smoothly
        if (e.moving) e.t = 0;
      }
    }

    pos(e) {
      return { x: e.x + (e.tx - e.x) * e.t, y: e.y + (e.ty - e.y) * e.t };
    }

    arrive() {
      const key = `${this.panda.x},${this.panda.y}`;
      if (this.stars.has(key)) {
        this.stars.delete(key);
        this.setExpression('star', 350);
        this.updateHud();
        if (this.stars.size === 0) this.win();
      }
    }

    setExpression(name, ms) {
      this.expression = name;
      this.expressionUntil = ms ? performance.now() + ms : 0;
    }

    hurt() {
      this.lives -= 1;
      this.updateHud();
      this.setExpression('squint', 900);
      if (this.lives <= 0) {
        this.state = 'lost';
        this.status('The bugs won this round.');
        this.showOverlay('Oops, the bugs won this round', 'Every designer meets a few bugs. Want another go?', 'Try again');
        return;
      }
      this.state = 'hurt';
      this.status(`A bug got you. ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left.`);
      setTimeout(() => {
        [this.panda, ...this.bugs].forEach((e) => {
          Object.assign(e, { x: e.home.x, y: e.home.y, tx: e.home.x, ty: e.home.y, t: 0, moving: false, dir: null, next: null });
        });
        if (this.state === 'hurt') this.state = 'playing';
      }, 900);
    }

    win() {
      this.state = 'won';
      this.setExpression('star', 0);
      this.status('Player 2 joined! You collected every star.');
      if (!reducedMotion) this.burst();
      setTimeout(() => {
        this.showOverlay('Player 2 joined! ★', 'Thanks for playing. Now let’s build something together.', 'Play again', true);
      }, reducedMotion ? 0 : 1200);
    }

    showOverlay(title, hint, button, won) {
      this.titleEl.textContent = title;
      this.hintEl.textContent = hint;
      this.playBtn.innerHTML = `${button} &#9654;`;
      // a win leads to the email: "Copy my email" becomes the main button, "Play again" the quiet one
      const offerEmail = !!(won && this.email);
      this.emailBtn.hidden = !offerEmail;
      this.emailBtn.innerHTML = 'Copy my email &#9993;';
      this.overlay.hidden = false;
      (offerEmail ? this.emailBtn : this.playBtn).focus({ preventScroll: true });
    }

    status(text) { this.statusEl.textContent = text; }

    updateHud() {
      const got = this.total - this.stars.size;
      this.scoreEl.textContent = `★ ${got}/${this.total}`;
      this.livesEl.textContent = '♥'.repeat(Math.max(this.lives, 0)) + '♡'.repeat(LIVES - Math.max(this.lives, 0));
      this.livesEl.setAttribute('aria-label', `${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left`);
    }

    burst() {
      const w = this.canvas.clientWidth;
      for (let i = 0; i < 60; i++) {
        this.confetti.push({
          x: Math.random() * w,
          y: -20 - Math.random() * 120,
          vy: 60 + Math.random() * 120,
          vx: -30 + Math.random() * 60,
          r: 4 + Math.random() * 6,
          rot: Math.random() * Math.PI,
          vr: -3 + Math.random() * 6,
          color: [COLORS.star, COLORS.pink, COLORS.navy, '#DED9EF'][i % 4],
        });
      }
    }

    loop(now) {
      if (!this.visible()) { this.running = false; return; }
      const dt = Math.min((now - this.last) / 1000 || 0, 0.05);
      this.last = now;
      if (this.expressionUntil && now > this.expressionUntil) this.setExpression('default', 0);

      // a blink every few seconds, only from the calm face (not mid-star or mid-ouch)
      if (!reducedMotion && this.images.blink) {
        if (!this.nextBlink) this.nextBlink = now + 2500 + Math.random() * 3000;
        if (now > this.nextBlink) {
          if (this.expression === 'default') this.setExpression('blink', 140);
          this.nextBlink = now + 2500 + Math.random() * 3000;
        }
      }

      if (this.state === 'playing') {
        this.advance(this.panda, dt, () => this.choosePanda());
        this.bugs.forEach((b) => this.advance(b, dt, (e) => this.chooseBug(e)));
        const p = this.pos(this.panda);
        if (this.bugs.some((b) => { const q = this.pos(b); return Math.hypot(p.x - q.x, p.y - q.y) < 0.6; })) {
          this.hurt();
        }
      }
      if (this.confetti.length) {
        const h = this.canvas.clientHeight;
        this.confetti.forEach((c) => { c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt; });
        this.confetti = this.confetti.filter((c) => c.y < h + 20);
      }
      this.draw();
      requestAnimationFrame(this.loop);
    }

    // ---------- drawing ----------
    draw() {
      const { ctx, cell } = this;
      if (!cell) return;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = COLORS.floor;
      ctx.fillRect(0, 0, w, h);

      // walls
      this.walls.forEach((k) => {
        const [x, y] = k.split(',').map(Number);
        ctx.fillStyle = COLORS.wall;
        this.roundRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4, cell * 0.28);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = COLORS.wallEdge;
        ctx.stroke();
      });

      // stars
      this.stars.forEach((k) => {
        const [x, y] = k.split(',').map(Number);
        this.drawStar((x + 0.5) * cell, (y + 0.5) * cell, cell * 0.2, COLORS.star);
      });

      // bugs
      this.bugs.forEach((b) => {
        const q = this.pos(b);
        this.drawBug((q.x + 0.5) * cell, (q.y + 0.5) * cell, cell * 0.34);
      });

      // panda
      const p = this.pos(this.panda);
      this.drawPanda((p.x + 0.5) * cell, (p.y + 0.5) * cell, cell * 1.05, this.panda.face === 'left');

      // confetti
      this.confetti.forEach((c) => {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        this.drawStar(0, 0, c.r, c.color);
        ctx.restore();
      });
    }

    roundRect(x, y, w, h, r) {
      const { ctx } = this;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    drawStar(cx, cy, r, color) {
      const { ctx } = this;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 ? r * 0.45 : r;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = Math.max(1, r * 0.18);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = COLORS.navy;
      ctx.stroke();
    }

    drawBug(cx, cy, r) {
      // An original little "UX bug": round body, two spots, antennae
      const { ctx } = this;
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.strokeStyle = COLORS.navy;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.3, cy - r * 0.8);
      ctx.quadraticCurveTo(cx - r * 0.5, cy - r * 1.3, cx - r * 0.8, cy - r * 1.2);
      ctx.moveTo(cx + r * 0.3, cy - r * 0.8);
      ctx.quadraticCurveTo(cx + r * 0.5, cy - r * 1.3, cx + r * 0.8, cy - r * 1.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.pink;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.navy;
      [[-0.4, 0.25], [0.4, 0.25]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(cx + dx * r, cy + dy * r, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = COLORS.white;
      [[-0.3, -0.3], [0.3, -0.3]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(cx + dx * r, cy + dy * r, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawPanda(cx, cy, size, flip) {
      const { ctx } = this;
      const img = this.images[this.expression] || this.images.default;
      if (img) {
        const w = size;
        const hgt = size * (img.naturalHeight / img.naturalWidth || 508 / 728);
        ctx.save();
        ctx.translate(cx, cy);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(img, -w / 2, -hgt / 2, w, hgt);
        ctx.restore();
        return;
      }
      // fallback if the SVG files are missing
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.white;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.navy;
      ctx.stroke();
    }
  }

  function init() {
    document.querySelectorAll('[data-panda-maze]').forEach((el) => {
      if (el.pandaMaze) return;
      el.pandaMaze = new PandaMaze(el, {
        assets: el.dataset.assets || 'assets/',
        bugs: el.dataset.bugs !== 'false',
        email: el.dataset.email || '',
      });
    });
  }

  window.PandaMaze = PandaMaze;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
