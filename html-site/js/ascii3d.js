// Shared ASCII 3D renderer for the trophy (Achievements) and the phone/server pair (Projects).
// Same look as the clownfish on About: a 90-column virtual frame of 12x18 cells, letters
// picked from a heaviest-first ramp by brightness, colours quantised and batched, and two
// CSS-blurred copies of the frame for glow. A scene's draw(g, t) fills cells and may
// return a HUD line.

import { loopCanvas } from './fx.js';
import { RAMP, clamp, unit3 } from './clownfish.js';

export const VW = 1080, CW = 12, CH = 18, COLS = 90;
const LIGHT = unit3(-0.45, 0.70, 0.58), HALF = unit3(LIGHT[0], LIGHT[1], LIGHT[2] + 1);

/** diffuse, specular and rim terms for a camera-space normal */
export function light(nx, ny, nz, shine = 42) {
  return [Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]),
    Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]) ** shine, (1 - nz) ** 3];
}
export const glyph = lum => RAMP[clamp(Math.floor((1 - clamp(lum, 0, 1)) ** 1.3 * (RAMP.length - 1)), 0, RAMP.length - 1)];

export function asciiScene(className, draw, { fps = 30 } = {}) {
  const el = document.createElement('div');
  el.className = `ascii3d ${className}`;
  const hud = document.createElement('div');
  hud.className = 'ascii3d-hud';
  const glows = [0, 1].map(i => { const c = document.createElement('canvas'); c.className = `fx-canvas reef-glow g${i}`; return c; });
  const pal = new Map();
  const colour = (r, g, b) => {
    const k = (clamp(r * 31, 0, 31) | 0) << 10 | (clamp(g * 31, 0, 31) | 0) << 5 | (clamp(b * 31, 0, 31) | 0);
    let s = pal.get(k);
    if (!s) { s = `rgb(${(k >> 10) * 8.23 | 0},${(k >> 5 & 31) * 8.23 | 0},${(k & 31) * 8.23 | 0})`; pal.set(k, s); }
    return [k, s];
  };
  const g = { rows: 0, H: 0, chars: null, ink: null, zbuf: null, count: 0 };
  g.set = (c, r, ch, col) => { const k = r * COLS + c; g.chars[k] = ch; g.ink[k * 3] = col[0]; g.ink[k * 3 + 1] = col[1]; g.ink[k * 3 + 2] = col[2]; };
  g.cell = (sx, sy) => { const c = Math.floor(sx / CW), r = Math.floor(sy / CH); return c < 0 || c >= COLS || r < 0 || r >= g.rows ? -1 : r * COLS + c; };
  let hudAt = -1;

  const fx = loopCanvas((ctx, w, h, t) => {
    const want = Math.max(8, Math.round(h * VW / w / CH));
    if (want !== g.rows) {
      g.rows = want; g.H = want * CH;
      g.chars = new Array(want * COLS); g.ink = new Float32Array(want * COLS * 3); g.zbuf = new Float32Array(want * COLS);
    }
    g.chars.fill(undefined); g.zbuf.fill(-1e9);
    const line = draw(g, t);

    const N = g.rows * COLS, kx = w / VW, ky = h / g.H;
    ctx.font = `${20 * kx}px 'JetBrains Mono', Menlo, Consolas, monospace`;
    ctx.textBaseline = 'top';
    const batches = new Map();
    g.count = 0;
    for (let k = 0; k < N; k++) {
      if (!g.chars[k]) continue;
      g.count++;
      const [key, css] = colour(g.ink[k * 3], g.ink[k * 3 + 1], g.ink[k * 3 + 2]);
      if (key === 0) continue;
      let b = batches.get(css);
      if (!b) batches.set(css, b = []);
      b.push(k);
    }
    for (const [css, list] of batches) {
      ctx.fillStyle = css;
      for (const k of list) ctx.fillText(g.chars[k], (k % COLS) * CW * kx, Math.floor(k / COLS) * CH * ky - 2 * ky);
    }
    for (const c of glows) {
      if (c.width !== fx.canvas.width || c.height !== fx.canvas.height) { c.width = fx.canvas.width; c.height = fx.canvas.height; }
      const gc = c.getContext('2d');
      gc.clearRect(0, 0, c.width, c.height);
      gc.drawImage(fx.canvas, 0, 0);
    }
    if (line && (t - hudAt > 0.25 || t < hudAt)) { hudAt = t; hud.textContent = `${line}   chars ${g.count}`; }
  }, { fps });

  el.append(...glows, fx.canvas, hud);
  return { el, destroy: fx.destroy };
}
