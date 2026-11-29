// ASCII trophy for the Achievements screen, drawn with the shared renderer in ascii3d.js
// (same look as the clownfish on About). The subject is a gold cup: a lathe profile plus two tube handles, splatted into a z-buffer
// every frame, lit from above, with a slow shine sweep, a spotlight fan and rising dust.

import { clamp, rgb, lineGlyph, rng, rotY, rotX } from './clownfish.js';
import { asciiScene, light, glyph, VW, CW, CH, COLS } from './ascii3d.js';

const TAU = Math.PI * 2;
const TILT = 0.30, CAM_D = 6.0, SPIN = 0.42;              // rad, units, rad/s
const GOLD = rgb(255, 196, 64), AMBER = rgb(150, 82, 18), CREAM = rgb(255, 244, 205);
const DARK = rgb(84, 62, 112), RIM = rgb(205, 222, 255), DUST = rgb(255, 214, 120), BEAM = rgb(120, 96, 60);
const PLAIN = 0, PLAQUE = 1, STAR = 2;

// profile (r, y) from the floor up the outside, over the lip, and down the inside
function profile() {
  const P = [[0, 0], [0.52, 0], [0.52, 0.11], [0.44, 0.13], [0.44, 0.24], [0.30, 0.27], [0.13, 0.31],
    [0.085, 0.40], [0.15, 0.445], [0.15, 0.465], [0.085, 0.51], [0.075, 0.60]];
  const bowl = u => 0.14 + 0.50 * Math.sin(u * Math.PI / 2) ** 0.8 + 0.022 * Math.exp(-(((u - 0.16) / 0.025) ** 2));
  for (let i = 0; i <= 40; i++) { const u = i / 40; P.push([bowl(u), 0.64 + 0.64 * u]); }
  P.push([0.675, 1.30], [0.67, 1.325], [0.62, 1.31]);
  for (let i = 40; i >= 6; i--) { const u = i / 40; P.push([0.60 * Math.sin(u * Math.PI / 2) ** 0.8, 0.70 + 0.58 * u]); }
  return P;
}

// object-space samples: [x, y, z, nx, ny, nz, tag]
const GEO = (() => {
  const P = profile(), out = [];
  const seg = [];
  let total = 0;
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); total += l; }
  const STEPS = 420;
  for (let k = 0; k <= STEPS; k++) {
    let d = total * k / STEPS, i = 0;
    while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
    const f = seg[i] ? d / seg[i] : 0, a = P[i], b = P[i + 1];
    const r = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    const dr = b[0] - a[0], dy = b[1] - a[1], nl = Math.hypot(dr, dy) || 1;
    const nr = dy / nl, ny = -dr / nl;                      // outward for the outside, inward on the way down
    const n = Math.max(12, Math.round(300 * r / 0.66));
    const outer = i < P.length - 41, plinth = y > 0.012 && y < 0.10 && r > 0.5;
    for (let j = 0; j < n; j++) {
      const th = TAU * j / n, c = Math.cos(th), s = Math.sin(th);
      let tag = PLAIN;
      if (plinth && c > 0.80 && y > 0.025 && y < 0.085) tag = PLAQUE;
      if (outer && y > 0.82 && y < 1.18 && c > 0) {           // a five-point star pressed into the front of the bowl
        const px = th > Math.PI ? (th - TAU) * r : th * r, py = y - 1.0, rho = Math.hypot(px, py), phi = Math.atan2(px, py);
        if (rho < 0.15 * (0.42 + 0.58 * ((Math.cos(5 * phi) + 1) / 2) ** 2)) tag = STAR;
      }
      out.push([r * s, y, r * c, nr * s, ny, nr * c, tag]);
    }
  }
  // handles: a tube along a part-ellipse on each side
  for (const side of [-1, 1]) {
    for (let a = 0; a <= 70; a++) {
      const phi = (100 - 220 * a / 70) * Math.PI / 180;
      const cx = 0.55 + 0.36 * Math.cos(phi), cy = 0.98 + 0.24 * Math.sin(phi);
      const nx0 = Math.cos(phi) * 0.24, ny0 = Math.sin(phi) * 0.36, nl = Math.hypot(nx0, ny0);
      for (let v = 0; v < 22; v++) {
        const w = TAU * v / 22, cw = Math.cos(w), sw = Math.sin(w);
        const nx = cw * nx0 / nl, ny = cw * ny0 / nl, nz = sw;
        out.push([side * (cx + 0.045 * nx), cy + 0.045 * ny, 0.045 * nz, side * nx, ny, nz, PLAIN]);
      }
    }
  }
  return out;
})();

const MOTES = (() => { const r = rng(11); return Array.from({ length: 70 }, () => [r() * 2.8 - 1.4, r() * 1.6 - 0.8, r(), 0.04 + 0.08 * r(), r() * TAU]); })();

export function trophyScene() {
  return asciiScene('trophy', (g, t) => {
    const { rows, H, chars, ink, zbuf, set } = g;
    const scale = 0.60 * H / 1.33, midY = 0.50 * H, bob = 0.025 * Math.sin(1.1 * t);
    const ang = SPIN * t;
    const sweep = -0.4 + 1.9 * ((t % 9) / 2.2);               // a bright band crosses every 9 s, then rests
    const project = (x, y, z) => { const k = CAM_D / (CAM_D - z); return [VW / 2 + x * scale * k, midY - y * scale * k]; };

    // [cup] every sample rotated, tilted toward the camera, shaded, kept if nearest in its cell
    for (const g of GEO) {
      let [nx, ny, nz] = rotY(g[3], g[4], g[5], ang);
      [nx, ny, nz] = rotX(nx, ny, nz, TILT);
      if (nz <= 0.02) continue;
      let [x, y, z] = rotY(g[0], g[1] - 0.66 + bob, g[2], ang);
      [x, y, z] = rotX(x, y, z, TILT);
      const [sx, sy] = project(x, y, z);
      const c = Math.floor(sx / CW), r = Math.floor(sy / CH);
      if (c < 0 || c >= COLS || r < 0 || r >= rows) continue;
      const k = r * COLS + c;
      if (z <= zbuf[k]) continue;
      zbuf[k] = z;
      const [diff, spec, rim] = light(nx, ny, nz);
      const q = 0.8 * sx / VW + 0.4 * sy / H, shine = 0.85 * Math.exp(-(((q - sweep) / 0.045) ** 2));
      let lum = 0.07 + 0.70 * diff + 0.85 * spec + shine * (0.4 + 0.6 * diff);
      let col = [0, 1, 2].map(d => AMBER[d] + (GOLD[d] - AMBER[d]) * diff);
      col = col.map((v, d) => v * (0.75 + 0.25 * diff) + DARK[d] * 0.30 * (1 - diff) + CREAM[d] * (spec + shine) + RIM[d] * 0.30 * rim);
      if (g[6] === PLAQUE) { col = col.map(v => v * 0.35); lum *= 0.35; }
      else if (g[6] === STAR) { col = col.map((v, d) => v * 0.55 + AMBER[d] * 0.1); lum *= 0.5; }
      set(c, r, glyph(lum), col);
    }

    // [floor] a pool of light under the plinth, only where the cup does not cover it
    const fy = -0.66 + bob * 0.2;
    for (let ring = 0; ring < 9; ring++) {
      const rad = 0.58 + ring * 0.085, n = 40 + ring * 10, fade = (1 - ring / 9) ** 1.6;
      for (let j = 0; j < n; j++) {
        const th = TAU * j / n;
        const [x, y, z] = rotX(rad * Math.sin(th), fy, rad * Math.cos(th), TILT);
        const [sx, sy] = project(x, y, z);
        const c = Math.floor(sx / CW), r = Math.floor(sy / CH);
        if (c < 0 || c >= COLS || r < 0 || r >= rows || chars[r * COLS + c]) continue;
        const b = fade * (0.55 + 0.45 * Math.cos(th));
        set(c, r, b > 0.5 ? '=' : b > 0.28 ? '-' : '.', GOLD.map(v => v * 0.55 * b));
      }
    }

    // [dust] slow motes rising through the light, behind or in front of the cup
    for (let i = 0; i < MOTES.length; i++) {
      const [mx, mz, ph, sp, tw] = MOTES[i];
      const life = (ph + t * sp) % 1, y = -0.70 + 1.75 * life;
      const [x, yy, z] = rotX(mx + 0.06 * Math.sin(0.7 * t + tw), y, mz, TILT);
      const [sx, sy] = project(x, yy, z);
      const c = Math.floor(sx / CW), r = Math.floor(sy / CH);
      if (c < 0 || c >= COLS || r < 0 || r >= rows) continue;
      const k = r * COLS + c;
      if (chars[k] && z <= zbuf[k]) continue;
      const b = Math.sin(Math.PI * life) * (0.55 + 0.45 * Math.sin(2.3 * t + tw * 3)) * (0.5 + 0.5 * Math.exp(-((mx / 0.9) ** 2)));
      if (b < 0.12) continue;
      set(c, r, b > 0.85 ? '*' : b > 0.6 ? '+' : b > 0.35 ? "'" : '.', DUST.map(v => v * b));
    }

    // [spotlight] a soft fan from above; whatever sits inside it is brighter
    const apexX = VW / 2, apexY = -0.35 * H, breathe = 0.85 + 0.15 * Math.sin(0.5 * t);
    for (let r = 0; r < rows; r++) {
      const cyy = (r + 0.5) * CH, wide = 70 + 0.42 * (cyy - apexY);
      for (let c = 0; c < COLS; c++) {
        const cx = (c + 0.5) * CW, k = r * COLS + c;
        const lit = breathe * Math.exp(-(((cx - apexX) / wide) ** 2)) * clamp(1.2 - cyy / H, 0.2, 1);
        if (!chars[k]) {
          if (lit > 0.42 && (r * 3 + c) % 7 === 0) set(c, r, lineGlyph(cx - apexX, cyy - apexY), BEAM.map(v => v * lit));
          continue;
        }
        for (let d = 0; d < 3; d++) ink[k * 3 + d] = Math.min(1, ink[k * 3 + d] * (1 + 0.35 * lit));
      }
    }

    return `spin ${(SPIN * 180 / Math.PI).toFixed(0)}°/s   angle ${((ang * 180 / Math.PI) % 360).toFixed(0).padStart(3)}°`;
  });
}
