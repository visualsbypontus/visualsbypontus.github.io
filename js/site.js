const page = document.querySelector('.pg');
const root = document.documentElement;
const $ = (q, el = page) => el.querySelector(q);
const $$ = (q, el = page) => [...el.querySelectorAll(q)];

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 800px)');
const touch = matchMedia('(pointer: coarse)');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const has = (c) => page.classList.contains(c);
const set = (c, on) => page.classList.toggle(c, on);
const save = (area, key, value) => { try { window[area].setItem(key, value); } catch { /* private mode */ } };

let paused = calm.matches;
set('live', !calm.matches);

/* ---------- language ---------- */

function setLanguage(lang) {
  page.dataset.l = root.lang = lang;
  $$('.lg [data-l]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === lang)));
  $$('[data-at]').forEach((e) => e.setAttribute(e.dataset.at, e.dataset[lang]));
}
setLanguage(page.dataset.l);

/* ---------- films and pictures ---------- */

const films = $$('[data-v]');
const inView = new Set();

function play(video) {
  if (paused) return;
  if (!video.dataset.loud) video.muted = true;
  video.play()?.catch(() => {});
}

/* play while on screen, fetch a little before */
const watching = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting) { inView.add(target); play(target); } else { inView.delete(target); target.pause(); }
}), { threshold: 0.2 });
const fetching = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting) { target.preload = 'auto'; fetching.unobserve(target); }
}), { rootMargin: '600px 0px' });
films.forEach((v) => { watching.observe(v); fetching.observe(v); });

/* pictures and large words open when they are reached */
const opening = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting) { target.classList.add('on'); opening.unobserve(target); }
}), { rootMargin: '0px 0px -8% 0px' });
$$('.fr, .wm').forEach((e) => opening.observe(e));

/* ---------- the reel on the start page ---------- */

const reel = createReel($('.reel'));

function createReel(el) {
  if (!el) return null;
  const videos = $$('video', el), covers = $$('.full', el), links = $$('.go a', el), buttons = $$('.pk button', el);
  let current = 0, visible = true, waiting = has('ldg'), timer = 0;

  const load = (v) => { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } };
  const refresh = () => videos.forEach((v, i) => { if (i === current && visible && !waiting && !paused) play(v); else v.pause(); });
  const next = () => (current + 1) % videos.length;

  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (paused || !visible || !has('live') || document.hidden) return schedule(1500);
      const v = videos[next()];
      if (videos[current].readyState === 4) load(v); /* the film on screen always goes first */
      if (v.readyState < 3) return schedule(700);
      show(next());
    }, ms);
  }
  function show(i) {
    current = i;
    [videos, covers, links].forEach((list) => list.forEach((e, k) => e.classList.toggle('on', k === i)));
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    refresh();
    schedule(5300);
  }
  buttons.forEach((b, i) => b.addEventListener('click', () => { load(videos[i]); show(i); schedule(12000); }));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; refresh(); }).observe(el);
  refresh();
  schedule(5300);
  return { refresh, start() { if (waiting) { waiting = false; show(0); } } };
}

/* ---------- the way in: an engraved flower that opens onto the first film ---------- */

if (has('ldg')) intro($('.ldr canvas'), $('.reel video'));
else save('sessionStorage', 'vbp-inne', '1');

function intro(canvas, film) {
  const g = canvas.getContext('2d');
  const RINGS = phone.matches ? 24 : 34, STEPS = 288, TAU = Math.PI * 2, TOP = -Math.PI / 2;
  const DRAWN = 1.15, REST = 0.12, OPEN = 1, LATEST = 3; /* seconds */
  let W, H, D, began = 0, leaving = 0, frame = 0, ready = false;

  const measure = () => {
    W = innerWidth; H = innerHeight; D = Math.min(phone.matches ? 3 : 2, devicePixelRatio || 1);
    canvas.width = W * D; canvas.height = H * D;
  };
  measure();
  addEventListener('resize', measure);
  root.style.overflow = 'hidden';

  /* it only waits for what the first picture needs. The film goes on loading behind it */
  const still = new Image(); still.src = film.poster;
  Promise.allSettled([still.decode(), document.fonts.ready]).then(() => { ready = true; });

  /* one ring: a circle in the middle that turns into six petals further out. Always a closed, curved line */
  function ring(i, t, radius, turn) {
    const k = i / (RINGS - 1), r = radius * (0.13 + 0.87 * k);
    const depth = 0.23 * k ** 1.25 * (1 + 0.16 * Math.sin(t * 1.1 - k * 4));
    const twist = turn + 0.62 * Math.sin(t * 0.62 - k * 3.1) * (1 - k * 0.55);
    const at = (j) => {
      const a = TOP + TAU * j / STEPS;
      const q = r * (1 - depth + depth * 1.25 * (0.512 - 0.488 * Math.cos(6 * (a - twist))) ** 0.85);
      return [q * Math.cos(a), q * Math.sin(a)];
    };
    let [x, y] = at(0); const [lx, ly] = at(STEPS - 1);
    g.beginPath(); g.moveTo((lx + x) / 2, (ly + y) / 2);
    for (let j = 1; j <= STEPS; j++) { const [nx, ny] = at(j); g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); x = nx; y = ny; }
    g.closePath();
  }
  /* while it is drawn, both ends of the line fade out to the same strength, so it never shows a gap or a seam */
  function ink(part) {
    if (part >= 1 || !g.createConicGradient) return '#fff';
    const c = g.createConicGradient(TOP, 0, 0), head = part * 1.35;
    const white = (a) => `rgba(255,255,255,${clamp(a)})`, ends = white((head - 1) / 0.35), peak = white(head / 0.35);
    c.addColorStop(0, ends);
    c.addColorStop(Math.min(0.25, head / 2), peak);
    c.addColorStop(clamp(head - 0.3, Math.min(0.25, head / 2)), peak);
    c.addColorStop(clamp(head), ends);
    c.addColorStop(1, ends);
    return c;
  }
  function draw(now) {
    began ||= now;
    const t = (now - began) / 1000;
    if (!leaving && t > DRAWN + REST && (ready || t > LATEST)) { leaving = now; set('ldo', true); reel.start(); }
    const x = leaving ? clamp((now - leaving) / 1000 / OPEN) : 0, z = smoother(x);
    const base = Math.min(W, H) * (phone.matches ? 0.4 : 0.33), far = Math.hypot(W, H) * 1.12, turn = t * 0.1 + z * 0.5;

    g.setTransform(D, 0, 0, D, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#060606'; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H * 0.47);
    if (z > 0) {
      g.globalCompositeOperation = 'destination-out';
      ring(RINGS - 1, t, far * z + base * 0.13 * Math.min(1, x * 6), turn); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.lineWidth = phone.matches ? 1 : 1.15; g.lineJoin = 'round';
    for (let i = 0; i < RINGS; i++) {
      const k = i / (RINGS - 1), part = smooth((t - k * DRAWN * 0.45) / (DRAWN * 0.55));
      if (part <= 0) continue;
      const wave = 0.5 + 0.5 * Math.sin(t * 1.9 - k * 7.5);
      g.globalAlpha = (0.3 + 0.7 * wave * wave) * (1 - z) ** 2;
      g.strokeStyle = ink(part);
      ring(i, t, z ? (base + far * z * (1 + 0.12 * k)) * (1 + 0.6 * z) : base, turn);
      g.stroke();
    }
    if (x < 1) frame = requestAnimationFrame(draw); else end();
  }
  function end() {
    cancelAnimationFrame(frame);
    removeEventListener('resize', measure);
    page.classList.remove('ldg', 'ldo');
    root.style.overflow = '';
    reel.start();
  }
  frame = requestAnimationFrame(draw);
  document.addEventListener('visibilitychange', () => { if (document.hidden && has('ldg')) end(); });
}

/* ---------- about: a room you walk through sideways ---------- */

const room = createRoom($('.hz'));

function createRoom(el) {
  if (!el) return null;
  const track = $('.tr', el), view = $('.vp', el);
  let length = 0, rest = 0;
  const on = () => has('hzl');

  /* a swipe sideways walks sideways too, and never leaves the page */
  view.addEventListener('wheel', (e) => {
    if (!on() || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || scrollY > length + rest) return;
    e.preventDefault();
    scrollTo({ top: clamp(scrollY + e.deltaX * (e.deltaMode ? 16 : 1), 0, length), behavior: 'instant' });
  }, { passive: false });
  document.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step || !on() || scrollY > length + rest || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    scrollTo({ top: clamp(scrollY + step * innerWidth * 0.4, 0, length), behavior: 'smooth' });
  });
  el.addEventListener('focusin', (e) => {
    if (!on() || !e.target.matches(':focus-visible')) return;
    view.scrollLeft = 0;
    const x = e.target.getBoundingClientRect().left - track.getBoundingClientRect().left - innerWidth / 2;
    scrollTo({ top: clamp(x, 0, length), behavior: 'instant' });
  });
  return {
    fit() {
      set('hzl', has('live') && !phone.matches && !touch.matches && innerHeight >= 520);
      if (!on()) { track.style.transform = ''; return; }
      length = Math.max(0, track.scrollWidth - root.clientWidth);
      rest = innerHeight * 0.3; /* it comes to a stop before the page starts moving down again */
      el.style.setProperty('--hh', `${length + rest + innerHeight}px`);
    },
    walk(y) { if (on()) track.style.transform = `translate3d(${-clamp(y, 0, length).toFixed(1)}px,0,0)`; },
    holds: (y) => on() && y <= length + rest,
  };
}

/* a few photos, one after the other */
const photos = $$('.cy img');
if (photos.length) {
  let i = 0, visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($('.cy .fw'));
  setInterval(() => {
    if (!visible || paused || !has('live')) return;
    i = (i + 1) % photos.length;
    photos.forEach((p, k) => p.classList.toggle('on', k === i));
  }, 1700);
}

/* ---------- everything that answers to the scroll ---------- */

const nav = $('.nav'), logo = $('.hd');
const lines = $$('.st').map((el) => ({ el, words: null }));
const ground = $('.gnd'), [edge, beyond] = ground.children;
let queued = 0, lastY = 0, lastTone = -1, lastLogo = -1;

/* statements light up word by word */
function lightWords(h) {
  for (const line of lines) {
    const r = line.el.getBoundingClientRect();
    if (r.top > h * 1.1 || r.bottom < -h * 0.4) continue;
    line.words ||= $$('i', line.el).filter((w) => w.offsetParent);
    const p = clamp((h * 0.94 - r.top) / (h * 0.42 + r.height * 0.45)), n = line.words.length;
    line.words.forEach((w, i) => {
      const o = clamp((p * (n + 3) - i) / 3, 0.16).toFixed(2);
      if (w.o !== o) { w.o = o; w.style.setProperty('--o', o); }
    });
  }
}

/* Where light meets dark, a wide soft edge sweeps up through the ground while the seam passes.
   "at" counts the seams: 1.3 means the first is done and the second has come 30 % of the way.
   It glides after the scroll, so a flick or a coarse wheel is just as soft as a slow finger */
const EDGE = 0.68, TRAVEL = 0.45; /* in screens: the height of the edge, and the scroll it takes */
const parts = $$('.s').map((el) => ({ el, light: el.classList.contains('w') }));
const seams = parts.filter((p, i) => i && p.light !== parts[i - 1].light);
const controls = $$('.s.k .cr');
let at = -1, lastTime = 0;

function readSeams(h, y) {
  const end = root.scrollHeight - h;
  let sum = 0;
  for (const seam of seams) {
    const top = seam.el.getBoundingClientRect().top;
    seam.first = Math.min(h, top + y);
    const last = Math.max(seam.first - h * TRAVEL, seam.first * 0.35, Math.min(seam.first - 1, top + y - end));
    sum += clamp((seam.first - top) / (seam.first - last));
  }
  return sum;
}
/* paints the ground, and returns the tone at any height on the screen: 0 dark, 1 light */
function paintGround(h) {
  const i = Math.min(Math.floor(at), seams.length - 1), x = at - i;
  const light = i < 0 ? parts[0].light : !seams[i].light;
  ground.classList.toggle('w', light);
  if (i < 0) { edge.style.transform = beyond.style.transform = 'translateY(200vh)'; return () => +light; }
  /* a seam that is on the screen from the start begins narrow, just above its part, and widens on the way */
  const { first } = seams[i], early = first < h;
  const size = h * (early ? 0.16 + (EDGE - 0.16) * smooth(x * 2.5) : EDGE);
  const from = early ? first - h * 0.05 : h, top = from - x * (from + size), off = -ground.offsetTop;
  edge.style.transform = `translate3d(0,${(top + off).toFixed(1)}px,0) scaleY(${(size / 100).toFixed(4)})`;
  /* overlaps the end of the edge, where it is already solid, so no line can show between them */
  beyond.style.transform = `translate3d(0,${(top + off + size * 0.96).toFixed(1)}px,0)`;
  return (y) => { const mix = smoother((y - top) / size); return light ? 1 - mix : mix; };
}

function update(now = performance.now()) {
  queued = 0;
  const h = innerHeight, y = Math.max(0, scrollY);
  if (!h || !page.offsetHeight) return;
  let tone;
  if (has('live')) {
    const goal = readSeams(h, y), gap = Math.abs(goal - at), dt = clamp(now - lastTime, 8, 50);
    lastTime = now;
    at = at < 0 || gap < 0.002 || gap > 1.5 ? goal : at + (goal - at) * (1 - Math.exp(-dt / 70));
    if (at !== goal) queue();
    const toneAt = paintGround(h);
    tone = toneAt(30);
    /* the buttons under a film stay readable while the ground changes behind them */
    controls.forEach((c) => { const r = c.getBoundingClientRect(); c.classList.toggle('ink', toneAt(r.top + r.height / 2) > 0.45); });
  } else tone = +parts.reduce((t, p) => (p.el.getBoundingClientRect().top <= 30 ? p.light : t), parts[0].light);
  tone = Math.round(tone * 100) / 100;
  if (tone !== lastTone) { lastTone = tone; nav.style.setProperty('--t', tone); set('tw', tone >= 0.5); set('tk', tone < 0.5); }
  if (!has('live')) return;
  room?.walk(y);
  lightWords(h);
  if (logo) {
    const r = logo.getBoundingClientRect(), g = Math.round(clamp((h * 0.96 - r.top) / (r.height * 0.95)) * 1000) / 1000;
    if (g !== lastLogo) { lastLogo = g; logo.style.setProperty('--g', g); }
  }
  /* the menu steps aside on the way down and comes back on the way up. In the room it stays put */
  const inside = !!room?.holds(y), moved = y - lastY;
  set('room', inside);
  set('zero', y < 24);
  if (inside) { set('down', false); lastY = y; } else if (moved > 14 || moved < -4 || y < 120) { set('down', moved > 0 && y > 160); lastY = y; }
}
const queue = () => { queued ||= requestAnimationFrame(update); };

function measure() {
  page.style.setProperty('--sb', `${innerWidth - root.clientWidth}px`);
  room?.fit();
  lines.forEach((l) => { l.words = null; });
  queue();
}
measure();
update();
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', measure);
new ResizeObserver(measure).observe(root);
addEventListener('pointermove', (e) => { if (e.clientY < 130 && e.pointerType === 'mouse') set('down', false); }, { passive: true });

/* ---------- pause, menu and buttons ---------- */

function setPaused(on) {
  paused = on;
  $$('[data-toggle]').forEach((b) => { b.dataset.on = on ? '1' : '0'; });
  if (on) $$('video').forEach((v) => v.pause()); else inView.forEach(play);
  reel?.refresh();
}
if (paused) setPaused(true);
calm.addEventListener('change', () => { set('live', !calm.matches); setPaused(calm.matches); measure(); });

const menuButton = $('.mb');
function setMenu(open) {
  set('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.dataset.on = open ? '1' : '0';
  root.style.overflow = open ? 'hidden' : '';
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && has('open')) { setMenu(false); menuButton.focus(); } });

function toggleSound(button) {
  const film = $('[data-film]'), loud = film.muted;
  film.muted = !loud;
  if (loud) film.dataset.loud = '1'; else delete film.dataset.loud;
  button.classList.toggle('on', loud);
  button.dataset.on = loud ? '1' : '0';
  if (!loud) return;
  if (!film.dataset.heard) { film.dataset.heard = '1'; film.currentTime = 0; }
  if (paused) setPaused(false);
  play(film);
}
function pickColour(button) {
  const group = button.parentElement;
  $(`#${group.dataset.for}`).dataset.a = button.dataset.i;
  $$('button', group).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
}
async function copyAddress(button) {
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.dataset.on = '1';
    setTimeout(() => { button.dataset.on = '0'; }, 2400);
  } catch { getSelection().selectAllChildren($('.adr')); }
}

let viewer = null;
const actions = {
  '.lg [data-l]': (b) => { setLanguage(b.dataset.l); save('localStorage', 'vbp-sprak', b.dataset.l); measure(); },
  '.mb': () => setMenu(!has('open')),
  '.mn a': () => setMenu(false),
  '[data-toggle]': () => setPaused(!paused),
  '.snd': toggleSound,
  '.pks [data-i]': pickColour,
  '[data-copy]': copyAddress,
  '[data-turn]': (b) => viewer?.turn(+b.dataset.turn),
  'a[data-in]': stepIn,
};
page.addEventListener('click', (e) => {
  for (const [selector, act] of Object.entries(actions)) {
    const hit = e.target.closest(selector);
    if (hit) { act(hit, e); return; }
  }
});

/* stepping in: the picture closes over the screen, then the project opens */
const curtain = $('.cur');
function stepIn(link, e) {
  if (!has('live') || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  if (curtain.classList.contains('gox')) return;
  const r = ($('.fw', link) || link).getBoundingClientRect();
  const edges = { '--y1': r.top, '--y2': innerHeight - r.bottom, '--x1': r.left, '--x2': innerWidth - r.right };
  for (const [k, v] of Object.entries(edges)) curtain.style.setProperty(k, `${Math.max(0, v).toFixed(0)}px`);
  void curtain.offsetWidth;
  curtain.classList.add('gox');
  setTimeout(() => { location.href = link.href; }, 380);
}
addEventListener('pageshow', () => { curtain.classList.remove('gox'); queue(); });

/* ---------- the clock, and the 3D model once it is close ---------- */

const time = new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' });
const tellTime = () => $$('.clk').forEach((e) => { e.textContent = time.format(new Date()); });
tellTime();
setInterval(tellTime, 30000);

const model = $('#w3d');
if (model) {
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    const { createViewer } = await import('./viewer.js');
    viewer = createViewer(model, { calm, isPaused: () => paused, isSwedish: () => page.dataset.l === 'sv' });
  }, { rootMargin: '1400px 0px' });
  near.observe(model);
}
