/* The engraved flower: a circle in the middle that turns into six petals further out. It opens the site, waits for the 3D models
   and runs as threads through the about page */
export const TAU = Math.PI * 2, TOP = -Math.PI / 2;
export const mix = (a, b, x) => a + (b - a) * x;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };

/* k is the ring, 0 innermost to 1 outermost. Returns its distance from the centre in any direction */
export function petals(k, radius, { breathe, sway, turn, swell = 0 }) {
  const r = radius * (0.13 + 0.87 * k);
  const depth = 0.23 * k ** 1.25 * (1 + 0.16 * Math.sin(breathe - k * 4) + swell);
  const twist = turn + 0.62 * Math.sin(sway - k * 3.1) * (1 - k * 0.55);
  return (a) => r * (1 - depth + depth * 1.25 * (0.512 - 0.488 * Math.cos(6 * (a - twist))) ** 0.85);
}

/* one ring around the origin, always a closed, curved line */
export function ring(g, reach, steps) {
  const at = (j) => { const a = TOP + TAU * j / steps, q = reach(a); return [q * Math.cos(a), q * Math.sin(a)]; };
  let [x, y] = at(0); const [lx, ly] = at(steps - 1);
  g.beginPath(); g.moveTo((lx + x) / 2, (ly + y) / 2);
  for (let j = 1; j <= steps; j++) { const [nx, ny] = at(j); g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); x = nx; y = ny; }
  g.closePath();
}

/* the ink of a ring that is being drawn: both ends fade out to the same strength, so it never shows a gap or a seam */
export function ink(g, part) {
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
