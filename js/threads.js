/* The engraved flower of the intro, followed through the about page. Its rings let go of each other and become long threads that
   run behind the text, and gather into a flower again where there is room for one. The scroll turns and opens it; between
   scrolls it only breathes. It lies behind everything and is never needed to read the page */
const TAU = Math.PI * 2;
const mix = (a, b, x) => a + (b - a) * x;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

export function createThreads(canvas, { stops, tone, isStill }) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, D = 1, keys = [], RINGS = 13, STEPS = 60;
  let shown = scrollY, swell = 0, time = 0, last = 0, frame = 0, drawn = '';
  let top = 2, slow = 0, odd = false; /* sharpness, and what it takes to lower it */

  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const small = w <= 800, d = Math.min(devicePixelRatio || 1, small ? top : Math.min(top, 1.5));
    if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); }
    RINGS = small ? 10 : 15; STEPS = small ? 40 : 60; drawn = '';
    keys = stops(W, H).sort((a, b) => a.y - b.y);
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
      const k = n / (RINGS - 1), r = p.r * (0.13 + 0.87 * k);
      const depth = 0.23 * k ** 1.25 * (1 + 0.16 * Math.sin(time * 0.5 - k * 4) + swell * 0.5);
      const twist = turn + 0.62 * Math.sin(time * 0.28 + shown * 0.0006 - k * 3.1) * (1 - k * 0.55);
      const open = smooth(p.open * 1.6 - (1 - k) * 0.6); /* the outermost lets go first */
      const wave = 0.5 + 0.5 * Math.sin(time * 0.7 + shown * 0.002 - k * 7.5);
      g.globalAlpha = p.ink * side * (0.35 + 0.65 * wave * wave);
      const at = (j, half) => {
        const s = j / STEPS, a = Math.PI + half * Math.PI * s; /* from the left point to the right one, over or under */
        const q = r * (1 - depth + depth * 1.25 * (0.512 - 0.488 * Math.cos(6 * (a - twist))) ** 0.85);
        const x = p.cx + q * Math.cos(a), y = p.cy + q * Math.sin(a);
        if (!open) return [x, y];
        const v = half * (0.02 + 0.98 * k), u = mix(-0.56, 0.56, s) * along;
        const w = across * (0.02 + v * 0.36 * (0.62 + 0.38 * Math.sin(s * 5.2 + drift * 0.6)) + (0.05 + 0.05 * swell) * Math.sin(s * 7.4 - drift + v * 2.2) + 0.022 * Math.sin(s * 15 + drift * 1.3 - v * 3));
        const tx = W / 2 + u * co - w * si, ty = H / 2 + u * si + w * co;
        return [mix(x, tx, open), mix(y, ty, open)];
      };
      g.beginPath();
      for (const half of [1, -1]) {
        let [x, y] = at(0, half); if (half === 1 || open) g.moveTo(x, y); else g.moveTo(x, y);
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
