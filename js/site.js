const page = document.querySelector('.pg');
const root = document.documentElement;
const $ = (q, el = page) => el.querySelector(q);
const $$ = (q, el = page) => [...el.querySelectorAll(q)];

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 800px)');
const touch = matchMedia('(hover: none)');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const has = (c) => page.classList.contains(c);
const set = (c, on) => page.classList.toggle(c, on);
const save = (area, key, value) => { try { window[area].setItem(key, value); } catch { /* private mode */ } };

let paused = calm.matches;
set('live', !calm.matches);
set('glide', phone.matches || touch.matches);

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

/* ---------- a calm scroll for wheel and trackpad ---------- */

/* a little shorter than the browser's own, and it settles softly instead of stopping. Phones, keys and the scroll bar are left alone */
const calmScroll = (() => {
  const PACE = 0.82, SETTLE = 105; /* share of the distance, and milliseconds */
  let goal = 0, now = 0, last = 0, frame = 0;
  const end = () => root.scrollHeight - innerHeight;
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  function step(time) {
    if (Math.abs(scrollY - now) > 3) { frame = 0; return; } /* something else has moved the page: let it */
    now += (goal - now) * (1 - Math.exp(-clamp(time - last, 4, 50) / SETTLE));
    last = time;
    const there = Math.abs(goal - now) < 0.4;
    if (there) now = goal;
    scrollTo({ top: now, behavior: 'instant' });
    now = Math.abs(scrollY - now) < 1.5 ? now : scrollY;
    frame = there ? 0 : requestAnimationFrame(step);
  }
  function by(delta, max = end()) {
    if (!frame) { now = goal = scrollY; last = performance.now(); frame = requestAnimationFrame(step); }
    goal = clamp(goal + delta * PACE, 0, max);
  }
  addEventListener('wheel', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || !has('live') || has('glide') || has('open') || has('ldg')) return;
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    by(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode ? innerHeight : 1));
  }, { passive: false });
  ['pointerdown', 'keydown'].forEach((n) => addEventListener(n, stop));
  return { by };
})();

/* ---------- about: a room you walk through sideways ---------- */

const room = createRoom($('.hz'));

function createRoom(el) {
  if (!el) return null;
  const track = $('.tr', el), view = $('.vp', el);
  let length = 0, rest = 0;
  const on = () => has('hzl');

  /* Two fingers on a trackpad, any direction: the room follows whichever way they mostly move. The first move of a
     gesture decides, so it never changes its mind half way. A gesture that began in the room is carried out of it too */
  let axis = '', since = 0;
  addEventListener('wheel', (e) => {
    if (!on() || e.ctrlKey || has('open')) return;
    const x = Math.abs(e.deltaX), y = Math.abs(e.deltaY);
    if (e.timeStamp - since > 180) axis = '';
    since = e.timeStamp;
    if (!axis) { if (scrollY > length + rest) axis = 'page'; else if (x + y >= 2) axis = x > y ? 'x' : 'y'; }
    if (axis !== 'x') return; /* up and down is the calm scroll's */
    e.preventDefault();
    calmScroll.by(e.deltaX * (e.deltaMode ? 16 : 1), Math.max(length, Math.min(scrollY, length + rest)));
  }, { passive: false, capture: true }); /* before the calm scroll */
  /* a finger on a touch screen: up and down is the browser's own, sideways is ours */
  let held = null;
  view.addEventListener('pointerdown', (e) => { held = on() && e.pointerType === 'touch' ? e.clientX : null; });
  view.addEventListener('pointermove', (e) => { if (held === null) return; calmScroll.by((held - e.clientX) * 1.6, length); held = e.clientX; });
  ['pointerup', 'pointercancel'].forEach((n) => view.addEventListener(n, () => { held = null; }));
  document.addEventListener('keydown', (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!way || !on() || scrollY > length + rest || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    scrollTo({ top: clamp(scrollY + way * innerWidth * 0.4, 0, length), behavior: 'smooth' });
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
const parts = $$('.s').map((el) => ({ el, light: +el.classList.contains('w'), over: $('.eu', el), under: $('.en', el) }));
const EDGE = 0.68; /* height of the soft edge between light and dark, in screens */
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

/* Where light meets dark, a wide soft edge travels up the screen while the seam passes.
   Worked out from the scroll alone. Returns the tone behind the menu, 0 dark to 1 light */
function placeEdges(h, y) {
  const place = (strip, top, k) => {
    strip.classList.toggle('a', top !== null);
    if (top !== null) strip.firstChild.style.transform = `translate3d(0,${top.toFixed(1)}px,0) scaleY(${k.toFixed(3)})`;
  };
  const menu = 30, end = root.scrollHeight - h;
  let tone = parts[0].light;
  for (const { el, light, over, under } of parts) {
    const top = el.getBoundingClientRect().top;
    if (!over || !has('live')) { if (top <= menu) tone = light; continue; }
    const last = Math.min(h * 0.8, (top + y) * 0.6, Math.max(h * 0.2, top + y - end));
    const first = Math.min(h, top + y), x = clamp((first - top) / Math.max(1, first - last));
    /* a seam that shows before anyone has scrolled starts narrow and widens on the way up */
    const early = first < h, size = early ? 0.16 + (EDGE - 0.16) * smooth(x * 2.5) : EDGE;
    const from = early ? first - h * 0.05 : h, edge = from - x * (from + h * size), k = size / EDGE, on = early || x > 0;
    place(over, on && top > 0 ? edge - top + 1.2 * h - 1 : null, k);
    place(under, on && x < 1 ? edge - top - h * 1.72 * k : null, k);
    if (on) tone += (light - tone) * smoother((menu - edge) / (h * size));
  }
  return tone;
}

/* Touch screens. The ground stands still behind the page, and the scroll only decides how far the edge has come through it.
   "at" counts the seams: 1.3 means the first is done and the second has come 30 % of the way. It glides after the scroll */
const ground = $('.gnd'), [edge, beyond] = ground.children, controls = $$('.s.k .cr');
const seams = parts.filter((p, i) => i && p.light !== parts[i - 1].light);
const TRAVEL = 0.62; /* in screens: how far you scroll while the edge crosses the screen */
let at = -1, lastTime = 0;

function paintGround(y, now) {
  /* the height of the whole screen, the same whether the address bar is there or not */
  const h = ground.offsetHeight - 240, end = root.scrollHeight - innerHeight;
  const tops = seams.map((seam) => seam.el.getBoundingClientRect().top);
  let goal = 0;
  seams.forEach((seam, n) => {
    const top = tops[n], room = n + 1 < tops.length ? (tops[n + 1] - top) * 0.95 : h;
    seam.first = Math.min(h, top + y);
    const last = Math.max(seam.first - Math.min(h * TRAVEL, room), seam.first * 0.25, Math.min(seam.first - 1, top + y - end));
    goal += clamp((seam.first - top) / (seam.first - last));
  });
  const gap = Math.abs(goal - at), dt = clamp(now - lastTime, 4, 50);
  lastTime = now;
  at = at < 0 || gap < 0.002 || gap > 1.5 ? goal : at + (goal - at) * (1 - Math.exp(-dt / 85));
  if (at !== goal) queue();

  const i = Math.min(Math.floor(at), seams.length - 1), light = i < 0 ? !!parts[0].light : !seams[i].light;
  ground.classList.toggle('w', light);
  if (i < 0) { edge.style.transform = beyond.style.transform = 'translate3d(0,200lvh,0)'; return +light; }
  /* a seam that is on the screen from the start begins narrow, just above its part, and widens on the way */
  const x = at - i, { first } = seams[i], early = first < h;
  const size = h * (early ? 0.16 + (EDGE - 0.16) * smooth(x * 2.5) : EDGE);
  const from = early ? first - h * 0.05 : h, top = from - x * (from + size);
  edge.style.transform = `translate3d(0,${(top + 120).toFixed(1)}px,0) scaleY(${(size / 200).toFixed(4)})`;
  /* overlaps the end of the edge, where it is already solid, so no line can show between them */
  beyond.style.transform = `translate3d(0,${(top + 120 + size * 0.96).toFixed(1)}px,0)`;
  const toneAt = (p) => { const mix = smoother((p - top) / size); return light ? 1 - mix : mix; };
  /* the buttons under a film stay readable while the ground changes behind them */
  controls.forEach((c) => { const r = c.getBoundingClientRect(); c.classList.toggle('ink', toneAt(r.top + r.height / 2) > 0.45); });
  return toneAt(30);
}

function update(now = performance.now()) {
  queued = 0;
  const h = innerHeight, y = Math.max(0, scrollY);
  if (!h || !page.offsetHeight) return;
  const tone = Math.round((has('glide') && has('live') ? paintGround(y, now) : placeEdges(h, y)) * 100) / 100;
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
  set('glide', phone.matches || touch.matches);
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
