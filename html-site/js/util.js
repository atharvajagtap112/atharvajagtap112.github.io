// Small helpers shared by the scene and the UI.

/** Parse '#RRGGBB', '#AARRGGBB'-free CSS hex or 'rgba(...)' into [r,g,b,a]. */
export function parseColor(c) {
  if (Array.isArray(c)) return c;
  if (c[0] === '#') {
    const h = c.slice(1);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  const p = m[1].split(',').map(Number);
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
}

/** Flutter's Color.withOpacity: replaces alpha. */
export function rgba(c, opacity) {
  const [r, g, b] = parseColor(c);
  const a = Math.max(0, Math.min(1, opacity));
  return `rgba(${r | 0},${g | 0},${b | 0},${+a.toFixed(4)})`;
}

/** Flutter's Color.lerp: channel-wise including alpha. Returns [r,g,b,a]. */
export function lerpColor(a, b, t) {
  const A = parseColor(a), B = parseColor(b);
  return [0, 1, 2, 3].map(i => A[i] + (B[i] - A[i]) * t);
}

/** Color as CSS keeping its own alpha (optionally multiplied). */
export function css(c, mul = 1) {
  const [r, g, b, a] = parseColor(c);
  return `rgba(${r | 0},${g | 0},${b | 0},${+(a * mul).toFixed(4)})`;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Deterministic PRNG (mulberry32) with a Dart-Random-like surface. */
export class Rnd {
  constructor(seed) {
    let s = (seed | 0) ^ 0x9e3779b9;
    s = Math.imul(s ^ (s >>> 16), 0x85ebca6b);
    s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35);
    this.s = (s ^ (s >>> 16)) >>> 0;
  }
  nextDouble() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(n) { return Math.floor(this.nextDouble() * n); }
  nextBool() { return this.nextDouble() < 0.5; }
}

/**
 * Canvas gradient matching a Flutter LinearGradient (alignment-based begin
 * and end) over rect (x, y, w, h).
 */
export function canvasLinear(ctx, x, y, w, h, begin, end, colors, stops) {
  const cx = x + w / 2, cy = y + h / 2;
  const g = ctx.createLinearGradient(
    cx + begin[0] * w / 2, cy + begin[1] * h / 2,
    cx + end[0] * w / 2, cy + end[1] * h / 2);
  colors.forEach((c, i) => g.addColorStop(stops ? stops[i] : i / (colors.length - 1), css(c)));
  return g;
}

/**
 * CSS linear-gradient() string that reproduces a Flutter LinearGradient on a
 * w x h box exactly: the begin/end points are projected onto the CSS
 * gradient line so the stop positions line up.
 */
export function cssLinear(begin, end, colors, stops, w = 1, h = 1) {
  const bx = begin[0] * w / 2, by = begin[1] * h / 2;
  const ex = end[0] * w / 2, ey = end[1] * h / 2;
  const dx = ex - bx, dy = ey - by;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  // CSS angle: 0deg points up, clockwise.
  const ang = Math.atan2(ux, -uy);
  const L = Math.abs(w * Math.sin(ang)) + Math.abs(h * Math.cos(ang));
  const f = (px, py) => ((px * ux + py * uy) / L + 0.5) * 100;
  const f0 = f(bx, by), f1 = f(ex, ey);
  const parts = colors.map((c, i) => {
    const s = stops ? stops[i] : i / (colors.length - 1);
    return `${css(c)} ${(f0 + s * (f1 - f0)).toFixed(2)}%`;
  });
  return `linear-gradient(${(ang * 180 / Math.PI).toFixed(2)}deg, ${parts.join(', ')})`;
}

export const paletteCss = (p, w, h) => cssLinear(p.begin, p.end, p.colors, p.stops, w, h);

/** Escape text for innerHTML. */
export const esc = s => String(s).replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export const isPhone = () => window.innerWidth < 800;

export function openLink(url) {
  window.open(url, '_blank', 'noopener');
}

/** Cubic bezier easing curve as a CSS string (Flutter Cubic). */
export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
