import { clamp, ink, petals, ring, smooth, smoother } from './flower.js';

/* The flower over a 3D model that is on its way: one ring after the other is drawn as the file comes in. When the model is ready and
   somebody is there to see it, the last rings close, the flower opens and the model steps in where it was */
export function createWaiting(host, { isStill }) {
  const canvas = host.querySelector('.wait canvas'), number = host.querySelector('.wait b'), g = canvas.getContext('2d');
  const RINGS = 16, OPEN = 1.3;
  let goal = 0, shown = 0, ready = false, visible = false, leaving = 0, time = 0, last = 0, frame = 0, size = 0, D = 1, finish;
  const opened = new Promise((ok) => { finish = ok; });

  const measure = () => {
    size = canvas.clientWidth; D = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = Math.round(size * D);
  };
  function draw(now) {
    const dt = clamp((now - last) / 1000, 0.004, 0.05); last = now;
    if (!isStill()) time += dt;
    /* never backwards, never in jumps */
    shown += clamp((goal - shown) * (1 - Math.exp(-dt / 0.28)), 0, dt * 1.5);
    if (ready && shown > 0.985 && !leaving) { shown = 1; leaving = now; host.classList.add('open'); finish(); }
    const out = leaving ? clamp((now - leaving) / 1000 / OPEN) : 0, z = smoother(out), base = size * 0.19;
    number.textContent = Math.round(shown * 100);

    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, size, size); g.translate(size / 2, size / 2);
    g.lineWidth = 1.15; g.lineJoin = 'round';
    for (let i = 0; i < RINGS; i++) {
      const k = i / (RINGS - 1), part = smooth(shown * (RINGS + 1.5) - i * 1.02 - 0.2);
      const reach = petals(k, base + size * 0.36 * z * (0.6 + 0.4 * k), { breathe: time * 0.9, sway: time * 0.5, turn: time * 0.12 + shown * 0.5 + z * 0.7 });
      const wave = 0.5 + 0.5 * Math.sin(time * 1.6 - k * 7.5), fade = (1 - z) ** 1.6;
      ring(g, reach, 160);
      if (part < 1) { g.globalAlpha = 0.13 * fade; g.strokeStyle = '#fff'; g.stroke(); }
      if (part > 0) { g.globalAlpha = (0.4 + 0.6 * wave * wave) * fade; g.strokeStyle = ink(g, part); g.stroke(); }
    }
    if (out < 1) frame = visible || leaving ? requestAnimationFrame(draw) : 0; else host.querySelector('.wait').remove();
  }
  new ResizeObserver(measure).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !frame && canvas.isConnected) { last = performance.now(); frame = requestAnimationFrame(draw); }
  }, { threshold: 0.35 }).observe(host);
  measure();
  return {
    opened,
    progress(x) { goal = Math.max(goal, x); },
    done() { goal = 1; ready = true; },
    fail() { cancelAnimationFrame(frame); host.querySelector('.wait')?.remove(); finish(); },
  };
}
