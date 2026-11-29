// Watercolour primitives for canvas. A wash is many faint fills of a shape
// whose edge has been jittered a little differently each time, so the middle
// builds up colour while the rim stays soft and bleeds; a darker stroke on the
// edge stands in for pigment drying at the boundary. Paint is cached by the
// caller, so none of this runs per frame.

/** Seeded RNG with a gaussian helper. */
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
  return r;
}

/** Midpoint displacement along each edge's normal; amt in px. */
export function deform(pts, depth, amt, r) {
  let out = pts;
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length];
      next.push(a);
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const k = r.g() * amt;
      next.push([(a[0] + b[0]) / 2 - dy / len * k, (a[1] + b[1]) / 2 + dx / len * k]);
    }
    out = next;
    amt *= 0.55;
  }
  return out;
}

const trace = (c, pts) => {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
};

/** A soft layered wash of `col` (css rgb string pieces [r,g,b]) over a polygon. */
export function wash(c, pts, col, r, { layers = 8, alpha = 0.16, jitter = 1.2, edge = 0.30, solid = 0.45 } = {}) {
  const base = deform(pts, 1, jitter, r);
  const [R, G, B] = col;
  c.fillStyle = `rgb(${R},${G},${B})`;
  c.globalAlpha = solid; trace(c, pts); c.fill();   // one crisp coat on the true outline keeps edges sharp
  c.save(); trace(c, pts); c.clip();                 // the wobbly layers vary the inside, never the edge
  for (let i = 0; i < layers; i++) {
    c.globalAlpha = alpha;
    trace(c, deform(base, 2, jitter * 0.8, r));
    c.fill();
  }
  c.restore();
  c.globalAlpha = 1;
  if (edge > 0) {                                   // dried edge: a little darker
    c.strokeStyle = `rgba(${R * 0.62 | 0},${G * 0.58 | 0},${B * 0.6 | 0},${edge})`;
    c.lineWidth = 0.9;
    trace(c, pts);
    c.stroke();
  }
}

/** A flat-ish fill with a soft gradient top-to-bottom, still with a wobbly edge. */
export function gradedWash(c, pts, top, bottom, r, opts = {}) {
  const ys = pts.map(p => p[1]);
  const g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${bottom})`);
  const base = deform(pts, 1, opts.jitter ?? 1, r);
  c.fillStyle = g;
  c.globalAlpha = opts.solid ?? 0.45; trace(c, pts); c.fill();
  c.save(); trace(c, pts); c.clip();
  for (let i = 0; i < (opts.layers ?? 6); i++) {
    c.globalAlpha = opts.alpha ?? 0.2;
    trace(c, deform(base, 2, (opts.jitter ?? 1) * 0.8, r));
    c.fill();
  }
  c.restore();
  c.globalAlpha = 1;
}

/** Loose pen line through points, slightly wobbly, now and then lifted. */
export function ink(c, pts, col, r, { width = 0.7, alpha = 0.55, closed = false, gaps = 0.08, wobble = 0.35 } = {}) {
  const P = closed ? [...pts, pts[0]] : pts;
  c.strokeStyle = col;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.globalAlpha = alpha;
  c.beginPath();
  let pen = false;
  for (let i = 0; i < P.length; i++) {
    const x = P[i][0] + r.g() * wobble, y = P[i][1] + r.g() * wobble;
    if (!pen || (i > 0 && r() < gaps)) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y);
  }
  c.stroke();
  c.globalAlpha = 1;
}

/** Pigment granulation: tiny darker specks within a rect. */
export function granulate(c, l, t, w, h, col, r, density = 0.06, alpha = 0.18) {
  const n = Math.floor(w * h * density);
  c.save();
  c.globalCompositeOperation = 'source-atop';         // only where there is paint
  c.fillStyle = col;
  c.globalAlpha = alpha;
  for (let i = 0; i < n; i++) c.fillRect(l + r() * w, t + r() * h, 0.6 + r() * 0.8, 0.6 + r() * 0.8);
  c.restore();
}

/** Blooms: soft blotches of warm and cool pigment pooling on what is already painted. */
export function blooms(c, l, t, w, h, r, n = 8, cols = [[214, 150, 90], [120, 140, 170], [200, 110, 80]]) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < n; i++) {
    const x = l + r() * w, y = t + r() * h, rad = Math.min(w, h) * (0.15 + r() * 0.3), [R, G, B] = cols[i % cols.length];
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const a = 0.10 + r() * 0.10;
    g.addColorStop(0, `rgba(${R},${G},${B},${a})`); g.addColorStop(0.75, `rgba(${R},${G},${B},${a * 0.6})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  c.restore();
}

/** Paper showing through: erode painted pixels in a fine random pattern. */
export function paper(c, l, t, w, h, r, strength = 0.12) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  const n = Math.floor(w * h * 0.05);
  for (let i = 0; i < n; i++) {
    c.globalAlpha = strength * r();
    c.fillRect(l + r() * w, t + r() * h, 1 + r() * 1.5, 1 + r());
  }
  c.restore();
}

// ---- shape helpers: closed polygons in pixels ------------------------------------
export const rectPts = (l, t, rr, b) => [[l, t], [rr, t], [rr, b], [l, b]];

/** Arch opening: straight jambs from `bottom` up to `spring`, then a round or pointed head. */
export function archPts(l, rr, spring, bottom, pointed = 0, n = 14) {
  const cx = (l + rr) / 2, rad = (rr - l) / 2, pts = [[l, bottom], [l, spring]];
  for (let i = 1; i < n; i++) {
    const a = Math.PI - Math.PI * i / n;
    const y = spring - Math.sin(a) * rad * (1 + pointed * (1 - Math.abs(Math.cos(a))) * 0.6);
    pts.push([cx + Math.cos(a) * rad, y - pointed * rad * 0.35 * Math.sin(a) ** 6]);
  }
  pts.push([rr, spring], [rr, bottom]);
  return pts;
}

/** Onion / ogee dome on a base line: width w, height h, with a tip. */
export function domePts(cx, base, w, h, ogee = 0.25, n = 16) {
  const half = v => w / 2 * Math.pow(1 - v, 0.55) * (1 + ogee * Math.sin(Math.PI * Math.min(1, v * 1.6)));
  const left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const v = i / n;
    left.push([cx - half(v), base - h * v]);
    right.unshift([cx + half(v), base - h * v]);
  }
  return [...left, ...right.slice(1)];
}
