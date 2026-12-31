import { clamp, ink, petals, ring, smooth, smoother } from './flower.js';

const page = document.querySelector('.pg');
const root = document.documentElement;
const $ = (q, el = page) => el.querySelector(q);
const $$ = (q, el = page) => [...el.querySelectorAll(q)];

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 800px)');
const touch = matchMedia('(hover: none)');

const has = (c) => page.classList.contains(c);
const set = (c, on) => page.classList.toggle(c, on);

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
}), { rootMargin: '900px 0px' });
films.forEach((v) => { watching.observe(v); fetching.observe(v); });

/* pictures and large words open when they are reached */
const opening = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting) { target.classList.add('on'); opening.unobserve(target); }
}), { rootMargin: '0px 0px -3% 0px' });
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

function intro(canvas, film) {
  const g = canvas.getContext('2d');
  const RINGS = phone.matches ? 24 : 34, STEPS = 288;
  const DRAWN = 1.15, REST = 0.12, OPEN = 1, LATEST = 3; /* seconds */
  let W, H, D, began = 0, leaving = 0, frame = 0, ready = false;

  const measure = () => {
    W = innerWidth; H = innerHeight; D = Math.min(phone.matches ? 3 : 2, devicePixelRatio || 1);
    canvas.width = W * D; canvas.height = H * D;
  };
  measure();
  addEventListener('resize', measure);
  root.style.overflow = 'hidden';
  history.scrollRestoration = 'manual'; /* it always opens onto the first film */
  scrollTo(0, 0);

  /* it only waits for what the first picture needs. The film goes on loading behind it */
  const still = new Image(); still.src = film.poster;
  Promise.allSettled([still.decode(), document.fonts.ready]).then(() => { ready = true; });

  const trace = (i, t, radius, turn) => ring(g, petals(i / (RINGS - 1), radius, { breathe: t * 1.1, sway: t * 0.62, turn }), STEPS);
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
      trace(RINGS - 1, t, far * z + base * 0.13 * Math.min(1, x * 6), turn); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.lineWidth = phone.matches ? 1 : 1.15; g.lineJoin = 'round';
    for (let i = 0; i < RINGS; i++) {
      const k = i / (RINGS - 1), part = smooth((t - k * DRAWN * 0.45) / (DRAWN * 0.55));
      if (part <= 0) continue;
      const wave = 0.5 + 0.5 * Math.sin(t * 1.9 - k * 7.5);
      g.globalAlpha = (0.3 + 0.7 * wave * wave) * (1 - z) ** 2;
      g.strokeStyle = ink(g, part);
      trace(i, t, z ? (base + far * z * (1 + 0.12 * k)) * (1 + 0.6 * z) : base, turn);
      g.stroke();
    }
    if (x < 1) frame = requestAnimationFrame(draw); else end();
  }
  function end() {
    cancelAnimationFrame(frame);
    removeEventListener('resize', measure);
    page.classList.remove('ldg', 'ldo');
    history.scrollRestoration = 'auto';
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
  let length = 0, pause = 0;
  const on = () => has('hzl');

  /* All scrolling is the browser's own. This only listens, and is not able to stop anything: a swipe that goes mostly sideways,
     which the browser has no use for here, is added to the scroll */
  let held = null;
  const move = (d) => scrollTo({ top: clamp(scrollY + d, 0, Math.max(length, scrollY)), behavior: 'instant' });
  addEventListener('wheel', (e) => {
    if (!on() || e.ctrlKey || has('open') || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || scrollY > length) return;
    move(Math.min(e.deltaX * (e.deltaMode ? 16 : 1), Math.max(0, length - scrollY)));
  }, { passive: true });
  view.addEventListener('pointerdown', (e) => { held = on() && e.pointerType === 'touch' ? e.clientX : null; });
  view.addEventListener('pointermove', (e) => { if (held === null) return; move(Math.min(held - e.clientX, Math.max(0, length - scrollY))); held = e.clientX; });
  ['pointerup', 'pointercancel'].forEach((n) => view.addEventListener(n, () => { held = null; }));
  document.addEventListener('keydown', (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!way || !on() || scrollY > length || e.metaKey || e.ctrlKey || e.altKey) return;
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
      pause = innerHeight * 0.42; /* a short stop between sideways and down: the text rests while the threads turn */
      el.style.setProperty('--hh', `${length + pause + innerHeight}px`);
    },
    walk(y) { if (on()) track.style.transform = `translate3d(${-clamp(y, 0, length).toFixed(1)}px,0,0)`; },
    turn: () => [length, pause],
    wide: on,
    holds: (y) => on() && y <= length + pause,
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

const nav = $('.nav'), logo = $('.hd'), ground = $('.gnd'), [edge, beyond] = ground.children;
const lines = $$('.st').map((el) => ({ el, words: null }));
const parts = $$('.s').map((el) => ({ el, light: el.classList.contains('w') }));
/* the pages of the projects take their time: a dark part waits for the text above it, and arrives early where pictures lead up to it */
const slow = !!$('.fa');
const PACE = [['.dt, .bl, .rd', 0.64, 0], ['.tb, main:has(> .tb:last-child) + .con', 0.76, 0.1]];
const seams = parts.filter((p, i) => i && p.light !== parts[i - 1].light);
let queued = 0, lastY = 0, lastTime = 0, lastTone = -1, lastLogo = -1;

/* everything is measured here, once, and again only when the page changes its size. Scrolling itself measures nothing */
const size = { h: 0, screen: 0, end: 0, logo: null };
let threads = null;
function measure() {
  page.style.setProperty('--sb', `${innerWidth - root.clientWidth}px`);
  room?.fit();
  const y = scrollY, place = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + y, height: r.height }; };
  size.h = innerHeight;
  size.screen = ground.offsetHeight - 240 || innerHeight; /* the whole screen, the same whether a phone's address bar is there or not */
  size.end = root.scrollHeight - innerHeight;
  size.logo = logo && place(logo);
  for (const p of [...parts, ...lines]) Object.assign(p, place(p.el));
  for (const l of lines) l.words = $$('i', l.el).filter((w) => w.offsetParent);
  const travel = size.screen * (phone.matches || touch.matches ? 0.62 : 0.5); /* how far you scroll while the edge crosses the screen */
  seams.forEach((seam, i) => {
    const next = seams[i + 1];
    /* where on the screen a new part stands when its colour starts to come, and when it is all there */
    const pace = PACE.find(([part]) => seam.el.matches(part)) || (slow ? ['', 1, 0.2] : null);
    seam.first = Math.min(size.screen * (pace?.[1] ?? 1), seam.top);
    seam.late = !!pace && pace[1] < 1;
    const way = pace ? Math.max(seam.first - size.screen * pace[2], size.screen * 0.6) : travel;
    seam.last = Math.max(seam.first - Math.min(way, next ? (next.top - seam.top) * 0.95 : way), pace ? -Infinity : seam.first * 0.25, Math.min(seam.first - 1, seam.top - size.end));
  });
  threads?.measure();
  queue();
}

/* statements light up word by word */
function lightWords(y, h) {
  for (const { top, height, words } of lines) {
    const t = top - y;
    if (t > h * 1.1 || t + height < -h * 0.4) continue;
    const p = clamp((h * 0.94 - t) / (h * 0.42 + height * 0.45)), n = words.length;
    words.forEach((w, i) => {
      const o = clamp((p * (n + 3) - i) / 3, 0.16).toFixed(2);
      if (w.o !== o) { w.o = o; w.style.opacity = o; }
    });
  }
}

/* One ground stands still behind the page. Where light meets dark, a wide soft edge sweeps up through it while the seam passes;
   the scroll only decides how far it has come. "at" counts the seams: 1.3 means the first is done and the second has come
   30 % of the way. It glides a little after the scroll. Returns the tone behind the menu, 0 dark to 1 light */
const EDGE = 0.68; /* height of the edge, in screens */
let at = -1;
function paintGround(y, now) {
  const h = size.screen, goal = seams.reduce((sum, s) => sum + clamp((s.first - s.top + y) / (s.first - s.last)), 0);
  const gap = Math.abs(goal - at), dt = clamp(now - lastTime, 4, 50);
  at = at < 0 || gap < 0.002 || gap > 1.5 ? goal : at + (goal - at) * (1 - Math.exp(-dt / 85));
  if (at !== goal) queue();

  const i = Math.min(Math.floor(at), seams.length - 1), light = i < 0 ? parts[0].light : !seams[i].light;
  ground.classList.toggle('w', light);
  if (i < 0) { edge.style.transform = beyond.style.transform = 'translate3d(0,200vh,0)'; return +light; }
  /* a seam that is on the screen from the start begins narrow, just above its part, and widens on the way */
  const x = at - i, { first } = seams[i], early = first < h && !seams[i].late;
  const tall = h * (early ? 0.16 + (EDGE - 0.16) * smooth(x * 2.5) : EDGE);
  const from = early ? first - h * 0.05 : h, top = from - x * (from + tall);
  edge.style.transform = `translate3d(0,${(top + 120).toFixed(1)}px,0) scaleY(${(tall / 200).toFixed(4)})`;
  /* overlaps the end of the edge, where it is already solid, so no line can show between them */
  beyond.style.transform = `translate3d(0,${(top + 120 + tall * 0.96).toFixed(1)}px,0)`;
  const behindMenu = smoother((30 - top) / tall);
  return light ? 1 - behindMenu : behindMenu;
}

function update(now = performance.now()) {
  queued = 0;
  const y = Math.max(0, scrollY), { h } = size;
  if (!h) return;
  const live = has('live'), under = parts.findLast((p) => p.top - y <= 30) || parts[0];
  const tone = live ? Math.round(paintGround(y, now) * 100) / 100 : +under.light;
  lastTime = now;
  if (tone !== lastTone) { lastTone = tone; nav.style.setProperty('--t', tone); set('tw', tone >= 0.5); set('tk', tone < 0.5); }
  if (!live) return;
  room?.walk(y);
  lightWords(y, h);
  if (logo) {
    const g = Math.round(clamp((h * 0.96 - size.logo.top + y) / (size.logo.height * 0.95)) * 1000) / 1000;
    if (g !== lastLogo) { lastLogo = g; logo.style.setProperty('--g', g); }
  }
  /* the menu steps aside on the way down and comes back on the way up. In the room it stays put */
  const inside = !!room?.holds(y), moved = y - lastY;
  set('room', inside);
  set('zero', y < 24);
  if (inside) { set('down', false); lastY = y; } else if (moved > 14 || moved < -4 || y < 120) { set('down', moved > 0 && y > 160); lastY = y; }
}
function queue() { queued ||= requestAnimationFrame(update); }

measure();
update();
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', measure);
new ResizeObserver(measure).observe(root);
document.fonts.ready.then(measure);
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
/* the sound of the film as a line across the page: it fills as the film goes, and a press takes you there */
const wave = $('.wvf');
if (wave) {
  const film = $('[data-film]');
  const now = $('[data-now]'), clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let turn = 0;
  const draw = () => {
    wave.style.setProperty('--p', `${(film.currentTime / (film.duration || 1)) * 100}%`);
    now.textContent = clock(film.currentTime);
    turn = film.paused ? 0 : requestAnimationFrame(draw);
  };
  film.addEventListener('playing', () => { if (!turn) draw(); });
  film.addEventListener('seeked', () => { if (!turn) draw(); });
}
function listenFrom(line, event) {
  const film = $('[data-film]'), box = line.getBoundingClientRect(), at = (event.clientX - box.left) / box.width;
  if (film.muted) { film.dataset.heard = '1'; toggleSound($('.snd')); }
  if (film.duration) film.currentTime = at * film.duration;
}
function pickColour(button) {
  const group = button.parentElement;
  $(`#${group.dataset.for}`).dataset.a = button.dataset.i;
  $$('button', group).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
}
/* one part of the camera, or the whole of it (-1) */
function showPart(section, i) {
  const dots = $$('.dot', section), dot = dots[i];
  if (section.classList.contains('mesh')) showMesh($('[data-mesh="0"]', section));
  $$('[data-go]:not(.bak)', section).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.go === i)));
  $$('.dl > *', section).forEach((t, k) => t.classList.toggle('on', k === i + 1));
  if (dot) {
    section.style.setProperty('--x', dot.style.left);
    section.style.setProperty('--y', dot.style.top);
  }
  section.classList.toggle('in', !!dot);
  showNear(section, dot);
}
function choosePart(button) {
  const i = +button.dataset.go;
  showPart(button.closest('.dt'), button.matches('.dot[aria-pressed=true]') ? -1 : i); /* the same point once more: back to the whole */
}
/* the picture of a part, if it has one, opens out of its point */
function showNear(section, dot) {
  const picture = dot && $(`[data-near="${dot.dataset.go}"]`, section), stage = $('.dv', section);
  if (picture) {
    const layer = dot.parentElement, x = layer.offsetLeft + layer.offsetWidth * parseFloat(dot.style.left) / 100;
    const y = stage.offsetHeight * parseFloat(dot.style.top) / 100;
    stage.style.setProperty('--cx', `${x}px`);
    stage.style.setProperty('--cy', `${y}px`);
    stage.style.setProperty('--cr', `${Math.hypot(Math.max(x, stage.offsetWidth - x), Math.max(y, stage.offsetHeight - y))}px`);
  }
  $$('.near', section).forEach((n) => n.classList.toggle('on', n === picture));
  section.classList.toggle('close', !!picture);
}
/* the wireframe film starts in the very pose of the render, so the line can sweep one over into the other */
const mesh = $('.dt video');
function showMesh(button) {
  const section = button.closest('.dt'), on = button.dataset.mesh === '1';
  if (on === section.classList.contains('mesh')) return;
  if (on) showPart(section, -1);
  $$('[data-mesh]', section).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  section.classList.remove('tease');
  section.classList.add('tried');
  section.classList.toggle('mesh', on);
  $$('.dl > *', section).forEach((t, k) => t.classList.toggle('on', on ? t.matches('.dm') : k === 0));
  clearTimeout(showMesh.later);
  showMesh.later = setTimeout(() => { if (on) runMesh(); else { mesh.pause(); mesh.currentTime = 0; } }, on ? 1300 : 1600);
}
function runMesh() {
  if (!mesh) return;
  if (mesh.seen && !calm.matches && mesh.closest('.mesh')) mesh.play().catch(() => {}); else mesh.pause();
}
if (mesh) new IntersectionObserver(([e]) => {
  mesh.seen = e.isIntersecting;
  if (mesh.seen) mesh.preload = 'auto';
  if (e.intersectionRatio > 0.55 && !mesh.teased && !calm.matches) {
    mesh.teased = true;
    setTimeout(() => { const s = mesh.closest('.dt'); if (!s.classList.contains('tried')) s.classList.add('tease'); }, 700);
  }
  runMesh();
}, { threshold: [0.15, 0.6] }).observe($('.dv'));
async function copyAddress(button) {
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.dataset.on = '1';
    setTimeout(() => { button.dataset.on = '0'; }, 2400);
  } catch { getSelection().selectAllChildren($('.adr')); }
}

let viewer = null;
const actions = {
  '.lg [data-l]': (b) => { setLanguage(b.dataset.l); try { localStorage.setItem('vbp-sprak', b.dataset.l); } catch { /* private mode */ } measure(); },
  '.mb': () => setMenu(!has('open')),
  '.mn a': () => setMenu(false),
  '[data-toggle]': () => setPaused(!paused),
  '.snd': toggleSound,
  '.snd-film': () => toggleSound($('.snd')), /* the film itself answers too */
  '.pks [data-i]': pickColour,
  '.wvf': listenFrom,
  '[data-go]': choosePart,
  '.near': (n) => showPart(n.closest('.dt'), -1),
  '[data-mesh]': showMesh,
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
  setTimeout(() => { location.href = link.href; }, 240);
}
addEventListener('pageshow', () => { curtain.classList.remove('gox'); queue(); });

/* ---------- the clock, and the 3D model once it is close ---------- */

const time = new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' });
const tellTime = () => $$('.clk').forEach((e) => { e.textContent = time.format(new Date()); });
tellTime();
setInterval(tellTime, 30000);

/* the threads behind the about page */
const thread = $('.thr');
if (thread) import('./threads.js').then(({ createThreads }) => {
  threads = createThreads(thread, { room, tone: () => lastTone, isStill: () => paused });
});

/* The 3D model. Its file is fetched as soon as the page itself has loaded, long before anyone gets there, and the flower
   shows how far it has come. It is built when it is getting close */
const model = $('#w3d');
if (model) prepareModel(model.closest('.d3'));

async function prepareModel(host) {
  const { createWaiting } = await import('./waiting.js');
  const waiting = createWaiting(host, { isStill: () => paused });
  const loaded = document.readyState === 'complete' ? null : new Promise((ok) => addEventListener('load', ok, { once: true }));
  const near = new Promise((ok) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); ok(); } }, { rootMargin: '2000px 0px' });
    io.observe(host);
  });
  await (navigator.connection?.saveData ? near : loaded);
  try {
    const code = import('./viewer.js');
    const file = await fetchModel((phone.matches && model.dataset.small) || model.dataset.src, (x) => waiting.progress(x * 0.86));
    await near;
    const { createViewer } = await code;
    viewer = await createViewer(model, file, { calm, isPaused: () => paused, progress: waiting.progress });
    /* a phone short of memory can take the picture away. The still steps in until it is back */
    model.addEventListener('webglcontextlost', () => host.classList.add('failed'));
    model.addEventListener('webglcontextrestored', () => host.classList.remove('failed'));
    waiting.done();
    viewer.enter(calm.matches ? null : waiting.opened);
  } catch (error) {
    console.warn('3D model not available, keeping the still.', error);
    waiting.fail();
    host.classList.add('failed');
    $('.po', host).removeAttribute('aria-hidden');
  }
}
/* a file that has stood still for 25 seconds is given up, so nobody waits for a model that will not come */
async function fetchModel(src, progress) {
  const stop = new AbortController();
  let timer;
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(new Error('the file stood still')), 25000); };
  alive();
  const answer = await fetch(src, { priority: 'low', signal: stop.signal });
  if (!answer.ok) throw new Error(`${answer.status} ${src}`);
  const total = +answer.headers.get('content-length') || 9e6, pieces = [];
  let got = 0;
  for (const reader = answer.body.getReader(); ;) {
    const { done, value } = await reader.read();
    alive();
    if (done) break;
    pieces.push(value); got += value.length; progress(Math.min(1, got / total));
  }
  clearTimeout(timer);
  return new Blob(pieces).arrayBuffer();
}
