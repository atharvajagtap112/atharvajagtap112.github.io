// ASCII phone and server for the Projects picker, drawn with the shared renderer in
// ascii3d.js. Each turns gently on its own axis; the phone's screen scrolls a little app,
// the server's drive bays blink. Hovering or focusing a card lights up its object in the
// card's accent and swings it to face the camera.

import { clamp, rgb, rotY, rotX } from './clownfish.js';
import { asciiScene, light, glyph, VW, COLS } from './ascii3d.js';

const TAU = Math.PI * 2, STEP = 0.022;
const TILT = 0.24, CAM_D = 6.5;
const BLUE = rgb(19, 185, 253), GREEN = rgb(52, 211, 153);
const STEEL = rgb(150, 160, 184), SHADE = rgb(36, 40, 58), CREAM = rgb(236, 242, 255), DARK = rgb(84, 62, 112);
const BODY = 0, SCREEN = 1, SLOT = 2, LED = 3, NOTCH = 4;

// outline of a rounded rectangle: [x, y, nx, ny]
function rimOf(w, h, rad) {
  const out = [], hw = w / 2 - rad, hh = h / 2 - rad;
  const corners = [[hw, hh, 0], [-hw, hh, Math.PI / 2], [-hw, -hh, Math.PI], [hw, -hh, 1.5 * Math.PI]];
  for (const [cx, cy, a0] of corners) for (let a = 0; a <= Math.PI / 2; a += STEP / rad) {
    const c = Math.cos(a0 + a), s = Math.sin(a0 + a); out.push([cx + rad * c, cy + rad * s, c, s]);
  }
  for (let x = -hw; x <= hw; x += STEP) out.push([x, h / 2, 0, 1], [x, -h / 2, 0, -1]);
  for (let y = -hh; y <= hh; y += STEP) out.push([w / 2, y, 1, 0], [-w / 2, y, -1, 0]);
  return out;
}
const inRound = (x, y, w, h, rad) => {
  const dx = Math.max(Math.abs(x) - (w / 2 - rad), 0), dy = Math.max(Math.abs(y) - (h / 2 - rad), 0);
  return dx * dx + dy * dy <= rad * rad;
};

// samples: [x, y, z, nx, ny, nz, tag, u, v]  (u, v locate a point on a front face)
const PHONE = (() => {
  const W = 0.62, H = 1.25, D = 0.09, R = 0.11, out = [];
  for (let x = -W / 2; x <= W / 2; x += STEP) for (let y = -H / 2; y <= H / 2; y += STEP) {
    if (!inRound(x, y, W, H, R)) continue;
    const u = (x + W / 2 - 0.035) / (W - 0.07), v = (H / 2 - 0.05 - y) / (H - 0.10);
    let tag = u > 0 && u < 1 && v > 0 && v < 1 && inRound(x, y, W - 0.07, H - 0.10, 0.08) ? SCREEN : BODY;
    if (Math.abs(x) < 0.07 && Math.abs(y - (H / 2 - 0.075)) < 0.018) tag = NOTCH;
    out.push([x, y, D / 2, 0, 0, 1, tag, u, v]);
    out.push([x, y, -D / 2, 0, 0, -1, Math.hypot(x + 0.16, y - 0.46) < 0.07 ? SLOT : BODY, 0, 0]);   // back, with a camera
  }
  for (const [x, y, nx, ny] of rimOf(W, H, R)) for (let z = -D / 2; z <= D / 2; z += STEP / 2) out.push([x, y, z, nx, ny, 0, BODY, 0, 0]);
  return out;
})();

const SERVER = (() => {
  const W = 0.74, H = 1.34, D = 0.82, out = [], BAYS = 6;
  const face = (nx, ny, nz, a, b, place, tagger) => {
    for (let i = -a / 2; i <= a / 2; i += STEP) for (let j = -b / 2; j <= b / 2; j += STEP) {
      const [x, y, z] = place(i, j);
      out.push([x, y, z, nx, ny, nz, ...tagger(i, j)]);
    }
  };
  face(0, 0, 1, W, H, (i, j) => [i, j, D / 2], (i, j) => {
    const u = (i + W / 2) / W, v = (H / 2 - j) / H;
    if (u < 0.07 || u > 0.93 || v < 0.06 || v > 0.94) return [BODY, u, v];
    const bay = (v - 0.06) / 0.88 * BAYS, f = bay % 1;
    if (f < 0.09) return [SLOT, u, v];
    if (u > 0.78 && u < 0.86 && Math.abs(f - 0.5) < 0.12) return [LED, bay | 0, v];
    if (u > 0.14 && u < 0.66 && (Math.abs(f - 0.36) < 0.05 || Math.abs(f - 0.64) < 0.05)) return [SLOT, u, v];
    return [BODY, u, v];
  });
  face(0, 0, -1, W, H, (i, j) => [i, j, -D / 2], () => [BODY, 0, 0]);
  for (const s of [-1, 1]) face(s, 0, 0, D, H, (i, j) => [s * W / 2, j, i], (i, j) => [Math.abs(((j + H / 2) / 0.09) % 1 - 0.5) < 0.12 && Math.abs(i) < D / 2 - 0.08 ? SLOT : BODY, 0, 0]);
  face(0, 1, 0, W, D, (i, j) => [i, H / 2, j], () => [BODY, 0, 0]);
  return out;
})();

const hash = (a, b) => { const v = Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453); return v - Math.floor(v); };

export function devicesScene() {
  const OBJ = [
    { geo: PHONE, x: -0.78, acc: BLUE, phase: 0, lit: 0.3, scrollY: 0 },
    { geo: SERVER, x: 0.80, acc: GREEN, phase: 2.1, lit: 0.3 },
  ];
  let focus = -1, last = null;

  const scene = asciiScene('devices', (g, t) => {
    const { H, chars, zbuf, set } = g;
    const dt = last == null ? 0 : clamp(t - last, 0, 0.1); last = t;
    const scale = 0.66 * H / 1.4, midY = 0.47 * H;
    const project = (x, y, z) => { const k = CAM_D / (CAM_D - z); return [VW / 2 + x * scale * k, midY - y * scale * k]; };

    OBJ.forEach((o, i) => {
      o.lit += ((focus === i ? 1 : focus === -1 ? 0.3 : 0.12) - o.lit) * (1 - Math.exp(-dt * 6));
      const a = o.lit, yaw = (0.75 * Math.sin(0.32 * t + o.phase) - 0.25 * Math.sign(o.x)) * (1 - 0.8 * clamp((a - 0.3) / 0.7, 0, 1));
      const bob = 0.02 * Math.sin(1.0 * t + o.phase), acc = o.acc;
      for (const s of o.geo) {
        let [nx, ny, nz] = rotY(s[3], s[4], s[5], yaw);
        [nx, ny, nz] = rotX(nx, ny, nz, TILT);
        if (nz <= 0.02) continue;
        let [x, y, z] = rotY(s[0], s[1] + bob, s[2], yaw);
        [x, y, z] = rotX(x + o.x, y, z, TILT);
        const [sx, sy] = project(x, y, z), k = g.cell(sx, sy);
        if (k < 0 || z <= zbuf[k]) continue;
        zbuf[k] = z;
        const [diff, spec, rim] = light(nx, ny, nz, 30);
        let lum = (0.06 + 0.62 * diff + 0.7 * spec) * (0.7 + 0.4 * a);
        let col = [0, 1, 2].map(d => (SHADE[d] + (STEEL[d] - SHADE[d]) * diff) * (0.7 + 0.35 * a) + DARK[d] * 0.25 * (1 - diff) + CREAM[d] * spec + acc[d] * 0.45 * a * rim);
        const tag = s[6];
        if (tag === SCREEN) {
          // a tiny app: fixed app bar, cards scrolling up underneath
          const u = s[7], v = s[8], vv = (v - 0.12 + 0.05 * t) % 0.27;
          let e = 0.10;
          if (v < 0.10) e = 0.85;
          else if (vv > 0.03 && vv < 0.22 && u > 0.08 && u < 0.92) e = (vv < 0.07 && u < 0.5) ? 0.9 : 0.42;
          e *= 0.45 + 0.75 * a;
          lum = e + 0.5 * spec;
          col = acc.map((c, d) => c * e + CREAM[d] * 0.6 * spec);
        } else if (tag === LED) {
          const on = hash(s[7], Math.floor(t * (1.3 + s[7] * 0.4))) > 0.35;
          const e = (on ? 1 : 0.15) * (0.4 + 0.8 * a);
          lum = e; col = acc.map(c => c * e);
        } else if (tag === SLOT || tag === NOTCH) { lum *= 0.25; col = col.map(c => c * 0.3); }
        set(k % COLS, (k / COLS) | 0, glyph(lum), col);
      }
      // a pool of light on the floor, tinted by the accent as the object lights up
      for (let ring = 0; ring < 7; ring++) {
        const rad = 0.42 + ring * 0.07, n = 30 + ring * 8, fade = (1 - ring / 7) ** 1.6;
        for (let j = 0; j < n; j++) {
          const th = TAU * j / n;
          const [x, y, z] = rotX(o.x + rad * Math.sin(th), -0.72, rad * 0.8 * Math.cos(th), TILT);
          const [sx, sy] = project(x, y, z), k = g.cell(sx, sy);
          if (k < 0 || chars[k]) continue;
          const b = fade * (0.5 + 0.5 * Math.cos(th)) * (0.35 + 0.65 * a);
          set(k % COLS, (k / COLS) | 0, b > 0.5 ? '=' : b > 0.25 ? '-' : '.', STEEL.map((c, d) => (c * (1 - a) + acc[d] * a) * 0.6 * b));
        }
      }
    });
    return `phone ${(OBJ[0].lit * 100).toFixed(0).padStart(3)}%   server ${(OBJ[1].lit * 100).toFixed(0).padStart(3)}%`;
  });
  return { ...scene, focus(i) { focus = i; } };
}
