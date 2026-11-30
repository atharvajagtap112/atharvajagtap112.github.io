// ASCII clownfish & anemone for the About screen.
// Ported to the browser from ASCII Lab's "01 · Clownfish & anemone" by
// Sapozhkov: https://github.com/sapozhkov/ascii-lab-public/tree/main/01-clownfish
// (shared by the author for others to use). The swimmer, the 3D body, fins and
// eyes, the anemone simulation, plankton, sand and light shafts follow the
// original Python. Left out: the code panel, corals and the prey burst. The
// glow is two CSS-blurred copies of the canvas instead of a pixel pass, and
// random layouts come from a JS RNG, so arms and motes differ in detail.

import { loopCanvas } from './fx.js';

const TAU = Math.PI * 2;
const VW = 1080, CW = 12, CH = 18, COLS = 90;          // the original's virtual frame and cells
const CAM_D = 7.0;
export const RAMP = '$QB%8&0#@oauenjzt[]{}<>rcvx+=1il!;:,';   // heaviest letters first
const ROCK_G = ' . .:.:;:=+', FILL_G = '.::;;ioo08';
const FISH = 1, FIN = 2, BACK = 4;
const STEP = 1 / 60, WARM = 240, FPS = 30;

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = x => { x = clamp(x, 0, 1); return (3 - 2 * x) * x * x; };
const mod = (a, b) => ((a % b) + b) % b;
export const rgb = (r, g, b) => [r / 255, g / 255, b / 255];
export const unit3 = (x, y, z) => { const l = Math.max(Math.hypot(x, y, z), 1e-9); return [x / l, y / l, z / l]; };
const LIGHT = unit3(-0.45, 0.75, -0.48);
const SHINE = unit3(LIGHT[0], LIGHT[1], LIGHT[2] - 1);

function interp(x, xs, ys) {
  if (x <= xs[0]) return ys[0];
  const n = xs.length;
  if (x >= xs[n - 1]) return ys[n - 1];
  let i = 1; while (xs[i] < x) i++;
  const f = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[i - 1] + (ys[i] - ys[i - 1]) * f;
}
// numpy.gradient: second-order central differences, first-order at the ends
function gradient(f, x) {
  const n = f.length, g = new Float64Array(n);
  const X = typeof x === 'number' ? i => i * x : i => x[i];
  g[0] = (f[1] - f[0]) / (X(1) - X(0));
  g[n - 1] = (f[n - 1] - f[n - 2]) / (X(n - 1) - X(n - 2));
  for (let i = 1; i < n - 1; i++) {
    const hs = X(i) - X(i - 1), hd = X(i + 1) - X(i);
    g[i] = (hs * hs * f[i + 1] + (hd * hd - hs * hs) * f[i] - hd * hd * f[i - 1]) / (hs * hd * (hd + hs));
  }
  return g;
}
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.normal = (m, s) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
  return r;
}
const hash01 = (a, b) => { const v = Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453); return v - Math.floor(v); };
// which of | - / \ lies closest to a direction on the screen, judged in cells
export function lineGlyph(dx, dy) {
  dx /= CW; dy /= CH;
  if (Math.abs(dy) > 2 * Math.abs(dx)) return '|';
  if (Math.abs(dx) > 2 * Math.abs(dy)) return '-';
  return dx * dy < 0 ? '/' : '\\';
}
export const rotY = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x + s * z, y, -s * x + c * z]; };
export const rotX = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x, c * y - s * z, s * y + c * z]; };
const rotZ = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x - s * y, s * x + c * y, z]; };

// ---- the fish ------------------------------------------------------------------
const ORANGE = rgb(255, 122, 22), DEEP = rgb(238, 66, 18), FACE = rgb(255, 168, 52);
const WHITE = rgb(250, 248, 240), DARK = rgb(84, 62, 112), RIM = rgb(205, 222, 255);
const PS = [0.0, 0.03, 0.08, 0.16, 0.30, 0.45, 0.60, 0.75, 0.88, 0.96, 1.0];
const PH = [0.0, 0.075, 0.125, 0.175, 0.222, 0.238, 0.218, 0.165, 0.10, 0.078, 0.075];
const PSLOPE = gradient(PH, PS);
const TAIL_ROOT = 0.53, SWIM_HZ = 0.95;
let LOOP = 22, W1 = 3 * TAU / 22, W2 = 4 * TAU / 22, W3 = 8 * TAU / 22, PECT_HZ = 1.3;
const SWIM = { effort: 1, turn: 0, phase: 0, hz: 0.95, t: 0, brake: 0 };
const hh = s => interp(s, PS, PH);
const hw = s => hh(s) * (0.58 - 0.22 * s);

// the body bends sideways as a wave from head to tail; a turn bends the spine into a C
function sway(s, t) {
  const beat = SWIM.phase - TAU * Math.min(SWIM.hz, 1) * (SWIM.t - t);
  const d = s - 0.25;
  return SWIM.effort * (0.014 + 0.105 * s * s) * Math.sin(beat - 3.4 * s) + SWIM.turn * d * d * Math.sign(d);
}
// 0 orange, 1 white, 2 dark border; v is the height on the flank, -1 belly .. 1 back
function stripe(s, v) {
  const bulge = Math.exp(-((v / 0.55) ** 2));
  const bands = [[0.215 + 0.035 * v * v, 0.335 + 0.02 * v * v], [0.515 - 0.055 * bulge, 0.655 - 0.02 * bulge], [0.905, 0.985]];
  let k = 0;
  for (const [a, b] of bands) { if (s > a - 0.016 && s < b + 0.016) k = 2; if (s > a && s < b) k = 1; }
  return k;
}

// ---- the swimmer: heading, speed and effort; nobody moves it along a curve ------
//          x      y      z    effort rest  near enough
const ROUND = [[-0.50, 0.42, 0.02, 0.55, 0.0, 0.30], [-1.30, 0.14, -0.38, 0.65, 0.0, 0.34], [-1.72, -0.28, -0.80, 0.60, 0.0, 0.30],
  [-1.30, -0.58, -1.08, 0.80, 0.0, 0.30], [-0.70, -0.50, -1.14, 2.10, 0.0, 0.30], [0.30, -0.42, -1.10, 1.15, 0.0, 0.34],
  [1.50, -0.10, -0.60, 0.95, 0.0, 0.34], [1.85, 0.35, 0.10, 0.60, 0.0, 0.30], [1.25, 0.66, 0.62, 0.75, 0.0, 0.34],
  [0.16, 0.05, 0.27, 0.65, 0.0, 0.16], [0.04, 0.01, 0.10, 0.55, 0.0, 0.15], [0.22, 0.00, 0.04, 0.55, 0.0, 0.15],
  [0.30, 0.04, 0.24, 0.55, 0.25, 0.15]];
const THRUST = 2.1, DRAG2 = 2.2, DRAG1 = 0.6, BAR = 2.0, BARS = 11, START_X = 1.05;
const TRACK = {};

function swimRound() {
  const NR = ROUND.length;
  let p = ROUND[0].slice(0, 3), a = Math.PI + 0.5, th = 0, v = 0, e = 0, phi = 0, k = 1, rest = 0, circling = 0;
  const log = [], homes = [];
  while (homes.length < 3 && log.length < 60 * 240) {
    const mark = rest > 0 ? ROUND[(k + 1) % NR] : ROUND[k];
    const to = [mark[0] - p[0], mark[1] - p[1], mark[2] - p[2]], dist = Math.hypot(to[0], to[1], to[2]);
    let want;
    if (rest > 0) { rest -= STEP; want = 0; if (rest <= 0) k = (k + 1) % NR; } else {
      want = mark[3] * (mark[4] > 0 ? clamp(dist / 0.35, 0.5, 1) : 1);
      const ahead = to[0] * Math.cos(a) + to[2] * Math.sin(a);           // past a resting place is as good as at it
      circling = dist < 3 * mark[5] ? circling + STEP : 0;               // round and round a mark: let it go
      if (dist < mark[5] || (mark[4] > 0 && dist < 2.5 * mark[5] && ahead < 0) || circling > 1.4) {
        circling = 0;
        if (k === 0) homes.push(log.length);
        rest = mark[4];
        if (rest <= 0) k = (k + 1) % NR;
      }
    }
    const swing = mod(Math.atan2(to[2], to[0]) - a + Math.PI, TAU) - Math.PI;
    const eager = rest > 0 ? 0.35 : 0.5 + 2.4 * e;                       // a fish that is not swimming yet cannot turn fast
    want *= 0.40 + 0.60 * Math.max(Math.cos(swing), 0) ** 2;             // it eases off to make a tight turn
    a += clamp(swing * eager, -1.9, 1.9) * STEP;
    th += (0.8 * Math.asin(clamp(to[1] / Math.max(dist, 1e-6), -0.6, 0.6)) * (rest > 0 ? 0.25 : 1) - th) * 0.7 * eager * STEP;
    e += (want - e) * (want < e ? 2.2 : 1.1 + 2.2 * Math.max(want - 1.2, 0)) * STEP;
    phi += TAU * (0.70 + 1.05 * e) * STEP;
    const push = THRUST * e * (0.30 + 0.70 * Math.sin(phi - 0.9) ** 2);  // the tail pushes twice per beat
    v += (push - DRAG2 * v * Math.abs(v) - DRAG1 * v) * STEP;
    const ct = Math.cos(th);
    p = [p[0] + v * STEP * Math.cos(a) * ct, p[1] + v * STEP * Math.sin(th), p[2] + v * STEP * Math.sin(a) * ct];
    log.push([p[0], p[1], p[2], a, th, v, e, phi]);
  }
  let lap = homes.length >= 3 ? log.slice(homes[1], homes[2] + 1) : log;
  // the loop starts on the way home: above the anemone, three quarters towards us
  let start = lap.findIndex((r, i) => i < lap.length - 1 && r[0] > START_X && lap[i + 1][0] <= START_X && Math.cos(r[3]) < 0 && r[1] > 0.2);
  if (start < 0) start = 0;
  const d3 = lap[lap.length - 1][3] - lap[0][3], d7 = lap[lap.length - 1][7] - lap[0][7];
  const turned = lap.slice(0, start + 1).map(r => { const q = r.slice(); q[3] += d3; q[7] += d7; return q; });
  lap = lap.slice(start, -1).concat(turned);
  const len = lap.length;
  LOOP = Math.abs((len - 1) * STEP / (BARS * BAR) - 1) < 0.08 ? BARS * BAR : Math.round((len - 1) * STEP * FPS) / FPS;
  W1 = 3 * TAU / LOOP; W2 = 4 * TAU / LOOP; W3 = 8 * TAU / LOOP;
  PECT_HZ = Math.round(1.3 * LOOP) / LOOP;
  const n = Math.round(LOOP / STEP);
  const cols = Array.from({ length: 8 }, () => new Float64Array(n + 1));
  for (let i = 0; i <= n; i++) {                                           // one round, stretched to exactly one loop
    const at = i * (len - 1) / n, lo = clamp(Math.floor(at), 0, len - 2), w = at - lo;
    for (let c = 0; c < 8; c++) cols[c][i] = lap[lo][c] * (1 - w) + lap[lo + 1][c] * w;
  }
  const gap = cols.map(c => c[n] - c[0]);
  gap[3] = mod(gap[3] + Math.PI, TAU) - Math.PI;                         // whole turns are fine, the rest is error
  gap[7] -= TAU * Math.round(gap[7] / TAU);                              // a whole number of tail beats
  for (let i = 0; i <= n; i++) for (let c = 0; c < 8; c++) cols[c][i] -= (i / n) * gap[c];
  const [x, y, z, a2, th2, v2, e2, phi2] = cols;
  const rate = c => gradient(c, STEP);
  const vx = rate(x), vy = rate(y), vz = rate(z), dv = rate(v2);
  // what a lazy camera sees: the value, a moment late
  const follow = (col, tau) => {
    const out = new Float64Array(n + 1); let val = col[0];
    for (let i = 0; i < 2 * n; i++) { val += (col[i % n] - val) * STEP / tau; if (i >= n) out[i - n] = val; }
    out[n] = out[0];
    return out;
  };
  const zoomRaw = v2.map(s => 1.34 - 0.52 * clamp(s / 0.75, 0, 1) - 0.22 * clamp((s - 0.58) / 0.28, 0, 1));
  Object.assign(TRACK, {
    n, x, y, z, a: a2, th: th2, v: v2, e: e2, phi: phi2,
    hz: rate(phi2).map(h => h / TAU), spin: rate(a2), slowing: dv.map(d => Math.max(-d, 0)),
    speed: vx.map((_, i) => Math.hypot(vx[i], vy[i], vz[i])),
    camx: follow(x, 0.55), camy: follow(y, 0.8), camz: follow(z, 0.9), lead: follow(a2.map(Math.cos), 0.9), zoom: follow(zoomRaw, 1.0),
  });
}
swimRound();

function swimmer(t) {
  const i = mod(t, LOOP) / STEP, lo = Math.floor(i) % TRACK.n, w = i - Math.floor(i);
  const g = k => TRACK[k][lo] * (1 - w) + TRACK[k][lo + 1] * w;
  const o = {};
  for (const k of ['x', 'y', 'z', 'a', 'th', 'v', 'e', 'phi', 'hz', 'spin', 'slowing', 'speed', 'camx', 'camy', 'camz', 'lead', 'zoom']) o[k] = g(k);
  return o;
}
function fishPose(t) {
  const st = swimmer(t);
  const wag = 0.05 * (0.4 + st.e) * Math.sin(st.phi + 0.8);               // the head answers the tail
  return [[st.x, st.y, st.z], Math.PI - st.a + wag, -st.th];
}

// ---- the anemone: chains of nodes on a mound, dragged by water, springing back ----
const ARMS = 50, NODES = 14;
const ARM_BEND = 2.2, ARM_STIFF = [0.20, 2.2, 0.012], ARM_LIFE = 0.34, ARM_R = 0.043;
const MOUND = [1.10, 0.36, 0.80], LAYOUT_WEED = [0.05, -1.02, 0.40];
const TIP = rgb(186, 228, 236), STEM = rgb(112, 94, 160);
const FISH_C = [0.08, 0, 0], FISH_R = [0.60, 0.30, 0.17];
const GLOW_FADE = 0.7, GLOW_RUN = 13.0, GLOW_INK = [0.80, 1.0, 0.97];
const MOTE_FADE = 1.6, MOTE_INK = [0.50, 0.92, 1.0], WAKE = 460, WAKE_RATE = 130.0, WAKE_LIFE = 2.6;

function makeMotes() {
  const r = rng(23), out = [];
  for (let i = 0; i < 300; i++) out.push([-3.0 + 6.1 * r(), -1.25 + 2.25 * r(), -1.7 + 2.9 * r()]);
  for (let i = 0; i < 170; i++) out.push([-1.9 + 3.8 * r(), -0.85 + 0.75 * r(), -1.55 + 0.85 * r()]);
  return out;
}
const MOTES = makeMotes();

function current(x, y, z, t) {
  const push = 0.62 * Math.sin(W1 * t - 1.3 * x) + 0.16 * Math.sin(W3 * t + 2.0 * z);
  return [push, 0.10 * Math.cos(W1 * t - 1.3 * x), 0.08 * Math.cos(W2 * t + 3.0 * x)];
}

class Anemone {
  constructor() {
    const r = rng(11), C = LAYOUT_WEED, N = ARMS * NODES;
    this.rest = new Float64Array(N * 3); this.off = new Float64Array(N * 3); this.link = new Float64Array(N);
    this.side = []; this.fore = []; this.back = new Float64Array(ARMS);
    this.beat = []; this.phase = [];
    const r2 = rng(31);
    for (let k = 0; k < ARMS; k++) {
      const lon = r() * TAU, lat = 0.06 + 1.12 * r() ** 1.15, len = 0.60 + 0.42 * r();
      const curl = [r.normal(0, 0.42), r.normal(0, 0.42)];
      this.beat.push([4 + Math.floor(r2() * 5), 4 + Math.floor(r2() * 5)]);
      this.phase.push([r2() * TAU, r2() * TAU]);
      const nrm = [Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)];
      const root = [C[0] + nrm[0] * MOUND[0], C[1] + nrm[1] * MOUND[1], C[2] + nrm[2] * MOUND[2]];
      let aim = [nrm[0] * 1.05, nrm[1] * 0.7 + 0.42, nrm[2]];
      aim[1] = Math.max(aim[1], 0.30); aim = unit3(...aim);
      const side = unit3(aim[1], -aim[0], 0);                              // aim x (0,0,1)
      const fore = [aim[1] * side[2] - aim[2] * side[1], aim[2] * side[0] - aim[0] * side[2], aim[0] * side[1] - aim[1] * side[0]];
      this.side.push(side); this.fore.push(fore);
      this.back[k] = (root[2] - C[2] + MOUND[2]) / (2 * MOUND[2]);
      for (let i = 0; i < NODES; i++) {
        const u = i / (NODES - 1), q = (k * NODES + i) * 3, sh = u * u - 0.55 * u ** 3;  // a lazy S
        for (let d = 0; d < 3; d++) this.rest[q + d] = root[d] + len * (aim[d] * u + ARM_BEND * (side[d] * curl[0] + fore[d] * curl[1]) * sh);
        this.rest[q + 1] += 0.20 * len * u * u;                           // the arms curl up towards the light
      }
      for (let i = 0; i < NODES - 1; i++) {
        const q = (k * NODES + i) * 3;
        for (let d = 0; d < 3; d++) this.off[q + d] = this.rest[q + 3 + d] - this.rest[q + d];
        this.link[k * NODES + i] = Math.hypot(this.off[q], this.off[q + 1], this.off[q + 2]);
      }
    }
    this.stiff = Array.from({ length: NODES - 1 }, (_, i) => ARM_STIFF[0] * (1 - (i + 1) / (NODES - 1)) ** ARM_STIFF[1] + ARM_STIFF[2]);
    this.drag = Array.from({ length: NODES }, (_, i) => 1.2 + 4.2 * (i / (NODES - 1)) ** 1.2);
    this.x = this.rest.slice(); this.v = new Float64Array(N * 3); this.glow = new Float64Array(N); this.n = 0;
    this.lit = new Float64Array(MOTES.length); this.moff = new Float64Array(MOTES.length * 3);
    this.wake = new Float64Array(WAKE * 3); this.born = new Float64Array(WAKE).fill(-99); this.owed = 0; this.dice = rng(7);
  }

  step() {
    const t = (this.n - WARM) * STEP;
    const [place, yaw, roll] = fishPose(t), earlier = fishPose(t - STEP)[0];
    const mv = [place[0] - earlier[0], place[1] - earlier[1], place[2] - earlier[2]];
    const speed = Math.hypot(mv[0], mv[1], mv[2]) / STEP;
    const x = this.x, v = this.v, old = x.slice(), touched = new Uint8Array(ARMS * NODES);
    for (let k = 0; k < ARMS; k++) {
      const sd = this.side[k], fo = this.fore[k], B = this.beat[k], P = this.phase[k];
      for (let i = 1; i < NODES; i++) {
        const u = i / (NODES - 1), q = (k * NODES + i) * 3;
        const f = current(x[q], x[q + 1], x[q + 2], t);
        const dx = x[q] - place[0], dy = x[q + 1] - place[1], dz = x[q + 2] - place[2];
        const near = 0.9 * Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.10) / STEP;   // the fish drags water along
        // an arm is a muscle: a slow bend runs from root to tip, each arm in its own time
        const b0 = Math.sin(B[0] * TAU / LOOP * t - 5 * u + P[0]), b1 = 0.7 * Math.sin(B[1] * TAU / LOOP * t - 5 * u + P[1]);
        const life = ARM_LIFE * u ** 0.7;
        for (let d = 0; d < 3; d++) {
          const flow = f[d] + near * mv[d] + life * (b0 * sd[d] + b1 * fo[d]);
          v[q + d] += this.drag[i] * (flow - v[q + d]) * STEP;
          x[q + d] += v[q + d] * STEP;
        }
      }
    }
    const S = [FISH_R[0] + ARM_R, FISH_R[1] + ARM_R, FISH_R[2] + ARM_R];
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < ARMS; k++) {
        for (let i = 1; i < NODES; i++) {                                 // springiness: back towards the rest pose
          const q = (k * NODES + i) * 3, p = q - 3, s = this.stiff[i - 1];
          for (let d = 0; d < 3; d++) x[q + d] += s * (x[p + d] + this.off[p + d] - x[q + d]);
        }
        for (let i = 0; i < NODES; i++) {                                 // the fish is an egg: anything inside goes to the shell
          const q = (k * NODES + i) * 3;
          let [lx, ly, lz] = rotY(x[q] - place[0], x[q + 1] - place[1], x[q + 2] - place[2], -yaw);
          [lx, ly, lz] = rotZ(lx, ly, lz, -roll);
          const ex = (lx - FISH_C[0]) / S[0], ey = (ly - FISH_C[1]) / S[1], ez = (lz - FISH_C[2]) / S[2], dd = Math.hypot(ex, ey, ez);
          if (dd < 1) {
            touched[k * NODES + i] = 1;
            const m = 1 / Math.max(dd, 1e-6);
            let [ox, oy, oz] = rotZ(ex * m * S[0] + FISH_C[0], ey * m * S[1] + FISH_C[1], ez * m * S[2] + FISH_C[2], roll);
            [ox, oy, oz] = rotY(ox, oy, oz, yaw);
            x[q] += 0.5 * (ox + place[0] - x[q]); x[q + 1] += 0.5 * (oy + place[1] - x[q + 1]); x[q + 2] += 0.5 * (oz + place[2] - x[q + 2]);
          }
        }
        const r0 = k * NODES * 3;
        for (let d = 0; d < 3; d++) x[r0 + d] = this.rest[r0 + d];
        for (let i = 1; i < NODES; i++) {                                 // the links keep their length
          const q = (k * NODES + i) * 3, p = q - 3, L = this.link[k * NODES + i - 1];
          const dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], l = Math.max(Math.hypot(dx, dy, dz), 1e-9);
          x[q] = x[p] + dx / l * L; x[q + 1] = x[p + 1] + dy / l * L; x[q + 2] = x[p + 2] + dz / l * L;
        }
      }
    }
    for (let q = 0; q < x.length; q += 3) {                               // water does not let an arm whip
      let vx = (x[q] - old[q]) / STEP * 0.985, vy = (x[q + 1] - old[q + 1]) / STEP * 0.985, vz = (x[q + 2] - old[q + 2]) / STEP * 0.985;
      const s = Math.min(1, 1.1 / Math.max(Math.hypot(vx, vy, vz), 1e-6));
      if ((q / 3) % NODES === 0) vx = vy = vz = 0;
      v[q] = vx * s; v[q + 1] = vy * s; v[q + 2] = vz * s;
    }
    // [touch] where the fish touched an arm it lights up; the light runs out to the tip and fades
    const rushK = clamp((speed - 0.55) * 3.0, 0, 1), g = this.glow, fade = Math.exp(-STEP / GLOW_FADE);
    for (let k = 0; k < ARMS; k++) {
      const prev = Array.from({ length: NODES }, (_, i) => g[k * NODES + i] * fade);
      for (let i = 0; i < NODES; i++) {
        const j = k * NODES + i, q = j * 3;
        let val = prev[i] + (i > 0 ? GLOW_RUN * STEP * (prev[i - 1] - prev[i]) : 0);
        const dx = x[q] - place[0], dy = x[q + 1] - place[1], dz = x[q + 2] - place[2];
        val = Math.max(val, touched[j], 0.8 * rushK * Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.16));
        g[j] = val;
      }
    }
    // [plankton] motes flash when the fish rushes by; its wake drags them along for a moment
    const mf = Math.exp(-STEP / MOTE_FADE), of = Math.exp(-STEP / 2.2), fl = clamp((speed - 0.42) * 2.4, 0, 1);
    for (let m = 0; m < MOTES.length; m++) {
      const q = m * 3, M = MOTES[m];
      const dx = M[0] + this.moff[q] - place[0], dy = M[1] + this.moff[q + 1] - place[1], dz = M[2] + this.moff[q + 2] - place[2];
      const gap = dx * dx + dy * dy + dz * dz;
      this.lit[m] = Math.max(this.lit[m] * mf, clamp(fl * Math.exp(-gap / 0.22) + 0.35 * Math.exp(-gap / 0.03), 0, 1));
      const drag = 0.55 * Math.exp(-gap / 0.10);
      for (let d = 0; d < 3; d++) this.moff[q + d] = this.moff[q + d] * of + drag * mv[d];
    }
    // the faster it goes, the more sparks it sheds behind its tail
    this.owed += WAKE_RATE * clamp((speed - 0.50) / 0.30, 0, 1) * STEP;
    const hd = unit3(mv[0], mv[1], mv[2]);
    while (this.owed >= 1) {
      this.owed -= 1;
      const k = Math.floor(this.dice() * WAKE), back = 0.30 + 0.55 * this.dice();
      this.wake[k * 3] = place[0] - hd[0] * back + this.dice.normal(0, 0.07);
      this.wake[k * 3 + 1] = place[1] - hd[1] * back + this.dice.normal(0, 0.20);
      this.wake[k * 3 + 2] = place[2] - hd[2] * back + this.dice.normal(0, 0.16);
      this.born[k] = t;
    }
    for (let k = 0; k < WAKE; k++) this.wake[k * 3 + 1] += 0.04 * STEP;
    this.now = t;
    this.n++;
  }

  at(t) {
    const n = Math.round(t / STEP);
    while (this.n < n + WARM) this.step();
  }
}

// ---- rocks and the anemone's foot: static point clouds ------------------------------
const FLOOR = -1.42;
const ROCKS = [[0.05, 0.42, 1.50, 0.44, 1.10, 0.5], [2.25, 0.80, 0.95, 0.80, 0.85, 1.0], [-3.3, 1.5, 0.8, 0.5, 0.7, 2.0], [1.2, 2.9, 1.4, 0.9, 0.8, 3.0],
  [-1.2, 3.3, 1.1, 0.65, 0.7, 4.0], [4.6, 1.9, 0.9, 0.6, 0.7, 5.0], [-4.9, 0.4, 0.7, 0.45, 0.6, 6.0]];
const STATIC = (() => {
  const out = [];
  const dome = (C, R, nt, np, colOf, lumOf, lumpOf) => {
    for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) {
      const th = 0.02 + (1.57 - 0.02) * i / (nt - 1), ph = TAU * j / np;
      const n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], lump = lumpOf(th, ph);
      const nn = unit3(n[0] / R[0], n[1] / R[1], n[2] / R[2]);
      const lit = clamp(nn[0] * LIGHT[0] + nn[1] * LIGHT[1] + nn[2] * LIGHT[2], 0, 1);
      out.push([C[0] + n[0] * lump * R[0], C[1] + n[1] * lump * R[1], C[2] + n[2] * lump * R[2], ...colOf(lit), lumOf(lit)]);
    }
  };
  for (const [cx, cz, rx, ry, rz, seed] of ROCKS) {
    const far = clamp(1 - (cz + 1) / 6, 0.35, 1), base = rgb(104, 116, 150);
    dome([cx, FLOOR, cz], [rx, ry, rz], 26, 64, lit => base.map(c => c * (0.20 + 0.50 * lit) * far), lit => 0.05 + 0.75 * lit ** 1.5,
      (th, ph) => 1 + 0.10 * Math.sin(5 * ph + seed) * Math.sin(3 * th + seed) + 0.06 * Math.sin(11 * ph + 2 * seed));
  }
  dome([LAYOUT_WEED[0], LAYOUT_WEED[1] - 0.06, LAYOUT_WEED[2]], MOUND, 22, 70, lit => STEM.map(c => c * (0.14 + 0.30 * lit)), lit => 0.10 + 0.25 * lit, () => 1);
  return out;
})();

// ---- water specks -----------------------------------------------------------------
const DOT = (() => { const r = rng(5); return Array.from({ length: 150 }, () => [r(), r(), r()]); })();
const SPECK = (() => { const r = rng(6); return Array.from({ length: 46 }, () => [r(), r(), r(), r()]); })();
const BEAMS = [-2.6, -1.35, -0.2, 0.95, 2.1, 3.2];

// The anemone needs WARM physics steps before its first frame. Doing them on open stalls the
// app-open animation, so a settled anemone is prepared in idle time and handed to the next scene.
let ready = null;
const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
const prepare = () => idle(() => { const a = new Anemone(); a.at(0); ready = a; }, { timeout: 1500 });
prepare();

/** The scene as an element: { el, destroy }. */
export function clownfishScene() {
  const el = document.createElement('div');
  el.className = 'reef';
  const hud = document.createElement('div');
  hud.className = 'reef-hud';
  const credit = document.createElement('a');
  credit.className = 'reef-credit';
 
  credit.target = '_blank'; credit.rel = 'noopener';
  
  const glows = [0, 1].map(i => { const c = document.createElement('canvas'); c.className = `fx-canvas reef-glow g${i}`; return c; });
  const reef = ready || new Anemone();
  if (ready) { ready = null; prepare(); }
  const pal = new Map();
  const colour = (r, g, b) => {
    const k = (clamp(r * 31, 0, 31) | 0) << 10 | (clamp(g * 31, 0, 31) | 0) << 5 | (clamp(b * 31, 0, 31) | 0);
    let s = pal.get(k);
    if (!s) { s = `rgb(${(k >> 10) * 8.23 | 0},${(k >> 5 & 31) * 8.23 | 0},${(k & 31) * 8.23 | 0})`; pal.set(k, s); }
    return [k, s];
  };
  let rows = 0, chars, ink, owner, zbuf, sim = 0, lastT = null, hudAt = -1;
  let bestD, bestJ, stamp, bestOx, bestOy;

  const fx = loopCanvas((ctx, w, h, wall) => {
    sim += lastT == null ? 0 : Math.min(wall - lastT, 0.1);               // a hidden tab does not fast-forward
    lastT = wall;
    const t = sim;
    const R = Math.max(20, Math.round(VW * h / w / CH));
    if (R !== rows) {
      rows = R; const N = rows * COLS;
      chars = new Array(N); ink = new Float32Array(N * 3); owner = new Uint8Array(N); zbuf = new Float32Array(N);
      bestD = new Float32Array(N); bestJ = new Int32Array(N); stamp = new Int32Array(N); bestOx = new Float32Array(N); bestOy = new Float32Array(N);
    }
    const N = rows * COLS;
    chars.fill(''); ink.fill(0); owner.fill(0); zbuf.fill(99);
    const set = (c, r, ch, col) => { const k = r * COLS + c; chars[k] = ch; ink[k * 3] = col[0]; ink[k * 3 + 1] = col[1]; ink[k * 3 + 2] = col[2]; };
    const midY = rows * CH * 0.47;

    // [camera] keeps the fish near the middle, a moment late, room ahead of the nose
    const st = swimmer(t);
    const camX = st.camx, camY = 0.62 * st.camy - 0.10, lead = 0.11 * st.lead;
    let scale = 600 * st.zoom;
    const PIVOT = [0.05, -0.55, 0.40], swing = 0.24 * (camX - PIVOT[0]), tilt = -0.22 * (camY - 0.15);
    // [orbit] the camera swings round the anemone on an arc and keeps facing it
    const view = (x, y, z) => { let p = rotY(x - PIVOT[0], y - PIVOT[1], z - PIVOT[2], swing); p = rotX(p[0], p[1], p[2], tilt); return [p[0] + PIVOT[0], p[1] + PIVOT[1], p[2] + PIVOT[2]]; };
    const centre = view(camX + lead, camY, st.camz);
    scale *= ((CAM_D + view(camX, camY, st.camz)[2]) / CAM_D) ** 0.85;     // pull back as the fish nears the lens
    const project = (x, y, z) => { const s = scale * CAM_D / (CAM_D + z); return [VW / 2 + s * (x - centre[0]), midY - s * (y - centre[1]), s]; };
    const pv = (x, y, z) => { const v = view(x, y, z); return [...project(v[0], v[1], v[2]), v[2]]; };

    // water: far specks slide a third as fast as the camera, near motes half as fast
    const sl0 = camX * scale / CW, sl1 = camY * scale / CH;
    for (const d of DOT) {
      const r = Math.floor(mod(d[1] * rows + 0.18 * t * (0.5 + d[2]) + sl1 * 0.3, rows)), c = Math.floor(mod(d[0] * COLS + 0.25 * Math.sin(0.4 * t + d[2] * 9) - sl0 * 0.3, COLS));
      set(c, r, '.', rgb(64, 84, 112).map(v => v * (0.5 + 0.5 * d[2])));
    }
    for (const m of SPECK) {
      const r = Math.floor(mod(m[1] * rows - 0.3 * t * (0.4 + m[2]) + sl1 * 0.55, rows)), c = Math.floor(mod(m[0] * COLS + 0.8 * Math.sin(0.5 * t + m[3] * 20) - sl0 * 0.55, COLS));
      const tw = Math.sin(t * (1 + 2 * m[2]) + m[3] * 40);
      set(c, r, tw > 0.7 ? '*' : '+', rgb(70, 118, 160).map(v => v * (0.5 + 0.5 * clamp(tw + 0.4, 0, 1))));
    }

    // sand: dots and ripples, with ripples of light running over it
    const ix0 = Math.trunc(camX / 0.13);
    for (let a = -34; a <= 34; a++) for (let b = -12; b < 42; b++) {
      const ix = a + ix0, iz = b, hsh = hash01(ix, iz);
      const x = ix * 0.13 + 0.09 * hash01(iz, ix), z = iz * 0.13 + 0.09 * hsh;
      const ripple = Math.sin(x * 4.2 + 1.6 * Math.sin(z * 2.1)) > 0.72;
      if (!(hsh > 0.52 || (ripple && hash01(ix + 7, iz) > 0.35))) continue;
      const [sx, sy] = pv(x, FLOOR + 0.03 * Math.sin(x * 1.7 + z), z);
      const c = Math.floor(sx / CW), r = Math.floor(sy / CH);
      if (c < 0 || c >= COLS || r < 0 || r >= rows) continue;
      let fade = clamp(1 - (z + 1.5) / 6.5, 0.15, 1);
      const net = Math.sin(x * 5 + 1.3 * Math.sin(z * 3 + W3 * t)) * Math.sin(z * 4 - W2 * t + x);
      fade *= 1 + 1.1 * clamp(net, 0, 1) ** 2;
      set(c, r, ripple ? '~' : '.', rgb(168, 140, 98).map(v => v * (ripple ? 0.56 : 0.36) * fade));
    }

    // ---- the fish, as points in 3D -------------------------------------------------
    const [place, yaw, pitch] = fishPose(t);
    SWIM.effort = Math.min(0.5 + 1.25 * st.e, 2); SWIM.turn = clamp(0.11 * st.spin, -0.2, 0.2);
    SWIM.phase = st.phi; SWIM.hz = st.hz; SWIM.t = t; SWIM.brake = clamp(1.6 * st.slowing, 0, 0.7);
    // a bent spine is no longer than a straight one: give each point the length it really covers
    const NA = 76, along = new Float64Array(NA), sw = new Float64Array(NA), reach = new Float64Array(NA);
    for (let i = 0; i < NA; i++) { along[i] = 1.5 * i / (NA - 1); sw[i] = sway(along[i], t); }
    const sg = gradient(sw, along[1]);
    for (let i = 1; i < NA; i++) reach[i] = reach[i - 1] + along[1] / Math.sqrt(1 + sg[i] ** 2);
    const bodyEnd = interp(0.98, along, reach) - 0.45;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const turnVec = (x, y, z) => { const x1 = cp * x - sp * y, y1 = sp * x + cp * y; return [cy * x1 + sy * z, y1, -sy * x1 + cy * z]; };
    const posed = (x, y, z) => {
      x = x > TAIL_ROOT ? bodyEnd + x - TAIL_ROOT : interp(x + 0.45, along, reach) - 0.45;    // the tail fin keeps its own length
      const p = turnVec(x, y, z);
      return [p[0] + place[0], p[1] + place[1], p[2] + place[2]];
    };
    // points: x y z  qx qy qz  r g b  lum  kind  ray
    const pts = [];
    const push = (p, q, col, lum, kind, ray) => pts.push(p[0], p[1], p[2], q[0], q[1], q[2], col[0], col[1], col[2], lum, kind, ray);

    // [body]
    const nose = turnVec(-1, 0, 0);
    const facing = ease((-nose[2] - 0.35) / 0.45);                        // [glint] a highlight when it turns its face to us
    const NS = 150, NT = 64;
    for (let i = 0; i < NS; i++) {
      const s = i / (NS - 1), H = hh(s), Wd = hw(s), sl = interp(s, PS, PSLOPE), dz = sway(s, t);
      for (let j = 0; j < NT; j++) {
        const th = TAU * j / NT, v = Math.sin(th), c = Math.cos(th);
        const nl = unit3(-sl * Wd, Wd * v, H * c), n = turnVec(nl[0], nl[1], nl[2]);
        const lit = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2], 0, 1);
        const shine = clamp(n[0] * SHINE[0] + n[1] * SHINE[1] + n[2] * SHINE[2], 0, 1) ** 14 * (0.25 + 0.75 * facing);
        const kind = stripe(s, v), ev = ease(v * 0.9);
        let base = [0, 1, 2].map(d => ORANGE[d] * (1 - 0.5 * ev) + DEEP[d] * 0.5 * ev);
        if (s < 0.2) base = base.map((b, d) => b * 0.45 + FACE[d] * 0.55);
        const col = kind === 1 ? WHITE : kind === 2 ? DARK : base;
        const mul = kind === 2 ? 1 : kind === 1 ? 0.82 + 0.18 * lit : 0.42 + 0.58 * lit;
        const tone = col.map(x => clamp(x * mul + (kind !== 2 ? 0.75 * shine : 0), 0, 1));
        const lum = clamp((kind === 2 ? 0.42 : kind === 1 ? 0.86 + 0.14 * lit : 0.66 + 0.3 * lit) + 0.3 * shine, 0, 1);
        const p = posed(s - 0.45, H * v, Wd * c + dz);
        push(p, p, tone, lum, FISH, 0);
      }
    }
    // [fins]
    const finCol = (b, margin, rim) => b > rim ? RIM : b > margin ? DARK : ORANGE.map((o, d) => o * 0.94 + FACE[d] * 0.06);
    const finLum = (b, margin, rim) => b > rim ? 0.9 : b > margin ? 0.5 : 0.72 + 0.2 * b;
    const addFin = (lp, lq, b, margin = 0.74, rim = 0.93) => push(posed(...lp), posed(...lq), finCol(b, margin, rim).map(c => c * 0.92), finLum(b, margin, rim), FIN, 1);
    const unit2 = (x, y, z) => unit3(x, y, z);
    for (const [s0, s1, tall, lean] of [[0.25, 0.57, 0.15, 0.45], [0.53, 0.88, 0.125, 0.85]]) {   // dorsal: spiny front, soft rear
      for (let i = 0; i < 56; i++) for (let j = 0; j < 16; j++) {
        const a = i / 55, b = j / 15, s = s0 + (s1 - s0) * a, rc = tall * Math.sin(Math.PI * a ** 0.8) ** 0.8;
        const out = [lean * rc, rc, 0], x = s - 0.45 + out[0] * b, y = hh(s) * 0.93 + out[1] * b;
        const z = sway(x + 0.45, t - 0.16 * b) + 0.05 * b ** 1.5 * Math.sin(TAU * 1.1 * t - 8 * a - 3 * (s0 > 0.4 ? 1 : 0));
        const u = unit2(...out);
        addFin([x, y, z], [x + u[0] * 0.03, y + u[1] * 0.03, z], b, 0.84, 0.96);
      }
    }
    for (let i = 0; i < 40; i++) for (let j = 0; j < 14; j++) {           // anal fin, under the rear half
      const a = i / 39, b = j / 13, s = 0.62 + 0.25 * a, rc = 0.135 * Math.sin(Math.PI * clamp(a * 0.9 + 0.1, 0, 1)) ** 0.6;
      const out = [0.7 * rc, -rc, 0], x = s - 0.45 + out[0] * b, y = -hh(s) * 0.93 + out[1] * b;
      const z = sway(x + 0.45, t - 0.18 * b) + 0.045 * b ** 1.5 * Math.sin(TAU * 1.1 * t - 7 * a + 1.0);
      const u = unit2(...out);
      addFin([x, y, z], [x + u[0] * 0.03, y + u[1] * 0.03, z + u[2] * 0.03], b, 0.72);
    }
    for (const side of [-1, 1]) {                                          // pelvic fins under the chest
      for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) {
        const a = i / 23, b = j / 13, s = 0.37 + 0.09 * a, rc = 0.17 * (0.55 + 0.45 * Math.sin(Math.PI * a) ** 0.7);
        const out = [0.55 * rc, -rc, side * 0.25 * rc];
        const x = s - 0.45 + out[0] * b + 0.05 * b * b * Math.sin(TAU * 0.8 * t + 1.5 + side);
        const y = -hh(s) * 0.9 + out[1] * b;
        const z = side * 0.04 + out[2] * b + sway(s, t - 0.2 * b) + 0.04 * b * b * Math.sin(TAU * 0.8 * t + side + 2 * a);
        const u = unit2(...out);
        addFin([x, y, z], [x + u[0] * 0.03, y + u[1] * 0.03, z + u[2] * 0.03], b, 0.78, 2.0);
      }
    }
    {                                                                       // [tail] a rounded fan, a blade of fixed length
      const NB = 24, far = new Float64Array(NB), sd = new Float64Array(NB), here = new Float64Array(NB), ws = new Float64Array(NB);
      for (let k = 0; k < NB; k++) { const o = k / (NB - 1); here[k] = 0.98 + 0.31 * o; ws[k] = sway(here[k], t - 0.12 * o); }
      const gr = gradient(ws, here);
      for (let k = 1; k < NB; k++) {
        const o = k / (NB - 1), turn = clamp(Math.atan(gr[k] * (1 + 0.3 * o)), -0.95, 0.95);
        far[k] = far[k - 1] + Math.cos(turn) / (NB - 1); sd[k] = sd[k - 1] + Math.sin(turn) / (NB - 1);
      }
      const root = sway(0.98, t);
      for (let i = 0; i < 56; i++) for (let k = 0; k < NB; k++) {
        const a = -1 + 2 * i / 55, b = k / (NB - 1), phi = 0.95 * a, span = 0.31 * (1 - 0.13 * a * a), r = b * span;
        const x = TAIL_ROOT + span * Math.cos(phi) * far[k], y = 0.075 * a * (1 - b) + r * Math.sin(phi);
        const z = root + span * sd[k] + 0.03 * b * b * Math.sin(TAU * SWIM_HZ * t - 4.2 + 2.5 * Math.abs(a));
        addFin([x, y, z], [x + Math.cos(phi) * 0.03, y + Math.sin(phi) * 0.03, z], b, 0.76, 0.94);
      }
    }
    for (const side of [-1, 1]) {                                          // [pectorals] beat like oars
      const tucked = Math.min(SWIM.effort - 0.55, 1);
      for (let i = 0; i < 36; i++) for (let j = 0; j < 18; j++) {
        const a = -1 + 2 * i / 35, b = j / 17;
        const beat = TAU * PECT_HZ * t + (side > 0 ? 0 : 2.2) - 2.1 * b - 0.5 * Math.abs(a);
        const stroke = Math.sin(beat) + 0.25 * Math.sin(2 * beat + 0.6);
        const open = 0.72 - 0.20 * tucked + 0.55 * SWIM.brake + (0.48 - 0.14 * tucked) * stroke;
        const axis = [0.72 * Math.cos(open), -0.69 * Math.cos(open), side * Math.sin(open)];
        const phi = 0.8 * a, r = b * 0.21 * (1 - 0.12 * a * a);
        const ray = [axis[0] * Math.cos(phi) + 0.69 * Math.sin(phi), axis[1] * Math.cos(phi) + 0.72 * Math.sin(phi), axis[2] * Math.cos(phi)];
        const cup = 0.07 * b * b * Math.cos(beat);
        const x = 0.375 - 0.45 + ray[0] * r, y = -0.07 + ray[1] * r, z = side * hw(0.375) * 0.9 + ray[2] * r - side * cup;
        addFin([x, y, z], [x + ray[0] * 0.03, y + ray[1] * 0.03, z + ray[2] * 0.03], b);
      }
    }
    for (const side of [-1, 1]) {                                          // [eyes]
      for (let i = 0; i < 9; i++) for (let j = 0; j < 28; j++) {
        const u = i / 8, k = TAU * j / 27, r = 0.041 * u, s = 0.115 + r * Math.cos(k), y = 0.05 + r * Math.sin(k);
        const z = side * (hw(s) * Math.sqrt(clamp(1 - (y / hh(s)) ** 2, 0.05, 1)) + 0.03);
        let col = u < 0.6 ? rgb(58, 34, 30) : rgb(255, 190, 96);
        if (u > 0.15 && u < 0.42 && Math.abs(k - 2.2) < 0.45) col = rgb(235, 225, 215);
        const p = posed(s - 0.45, y, z + sway(s, t)); p[2] -= 0.004;
        push(p, p, col, u < 0.6 ? 0.62 : 0.72, FISH, 0);
      }
    }
    for (const r of STATIC) push(r, r, [r[3], r[4], r[5]], r[6], BACK, 0);

    // points to letters: nearest wins
    for (let i = 0; i < pts.length; i += 12) {
      const [sx, sy, , vz] = pv(pts[i], pts[i + 1], pts[i + 2]);
      const c = Math.floor(sx / CW), r = Math.floor(sy / CH);
      if (c < 0 || c >= COLS || r < 0 || r >= rows) continue;
      const k = r * COLS + c;
      if (!(vz < zbuf[k])) continue;
      const kind = pts[i + 10], lum = pts[i + 9];
      let g;
      if (pts[i + 11]) { const [qx, qy] = pv(pts[i + 3], pts[i + 4], pts[i + 5]); g = lineGlyph(qx - sx, qy - sy); } else if (kind === BACK) g = ROCK_G[clamp(Math.floor(lum * ROCK_G.length), 0, ROCK_G.length - 1)];
      else g = RAMP[clamp(Math.floor((1 - lum) ** 1.3 * (RAMP.length - 1)), 0, RAMP.length - 1)];
      chars[k] = g === ' ' ? '' : g; ink[k * 3] = pts[i + 6]; ink[k * 3 + 1] = pts[i + 7]; ink[k * 3 + 2] = pts[i + 8];
      owner[k] = kind; zbuf[k] = vz;
    }
    // outline: where the flank meets water, a soft broken line in its own tone
    const tb = Math.floor(t * 3);
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
      const k = r * COLS + c;
      if (owner[k] !== FISH) continue;
      const is = (rr, cc, o) => rr >= 0 && rr < rows && cc >= 0 && cc < COLS && owner[rr * COLS + cc] === o;
      const up = !is(r - 1, c, FISH), down = !is(r + 1, c, FISH), left = !is(r, c - 1, FISH), right = !is(r, c + 1, FISH);
      if (is(r - 1, c, FIN) || is(r + 1, c, FIN) || is(r, c - 1, FIN) || is(r, c + 1, FIN)) continue;
      let e = up ? '-' : '';
      if (down) e = '_';
      if (left) e = '(';
      if (left && up) e = '/';
      if (left && down) e = '\\';
      if (right && up) e = '\\';
      if (right && down) e = '/';
      if (!e || hash01(r * 7.13 + tb, c * 3.7) <= 0.12) continue;
      chars[k] = e;
      for (let d = 0; d < 3; d++) ink[k * 3 + d] = ink[k * 3 + d] * 0.78 + 0.1;
    }

    // ---- the anemone: soft tubes with a bright broken rim and a pale tip ------------
    reef.at(t);
    const X = reef.x, NF = 48, arms = [];
    for (let a = 0; a < ARMS; a++) {
      const S = [], base = a * NODES;
      let zsum = 0;
      for (let f = 0; f < NF; f++) {
        const fine = f * (NODES - 1) / (NF - 1), i0 = clamp(Math.floor(fine), 0, NODES - 2), fr = fine - i0;
        const P = i => (base + clamp(i, 0, NODES - 1)) * 3;
        const h00 = 2 * fr ** 3 - 3 * fr * fr + 1, h10 = fr ** 3 - 2 * fr * fr + fr, h01 = -2 * fr ** 3 + 3 * fr * fr, h11 = fr ** 3 - fr * fr;
        const pt = [0, 1, 2].map(d => {
          const p0 = X[P(i0) + d], p1 = X[P(i0 + 1) + d];
          const m0 = (X[P(i0 + 1) + d] - X[P(i0 - 1) + d]) / 2, m1 = (X[P(i0 + 2) + d] - X[P(i0) + d]) / 2;
          return h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
        });
        const uu = f / (NF - 1), capv = Math.sqrt(clamp(1 - ((uu - 0.9) / 0.1) ** 2, 0, 1));
        const thick = uu > 0.9 ? (ARM_R + 0.006) * capv + 0.004 : ARM_R + 0.008 - 0.014 * uu + 0.012 * Math.exp(-(((uu - 0.86) / 0.08) ** 2));
        const glow = reef.glow[base + i0] * (1 - fr) + reef.glow[base + i0 + 1] * fr;
        const [sx, sy, sh, vz] = pv(pt[0], pt[1], pt[2]);
        S.push([sx, sy, thick * sh, vz, uu, glow]);
        zsum += vz;
      }
      arms.push({ a, S, z: zsum / NF, depth: clamp(1.1 - 0.7 * reef.back[a], 0.30, 1.0) });
    }
    arms.sort((p, q) => q.z - p.z);                                       // far first
    let armId = 0;
    for (const { a, S, depth } of arms) {
      armId++;
      const touchedCells = [];
      for (let j = 0; j < S.length; j++) {
        const [sx, sy, rad] = S[j];
        if (rad <= 0) continue;
        const c0 = Math.max(0, Math.floor((sx - rad) / CW)), c1 = Math.min(COLS - 1, Math.floor((sx + rad) / CW));
        const r0 = Math.max(0, Math.floor((sy - rad) / CH)), r1 = Math.min(rows - 1, Math.floor((sy + rad) / CH));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const ox = (c + 0.5) * CW - sx, oy = (r + 0.5) * CH - sy, d = Math.hypot(ox, oy) / rad, k = r * COLS + c;
          if (stamp[k] !== armId) { stamp[k] = armId; bestD[k] = 9; touchedCells.push(k); }
          if (d < bestD[k]) { bestD[k] = d; bestJ[k] = j; bestOx[k] = ox; bestOy[k] = oy; }
        }
      }
      for (const k of touchedCells) {
        const d = bestD[k], j = bestJ[k], [, , rad, z, u, gl] = S[j];
        if (!(d < 1 && z < zbuf[k])) continue;
        const ox = bestOx[k], oy = bestOy[k];
        const tip = ease((u - 0.30) / 0.62);
        const tone = [0, 1, 2].map(i => (STEM[i] * (1 - tip) + TIP[i] * tip) * depth);
        const lit = clamp(0.5 - 0.5 * (ox * 0.8 + oy * 0.6) / Math.max(rad, 1), 0, 1);   // the lamp is up and to the left
        const rim = d > 0.70, broken = Math.sin(j * 0.9 * 90 / NF + a * 2.1) > -0.86;
        const shine = gl * (0.55 + 0.45 * depth) * (0.25 + 0.75 * tip);   // the light gathers towards the tip
        const value = 0.14 + 0.24 * lit + 0.42 * tip * tip + 0.25 * shine;
        chars[k] = rim ? lineGlyph(-oy, ox) : FILL_G[clamp(Math.floor(value * 1.25 * FILL_G.length), 0, FILL_G.length - 1)];
        for (let i = 0; i < 3; i++) {
          const base = rim ? tone[i] * (0.50 + 0.38 * lit + 0.22 * tip) * (broken ? 1 : 0.45) : tone[i] * (0.16 + 0.26 * lit + 0.5 * tip * tip);
          ink[k * 3 + i] = clamp(base + GLOW_INK[i] * shine * (rim ? 0.62 : 0.34), 0, 1);
        }
        zbuf[k] = z;
      }
    }

    // [plankton] a dim speck that becomes a + and then a * as it lights up; only in open water
    const motes = [];
    for (let m = 0; m < MOTES.length; m++) {
      const M = MOTES[m], q = m * 3;
      motes.push([M[0] + reef.moff[q] + 0.03 * Math.sin(W2 * t + M[2] * 9), M[1] + reef.moff[q + 1] + 0.03 * Math.sin(W2 * t + M[1] * 9),
        M[2] + reef.moff[q + 2] + 0.03 * Math.sin(W2 * t + M[0] * 9), reef.lit[m]]);
    }
    let alive = 0;
    for (let k = 0; k < WAKE; k++) {
      const age = (reef.now - reef.born[k]) / WAKE_LIFE;
      if (age < 0 || age >= 1) continue;
      motes.push([reef.wake[k * 3], reef.wake[k * 3 + 1], reef.wake[k * 3 + 2], (1 - age) ** 1.4 * (0.75 + 0.25 * Math.sin(40 * age + alive++))]);
    }
    motes.sort((p, q) => p[3] - q[3]);
    for (const [x, y, z, lit] of motes) {
      const [sx, sy] = pv(x, y, z), c = Math.floor(sx / CW), r = Math.floor(sy / CH);
      if (c < 0 || c >= COLS || r < 0 || r >= rows || zbuf[r * COLS + c] < 99) continue;
      const hot = 0.5 * clamp(lit - 0.5, 0, 1);
      set(c, r, lit > 0.55 ? '*' : lit > 0.18 ? '+' : '.', MOTE_INK.map(v => clamp(v * (0.16 + 0.84 * lit) + hot, 0, 1)));
      if (lit > 0.6) for (const dc of [-1, 1]) {                           // the brightest throw a short ray to each side
        const cc = c + dc;
        if (cc >= 0 && cc < COLS && !chars[r * COLS + cc]) set(cc, r, '-', MOTE_INK.map(v => v * 0.5 * lit));
      }
    }

    // [shafts] slanted beams of sunlight sway in the water; whatever is inside one is brighter
    const beamX = camX + lead + 1.6 * swing, H = rows * CH;
    const feet = BEAMS.map((x0, k) => [VW / 2 + 0.85 * scale * (x0 + 0.22 * Math.sin(W1 * t + 1.7 * k) - beamX), 60 + 22 * Math.sin(W2 * t + 2.3 * k), 0.65 + 0.35 * Math.sin(W3 * t + 1.1 * k)]);
    for (let r = 0; r < rows; r++) {
      const cyy = (r + 0.5) * CH, deep = clamp(1.15 - 0.55 * cyy / H, 0.3, 1);
      for (let c = 0; c < COLS; c++) {
        const cx = (c + 0.5) * CW;
        let lit = 0;
        for (const [foot, wide, amp] of feet) { const lean = foot - 0.30 * (cyy - midY); lit += amp * Math.exp(-(((cx - lean) / wide) ** 2)); }
        lit *= deep;
        const k = r * COLS + c;
        if (!chars[k]) {
          if (lit > 0.30 && (r * 2 + c) % 5 === 0) set(c, r, '/', rgb(46, 84, 108).map(v => v * lit));
          continue;
        }
        for (let d = 0; d < 3; d++) ink[k * 3 + d] = Math.min(1, ink[k * 3 + d] * (1 + 0.42 * lit));
      }
    }

    // ---- letters to pixels, batched by colour -------------------------------------------
    const kx = w / VW, ky = h / (rows * CH);
    ctx.font = `${20 * kx}px 'JetBrains Mono', Menlo, Consolas, monospace`;
    ctx.textBaseline = 'top';
    const batches = new Map();
    let count = 0;
    for (let k = 0; k < N; k++) {
      if (!chars[k]) continue;
      count++;
      const [key, css] = colour(ink[k * 3], ink[k * 3 + 1], ink[k * 3 + 2]);
      if (key === 0) continue;
      let b = batches.get(css);
      if (!b) batches.set(css, b = []);
      b.push(k);
    }
    for (const [css, list] of batches) {
      ctx.fillStyle = css;
      for (const k of list) ctx.fillText(chars[k], (k % COLS) * CW * kx, Math.floor(k / COLS) * CH * ky - 2 * ky);
    }
    // glow: two blurred copies of the frame under the letters (CSS does the blur)
    for (const g of glows) {
      if (g.width !== fx.canvas.width || g.height !== fx.canvas.height) { g.width = fx.canvas.width; g.height = fx.canvas.height; }
      const gc = g.getContext('2d');
      gc.clearRect(0, 0, g.width, g.height);
      gc.drawImage(fx.canvas, 0, 0);
    }
    if (t - hudAt > 0.25 || t < hudAt) {
      hudAt = t;
      hud.textContent = `tail ${st.hz.toFixed(1)} Hz   speed ${st.speed.toFixed(2)}   chars ${count}`;
    }
  }, { fps: FPS });

  el.append(...glows, fx.canvas, hud, credit);
  return { el, destroy: fx.destroy };
}
