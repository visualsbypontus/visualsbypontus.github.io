/* The engraved flower of the intro, followed through the about page. Its rings let go of each other and become long threads that
   run behind the text, and gather into a flower again where there is room for one. The scroll turns and opens it; between
   scrolls it only breathes. It lies behind everything and is never needed to read the page */
import { clamp, mix, petals, smooth } from './flower.js';

export function createThreads(canvas, { room, tone, isStill }) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, D = 1, keys = [], RINGS = 13, STEPS = 60;
  let shown = scrollY, swell = 0, time = 0, last = 0, frame = 0, drawn = '';
  let top = 2, slow = 0, odd = false; /* sharpness, and what it takes to lower it */

  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const small = w <= 800, d = Math.min(devicePixelRatio || 1, small ? top : Math.min(top, 1.5));
    if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); }
    RINGS = small ? 10 : 15; STEPS = small ? 40 : 60; drawn = '';
    keys = stops(W, H, room).sort((a, b) => a.y - b.y);
  }
  /* where it is, how large, how far opened (0 flower, 1 threads) and how strong, for any scroll position */
  function pose(y) {
    let i = keys.findIndex((k) => k.y > y); if (i < 0) return keys.at(-1); if (!i) return keys[0];
    const a = keys[i - 1], b = keys[i], x = smooth((y - a.y) / (b.y - a.y)), p = {};
    for (const k of ['cx', 'cy', 'r', 'open', 'ink', 'tilt']) p[k] = mix(a[k] || 0, b[k] || 0, x);
    if (a.pin) p.cy = a.cy - (y - a.y);
    return p;
  }
  function draw() {
    const p = pose(shown), light = tone(), side = smooth(Math.abs(light - 0.5) * 4 - 1);
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    if (p.ink * side < 0.004) return;
    g.strokeStyle = light > 0.5 ? '#060606' : '#fff'; g.lineWidth = 1.1; g.lineJoin = 'round';
    const lean = (p.tilt || 0) * Math.PI / 2, co = Math.cos(lean), si = Math.sin(lean), along = W * co + H * si, across = H * co + W * si * 0.8;
    const turn = shown * 0.00075 + time * 0.05, drift = shown * 0.0022 + time * 0.22;
    for (let n = 0; n < RINGS; n++) {
      const k = n / (RINGS - 1), reach = petals(k, p.r, { breathe: time * 0.5, sway: time * 0.28 + shown * 0.0006, turn, swell: swell * 0.5 });
      const open = smooth(p.open * 1.6 - (1 - k) * 0.6); /* the outermost lets go first */
      const wave = 0.5 + 0.5 * Math.sin(time * 0.7 + shown * 0.002 - k * 7.5);
      g.globalAlpha = p.ink * side * (0.35 + 0.65 * wave * wave);
      const at = (j, half) => {
        const s = j / STEPS, a = Math.PI + half * Math.PI * s; /* from the left point to the right one, over or under */
        const q = reach(a);
        const x = p.cx + q * Math.cos(a), y = p.cy + q * Math.sin(a);
        if (!open) return [x, y];
        const v = half * (0.02 + 0.98 * k), u = mix(-0.56, 0.56, s) * along;
        const w = across * (0.02 + v * 0.36 * (0.62 + 0.38 * Math.sin(s * 5.2 + drift * 0.6)) + (0.05 + 0.05 * swell) * Math.sin(s * 7.4 - drift + v * 2.2) + 0.022 * Math.sin(s * 15 + drift * 1.3 - v * 3));
        const tx = W / 2 + u * co - w * si, ty = H / 2 + u * si + w * co;
        return [mix(x, tx, open), mix(y, ty, open)];
      };
      g.beginPath();
      for (const half of [1, -1]) {
        let [x, y] = at(0, half); g.moveTo(x, y);
        for (let j = 1; j < STEPS; j++) { const [nx, ny] = at(j, half); g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); x = nx; y = ny; }
        const [ex, ey] = at(STEPS, half); g.quadraticCurveTo(x, y, ex, ey);
      }
      g.stroke();
    }
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0.004, 0.05); last = now;
    /* on a machine that cannot keep up it becomes simpler, never the page slower */
    slow = clamp(slow + (dt > 0.024 ? 1 : -0.5), 0, 40); if (slow >= 40 && top > 1) { slow = 0; top = 1; measure(); }
    const before = shown; shown += (scrollY - shown) * (1 - Math.exp(-dt / 0.13)); if (Math.abs(scrollY - shown) > H * 3) shown = scrollY;
    swell += (clamp(Math.abs(shown - before) / dt / 2600) - swell) * (1 - Math.exp(-dt / 0.35));
    if (!isStill()) time += dt;
    const state = `${shown.toFixed(1)} ${time} ${tone()}`; if (state === drawn) return; drawn = state;
    odd = !odd; if (odd && swell < 0.004 && Math.abs(scrollY - shown) < 0.5) return; /* half the pictures are plenty while nobody scrolls */
    draw();
  }
  const run = () => { cancelAnimationFrame(frame); if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', run);
  measure(); run();
  return { measure };
}

const place = (q) => { const $ = (x) => document.querySelector(x), r = $(q).getBoundingClientRect(); return { left: r.left - $('.tr').getBoundingClientRect().left, top: r.top + scrollY, width: r.width, height: r.height }; };

/* Where the flower rests, and where it lets go, at which scroll position */
function stops(W, H, room) {
  const over = place('.ov'), tools = place('.tb'), end = place('.con');
  /* one thing at a time: the flower leaves with the page and is gone before the light comes, and is drawn again when it is dark */
  const down = (wide) => [
    { y: over.top - H * 0.42, cx: W * (wide ? 0.79 : 0.86), cy: H * (wide ? 0.42 : 0.34), r: H * (wide ? 0.27 : 0.19), open: 0, ink: 0.32, tilt: 1, pin: true },
    { y: Math.max(over.top - H * 0.1, tools.top - H * 1.02), cx: W * (wide ? 0.79 : 0.86), cy: 0, r: H * (wide ? 0.27 : 0.19), open: 0, ink: 0 },
    { y: end.top - H * 0.46, cx: W * (wide ? 0.87 : 0.9), cy: H * (wide ? 0.62 : 0.5), r: H * (wide ? 0.13 : 0.1), open: 0, ink: 0 },
    { y: end.top - H * 0.04, cx: W * (wide ? 0.87 : 0.9), cy: H * (wide ? 0.62 : 0.5), r: H * (wide ? 0.2 : 0.16), open: 0, ink: wide ? 0.24 : 0.12 },
  ];
  if (room.wide()) {
    const story = place('.p2').left, me = place('.p4').left, film = place('.p3'), [stop, pause] = room.turn();
    return [
      { y: 0, cx: W * 0.133, cy: H * 0.66, r: Math.min(H * 0.2, W * 0.112), open: 0, ink: 0.5 },
      { y: W * 0.22, cx: W * 0.16, cy: H * 0.62, r: H * 0.27, open: 0, ink: 0.42 },
      { y: story - W * 0.25, cx: W * 0.5, cy: H * 0.5, r: H * 0.5, open: 1, ink: 0.2 },
      { y: me - W * 0.75, cx: W * 0.6, cy: H * 0.5, r: H * 0.42, open: 0.86, ink: 0.24 },
      { y: me - W * 0.1, cx: W * 0.5, cy: H * 0.5, r: H * 0.5, open: 1, ink: 0.13 },
      { y: stop - H * 0.12, cx: W * 0.5, cy: H * 0.5, r: H * 0.5, open: 1, ink: 0.15 },
      { y: stop + pause, cx: W * 0.5, cy: H * 0.5, r: H * 0.5, open: 1, ink: 0.24, tilt: 1 },
      { y: film.top - H * 0.62, cx: W * 0.59, cy: H * 0.5, r: H * 0.5, open: 1, ink: 0.18, tilt: 1 },
      { y: film.top + film.height * 0.5 - H * 0.5, cx: W * 0.59, cy: H * 0.5, r: H * 0.6, open: 0, ink: 0.34, tilt: 1 },
      ...down(true),
    ];
  }
  const story = place('.p2'), me = place('.p4'), film = place('.p3');
  return [
    { y: 0, cx: W * 0.84, cy: H * 0.2, r: W * 0.2, open: 0, ink: 0.4 },
    { y: story.top - H * 0.75, cx: W * 0.8, cy: H * 0.3, r: W * 0.4, open: 0, ink: 0.3 },
    { y: story.top - H * 0.15, cx: W * 0.5, cy: H * 0.5, r: W * 0.6, open: 1, ink: 0.15 },
    { y: me.top - H * 0.6, cx: W * 0.8, cy: H * 0.4, r: W * 0.55, open: 0.6, ink: 0.24 },
    { y: me.top, cx: W * 0.5, cy: H * 0.5, r: W * 0.6, open: 1, ink: 0.13 },
    { y: film.top - H * 0.9, cx: W * 0.5, cy: H * 0.5, r: W * 0.6, open: 1, ink: 0.14 },
    { y: film.top - H * 0.32, cx: W * 0.5, cy: H * 0.52, r: W * 0.62, open: 0, ink: 0.34 },
    ...down(false),
  ];
}
