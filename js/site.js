class Site {
start() {
this._offs = []; const off = (f) => this._offs.push(f), on = (t, e, f, o) => { if (!t) return; t.addEventListener(e, f, o); off(() => t.removeEventListener(e, f, o)); };
const pg = document.querySelector('.pg'), root = document.documentElement, $ = (q, r) => (r || pg).querySelector(q), $$ = (q, r) => [...(r || pg).querySelectorAll(q)];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), small = window.matchMedia('(max-width: 800px)');
const store = (s, k, v) => { try { if (v === undefined) return window[s].getItem(k); if (v === null) window[s].removeItem(k); else window[s].setItem(k, v); } catch (e) {} return null; };
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
this._mq = calm; this._sv = () => pg.dataset.l !== 'en'; Object.defineProperty(this, '_off', { configurable: true, get: () => paused }); /* read by the 3D viewer */
let refit = () => {}, paused = calm.matches, hold = false, hero = null;

/* language */
const lang = (l) => { pg.dataset.l = l; root.lang = l; $$('.lg [data-l]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === l)));
$$('[data-en]').forEach((e) => { const v = l === 'en' ? e.dataset.en : e.dataset.sv; if (e.getAttribute(e.dataset.at) !== v) e.setAttribute(e.dataset.at, v); }); refit(); };
lang(store('localStorage', 'vbp-sprak') === 'en' ? 'en' : 'sv');

const mode = () => { pg.classList.toggle('live', !calm.matches); pg.style.setProperty('--sb', (window.innerWidth - root.clientWidth) + 'px'); }; mode();
const live = () => pg.classList.contains('live'), flat = () => pg.classList.contains('flat');

/* films play while they are on screen and are fetched a little before */
const run = (v) => { if (paused || flat()) return; if (!v._loud) v.muted = true; const p = v.play(); if (p) p.catch(() => {}); };
const films = $$('[data-v]'), see = new IntersectionObserver((es) => es.forEach((e) => { e.target._in = e.isIntersecting; if (e.isIntersecting) run(e.target); else e.target.pause(); }), { threshold: 0.2 });
const near = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting || flat()) return; e.target.preload = 'auto'; near.unobserve(e.target); }), { rootMargin: '600px 0px' });
const show = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); show.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
films.forEach((v) => { see.observe(v); near.observe(v); }); $$('.fr, .wm').forEach((e) => show.observe(e)); off(() => { see.disconnect(); near.disconnect(); show.disconnect(); });

/* the way in. Shown when the site is opened, not when you come back from one of its own pages */
const ldr = $('.ldr'), came = store('sessionStorage', 'vbp-inne'); store('sessionStorage', 'vbp-inne', ldr ? null : '1'); let start = null;
if (ldr && !came && live()) {
const cv = $('canvas', ldr), g = cv.getContext('2d'), hv = $('.reel video'), red = $('.fe .bg img'); let raf = 0, t0 = 0, P = 0, out = 0, over = false, W = 0, H = 0, D = 1; if (red) red.loading = 'eager';
hold = true; pg.classList.add('ldg', 'ldn'); root.style.overflow = 'hidden'; hv.preload = 'auto'; const fonts = document.fonts ? document.fonts.ready.then(() => { f0 = 1; }) : 0; let f0 = fonts ? 0 : 1;
const size = () => { W = window.innerWidth; H = window.innerHeight; D = Math.min(2, window.devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; }; size(); on(window, 'resize', size);
const N = small.matches ? 24 : 34, K = small.matches ? 150 : 216, TAU = Math.PI * 2, e3 = (x) => 1 - Math.pow(1 - x, 3);
/* one line of the engraving: a circle in the middle that turns into six petals further out */
const line = (i, t, R, tw, part) => { const k = i / (N - 1), r = R * (0.13 + 0.87 * k), a = 0.23 * Math.pow(k, 1.25) * (1 + 0.16 * Math.sin(t * 1.1 - k * 4)), ph = tw + 0.62 * Math.sin(t * 0.62 - k * 3.1) * (1 - k * 0.55), n = Math.max(2, Math.ceil(K * part)); g.beginPath(); for (let j = 0; j <= n; j++) { const th = -Math.PI / 2 + TAU * part * j / n, q = r * (1 - a + a * 1.25 * Math.pow(0.5 + 0.5 * Math.cos(6 * (th - ph) + Math.PI), 0.85)), x = q * Math.cos(th), y = q * Math.sin(th); if (j) g.lineTo(x, y); else g.moveTo(x, y); } if (part >= 1) g.closePath(); };
const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(lim); pg.classList.remove('ldg', 'ldo'); root.style.overflow = ''; go(); };
let gone = false; const go = () => { if (gone) return; gone = true; hold = false; if (start) start(); };
const draw = (now) => { if (!t0) t0 = now; const t = (now - t0) / 1000, v = hv.readyState; if (!out) { const real = (f0 * 0.15) + (v >= 4 ? 0.7 : v >= 3 ? 0.55 : v >= 2 ? 0.4 : v ? 0.2 : 0) + (!red || red.complete ? 0.15 : 0), want = t > 6 ? 1 : real; P += (Math.min(want, t / 2.1) - P) * 0.09; if (P > 0.985) { out = now; pg.classList.add('ldo'); } }
const o = out ? (now - out) / 1000 : 0, dr = Math.min(1, o / 0.34), x = cl((o - 0.3) / 1.15), z = x * x * x * (x * (x * 6 - 15) + 10), base = Math.min(W, H) * (small.matches ? 0.4 : 0.33), far = Math.hypot(W, H), tw = t * 0.1 + z * 0.5, cx = W / 2, cy = H * 0.47;
g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = '#060606'; g.fillRect(0, 0, W, H); g.setTransform(D, 0, 0, D, cx * D, cy * D);
const R = base * (1 - 0.1 * ease(dr) * (1 - z));
if (z > 0) { if (z > 0.001) go(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const hole = far * 1.12 * z + base * 0.13 * Math.min(1, x * 6); line(N - 1, t, hole, tw, 1); g.fill(); g.globalCompositeOperation = 'source-over'; }
g.lineWidth = small.matches ? 1 : 1.15; g.strokeStyle = '#FFFFFF';
for (let i = 0; i < N; i++) { const k = i / (N - 1), p = cl(P * 1.02 * (N + 5) / 6 - i / 6); if (p <= 0) continue; const w = 0.5 + 0.5 * Math.sin(t * 1.9 - k * 7.5); g.globalAlpha = (0.3 + 0.7 * w * w) * (1 - z) * (z ? 1 - z : 1); const s = R + (far * 1.12) * z * (1 + 0.12 * k); line(i, t, z ? s * (1 + 0.6 * z) : s, tw, e3(p)); g.stroke(); } g.globalAlpha = 1;
if (x >= 1) { end(); return; } raf = requestAnimationFrame(draw); };
const lim = setTimeout(end, 9500); raf = requestAnimationFrame(draw); on(document, 'visibilitychange', () => { if (document.hidden && !over) end(); }); on(window, 'resize', () => { if (flat()) end(); }); off(() => { cancelAnimationFrame(raf); clearTimeout(lim); root.style.overflow = ''; });
}
/* the reel: hard cuts between the films, each one a way in */
const reel = $('.reel');
if (reel) {
const vs = $$('video', reel), fs = $$('.full', reel), gs = $$('.go a', reel), bs = $$('.pk button', reel); let cur = 0, seen = true, t = 0, nx = 0;
const play = () => vs.forEach((v, i) => { if (i === cur && seen && !hold && !paused && !flat()) run(v); else v.pause(); }); hero = play;
const arm = (ms) => { clearTimeout(t); t = setTimeout(() => { if (paused || !seen || !live() || document.hidden) { arm(1500); return; } const n = vs[(cur + 1) % vs.length]; if (n.readyState < 2) { arm(700); return; } to((cur + 1) % vs.length); }, ms); };
const to = (i) => { cur = i; [vs, fs, gs].forEach((l) => l.forEach((e, k) => e.classList.toggle('on', k === i))); bs.forEach((e, k) => e.setAttribute('aria-pressed', String(k === i))); play(); arm(6000); const n = vs[(i + 1) % vs.length]; clearTimeout(nx); if (live()) nx = setTimeout(() => { if (n.preload !== 'auto') { n.preload = 'auto'; n.load(); } }, 2200); };
bs.forEach((b, i) => on(b, 'click', () => { if (vs[i].preload !== 'auto') { vs[i].preload = 'auto'; vs[i].load(); } to(i); arm(12000); }));
const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; play(); }); io.observe(reel); off(() => { io.disconnect(); clearTimeout(t); clearTimeout(nx); }); start = () => { to(0); arm(7500); }; start();
}
/* statements light up word by word, the about room moves onscroll */
const lines = $$('.st').map((e) => ({ e, w: null })), hz = $('.hz'), tr = $('.tr'); let tw = 0, kick = () => {};
const fit = () => { if (!hz) return; const wide = live() && !small.matches && window.innerHeight >= 520; pg.classList.toggle('hzl', wide); if (wide) { tw = Math.max(0, tr.scrollWidth - root.clientWidth); hz.style.setProperty('--hh', tw + window.innerHeight + 'px'); } else { hz.style.removeProperty('--hh'); tr.style.transform = ''; } };
refit = () => { fit(); lines.forEach((l) => { l.w = null; }); kick(); }; fit();
const onscroll = (h) => {
lines.forEach((l) => { const r = l.e.getBoundingClientRect(); if (r.top > h * 1.1 || r.bottom < -h * 0.4) return; if (!l.w) l.w = $$('i', l.e).filter((x) => x.offsetParent); const p = cl((h * 0.94 - r.top) / (h * 0.42 + r.height * 0.45)), n = l.w.length; l.w.forEach((x, i) => { const o = Math.min(1, Math.max(0.16, (p * (n + 3) - i) / 3)).toFixed(2); if (x._o !== o) { x._o = o; x.style.setProperty('--o', o); } }); });
if (hz && pg.classList.contains('hzl')) tr.style.transform = 'translate3d(' + -Math.min(tw, Math.max(0, -hz.getBoundingClientRect().top)).toFixed(1) + 'px,0,0)'; };
if (hz) on(hz, 'focusin', (e) => { if (!pg.classList.contains('hzl') || !e.target.matches(':focus-visible')) return; $('.vp').scrollLeft = 0; const x = e.target.getBoundingClientRect().left - tr.getBoundingClientRect().left - window.innerWidth * 0.5; window.scrollTo({ top: hz.offsetTop + Math.min(tw, Math.max(0, x)), behavior: 'instant' }); });
/* a few photos, one after the other */
const cy = $('.cy .fw'); if (cy) { const ps = $$('img', cy); let i = 0, vis = false; const io = new IntersectionObserver((e) => { vis = e[0].isIntersecting; }); io.observe(cy); const iv = setInterval(() => { if (!vis || paused || !live()) return; i = (i + 1) % ps.length; ps.forEach((p, k) => p.classList.toggle('on', k === i)); }, 1700); off(() => { io.disconnect(); clearInterval(iv); }); }


/* everything that answers to the scroll. Each part carries its own background, so the page reads the same if none of this runs.
Where light meets dark, a soft edge two thirds of a screen high travels up the screen while the seam between the parts passes. It is worked out from the scroll alone, with nothing kept from before */
const nav = $('.nav'), secs = $$('.s').map((e) => ({ e, w: e.classList.contains('w') ? 1 : 0, eu: $('.eu', e), en: $('.en', e) })), head = $('.hd'), SOFT = 0.68; let raf = 0, ly = 0, t0 = -1, g0 = -1;
const wide = (x) => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); }, put = (e, y, k) => { const o = y !== null; if (e._a !== o) { e._a = o; e.classList.toggle('a', o); } if (o) e.firstChild.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) scaleY(' + k.toFixed(3) + ')'; };
const tick = () => { raf = 0; const h = window.innerHeight, y = window.scrollY; if (!h || !pg.offsetHeight) return; const lv = live(), at = lv ? 30 : h * 0.06, end = root.scrollHeight - h; let t = secs[0].w;
for (const s of secs) { const r = s.e.getBoundingClientRect().top; if (!s.eu || !lv) { if (r <= at) t = s.w; continue; }
const last = Math.min(h * 0.8, (r + y) * 0.6, Math.max(h * 0.2, r + y - end)), r0 = Math.min(h, r + y), x = cl((r0 - r) / Math.max(1, r0 - last)), early = r0 < h,
/* a seam that shows before anyone has scrolled starts narrow, just under the controls, and widens on the way up */
soft = early ? 0.16 + (SOFT - 0.16) * ease(x * 2.5) : SOFT, from = early ? r0 - h * 0.05 : h, top = from - x * (from + h * soft), k = soft / SOFT, on = early || x > 0;
put(s.eu, on && r > 0 ? top - r + 1.2 * h - 1 : null, k); put(s.en, on && x < 1 ? top - r - h * 1.72 * k : null, k); t += (s.w - t) * wide((at - top) / (h * soft)) * (on ? 1 : 0); }
t = Math.round((flat() ? secs[0].w : t) * 100) / 100; if (t !== t0) { t0 = t; nav.style.setProperty('--t', t); pg.classList.toggle('tw', t >= 0.5); pg.classList.toggle('tk', t < 0.5); }
if (!live()) return;
onscroll(h);
if (head) { const r = head.getBoundingClientRect(), g = Math.round(cl((h * 0.96 - r.top) / (r.height * 0.95)) * 1000) / 1000; if (g !== g0) { g0 = g; head.style.setProperty('--g', g); } }
pg.classList.toggle('zero', y < 24); const d = y - ly; if (d > 14 || d < -4 || y < 120) { pg.classList.toggle('down', d > 0 && y > 160); ly = y; } };
kick = () => { if (!raf) raf = requestAnimationFrame(tick); }; off(() => cancelAnimationFrame(raf));
on(window, 'scroll', kick, { passive: true }); on(window, 'resize', () => { mode(); kick(); }); on(window, 'pageshow', kick); on(document, 'visibilitychange', kick);
/* the page can be opened in a hidden frame and shown later, so it is measured again whenever its size changes */
const size = new ResizeObserver(() => { mode(); refit(); kick(); }); size.observe(root); off(() => size.disconnect()); tick();
on(window, 'pointermove', (e) => { if (e.clientY < 130 && e.pointerType === 'mouse') pg.classList.remove('down'); }, { passive: true });

/* clicks */
const pause = (x) => { paused = x; $$('[data-toggle]').forEach((b) => { b.dataset.on = x ? '1' : '0'; }); if (x) $$('video').forEach((v) => v.pause()); else films.forEach((v) => { if (v._in) run(v); }); if (hero) hero(); };
pause(paused); on(calm, 'change', () => { mode(); pause(calm.matches); refit(); kick(); });
const mb = $('.mb'), menu = (x) => { pg.classList.toggle('open', x); mb.setAttribute('aria-expanded', String(x)); mb.dataset.on = x ? '1' : '0'; root.style.overflow = x ? 'hidden' : ''; };
on(document, 'keydown', (e) => { if (e.key === 'Escape' && pg.classList.contains('open')) { menu(false); mb.focus(); } }); off(() => { root.style.overflow = ''; });
const cur = $('.cur'); let go = 0, cp = 0; off(() => { clearTimeout(go); clearTimeout(cp); });
on(pg, 'click', (e) => { const t = e.target; let b;
if ((b = t.closest('.lg [data-l]'))) { lang(b.dataset.l); store('localStorage', 'vbp-sprak', b.dataset.l); return; }
if (t.closest('.mb')) { menu(!pg.classList.contains('open')); return; }
if (t.closest('.mn a')) menu(false);
if (t.closest('[data-toggle]')) { pause(!paused); return; }
if ((b = t.closest('.snd'))) { const v = $('[data-film]'), loud = v.muted; v._loud = loud; v.muted = !loud; b.classList.toggle('on', loud); b.dataset.on = loud ? '1' : '0'; if (loud) { if (!v._heard) { v._heard = true; v.currentTime = 0; } if (paused) pause(false); run(v); } return; }
if ((b = t.closest('.pks [data-i]'))) { $('#' + b.parentElement.dataset.for).dataset.a = b.dataset.i; $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); return; }
if ((b = t.closest('[data-copy]'))) { const ok = () => { b.dataset.on = '1'; clearTimeout(cp); cp = setTimeout(() => { b.dataset.on = '0'; }, 2400); }, sel = () => { const r = document.createRange(), s = getSelection(); r.selectNodeContents($('.adr')); s.removeAllRanges(); s.addRange(r); }; if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(ok, sel); else sel(); return; }
if ((b = t.closest('[data-turn]'))) { if (this.turn) this.turn(+b.dataset.turn); return; }
/* stepping in: the picture closes over the screen, then the project opens */
b = t.closest('a[data-in]'); if (!b || b._go || !live() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
e.preventDefault(); e.stopPropagation(); if (go) return; const r = (b.querySelector('.fw') || b).getBoundingClientRect(), px = (k, x) => cur.style.setProperty(k, Math.max(0, x).toFixed(0) + 'px');
px('--y1', r.top); px('--y2', window.innerHeight - r.bottom); px('--x1', r.left); px('--x2', window.innerWidth - r.right); void cur.offsetWidth; cur.classList.add('gox');
go = setTimeout(() => { b._go = true; b.click(); go = setTimeout(() => { go = 0; b._go = false; cur.classList.remove('gox'); }, 1200); }, 420);
}, true);
on(window, 'pageshow', () => { cur.classList.remove('gox'); });

const clock = () => { const t = new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' }).format(new Date()); $$('.clk').forEach((e) => { if (e.firstChild) e.firstChild.data = t; }); }; clock(); const ck = setInterval(clock, 30000); off(() => clearInterval(ck));
if (document.getElementById('w3d')) { const n3 = new IntersectionObserver((e) => { if (e[0].isIntersecting && !flat()) { n3.disconnect(); import('./viewer.js').then((m) => { m.attach(this); this.view3d(); }); } }, { rootMargin: '1400px 0px' }); n3.observe(document.getElementById('m3d')); off(() => n3.disconnect()); }
}
}
new Site().start();
