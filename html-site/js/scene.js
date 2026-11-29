// Full-screen ambient scenery painted behind the UI: a living sky over a
// theme-tinted Bombay horizon. Port of the Flutter AmbientBackground
// CustomPainter plus the Flame SkyLifeLayer (boid flocks, fireworks), drawn
// into one <canvas> on a single ~30fps loop.
//
// Always on: drifting theme gradient, two parallax cloud banks, the Bombay
// horizon in three value layers (Sea Link, World One, Antilia, Imperial
// twins, Rajabai, Taj, Gateway), mill chimney, local train, mist and motes.
// Night palettes: sodium sky glow, windows lighting up, real lunar phase,
// stars, aurora, shooting stars, meteor showers, satellite, "AJ"
// constellation, Queen's Necklace.
// Day palettes: sun by local clock, golden hour, airplanes, balloon,
// pigeons, dawn flamingos.
// Weather (ipwho.is + open-meteo, silently skipped on failure).

import { Rnd, lerpColor, rgba, css, clamp, canvasLinear } from './util.js';
import { rng, paper, blooms, granulate, wash } from './watercolor.js';
import { paintTaj, tajLights, paintGateway, gatewayArch, gatewayLights, paintWater, paintPromenade, paintGarden, paintBoulders,
  glowWindows, prepWindows, rajabaiPlan, paintRajabai, paintAntilia, paintTwin, paintWorldOne, paintSeaLinkWC,
  paintCST, paintBSE, paintDecoRow, paintConstruction, paintMill, paintHazeTowers, prepWindows as prepW, paintSea } from './landmarks.js';

const PI = Math.PI;
const TAU = PI * 2;

// ------------------------------------------------------------ sky events
export const SkyEvents = {
  now: 0,
  tapStars: [],
  addTapStar(x, y) {
    this.tapStars.push({ x, y, startT: this.now, seed: Math.floor(this.now * 997) });
    if (this.tapStars.length > 6) this.tapStars.shift();
  },
  fireworksUntil: -1e9,
};

// ------------------------------------------------------------ path helper
/** Path2D that also tracks its bounding box (Path2D has no getBounds). */
class P {
  constructor() { this.p = new Path2D(); this.l = Infinity; this.t = Infinity; this.r = -Infinity; this.b = -Infinity; }
  _pt(x, y) { if (x < this.l) this.l = x; if (x > this.r) this.r = x; if (y < this.t) this.t = y; if (y > this.b) this.b = y; }
  rect(l, t, r, b) { this.p.rect(l, t, r - l, b - t); this._pt(l, t); this._pt(r, b); return this; }
  rrect(l, t, r, b, rad) { this.p.roundRect(l, t, r - l, b - t, rad); this._pt(l, t); this._pt(r, b); return this; }
  poly(pts) {
    this.p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) this.p.lineTo(pts[i][0], pts[i][1]);
    this.p.closePath();
    pts.forEach(q => this._pt(q[0], q[1]));
    return this;
  }
  oval(cx, cy, r) { this.p.moveTo(cx + r, cy); this.p.ellipse(cx, cy, r, r, 0, 0, TAU); this._pt(cx - r, cy - r); this._pt(cx + r, cy + r); return this; }
  dome(cx, baseY, r) {
    this.p.moveTo(cx - r, baseY);
    this.p.arc(cx, baseY, r, PI, TAU, false);
    this.p.closePath();
    this._pt(cx - r, baseY - r); this._pt(cx + r, baseY);
    return this;
  }
  add(o) { this.p.addPath(o.p); this._pt(o.l, o.t); this._pt(o.r, o.b); return this; }
  get w() { return this.r - this.l; }
}

// ---------------------------------------------- seeded element specs
const STARS = (() => {
  const rnd = new Rnd(7);
  return Array.from({ length: 60 }, (_, i) => ({
    x: rnd.nextDouble(), y: rnd.nextDouble() * 0.75, r: 0.6 + rnd.nextDouble() * 0.9,
    phase: rnd.nextDouble() * TAU, speed: 0.4 + rnd.nextDouble() * 0.9, sparkle: i < 6,
  }));
})();

const MOTES = (() => {
  const rnd = new Rnd(23);
  return Array.from({ length: 13 }, () => ({
    xFrac: rnd.nextDouble(), wobble: 8 + rnd.nextDouble() * 18,
    wobbleFreq: 0.10 + rnd.nextDouble() * 0.25, rise: 0.008 + rnd.nextDouble() * 0.010,
    r: 1.2 + rnd.nextDouble() * 1.4, phase: rnd.nextDouble(),
  }));
})();

const CLOUDS = (() => {
  const rnd = new Rnd(31);
  // A cloud: overlapping ovals over a rounded base, filled once.
  const makeCloud = () => {
    const p = new P();
    let x = 0;
    const bumps = 5 + rnd.nextInt(3);
    for (let i = 0; i < bumps; i++) {
      const r = 26 + rnd.nextDouble() * 30;
      p.oval(x, -r * 0.45, r);
      x += r * 1.15;
    }
    p.rrect(-24, -16, x + 24, 22, 22);
    return p;
  };
  const specs = [];
  for (let i = 0; i < 3; i++) {
    const p = makeCloud();
    specs.push({ path: p.p, width: p.w, yFrac: 0.10 + rnd.nextDouble() * 0.35,
      speed: -(2.5 + rnd.nextDouble() * 1.5), scale: 0.6 + rnd.nextDouble() * 0.2,
      opacity: 0.10 + rnd.nextDouble() * 0.04, offsetFrac: i / 3 + rnd.nextDouble() * 0.2, far: true });
  }
  for (let i = 0; i < 2; i++) {
    const p = makeCloud();
    specs.push({ path: p.p, width: p.w, yFrac: 0.30 + rnd.nextDouble() * 0.45,
      speed: 5.0 + rnd.nextDouble() * 2.0, scale: 1.15 + rnd.nextDouble() * 0.35,
      opacity: 0.15 + rnd.nextDouble() * 0.05, offsetFrac: i / 2 + rnd.nextDouble() * 0.3, far: false });
  }
  return specs;
})();

const bspec = o => Object.assign({ cap: false, tank: false, antenna: false, setback: false, crown: false, kind: 0 }, o);

/** Boxy towers filling the stretches between the landmarks. */
const SKYLINE = (() => {
  const rnd = new Rnd(67);
  const segments = [[0.270, 0.298], [0.378, 0.628]];   // CST, BSE and the deco row own the rest
  const specs = [];
  const make = (x, w, h) => {
    const s = bspec({
      xFrac: x, wFrac: w, hFrac: h,
      cols: clamp(Math.floor(w / 0.009), 2, 4), rows: clamp(Math.floor(h / 0.014), 2, 9),
      seed: rnd.nextInt(1 << 30),
    });
    s.cap = rnd.nextDouble() < 0.30;
    s.tank = rnd.nextDouble() < 0.40;
    s.antenna = rnd.nextDouble() < 0.18;
    s.setback = rnd.nextDouble() < 0.35 && h > 0.08;
    s.crown = rnd.nextDouble() < 0.16 && h > 0.09;
    const k = rnd.nextDouble();
    s.kind = k < 0.22 && h > 0.08 ? 1 : (k < 0.50 ? 2 : 0);
    return s;
  };
  for (const [a, z] of segments) {
    let x = a;
    for (;;) {
      const w = Math.min(0.015 + rnd.nextDouble() * 0.022, z - x);
      if (w < 0.012) break;
      let h = 0.045 + rnd.nextDouble() * 0.085;
      // ponytail: literals, K_PHONE_* is declared below. Behind the phone only the bottom ~8% shows,
      // so keep those roofs low enough to be seen instead of tall towers lost under the glass.
      if (x + w > 0.37 && x < 0.63) h = 0.03 + (h - 0.045) * 0.35;
      specs.push(make(x, w, h));
      if (rnd.nextDouble() < 0.33) specs.push(make(x - 0.006, w + 0.012, 0.030 + rnd.nextDouble() * 0.014));
      x += w + 0.004 + rnd.nextDouble() * 0.012;
    }
  }
  return specs;
})();

/** Fainter far bank, kept clear of the landmark silhouettes. */
const FAR_SKYLINE = (() => {
  const landmarks = [[0.298, 0.332], [0.624, 0.688], [0.682, 0.722], [0.712, 0.807], [0.800, 1.0]];   // the harbour group owns the right edge
  const rnd = new Rnd(101);
  const specs = [];
  let x = 0.27;
  while (x < 0.99) {
    const w = 0.018 + rnd.nextDouble() * 0.030;
    const clear = landmarks.every(z => x + w <= z[0] || x >= z[1]);
    const h = 0.030 + rnd.nextDouble() * 0.055;
    if (clear) specs.push(bspec({ xFrac: x, wFrac: w, hFrac: h, cols: 0, rows: 0, seed: 0 }));
    x += w + rnd.nextDouble() * 0.020;
  }
  return specs;
})();

const K_PHONE_LEFT = 0.36, K_PHONE_RIGHT = 0.64;

/** Low, dense carpet of chawls, nearest and darkest. */
const NEAR_SKYLINE = (() => {
  const rnd = new Rnd(211);
  const specs = [];
  let x = 0.286;
  while (x < 0.80) {                          // stops short of the harbour wall
    const w = 0.007 + rnd.nextDouble() * 0.014;
    const s = bspec({ xFrac: x, wFrac: w, hFrac: 0.012 + rnd.nextDouble() * 0.026,
      cols: clamp(Math.floor(w / 0.006), 1, 3), rows: 1 + rnd.nextInt(2), seed: rnd.nextInt(1 << 30) });
    s.tank = rnd.nextDouble() < 0.25;
    specs.push(s);
    x += w + rnd.nextDouble() * 0.006;
  }
  return specs;
})();

const VISIBLE_ROOFS = SKYLINE.filter(b => b.xFrac + b.wFrac < K_PHONE_LEFT || b.xFrac > K_PHONE_RIGHT);

/** Bat emblem, 2 wide x ~0.8 tall, centred. */
const BAT_EMBLEM = (() => {
  const right = [[0.00, -0.34], [0.07, -0.34], [0.11, -0.50], [0.18, -0.32], [0.36, -0.38], [0.62, -0.52],
    [0.86, -0.46], [1.00, -0.28], [0.90, -0.04], [0.74, 0.14], [0.58, 0.02], [0.42, 0.20], [0.24, 0.08],
    [0.10, 0.32], [0.00, 0.14]];
  const pts = right.slice();
  for (const p of right.slice().reverse().slice(1)) pts.push([-p[0], p[1]]);
  return new P().poly(pts).p;
})();

const SEA_GLINTS = (() => {
  const rnd = new Rnd(59);
  return Array.from({ length: 14 }, () => ({
    xFrac: 0.015 + rnd.nextDouble() * 0.215, yFrac: 0.960 + rnd.nextDouble() * 0.034,
    len: 5 + rnd.nextDouble() * 9, phase: rnd.nextDouble() * TAU, speed: 0.25 + rnd.nextDouble() * 0.50,
  }));
})();

const RAIN = (() => {
  const rnd = new Rnd(41);
  return Array.from({ length: 45 }, () => ({
    xFrac: rnd.nextDouble(), phase: rnd.nextDouble(), speed: 200 + rnd.nextDouble() * 120,
    len: 13 + rnd.nextDouble() * 9, op: 0.07 + rnd.nextDouble() * 0.08,
  }));
})();

const SNOW = (() => {
  const rnd = new Rnd(53);
  return Array.from({ length: 55 }, () => ({
    xFrac: rnd.nextDouble(), phase: rnd.nextDouble(), speed: 22 + rnd.nextDouble() * 26,
    sway: 6 + rnd.nextDouble() * 14, swayFreq: 0.3 + rnd.nextDouble() * 0.5,
    r: 1.0 + rnd.nextDouble() * 1.5, op: 0.30 + rnd.nextDouble() * 0.30,
  }));
})();

/** Stylized "A J" in a 1.8 x 1 box. */
const AJ = [
  [[0.00, 1.00], [0.35, 0.00]], [[0.35, 0.00], [0.70, 1.00]], [[0.17, 0.52], [0.53, 0.52]],
  [[1.10, 0.00], [1.80, 0.00]], [[1.45, 0.00], [1.45, 0.72]], [[1.45, 0.72], [1.33, 0.96]],
  [[1.33, 0.96], [1.10, 0.86]],
];

/** Lunar phase, 0 = new, 0.5 = full. */
function moonPhase(now) {
  const epoch = Date.UTC(2000, 0, 6, 18, 14);
  const days = (now.getTime() - epoch) / 86400000;
  return ((days / 29.530588853) % 1 + 1) % 1;
}

// ------------------------------------------------------------- weather
async function fetchWeather() {
  try {
    const ctl = AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined;
    const loc = await (await fetch('https://ipwho.is/', { signal: ctl })).json();
    if (loc.success !== true) return null;
    const wx = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=weather_code,is_day`)).json();
    const code = wx.current.weather_code | 0, isDay = (wx.current.is_day | 0) === 1;
    if (code === 0) return { cloudiness: 0.1, clearNight: !isDay };
    if (code === 1) return { cloudiness: 0.3 };
    if (code === 2) return { cloudiness: 0.55 };
    if (code === 3) return { cloudiness: 0.85 };
    if (code === 45 || code === 48) return { cloudiness: 0.6, foggy: true };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { cloudiness: 0.7, snowing: true };
    if (code >= 95) return { cloudiness: 0.95, raining: true, stormy: true };
    if (code >= 51) return { cloudiness: 0.75, raining: true };
    return { cloudiness: 0.45 };
  } catch { return null; }
}

// =================================================================== scene
export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.model = null;
    this.weather = null;
    this.simple = false; // phone layout: gradient + sky life only
    this.horizonKey = '';
    this.start = performance.now();
    this.last = -1;
    // sky life (Flame layer)
    this.clock = 0;
    this.nextFlock = 8;
    this.nextRocket = 0;
    this.flocks = [];
    this.rockets = [];
    this.bursts = [];
    this.resize();
    addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', e => this.onTap(e));
    fetchWeather().then(w => { this.weather = w; });
    const loop = now => { this.frame(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  setModel(m) { this.model = m; }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = innerWidth; this.h = innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.dpr = dpr;
    this.horizonKey = '';
    this.last = -1;
  }

  onTap(e) {
    const x = e.clientX, y = e.clientY;
    if (y < this.h * 0.86) SkyEvents.addTapStar(x, y);           // taps on the sky: a shooting star; the city and water stay calm
  }

  get monsoonFallback() {
    const m = new Date().getMonth() + 1;
    return this.weather == null && m >= 6 && m <= 9;
  }

  frame(nowMs) {
    if (!this.model) return;
    const t = (nowMs - this.start) / 1000;
    // Ambient motion is minute-scale: ~24fps is plenty and keeps the CPU cool.
    if (t - this.last < 1 / 24) return;
    const dt = this.last < 0 ? 1 / 24 : Math.min(t - this.last, 0.1);
    this.last = t;
    SkyEvents.now = t;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    this.paint(c, t);
    this.updateLife(dt);
    this.paintLife(c);
  }

  // ---------------------------------------------------------------- paint
  paint(c, t) {
    const now = new Date();
    const W = this.w, H = this.h, m = this.model;
    // Flutter's scaffold surface sits under the (partly transparent) theme.
    c.fillStyle = '#FEF7FF';
    c.fillRect(0, 0, W, H);
    this.paintGradient(c, t);
    if (this.simple) return;
    if (m.darkSky) {
      this.paintAurora(c, t);
      this.paintStars(c, t);
      this.paintConstellation(c, t);
      this.paintShootingStar(c, t);
      this.paintMeteorShower(c, t);
      this.paintSatellite(c, t);
      this.paintMoon(c, t, now);
    } else {
      this.paintSun(c, t, now);
      this.paintGoldenHour(c, now);
      this.paintAirplane(c, t);
      this.paintBalloon(c, t);
    }
    this.paintClouds(c, t);
    this.paintHorizon(c, t);
    this.paintFlamingos(c, t, now);
    this.paintPigeons(c, t);
    const wx = this.weather;
    if ((wx && wx.raining) || this.monsoonFallback) this.paintRain(c, t, wx == null);
    if (wx && wx.snowing) this.paintSnow(c, t);
    if (wx && wx.stormy) this.paintLightning(c, t);
    this.paintTapStars(c, t);
    this.paintMist(c, t);
    this.paintMotes(c, t);
  }

  circle(x, y, r, fill) {
    const c = this.ctx;
    c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = fill; c.fill();
  }
  line(x0, y0, x1, y1, stroke, width, cap = 'butt') {
    const c = this.ctx;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
    c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = cap; c.stroke();
  }
  rect(l, t, w, h, fill) { this.ctx.fillStyle = fill; this.ctx.fillRect(l, t, w, h); }
  rectLTRB(l, t, r, b, fill) { this.ctx.fillStyle = fill; this.ctx.fillRect(l, t, r - l, b - t); }
  poly(pts, fill) {
    const c = this.ctx;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }

  // ------------------------------------------------------------------ sky
  paintGradient(c, t) {
    const m = this.model;
    const tq = Math.floor(t);
    // Two incommensurate periods (~2-3 min) so the drift never loops.
    const dx = 0.10 * Math.sin(tq * TAU / 137);
    const dy = 0.10 * Math.cos(tq * TAU / 181);
    c.fillStyle = canvasLinear(c, 0, 0, this.w, this.h,
      [m.begin[0] + dx, m.begin[1] + dy], [m.end[0] - dx, m.end[1] - dy], m.colors, m.stops);
    c.fillRect(0, 0, this.w, this.h);
  }

  radial(x, y, r, colors, stops, sx = 1, sy = 1) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(sx, sy);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    colors.forEach((col, i) => g.addColorStop(stops ? stops[i] : i / (colors.length - 1), col));
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = g; c.fill();
    c.restore();
  }

  paintSun(c, t, now) {
    const W = this.w, H = this.h, short = Math.min(W, H);
    const mins = now.getHours() * 60 + now.getMinutes();
    const f = clamp((mins - 360) / 720, 0, 1);
    const cx = W * (0.10 + 0.80 * f), cy = H * (0.42 - 0.30 * Math.sin(PI * f));
    const edge = clamp(1 - Math.sin(PI * f), 0, 1);
    const sunColor = lerpColor('#FFFFFF', '#FFB36B', edge * 0.7);
    const bucket = Math.floor(t * 2);
    const pulse = 1 + 0.02 * Math.sin(bucket / 2 * TAU / 11);
    const r = short * 0.30 * pulse;
    this.radial(cx, cy, r, [rgba(sunColor, 0.45), rgba(sunColor, 0.12), rgba(sunColor, 0)], [0, 0.35, 1]);
    this.circle(cx, cy, short * 0.05, rgba(sunColor, 0.85));
  }

  paintGoldenHour(c, now) {
    const mins = now.getHours() * 60 + now.getMinutes();
    let s = 0;
    for (const cc of [385, 1110]) { const d = Math.abs(mins - cc); if (d < 45) s = Math.max(s, 1 - d / 45); }
    if (s === 0) return;
    const g = c.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0.30, rgba('#FF9E5E', 0));
    g.addColorStop(0.80, rgba('#FF9E5E', 0.13 * s));
    g.addColorStop(1, rgba('#FF7A4D', 0.20 * s));
    c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);
  }

  paintMoon(c, t, now) {
    const W = this.w, H = this.h, short = Math.min(W, H);
    const mins = now.getHours() * 60 + now.getMinutes();
    let f;
    if (mins >= 1080) f = (mins - 1080) / 720;
    else if (mins < 360) f = (mins + 360) / 720;
    else f = -1;
    const cx = f < 0 ? W * 0.82 : W * (0.88 - 0.72 * f);
    const cy = f < 0 ? H * 0.16 : H * (0.36 - 0.24 * Math.sin(PI * f));
    const r = short * 0.035 + 6;
    const phase = moonPhase(now);
    const q = phase < 0.5 ? phase : 1 - phase;
    const illum = (1 - Math.cos(TAU * phase)) / 2;
    const bucket = Math.floor(t);
    const pulse = 1 + 0.015 * Math.sin(bucket * TAU / 13);
    const haloR = r * (2.5 + 2.0 * illum) * pulse;
    this.radial(cx, cy, haloR, [rgba('#FFFFFF', 0.05 + 0.11 * illum), rgba('#FFFFFF', 0.02 + 0.03 * illum), rgba('#FFFFFF', 0)], [0, 0.5, 1]);
    this.circle(cx, cy, r, rgba('#F4F6E8', 0.05));
    if (q > 0.02) {
      const waxing = phase < 0.5, side = waxing ? 1 : -1;
      const lit = new Path2D();
      if (q >= 0.48) lit.arc(cx, cy, r, 0, TAU);
      else {
        const rx = Math.cos(TAU * q) * r;
        const n = 40;
        for (let i = 0; i <= n; i++) {
          const a = PI * i / n, x = cx + side * r * Math.sin(a), y = cy - r * Math.cos(a);
          i === 0 ? lit.moveTo(x, y) : lit.lineTo(x, y);
        }
        for (let i = n; i >= 0; i--) {
          const a = PI * i / n;
          lit.lineTo(cx + side * rx * Math.sin(a), cy - r * Math.cos(a));
        }
        lit.closePath();
      }
      // Radial shading from a bright point toward the limb (Flutter
      // RadialGradient center Alignment(side*.45,-.25), radius 1.25*r).
      const g = c.createRadialGradient(cx + side * 0.45 * r, cy - 0.25 * r, 0, cx + side * 0.45 * r, cy - 0.25 * r, 1.25 * r);
      g.addColorStop(0, rgba('#FFFDF2', 0.95));
      g.addColorStop(0.6, rgba('#E3E8D2', 0.88));
      g.addColorStop(1, rgba('#C9D0BA', 0.80));
      c.fillStyle = g; c.fill(lit);
      c.save(); c.clip(lit);
      const crater = 'rgba(0,0,0,0.07)';
      this.circle(cx - r * 0.30, cy - r * 0.15, r * 0.22, crater);
      this.circle(cx + r * 0.25, cy + r * 0.30, r * 0.16, crater);
      this.circle(cx + r * 0.10, cy - r * 0.45, r * 0.11, crater);
      c.restore();
    }
  }

  paintAurora(c, t) {
    const W = this.w, H = this.h;
    const colors = ['#5EF2B8', '#7B88FF', '#54D9F5'];
    const tq = Math.floor(t);
    for (let j = 0; j < 3; j++) {
      const drift = Math.sin(t * (0.020 + 0.006 * j) + j * 2.4);
      const cx = W * (0.25 + 0.25 * j) + drift * W * 0.10;
      const cy = H * (0.10 + 0.05 * j) + Math.sin(t * 0.015 + j * 1.7) * H * 0.03;
      const rx = W * (0.28 + 0.05 * Math.sin(tq * 0.011 + j));
      const breathe = 0.75 + 0.25 * Math.sin(tq * 0.03 + j * 2.1);
      const a = 0.09 * breathe;
      this.radial(cx, cy, rx, [rgba(colors[j], a), rgba(colors[j], a * 0.35), rgba(colors[j], 0)], [0, 0.5, 1], 1, 0.32);
    }
  }

  paintStars(c, t) {
    const boost = this.weather && this.weather.clearNight ? 1.15 : 1;
    for (const s of STARS) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase + t * s.speed));
      const x = s.x * this.w, y = s.y * this.h;
      this.circle(x, y, s.r, rgba('#FFFFFF', 0.85 * tw * boost));
      if (s.sparkle && tw > 0.75) {
        const col = rgba('#FFFFFF', 0.35 * tw);
        this.line(x - s.r * 3, y, x + s.r * 3, y, col, 0.8);
        this.line(x, y - s.r * 3, x, y + s.r * 3, col, 0.8);
      }
    }
  }

  paintConstellation(c, t) {
    const period = 75, win = 12, local = t % period;
    if (local >= win) return;
    const alpha = Math.min(Math.min(local / 2.5, (win - local) / 2.5), 1);
    const s = Math.min(this.w, this.h) * 0.15;
    const ox = this.w * 0.30, oy = this.h * 0.12;
    for (const [a, b] of AJ) {
      const ax = ox + a[0] * s, ay = oy + a[1] * s, bx = ox + b[0] * s, by = oy + b[1] * s;
      this.line(ax, ay, bx, by, rgba('#FFFFFF', 0.28 * alpha), 0.8);
      for (const [px, py] of [[ax, ay], [bx, by]]) {
        this.circle(px, py, 3.5, rgba('#FFFFFF', 0.15 * alpha));
        this.circle(px, py, 1.7, rgba('#FFFFFF', 0.85 * alpha));
      }
    }
  }

  drawStreak(hx, hy, dx, dy, fade, segment = 30) {
    for (let i = 0; i < 3; i++) {
      this.line(hx - dx * segment * (i + 1), hy - dy * segment * (i + 1), hx - dx * segment * i, hy - dy * segment * i,
        rgba('#FFFFFF', 0.85 * fade * (1 - i / 3)), 2, 'round');
    }
    this.circle(hx, hy, 1.8, rgba('#FFFFFF', 0.95 * fade));
  }

  paintShootingStar(c, t) {
    const period = 19, dur = 1.4, local = t % period;
    if (local >= dur) return;
    const rnd = new Rnd(Math.floor(t / period) * 6151 + 17);
    const p = local / dur;
    const sx = this.w * (0.15 + rnd.nextDouble() * 0.55), sy = this.h * (0.06 + rnd.nextDouble() * 0.25);
    const angle = PI * (0.12 + rnd.nextDouble() * 0.10);
    const dirX = rnd.nextBool() ? 1 : -1;
    const dx = dirX * Math.cos(angle), dy = Math.sin(angle);
    this.drawStreak(sx + dx * 260 * p, sy + dy * 260 * p, dx, dy, Math.sin(PI * p));
  }

  paintMeteorShower(c, t) {
    const period = 90, win = 6, dur = 1, local = t % period;
    if (local >= win) return;
    const rnd = new Rnd(Math.floor(t / period) * 3571 + 7);
    const rx = this.w * (0.30 + rnd.nextDouble() * 0.4), ry = this.h * (0.08 + rnd.nextDouble() * 0.15);
    for (let i = 0; i < 3; i++) {
      const delay = rnd.nextDouble() * (win - dur);
      const angle = PI * (0.25 + 0.25 * i) + (rnd.nextDouble() - 0.5) * 0.25;
      const offset = 20 + rnd.nextDouble() * 30;
      const mp = (local - delay) / dur;
      if (mp <= 0 || mp >= 1) continue;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const sx = rx + dx * offset, sy = ry + dy * offset;
      this.drawStreak(sx + dx * 380 * mp, sy + dy * 380 * mp, dx, dy, Math.sin(PI * mp), 40);
    }
  }

  paintTapStars(c, t) {
    const dur = 1.2;
    SkyEvents.tapStars = SkyEvents.tapStars.filter(s => t - s.startT <= dur);
    for (const s of SkyEvents.tapStars) {
      const p = (t - s.startT) / dur;
      if (p < 0 || p > 1) continue;
      const rnd = new Rnd(s.seed);
      const angle = PI * (0.10 + rnd.nextDouble() * 0.15);
      const dirX = rnd.nextBool() ? 1 : -1;
      const dx = dirX * Math.cos(angle), dy = Math.sin(angle);
      this.drawStreak(s.x + dx * 200 * p, s.y + dy * 200 * p, dx, dy, Math.sin(PI * p), 24);
    }
  }

  // ------------------------------------------------------------- vehicles
  paintSatellite(c, t) {
    const period = 70, crossing = 38, local = t % period;
    if (local >= crossing) return;
    const rnd = new Rnd(Math.floor(t / period) * 4409 + 11);
    const y0 = this.h * (0.06 + rnd.nextDouble() * 0.10);
    const y1 = y0 + this.h * (0.06 + rnd.nextDouble() * 0.08);
    const ltr = rnd.nextBool();
    const frac = local / crossing;
    const x = ltr ? -20 + (this.w + 40) * frac : this.w + 20 - (this.w + 40) * frac;
    const y = y0 + (y1 - y0) * frac;
    const blink = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 1.9), 8);
    this.circle(x, y, 3.2, rgba('#FFFFFF', 0.10 + 0.20 * blink));
    this.circle(x, y, 1.5, rgba('#FFFFFF', 0.55 + 0.40 * blink));
    const red = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 1.9 + PI), 8);
    this.circle(x + 3.5, y, 1.0, rgba('#FF8A8A', 0.6 * red));
  }

  paintAirplane(c, t) {
    const period = 55, crossing = 24, local = t % period;
    if (local >= crossing) return;
    const rnd = new Rnd(Math.floor(t / period) * 5077 + 13);
    const landing = Math.floor(t / period) % 2 === 1;
    const y0 = this.h * (0.06 + rnd.nextDouble() * 0.10);
    const dir = landing ? 1 : (rnd.nextBool() ? 1 : -1);
    const speed = (this.w + 120) / crossing;
    const x = dir > 0 ? -60 + local * speed : this.w + 60 - local * speed;
    const y = landing ? y0 + this.h * 0.22 * (local / crossing) : y0;
    if (!landing) {
      for (let i = 0; i < 6; i++) {
        const x0 = x - dir * (18 + i * 22);
        this.line(x0, y, x0 - dir * 18, y, rgba('#FFFFFF', 0.16 * (1 - i / 6)), 2.5, 'round');
      }
    }
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    if (landing) {
      c.rotate(0.10);
      const blink = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 1.1), 8);
      this.circle(0, 3, 1.2, rgba('#FF6B6B', 0.8 * blink));
    }
    const body = rgba('#33415C', 0.55);
    this.line(-9, 0, 9, 0, body, 2.4, 'round');
    this.line(1, 0, -5, 5, body, 2.0, 'round');
    this.line(1, 0, -5, -5, body, 2.0, 'round');
    this.line(-8, 0, -11, -3, body, 1.5, 'round');
    c.restore();
  }

  paintBalloon(c, t) {
    const period = 120, active = 70, local = t % period;
    if (local >= active) return;
    const rnd = new Rnd(Math.floor(t / period) * 7207 + 5);
    const frac = local / active;
    const fade = Math.min(Math.min(local / 5, (active - local) / 5), 1);
    const startX = this.w * (0.10 + rnd.nextDouble() * 0.30);
    const x = startX + frac * this.w * 0.25 + Math.sin(t * 0.3) * 12;
    const y = this.h * (0.95 - frac * 0.85);
    c.save();
    c.translate(x, y);
    const env = rgba('#E0755E', 0.55 * fade);
    this.circle(0, -20, 14, env);
    this.poly([[-9, -10], [-4, 3], [4, 3], [9, -10]], env);
    c.beginPath(); c.ellipse(0, -20, 4.5, 14, 0, 0, TAU); c.fillStyle = rgba('#FFFFFF', 0.14 * fade); c.fill();
    this.rect(-4, 5, 8, 6, rgba('#6B4A32', 0.60 * fade));
    c.restore();
  }

  // -------------------------------------------------------------- weather
  paintClouds(c, t) {
    const m = this.model, W = this.w, H = this.h;
    const dim = m.darkSky ? 0.55 : 1;
    const cloudiness = this.weather ? this.weather.cloudiness : (this.monsoonFallback ? 0.75 : null);
    const opMul = cloudiness == null ? 1 : 0.7 + cloudiness * 0.9;
    const tint = lerpColor('#FFFFFF', m.color, 0.22);
    const bank = (shiftFrac, farOnly) => {
      for (const cl of CLOUDS) {
        if (farOnly && !cl.far) continue;
        const cw = cl.width * cl.scale;
        const span = W + cw;
        let x = ((cl.offsetFrac + shiftFrac) * span + t * cl.speed) % span;
        if (x < 0) x += span;
        x -= cw;
        c.save();
        c.translate(x, cl.yFrac * H);
        c.scale(cl.scale, cl.scale);
        c.fillStyle = rgba(tint, clamp(cl.opacity * dim * opMul * (farOnly ? 0.8 : 1), 0, 1));
        c.fill(cl.path);
        c.restore();
      }
    };
    bank(0, false);
    if (cloudiness != null && cloudiness > 0.65) bank(0.5, true);
  }

  // -------------------------------------------------------------- horizon
  get base() {
    const dark = this.model.darkSky;
    return lerpColor('#0D1530', this.model.color, dark ? 0.18 : 0.40);
  }

  ensureHorizon() {
    const key = `${this.w}x${this.h}`;
    if (this.horizonKey === key) return;
    this.farPath = this.buildBank(FAR_SKYLINE).p;
    this.skyline = this.buildSkyline();
    this.nearPath = this.buildBank(NEAR_SKYLINE).p;
    this.horizonKey = key;
  }

  paintHorizon(c, t) {
    this.ensureHorizon();
    const dark = this.model.darkSky, base = this.base;
    this.paintSkyGlow(c);
    c.fillStyle = rgba(base, dark ? 0.40 : 0.20); c.fill(this.farPath);
    // the back row of high-rises, painted once, then softened by the sea haze
    this.cached('towers', cc => {
      const W = this.w, H = this.h;
      const wins = paintHazeTowers(cc, W, H, [[0.25, 0.37, 0.12, 0.22], [0.63, 0.80, 0.12, 0.24], [0.84, 0.99, 0.08, 0.15]]);
      cc.save(); cc.globalCompositeOperation = 'source-atop';
      cc.fillStyle = dark ? rgba(lerpColor(this.model.color, '#0B1222', 0.7), 0.8) : rgba(lerpColor(this.model.color, '#FFFFFF', 0.4), 0.22); cc.fillRect(0, 0, W, H);   // distance: pale by day, dusk silhouettes at night
      cc.restore();
      this.towerWins = prepW(wins, 12, 0.6);
    });
    if (dark && this.towerWins) glowWindows(c, this.towerWins, t);
    // sea haze between the far bank and the city: depth for free
    // atmospheric fog over the far towers: thicker towards their feet, a few soft banks drifting by
    const haze = c.createLinearGradient(0, this.h * 0.74, 0, this.h);
    const hc = lerpColor(this.model.color, '#FFFFFF', dark ? 0.35 : 0.7);
    haze.addColorStop(0, rgba(hc, 0)); haze.addColorStop(0.55, rgba(hc, dark ? 0.08 : 0.2)); haze.addColorStop(1, rgba(hc, dark ? 0.14 : 0.32));
    c.fillStyle = haze; c.fillRect(0, this.h * 0.74, this.w, this.h * 0.26);
    for (let k = 0; k < 5; k++) {
      const x = ((k * 0.23 + t * 0.0025 * (1 + k * 0.2)) % 1.2 - 0.1) * this.w, y = this.h * (0.84 + 0.03 * Math.sin(k * 1.7)), rx = this.w * 0.12;
      this.radial(x, y, rx, [rgba(hc, dark ? 0.06 : 0.14), rgba(hc, 0)], null, 1, 0.18);
    }
    this.paintChimney(c, t, base);
    this.cached('sea', cc => {
      const g = this.seaGeom;
      paintSea(cc, this.w, this.h, (sc, seaTop) => this.reflect(sc, ac => paintSeaLinkWC(ac, this.w, this.h, g.deckY, g.deckH, g.piers, g.pylons), seaTop, -2, this.w * 0.335, this.h, 0.7, 11));
      this.tintLayer(cc);
    });
    this.paintCruise(c, t);
    this.paintGlints(c, t, 0, this.w * 0.33, this.h * 0.957);
    // The facades never move: paint them once per size/theme into a bitmap.
    this.cached('main', cc => {
      cc.fillStyle = rgba(base, dark ? 0.62 : 0.32); cc.fill(this.skyline.p);
      this.paintBuildingRelief(cc, SKYLINE, this.skyline.p, true);
      this.inkLine(cc, this.skyline.p);
      this.paintStreetWash(cc);
      this.watercolourFinish(cc, 17);
    });
    this.cached('marks', cc => this.paintMarks(cc));
    if (dark && this.markWins) glowWindows(c, this.markWins, t);
    // the bridge's live bits (cables, lamps and their streaks on the water, shimmer, cars) pass behind the construction site
    const bx = this.w * 0.040, bw = this.w * 0.020, bR = bx + bw * 1.3 + 1, gR = bx + bw * 1.55 + 4, gT = this.h * 0.955;
    c.save(); c.beginPath(); c.rect(0, 0, this.w, this.h);
    c.rect(bx - 4, this.h * 0.855, bR - bx + 4, this.h * 0.145);           // the building
    c.rect(bx - 14, gT, 10, this.h - gT); c.rect(bR, gT, gR - bR, this.h - gT);   // its plot either side
    c.clip('evenodd');
    c.strokeStyle = rgba(base, dark ? 0.45 : 0.22); c.lineWidth = 0.9; c.lineCap = 'butt';
    c.stroke(this.cablePath);
    this.paintSeaLink(c, t, base);
    c.restore();
    this.paintCrane(c, t, base);
    this.paintWindows(c, t, SKYLINE);
    if (dark) this.paintCrowns(c, t);
    this.paintHarbour(c, t);
    this.cached('near', cc => {
      cc.fillStyle = rgba(lerpColor(base, '#3A2838', 0.35), dark ? 0.72 : 0.40); cc.fill(this.nearPath);
      this.paintBuildingRelief(cc, NEAR_SKYLINE, this.nearPath, false);
      this.inkLine(cc, this.nearPath);
      this.watercolourFinish(cc, 19);
      this.paintStreetTrees(cc);
    });
    this.paintWindows(c, t, NEAR_SKYLINE, 0.55, 0.7);
    this.paintTrain(c, t);
    this.paintWaders(c, t);
    if (dark) {
      this.paintNecklace(c, t);
      this.circle(this.clockPos[0], this.clockPos[1], this.clockR * 2.2, rgba('#FFF2CC', 0.12));
      this.circle(this.clockPos[0], this.clockPos[1], this.clockR, rgba('#FFF2CC', 0.55));
    }
    this.paintRoofBeacons(c, t);
    const blink = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 3.1), 6);
    const bop = dark ? 0.75 : 0.40;
    this.circle(this.beaconPos[0], this.beaconPos[1], 5.5, rgba('#FF6B6B', 0.22 * blink * bop));
    this.circle(this.beaconPos[0], this.beaconPos[1], 1.6, rgba('#FF8A8A', bop * (0.3 + 0.7 * blink)));
    this.paintCityLife(c, t);
  }

  /** Static layer cache: `draw` runs once per size + theme. */
  cached(name, draw, dx = 0) {
    this.layers = this.layers || {};
    const key = `${this.horizonKey}|${this.model.color}|${this.dpr}`;
    let L = this.layers[name];
    if (!L || L.key !== key) {
      const cv = L ? L.cv : document.createElement('canvas');
      cv.width = this.canvas.width; cv.height = this.canvas.height;
      const cc = cv.getContext('2d');
      cc.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const main = this.ctx;
      this.ctx = cc;
      try { draw(cc); } finally { this.ctx = main; }
      L = this.layers[name] = { cv, key };
    }
    const sx = Math.round(dx * this.dpr) / this.dpr;      // whole device pixels, or the bitmap smears
    this.ctx.drawImage(L.cv, sx, 0, this.w, this.h);
  }


  /** The living bits: Rajabai keeps real time, ferries cross the harbour, people stroll, the flag flies. */
  paintCityLife(c, t) {
    const dark = this.model.darkSky, p = this.harbourPlan(), W = this.w, H = this.h;
    const tone = col => lerpColor(col, this.base, dark ? 0.45 : 0.12);
    // clock hands from the visitor's own clock
    const d = new Date(), [cx, cy] = this.clockPos, R = this.clockR;
    const m = d.getMinutes() + d.getSeconds() / 60, hr = d.getHours() % 12 + m / 60;
    c.strokeStyle = rgba('#3A2A22', 0.9); c.lineCap = 'round';
    for (const [a, len, lw] of [[hr / 12 * TAU, R * 0.5, 1], [m / 60 * TAU, R * 0.82, 0.7]]) {
      c.lineWidth = lw; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); c.stroke();
    }
    // ferries to Elephanta: slow, bobbing, a wake behind, cabin lights at night
    // they turn round well clear of the breakwater and sail out past the right edge, never fading
    const water = H - p.gateBase;
    // a ferry tied up at the jetty steps, its benches full, rocking gently on its rope
    {
      const bl = p.waterL + 24 + 5 * 3.4 + 2, L = 30, y = p.gateBase + water * 0.42 + Math.sin(t * 0.8) * 0.5, tilt = Math.sin(t * 0.6) * 0.02;
      c.save(); c.translate(bl + L / 2, y); c.rotate(tilt);
      c.fillStyle = rgba('#FFFFFF', 0.3); c.fillRect(-L / 2 - 1, 3.6, L + 2, 0.6);                    // ripple along the hull
      c.fillStyle = rgba(tone('#F2ECE0'), 1);
      c.beginPath(); c.moveTo(-L / 2, -0.5); c.lineTo(L / 2 + 2, -1.5); c.lineTo(L / 2 - 2, 3.5); c.lineTo(-L / 2 + 1.5, 3.5); c.fill();
      c.fillStyle = rgba(tone('#2F5E8E'), 1); c.fillRect(-L / 2 + 0.5, 1.4, L, 0.9);
      c.fillStyle = rgba(tone('#C8473A'), 1); c.fillRect(-L / 2 + 1, 2.6, L - 2, 0.6);
      c.fillStyle = rgba(tone('#E8DCC4'), 1); c.fillRect(-L / 2 + 1, -1.4, L - 1, 1);             // gunwale
      const roof = -9.5;
      c.fillStyle = rgba(tone('#3A3A40'), 1);
      for (const px of [-L / 2 + 2, -4, 5, L / 2 - 3]) c.fillRect(px, roof, 0.6, 8.2);             // canopy posts
      const people = ['#C8473A', '#E0A030', '#3B6EA5', '#F2ECE0', '#7A4C8C', '#2E7D5B', '#C89A5A', '#3B6EA5', '#C8473A'];
      people.forEach((col, k) => {                                                                // passengers on the benches
        const px = -L / 2 + 3.5 + k * 3, sway = Math.sin(t * 0.8 + k) * 0.15, look = Math.sin(t * 0.3 + k * 2.3) > 0.85 ? 0.5 : 0;
        c.fillStyle = rgba(tone(col), 0.95); c.fillRect(px - 1 + sway, -4.6, 2, 3.4);
        c.fillStyle = rgba(tone('#6A4A38'), 1); c.beginPath(); c.arc(px + sway + look, -5.6, 0.95, 0, TAU); c.fill();
      });
      c.fillStyle = rgba(tone('#2E7D5B'), 1); c.fillRect(-L / 2, roof - 1, L + 1, 1.4);          // striped canopy
      c.fillStyle = rgba(tone('#F2ECE0'), 1); for (let x = -L / 2; x < L / 2; x += 3) c.fillRect(x, roof - 1, 1.5, 1.4);
      if (dark) for (let x = -L / 2 + 4; x < L / 2; x += 9) { c.fillStyle = 'rgba(255,214,140,0.9)'; c.fillRect(x, roof + 0.6, 1.4, 0.8); }
      c.restore();
      c.strokeStyle = rgba(tone('#6A5A48'), 0.8); c.lineWidth = 0.4;                              // the rope to the bollard
      c.beginPath(); c.moveTo(p.waterL + 23.8, p.gateBase - 3); c.quadraticCurveTo(bl - 2, y - 0.5, bl + 1, y - 1); c.stroke();
    }
    const wl = p.waterL + 24 + 5 * 3.4 + 2 + 52, span = W + 40 - wl;   // crossing ferries turn round clear of the jetty
    for (const [ph, yf, v] of [[0.1, 0.42, 6], [0.6, 0.78, 4.5]]) {
      const lap = (t * v + ph * 2 * span) % (2 * span), out = lap < span;
      const x = out ? wl + lap : W + 40 - (lap - span), dir = out ? 1 : -1;
      const y = p.gateBase + water * yf + Math.sin(t * 0.9 + ph * 9) * 0.6, s = clamp(water / 30, 0.6, 1.4);
      c.strokeStyle = rgba('#FFFFFF', dark ? 0.25 : 0.45); c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x - dir * 9 * s, y + 3 * s); c.lineTo(x - dir * 30 * s, y + 3.4 * s); c.stroke();
      c.fillStyle = rgba(tone('#F2ECE0'), 1);
      c.beginPath(); c.moveTo(x - 10 * s, y); c.lineTo(x + 10 * s, y); c.lineTo(x + 8 * s * dir, y + 3.5 * s); c.lineTo(x - 8 * s * dir, y + 3.5 * s); c.fill();
      c.fillStyle = rgba(tone('#2F5E8E'), 1); c.fillRect(x - 9 * s, y + 1.6 * s, 18 * s, 0.9 * s);
      c.fillStyle = rgba(tone('#FAF6EE'), 1); c.fillRect(x - 6 * s, y - 3.4 * s, 11 * s, 3.4 * s);
      c.fillStyle = rgba(tone('#C8473A'), 1); c.fillRect(x - 6.5 * s, y - 4.2 * s, 12 * s, 0.9 * s);
      c.fillStyle = dark ? 'rgba(255,214,140,0.9)' : rgba('#3A4656', 0.7);
      for (let k = 0; k < 4; k++) c.fillRect(x - 5 * s + k * 2.6 * s, y - 2.4 * s, 1.3 * s, 1.2 * s);
      c.globalAlpha = 1;
    }
    // people strolling along Apollo Bunder
    const feet = p.gateBase - 0.5, pl = p.waterL + 24, pw = W - pl - 6;
    const saris = ['#C8473A', '#E0A030', '#3B6EA5', '#F2ECE0', '#7A4C8C', '#2E7D5B'];
    const coats = ['#8A5A3A', '#F2ECE0', '#2A2420', '#C89A5A'];
    for (let i = 0; i < 12; i++) {
      // walk to the end of the promenade, turn round, walk back: nobody pops in or out
      const sp = 3 + (i * 37 % 7), lap = (t * sp + i * 97) % (2 * pw), dir = lap < pw ? 1 : -1;
      const x = pl + (lap < pw ? lap : 2 * pw - lap), step = Math.sin(t * sp * 0.9 + i) * 1.2, ph = 6 + (i % 3) * 0.6;
      if (i % 4 === 0) {                                        // out with the dog: it trots ahead on a leash
        const dx = x + dir * 6, dy = feet - 1.6, trot = Math.sin(t * sp * 1.8 + i) * 0.8;
        c.strokeStyle = rgba(tone('#2A2230'), 0.5); c.lineWidth = 0.4;
        c.beginPath(); c.moveTo(x + dir * 1, feet - ph * 0.55); c.quadraticCurveTo(x + dir * 3.5, feet - 1.5, dx + dir * 1.6, dy - 0.8); c.stroke();
        const coat = rgba(tone(coats[(i / 4) % coats.length | 0]), 1);
        c.strokeStyle = coat; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(dx - 1.2, dy); c.lineTo(dx - 1.2 - trot, feet); c.moveTo(dx + 1.2, dy); c.lineTo(dx + 1.2 + trot, feet);
        c.moveTo(dx - dir * 1.8, dy - 0.4); c.lineTo(dx - dir * 2.8, dy - 1.8); c.stroke();             // legs and a tail up
        c.fillStyle = coat; c.beginPath(); c.ellipse(dx, dy, 1.9, 0.9, 0, 0, TAU); c.fill();
        c.beginPath(); c.arc(dx + dir * 2, dy - 0.9, 0.8, 0, TAU); c.fill();
      }
      c.strokeStyle = rgba(tone('#2A2230'), 0.85); c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x, feet - ph * 0.45); c.lineTo(x - step, feet); c.moveTo(x, feet - ph * 0.45); c.lineTo(x + step, feet); c.stroke();
      c.fillStyle = rgba(tone(saris[i % saris.length]), 0.95); c.fillRect(x - 1, feet - ph * 0.85, 2, ph * 0.45);
      c.fillStyle = rgba(tone('#6A4A38'), 1); c.beginPath(); c.arc(x, feet - ph, 0.9, 0, TAU); c.fill();
    }
    // the flag over the Taj's dome
    const fx = p.tajX + p.tajW * 0.5, fy = p.tajBase - p.tajW * 0.665;
    c.strokeStyle = rgba(tone('#4A3A30'), 0.9); c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 9); c.stroke();
    ['#FF9933', '#FFFFFF', '#138808'].forEach((col, k) => {
      c.fillStyle = rgba(tone(col), 0.95); c.beginPath();
      for (let j = 0; j <= 6; j++) { const u = j / 6; c.lineTo(fx + u * 8, fy - 9 + k * 1.3 + Math.sin(t * 4 - u * 4) * u * 1.2); }
      for (let j = 6; j >= 0; j--) { const u = j / 6; c.lineTo(fx + u * 8, fy - 9 + (k + 1) * 1.3 + Math.sin(t * 4 - u * 4) * u * 1.2); }
      c.fill();
    });
  }

  // ------------------------------------------------------------- harbour
  /** Where the watercolour Taj and Gateway stand: the clear right edge, never behind the phone. */
  harbourPlan() {
    const W = this.w, H = this.h;
    const tajW = Math.min(W * 0.125, H * 0.30), gateW = tajW * 0.46;
    const tajX = W * 0.995 - tajW, gateX = tajX - gateW * 0.45;
    return { tajW, gateW, tajX, tajBase: H * 0.958, gateX, gateBase: H * 0.972, waterL: gateX - gateW * 0.35 };
  }

  /** The Taj, and the Gateway with its water: painted once, held perfectly still. */
  paintHarbour(c, t) {
    const p = this.harbourPlan(), dark = this.model.darkSky, W = this.w, H = this.h;
    const tint = cc => this.tintLayer(cc);           // pull the natural paint towards the sky theme
    const box = [p.waterL - 6, p.tajBase - p.tajW * 0.75];
    this.cached('taj', cc => {
      paintTaj(cc, p.tajX, p.tajBase, p.tajW);
      paper(cc, box[0], box[1], W - box[0], H - box[1], rng(5));
      tint(cc);
      if (dark) tajLights(cc, p.tajX, p.tajBase, p.tajW);
    });
    // through the Gateway's arch: the same sky as everywhere else, repainted over the Taj each frame
    c.save(); c.beginPath(); gatewayArch(p.gateX, p.gateBase, p.gateW).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip();
    this.paintGradient(c, t); this.paintSkyGlow(c);
    const hz = c.createLinearGradient(0, H * 0.80, 0, H), hc = lerpColor(this.model.color, '#FFFFFF', dark ? 0.35 : 0.7);
    hz.addColorStop(0, rgba(hc, 0)); hz.addColorStop(1, rgba(hc, dark ? 0.10 : 0.22));
    c.fillStyle = hz; c.fillRect(p.gateX, H * 0.80, p.gateW, H * 0.20);
    c.restore();
    this.cached('gate', cc => {
      paintGarden(cc, this.rajabai.cx - this.rajabai.h * 0.16, p.waterL + 34, p.tajBase - 3, H);   // the waterfront around Rajabai, closing up to the promenade
      paintWater(cc, p.waterL, p.gateBase, W - p.waterL, H - p.gateBase, dark);
      // reflections: the painted pair, flipped, rippled sideways, fading with depth
      this.reflect(cc, ac => { paintTaj(ac, p.tajX, p.tajBase, p.tajW); paintGateway(ac, p.gateX, p.gateBase, p.gateW); },
        p.gateBase, p.waterL, W, H, 0.5, 9);
      paintPromenade(cc, p.waterL + 10, W, p.tajBase - 3, p.gateBase, dark);
      // the jetty: basalt steps from the promenade down into the water, where the ferries tie up
      const sx = p.waterL + 24, sb = p.gateBase - 1, n = 5, run = 3.4, rise = 1.8, foot = sb + n * rise + 4;
      cc.beginPath(); cc.moveTo(sx - 2, sb);
      for (let k = 0; k < n; k++) { cc.lineTo(sx + k * run, sb + k * rise); cc.lineTo(sx + (k + 1) * run, sb + k * rise); }
      cc.lineTo(sx + n * run, foot); cc.lineTo(sx - 2, foot); cc.closePath();
      cc.fillStyle = 'rgb(160,150,134)'; cc.fill();
      cc.strokeStyle = 'rgba(58,46,38,0.6)'; cc.lineWidth = 0.5; cc.stroke();
      for (let k = 0; k < n; k++) {                                   // lit treads, shadowed risers
        cc.fillStyle = 'rgba(214,204,184,0.9)'; cc.fillRect(sx + k * run, sb + k * rise, run, 0.6);
        cc.fillStyle = 'rgba(70,62,56,0.35)'; cc.fillRect(sx + (k + 1) * run - 0.5, sb + k * rise, 0.5, rise);
      }
      cc.fillStyle = 'rgba(52,60,58,0.45)'; cc.fillRect(sx - 2, sb + (n - 1.5) * rise, n * run + 2, foot - sb - (n - 1.5) * rise);   // wet, mossy below the tide line
      cc.fillStyle = 'rgba(250,252,255,0.6)'; cc.fillRect(sx + n * run - 1, sb + (n - 1) * rise + 2, 4, 0.6);                  // water lapping the last step
      cc.fillStyle = 'rgb(48,44,44)'; cc.fillRect(sx - 1, sb - 2.6, 1.6, 2.6);                                                 // mooring bollard
      paintBoulders(cc, p.waterL + 6, p.gateBase - 2, H, this.rajabai.cx - this.rajabai.h * 0.16);
      paintGateway(cc, p.gateX, p.gateBase, p.gateW);
      paper(cc, box[0], box[1], W - box[0], H - box[1], rng(6));
      tint(cc);
      if (dark) gatewayLights(cc, p.gateX, p.gateBase, p.gateW);
    });
    this.paintGlints(c, t, p.waterL + 30, W, p.gateBase);
  }

  /** A painted reflection: `paint` on a scratch canvas, mirrored about the waterline row by row,
   *  each row nudged sideways so the image ripples; deeper rows ripple more and fade. Cached use only. */
  reflect(cc, paint, axis, l, r, bottom, alpha, seed) {
    const art = document.createElement('canvas'), d = this.dpr;
    art.width = this.canvas.width; art.height = this.canvas.height;
    const ac = art.getContext('2d');
    ac.setTransform(d, 0, 0, d, 0, 0);
    paint(ac);
    const rr = rng(seed), depth = bottom - axis;
    cc.save();
    cc.beginPath(); cc.rect(l, axis, r - l, depth); cc.clip();
    cc.globalCompositeOperation = 'multiply';                  // reflections sit darker than the thing reflected
    for (let k = 0; k < depth; k++) {
      const src = axis - k * 1.15 - 1;                  // a touch stretched, as reflections are
      if (src < 0) break;
      const dx = Math.sin(k * 0.8 + rr() * 2.5) * (0.4 + k * 0.05);
      cc.globalAlpha = alpha * (1 - 0.65 * k / depth) * (rr() < 0.18 ? 0.35 : 0.8 + rr() * 0.2);   // some rows broken by ripples
      cc.drawImage(art, 0, Math.floor(src * d), art.width, Math.ceil(d), dx, axis + k, this.w, 1);
    }
    cc.restore();
    cc.save();                                           // light catching the ripple tops, over the reflection
    for (let n = 0; n < (r - l) * depth / 260; n++) {
      const y = axis + 2 + rr() * (depth - 2), x0 = l + rr() * (r - l), len = 4 + rr() * 18;
      cc.fillStyle = `rgba(255,255,255,${0.08 + rr() * 0.14})`; cc.fillRect(x0, y, len, 0.6);
    }
    cc.restore();
  }

  /** Sun (or city lights at night) glinting on the water: short dashes that drift and blink. */
  paintGlints(c, t, l, r, top) {
    if (this.simple) return;
    const dark = this.model.darkSky, H = this.h, col = dark ? '255,214,150' : '255,255,255';
    for (let i = 0; i < 16; i++) {
      const f = (i * 0.618034) % 1, g = (i * 0.414214) % 1;
      const a = Math.sin(t * (0.5 + g) + i * 2.1);
      if (a < 0.3) continue;
      const x = l + ((f + t * 0.004 * (g + 0.5)) % 1) * (r - l), y = top + 3 + g * (H - top - 4);
      c.fillStyle = `rgba(${col},${(a - 0.3) * (dark ? 0.5 : 0.6)})`;
      c.fillRect(x, y, 2 + f * 5, 0.6);
    }
  }

  paintSkyGlow(c) {
    const dark = this.model.darkSky, W = this.w, H = this.h;
    const warm = lerpColor('#FFA450', this.model.color, 0.25);
    const top = H * 0.70, bh = H * 0.25;
    const g = c.createLinearGradient(0, top, 0, top + bh);
    g.addColorStop(0, rgba(warm, 0)); g.addColorStop(1, rgba(warm, dark ? 0.16 : 0.13));
    c.fillStyle = g; c.fillRect(0, top, W, bh);
    if (!dark) return;
    const r = W * 0.20;
    for (const xf of [0.42, 0.76]) this.radial(W * xf, H * 0.90, r, [rgba(warm, 0.20), rgba(warm, 0)], null, 1, 0.40);
  }

  inkLine(c, p) {
    c.strokeStyle = rgba('#141A33', this.model.darkSky ? 0.28 : 0.40);
    c.lineWidth = 0.7; c.stroke(p);
  }

  paintStreetWash(c) {
    const dark = this.model.darkSky, W = this.w, H = this.h;
    const top = H * 0.88, h = H * 0.12;
    const col = dark ? '#FFB266' : '#FFF1DC';
    const g = c.createLinearGradient(0, top, 0, top + h);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, dark ? 0.16 : 0.20));
    c.save(); c.clip(this.skyline.p);
    c.fillStyle = g; c.fillRect(0, top, W, h);
    c.restore();
  }

  roofY(b) { return this.h * (1 - b.hFrac) - (b.setback ? this.h * b.hFrac * 0.22 : 0); }

  paintRoofBeacons(c, t) {
    const op = this.model.darkSky ? 0.70 : 0.30;
    for (const b of SKYLINE) {
      if (b.hFrac < 0.115) continue;
      const period = 2.4 + (b.seed % 17) * 0.1;
      const blink = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / period + b.seed % 7), 8);
      const x = (b.xFrac + b.wFrac * 0.5) * this.w, y = this.roofY(b) - 1.5;
      this.circle(x, y, 3.5, rgba('#FF6B6B', 0.18 * blink * op));
      this.circle(x, y, 1.1, rgba('#FF8A8A', op * (0.25 + 0.75 * blink)));
    }
  }

  paintCrowns(c, t) {
    const col = lerpColor(this.model.color, '#FFFFFF', 0.45);
    for (const b of SKYLINE) {
      if (!b.crown) continue;
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.35 + b.seed % 11);
      const top = this.roofY(b);
      const inset = b.setback ? b.wFrac * this.w * 0.22 : 0;
      const l = b.xFrac * this.w + inset, r = (b.xFrac + b.wFrac) * this.w - inset;
      this.rectLTRB(l - 2, top - 6, r + 2, top + 6, rgba(col, 0.10 * pulse));
      this.rectLTRB(l, top, r, top + 2.2, rgba(col, 0.60 * pulse));
    }
  }

  paintChimney(c, t, base) {
    const sw = this.w, sh = this.h, dark = this.model.darkSky;
    const x = sw * 0.262, top = sh * 0.862;   // the mill itself is painted in paintMarks
    const smoke = lerpColor('#FFFFFF', this.model.color, 0.25);
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.07 + i / 5) % 1;
      const ox = x - p * sw * 0.030 + Math.sin(t * 0.4 + i * 1.9) * 2.5, oy = top - 3 - p * sh * 0.055;
      this.circle(ox, oy, 2 + p * 8, rgba(smoke, (1 - p) * p * 4 * (dark ? 0.07 : 0.11)));
    }
  }

  /** A Mumbai local shuttling between two suburban stations: it pulls in, people board, it runs
   *  to the other end, people board there, and back. Always on screen. */
  paintTrain(c, t) {
    const dark = this.model.darkSky, W = this.w, H = this.h;
    const tone = (hex, a = 1) => rgba(lerpColor(hex, this.base, dark ? 0.55 : 0.15), a);
    const l = W * 0.33, rr = W * 0.80, rail = H - 1.2;
    const coachW = 24, gap = 1.6, n = 6, trainLen = n * (coachW + gap), ch = 9, platLen = trainLen + 14;
    const wireY = rail - ch - 7.5;                                 // overhead contact wire
    const stopL = l + 5, stopR = rr - 5 - trainLen;
    const DWELL = 7, RUN = 13, P = 2 * (DWELL + RUN), u = t % P;
    const ease = f => f * f * (3 - 2 * f);
    let x0, atL = 0, atR = 0;                                    // boarding progress 0..1 at each platform
    if (u < DWELL) { x0 = stopL; atL = u / DWELL; }
    else if (u < DWELL + RUN) x0 = stopL + (stopR - stopL) * ease((u - DWELL) / RUN);
    else if (u < 2 * DWELL + RUN) { x0 = stopR; atR = (u - DWELL - RUN) / DWELL; }
    else x0 = stopR - (stopR - stopL) * ease((u - 2 * DWELL - RUN) / RUN);
    // the front is the end it last moved towards: it only changes ends when the train departs
    const heading = u < DWELL ? -1 : u < DWELL + RUN ? 1 : u < 2 * DWELL + RUN ? 1 : -1;
    const sinceL = (u - DWELL + P) % P, sinceR = (u - 2 * DWELL - RUN + P) % P;   // seconds since each departure
    c.fillStyle = tone('#4A4040', 0.8); c.fillRect(l - 6, rail, rr - l + 12, 0.9);     // track
    for (let x = l - 4; x < rr + 6; x += 46) {                     // catenary masts with their cantilever arms
      this.rectLTRB(x, wireY - 4, x + 1.1, rail, tone('#3A3A40', 0.9));
      this.rectLTRB(x, wireY - 4, x + 7, wireY - 3.3, tone('#3A3A40', 0.9));
      this.line(x + 6, wireY - 3.3, x + 6, wireY, tone('#3A3A40', 0.8), 0.5);
    }
    // station sheds: corrugated green-grey roof on cast-iron posts, yellow name board
    const plats = [[stopL - 5, atL, sinceL, 'CHURCHGATE'], [stopR - 5, atR, sinceR, 'CSMT']];
    for (const [a, , , name] of plats) {
      const b = a + platLen, roofY = wireY - 8;
      // the station building behind the platform: cream walls, a maroon dado, arched windows, inked
      const wall = dark ? lerpColor('#B08A68', '#1A1426', 0.5) : '#C4A27E';      // sandstone, sitting back at night
      this.rectLTRB(a, roofY + 2, b, rail, tone(wall, 1));
      for (let y = roofY + 4; y < rail - 5; y += 2.6) this.rectLTRB(a, y, b, y + 0.4, tone('#8A6A50', 0.35));   // stone courses
      this.rectLTRB(a, rail - 5, b, rail, tone('#6E2430', 0.95));
      for (let x = a + 6; x < b - 6; x += 12) {
        c.fillStyle = dark ? rgba('#FFD98A', 0.75) : tone('#5A5048', 0.75);
        c.beginPath(); c.roundRect(x, roofY + 5, 4, 6, [2, 2, 0, 0]); c.fill();
      }
      c.strokeStyle = rgba('#2A1E18', 0.7); c.lineWidth = 0.8; c.strokeRect(a, roofY + 2, b - a, rail - roofY - 2);
      // red-oxide corrugated roof on cast-iron posts, overhanging the platform
      const roof = [[a - 6, roofY + 2.5], [a, roofY - 3], [b, roofY - 3], [b + 6, roofY + 2.5]];
      this.poly(roof, tone('#9A4A32', 1));
      for (let x = a - 4; x < b + 4; x += 2.4) this.rectLTRB(x, roofY - 2.5, x + 0.6, roofY + 2, tone('#6E3020', 0.55));
      this.rectLTRB(a - 6, roofY + 2.5, b + 6, roofY + 3.4, tone('#F4EEE2', 1));             // white fretted eave
      c.strokeStyle = rgba('#2A1E18', 0.75); c.lineWidth = 0.8; c.beginPath(); roof.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.stroke();
      for (let x = a - 3; x <= b + 3; x += 22) this.rectLTRB(x, roofY + 3, x + 1.2, rail, tone('#2A2A30', 1));
      // the yellow station board on the ridge
      const bw = name.length * 3.6 + 6, bx = (a + b) / 2 - bw / 2, by = roofY - 12;
      this.rectLTRB(bx + 3, by + 6, bx + 3.8, roofY - 3, tone('#2A2A30', 1)); this.rectLTRB(bx + bw - 3.8, by + 6, bx + bw - 3, roofY - 3, tone('#2A2A30', 1));
      this.rectLTRB(bx, by, bx + bw, by + 6.4, tone('#F2C230', 1));
      c.strokeStyle = rgba('#1A1A1A', 0.8); c.lineWidth = 0.6; c.strokeRect(bx, by, bw, 6.4);
      c.fillStyle = tone('#1A1A1A', 1); c.font = '700 5px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(name, bx + bw / 2, by + 3.4);
      if (dark) for (let x = a + 12; x < b - 6; x += 22) {                       // tube lights: thin bars, a faint glow
        this.rectLTRB(x - 2.5, roofY + 4, x + 2.5, roofY + 4.8, 'rgba(236,244,255,0.85)');
        this.rectLTRB(x - 4, roofY + 4.8, x + 4, roofY + 7, 'rgba(236,244,255,0.08)');
      }
    }
    // the train
    for (let i = 0; i < n; i++) {
      const cx = x0 + i * (coachW + gap), top = rail - ch - 0.6;
      c.fillStyle = tone('#EDE6D6'); c.beginPath(); c.roundRect(cx, top, coachW, ch, [1.6, 1.6, 0.4, 0.4]); c.fill();
      c.fillStyle = tone('#8E2F3C'); c.fillRect(cx, top + ch * 0.66, coachW, ch * 0.22);
      c.fillStyle = tone('#9AA0A6'); c.fillRect(cx + 0.5, top - 0.5, coachW - 1, 0.8);
      for (let k = 0; k < 5; k++) { c.fillStyle = dark ? rgba('#FFD98A', 0.9) : tone('#3A4656', 0.8); c.fillRect(cx + 4.4 + k * 3.4, top + ch * 0.22, 2.2, ch * 0.3); }
      c.fillStyle = tone('#2A2A30', 0.85);
      c.fillRect(cx + 1, top + ch * 0.18, 2.2, ch * 0.7); c.fillRect(cx + coachW - 3.2, top + ch * 0.18, 2.2, ch * 0.7);
      c.strokeStyle = rgba('#2A1E18', 0.55); c.lineWidth = 0.5; c.strokeRect(cx, top, coachW, ch);
      if (i % 3 === 1) {                                         // pantograph pressed up against the wire
        c.strokeStyle = tone('#3A3A40', 0.95); c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(cx + 8, top - 0.5); c.lineTo(cx + 12, wireY + 0.6); c.lineTo(cx + 16, top - 0.5); c.moveTo(cx + 9.5, wireY + 0.6); c.lineTo(cx + 14.5, wireY + 0.6); c.stroke();
      }
    }
    // cab ends: windscreen and destination board on both, white headlight leading, red tail lights trailing
    const top = rail - ch - 0.6, xL = x0, xR = x0 + trainLen - gap;
    for (const [ex, side] of [[xL, -1], [xR, 1]]) {
      const lead = side === heading;
      c.fillStyle = tone('#2A3440', 0.9); c.fillRect(side > 0 ? ex - 2.2 : ex + 0.4, top + ch * 0.18, 1.8, ch * 0.32);   // windscreen
      c.fillStyle = tone('#F2C230', 1); c.fillRect(side > 0 ? ex - 2.4 : ex + 0.4, top + 0.6, 2, 1.2);                    // destination board
      const ly = top + ch * 0.72, lx = side > 0 ? ex - 0.8 : ex + 0.8;
      if (lead) {
        c.fillStyle = dark ? 'rgba(255,246,220,1)' : 'rgba(255,250,236,0.95)'; c.beginPath(); c.arc(lx, ly, 0.9, 0, TAU); c.fill();
        if (dark) { const g = c.createRadialGradient(lx, ly, 0, lx, ly, 14); g.addColorStop(0, 'rgba(255,240,200,0.35)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(lx - 14, ly - 14, 28, 28); }
      } else {
        c.fillStyle = dark ? 'rgba(255,70,60,0.95)' : 'rgba(200,40,40,0.85)'; c.beginPath(); c.arc(lx, ly, 0.7, 0, TAU); c.fill();
      }
    }
    // passengers: waiting while the train is away, stepping to the doors and in while it stands
    const shirts = ['#C8473A', '#3B6EA5', '#E0A030', '#2E7D5B', '#F2ECE0', '#7A4C8C'];
    plats.forEach(([a, board, since], pi) => {
      const back = board > 0 ? 0 : clamp((since - 2) / 12, 0, 1);   // a new crowd gathers after it leaves
      for (let k = 0; k < 9; k++) {
        const px = a + 6 + k * (platLen - 12) / 8, seated = k % 4 === 0;
        let alpha = seated ? 1 : board > 0 ? clamp(1 - (board - k * 0.05) * 2.2, 0, 1) : back;
        if (alpha <= 0) continue;
        const door = x0 + Math.round((px - x0 - 0.8) / (coachW + gap)) * (coachW + gap) + 1.6;
        const x = board > 0 && !seated ? px + (door - px) * clamp(board * 2.5 - k * 0.1, 0, 1) : px;
        c.globalAlpha = alpha;
        const ph = seated ? 5.6 : 8, feet = rail + 1.4;
        if (seated) this.rectLTRB(px - 4, feet - 3, px + 4, feet - 2, tone('#6A4A38', 1));   // bench
        c.fillStyle = tone(shirts[(k + pi * 3) % shirts.length], 1); c.fillRect(x - 1.2, feet - ph * 0.9, 2.4, ph * 0.5);
        c.fillStyle = tone('#2A2230', 0.9); c.fillRect(x - 0.7, feet - ph * 0.4, 1.4, ph * 0.4);
        c.fillStyle = tone('#6A4A38', 1); c.beginPath(); c.arc(x, feet - ph, 1.1, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
      this.rectLTRB(a, rail + 0.9, a + platLen, rail + 2.6, tone('#B8AE9C', 1));   // platform
      this.rectLTRB(a, rail + 0.9, a + platLen, rail + 1.4, tone('#E8C020', 1));   // yellow safety line
    });
    this.line(l - 6, wireY, rr + 6, wireY, tone('#2A2A30', 0.75), 0.6);           // the contact wire, over everything
    this.line(l - 6, wireY - 3.3, rr + 6, wireY - 3.3, tone('#2A2A30', 0.4), 0.4);  // and its catenary above
  }

  /** Flamingos in the shallows under the Sea Link: they wander and feed, and now and then one
   *  takes off, loops over the bay and lands back. Still, one leg up, at night. */
  paintWaders(c, t) {
    if (this.simple) return;
    const dark = this.model.darkSky, W = this.w, H = this.h;
    const tone = hex => rgba(lerpColor(hex, this.base, dark ? 0.6 : 0.12), 0.95);
    const pink = tone('#F29AAE'), deep = tone('#D9607E'), leg = tone('#C77C8C'), ink = rgba('#2A2230', 0.8);
    const birds = [[0.098, 0.988], [0.106, 0.982], [0.113, 0.991], [0.121, 0.984], [0.129, 0.989], [0.139, 0.983], [0.146, 0.99], [0.158, 0.986], [0.205, 0.99]];
    const FLY = 26, AIR = 9, cycle = Math.floor(t / FLY), inAir = !dark && t % FLY < AIR ? cycle % birds.length : -1;
    c.lineCap = 'round';
    birds.forEach(([xf, yf], i) => {
      const s = 1 + (yf - 0.98) * 6, home = W * xf, feet = H * yf;
      if (i === inAir) {                                       // the one in flight
        const u = (t % FLY) / AIR, dir = cycle % 2 ? 1 : -1;
        const x = home + Math.sin(u * TAU) * W * 0.05 * dir, y = feet - 7 * s - Math.sin(u * Math.PI) * H * 0.05;
        const face = Math.cos(u * TAU) * dir >= 0 ? 1 : -1, flap = Math.sin(t * 9) * 3.2 * s;
        c.strokeStyle = leg; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(x - face * 2 * s, y); c.lineTo(x - face * 9 * s, y + 0.8); c.stroke();      // legs trail behind
        c.strokeStyle = pink; c.lineWidth = 1 * s;
        c.beginPath(); c.moveTo(x + face * 2 * s, y - 0.3); c.lineTo(x + face * 8 * s, y - 1); c.stroke();   // neck stretched out
        c.fillStyle = pink; c.beginPath(); c.arc(x + face * 8.6 * s, y - 1.1, 0.9 * s, 0, TAU); c.fill();
        c.strokeStyle = ink; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + face * 9.2 * s, y - 1); c.lineTo(x + face * 10.6 * s, y); c.stroke();
        c.fillStyle = pink; c.beginPath(); c.ellipse(x, y, 2.8 * s, 1.3 * s, 0, 0, TAU); c.fill();
        for (const side of [-1, 1]) {                           // wings: pink with black flight feathers
          c.strokeStyle = deep; c.lineWidth = 1.6 * s;
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + side * 1.5, y - flap * 0.6, x + side * 2.5, y - flap); c.stroke();
          c.strokeStyle = ink; c.lineWidth = 1.2 * s;
          c.beginPath(); c.moveTo(x + side * 2.3, y - flap * 0.92); c.lineTo(x + side * 3, y - flap * 1.15); c.stroke();
        }
        return;
      }
      const wander = dark ? 0 : Math.sin(t * 0.06 + i * 1.7) * 7, x = home + wander;
      const face = dark ? (i % 3 ? 1 : -1) : (Math.cos(t * 0.06 + i * 1.7) >= 0 ? 1 : -1);
      const stride = dark ? 0 : Math.sin(t * 1.5 + i) * 0.8;
      const dip = dark ? 0 : Math.max(0, Math.sin(t * 0.35 + i * 2.3) * 1.6 - 0.6);     // head down to feed for a few seconds
      const bodyY = feet - 7 * s;
      c.strokeStyle = leg; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(x, bodyY + 1); c.lineTo(x + stride, feet);
      if (dark) { c.moveTo(x + 0.6, bodyY + 1); c.lineTo(x + 1.8, bodyY + 3); }      // one leg tucked up asleep
      else { c.moveTo(x + 0.6, bodyY + 1); c.lineTo(x + 0.6 - stride, feet); }
      c.stroke();
      c.fillStyle = pink; c.beginPath(); c.ellipse(x, bodyY, 2.6 * s, 1.5 * s, 0.15 * face, 0, TAU); c.fill();
      c.fillStyle = deep; c.beginPath(); c.ellipse(x - face * 1.2 * s, bodyY + 0.2, 1.1 * s, 0.7 * s, 0, 0, TAU); c.fill();
      const nx = x + face * 1.8 * s, hx = nx + face * (1 + dip * 1.2) * s, hy = bodyY - (5 - dip * 4.5) * s;
      c.strokeStyle = pink; c.lineWidth = 0.9 * s;
      c.beginPath(); c.moveTo(nx, bodyY - 0.5); c.quadraticCurveTo(nx - face * 1.5 * s, bodyY - 3 * s, hx, hy); c.stroke();
      c.fillStyle = pink; c.beginPath(); c.arc(hx, hy, 0.9 * s, 0, TAU); c.fill();
      c.strokeStyle = ink; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(hx + face * 0.6, hy); c.lineTo(hx + face * 1.8, hy + 0.9); c.stroke();
      c.strokeStyle = rgba(lerpColor('#F29AAE', this.base, 0.4), 0.25); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x - 2, feet + 1.5); c.lineTo(x + 2, feet + 1.5); c.stroke();
      const ry = 2 * feet - bodyY;                                              // reflection, mirrored at the feet
      c.globalAlpha = 0.22;
      c.strokeStyle = leg; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x, feet); c.lineTo(x + 0.4, ry - 1); c.stroke();
      c.fillStyle = pink; c.beginPath(); c.ellipse(x + 0.4, ry, 2.6 * s, 1.2 * s, 0, 0, TAU); c.fill();
      c.globalAlpha = 1;
    });
  }



  buildBank(specs) {
    const p = new P();
    for (const b of specs) p.rect(b.xFrac * this.w, this.h * (1 - b.hFrac), (b.xFrac + b.wFrac) * this.w, this.h);
    return p;
  }

  buildSkyline() {
    const sw = this.w, sh = this.h;
    const path = new P();
    for (const b of SKYLINE) {
      const bx = b.xFrac * sw, bw = b.wFrac * sw, top = sh * (1 - b.hFrac);
      path.rect(bx, top, bx + bw, sh);
      if (b.setback) { const inset = bw * 0.22; path.rect(bx + inset, this.roofY(b), bx + bw - inset, top); }
      const f = this.furniture(b);
      if (f.cap) path.rect(...f.cap);
      if (f.tank) path.rrect(...f.tank, 1.5);
      if (f.antenna) path.rect(...f.antenna);
    }
    this.planMarks();
    return path;
  }

  /** Rooftop furniture as [l,t,r,b] rects; seeded so silhouette and paint agree. */
  furniture(b) {
    const sw = this.w, sh = this.h;
    const bx = b.xFrac * sw, bw = b.wFrac * sw;
    let roof = sh * (1 - b.hFrac), l = bx, r = bx + bw;
    if (b.setback) { roof = this.roofY(b); l += bw * 0.22; r -= bw * 0.22; }
    const rw = r - l;
    const rnd = new Rnd(b.seed + 1);
    const f = {};
    if (b.cap) {
      const cw = rw * (0.30 + rnd.nextDouble() * 0.25), cx = l + rw * (0.15 + rnd.nextDouble() * 0.50);
      f.cap = [cx, roof - sh * 0.008, cx + cw, roof];
    }
    if (b.tank) {
      const tx = l + rw * (0.55 + rnd.nextDouble() * 0.25);
      f.tank = [tx, roof - 5, tx + Math.min(7, rw * 0.22), roof];
    }
    if (b.antenna) {
      const ax = l + rw * (0.20 + rnd.nextDouble() * 0.30), ah = sh * (0.010 + rnd.nextDouble() * 0.008);
      f.antenna = [ax, roof - ah, ax + 1.2, roof + 2];
    }
    return f;
  }

  deckY() { return this.h * 0.948; }

  /** Where the watercolour landmarks stand; the painting happens in paintMarks. */
  planMarks() {
    const sw = this.w, sh = this.h, deckY = this.deckY();
    this.pylonTips = [];
    const cables = new Path2D(), pylons = [];
    cables.moveTo(0, deckY - 2.5); cables.lineTo(sw * 0.280, deckY - 2.5);
    for (const pf of [0.072, 0.186]) {
      const cx = sw * pf, topY = sh * 0.868;
      pylons.push({ cx, topY, legW: sw * 0.0042 });
      this.pylonTips.push([cx, topY]);
      for (const k of [0.016, 0.026, 0.036, 0.046, 0.056]) {
        cables.moveTo(cx, topY + 2); cables.lineTo(sw * (pf - k), deckY);
        cables.moveTo(cx, topY + 2); cables.lineTo(sw * (pf + k), deckY);
      }
    }
    this.cablePath = cables;
    this.seaGeom = { deckY, deckH: sh * 0.006, piers: [0.024, 0.048, 0.218, 0.242].map(f => sw * f), pylons };
    const rj = rajabaiPlan(sw * 0.812, sh, sh * 0.19);
    this.rajabai = { cx: sw * 0.812, h: sh * 0.19 };
    this.clockPos = rj.clock;
    this.clockR = rj.clockR;
    this.beaconPos = [sw * 0.311, sh * (1 - 0.22 * 1.2)];
  }

  /** Static watercolour landmarks; returns nothing, keeps window polygons for the live lights. */
  paintMarks(cc) {
    const W = this.w, H = this.h, g = this.seaGeom, wins = [];
    wins.push(...paintSeaLinkWC(cc, W, H, g.deckY, g.deckH, g.piers, g.pylons));
    wins.push(...paintWorldOne(cc, W * 0.300, H, W * 0.022, H * 0.22).wins);
    wins.push(...paintAntilia(cc, W * 0.690, H, W * 0.024, H * 0.165));
    wins.push(...paintTwin(cc, W * 0.746, H, W * 0.018, H * 0.16, 61));
    wins.push(...paintTwin(cc, W * 0.783, H, W * 0.018, H * 0.16, 62));
    wins.push(...paintRajabai(cc, this.rajabai.cx, H, this.rajabai.h));
    paintMill(cc, W, H);
    wins.push(...paintConstruction(cc, W * 0.040, W * 0.020, H * 0.868, H));
    wins.push(...paintDecoRow(cc, W * 0.333, W * 0.376, H, H));
    wins.push(...paintCST(cc, W * 0.628, H, W * 0.058));
    wins.push(...paintBSE(cc, W * 0.716, H, W * 0.022, H * 0.175));
    paper(cc, 0, H * 0.72, W, H * 0.28, rng(8), 0.08);
    this.tintLayer(cc);
    this.markWins = prepWindows(wins);
  }

  /** Pigment pooling, granulation and paper over a flat layer, so the filler matches the landmarks. */
  watercolourFinish(cc, seed) {
    const W = this.w, H = this.h, r = rng(seed), top = H * 0.72;
    blooms(cc, 0, top, W, H - top, r, 40, [[214, 150, 90], [120, 140, 170], [200, 110, 80], [150, 170, 140]]);
    granulate(cc, 0, top, W, H - top, 'rgb(70,60,60)', r, 0.04, 0.14);
    paper(cc, 0, top, W, H - top, r, 0.1);
  }

  /** Street-level life on the plain blocks: awnings, balconies, AC units, roof gardens, tarps, washing. */
  decorate(c, main, b, l, r, top, floorH) {
    const rnd = new Rnd(b.seed + 9), dark = this.model.darkSky, H = this.h, w = r - l, fr = r - Math.max(2, w * 0.2);
    const tone = (hex, a) => rgba(lerpColor(hex, this.base, dark ? 0.6 : 0.2), a);
    const bright = ['#C8473A', '#2F6FA5', '#E0A030', '#2E7D5B', '#F2ECE0'];
    if (main) {
      if (rnd.nextDouble() < 0.7) {                              // striped shop awning at street level
        const col = bright[rnd.nextInt(4)], y = H - 7;
        for (let x = l + 1; x < fr - 1; x += 3) this.rectLTRB(x, y, Math.min(x + 1.5, fr - 1), y + 2.5, tone(col, 0.9));
        this.rectLTRB(l + 1, y, fr - 1, y + 0.7, tone(col, 0.9));
      }
      if (b.kind !== 1 && floorH > 4 && rnd.nextDouble() < 0.6) {  // balcony rails
        for (let y = top + floorH; y < H - 8; y += floorH) this.rectLTRB(l + w * 0.1, y - 1.6, fr - w * 0.1, y - 1.0, tone('#F4EEE2', 0.55));
      }
      for (let k = 0; k < 3; k++) if (rnd.nextDouble() < 0.5) {   // AC units
        const x = l + 1 + rnd.nextDouble() * Math.max(1, fr - l - 4), y = top + 3 + rnd.nextDouble() * Math.max(1, H - top - 12);
        this.rectLTRB(x, y, x + 2.6, y + 1.8, tone('#D8D4CC', 0.85));
      }
      if (rnd.nextDouble() < 0.3) for (let k = 0; k < 3; k++) this.circle(l + w * (0.2 + 0.3 * k), top - 1, 1.6, tone('#5E8E5A', 0.9));   // roof garden
    } else {
      const roll = rnd.nextDouble();
      if (roll < 0.3) this.rectLTRB(l, top - 1.5, r, top + 1, tone('#2F7FC1', 0.9));                     // monsoon tarpaulin
      else if (roll < 0.6) this.poly([[l - 1, top + 1], [(l + r) / 2, top - 3], [r + 1, top + 1]], tone('#B8603E', 0.9));   // clay tiles
      if (rnd.nextDouble() < 0.4) {                               // washing on the line
        const y = top + (H - top) * 0.4;
        this.line(l, y, r, y, tone('#2A2230', 0.4), 0.4);
        for (let x = l + 1; x < r - 1; x += 2.2) this.rectLTRB(x, y, x + 1.4, y + 2, tone(bright[rnd.nextInt(5)], 0.9));
      }
    }
  }

  /** Rain trees and the odd palm along the streets, in the stretches the phone doesn't cover. */
  paintStreetTrees(cc) {
    const W = this.w, H = this.h, dark = this.model.darkSky, r = rng(29);
    const greens = ['#4E7A52', '#6E9A5E', '#3E6646'].map(g => lerpColor(g, this.base, dark ? 0.6 : 0.22));
    const trunk = rgba(lerpColor('#5A4636', this.base, dark ? 0.6 : 0.2), 0.9);
    for (const [a, b] of [[0.27, 0.37], [0.63, this.harbourPlan().waterL / W]]) {
      for (let x = W * a; x < W * b; x += 14 + r() * 22) {
        const s = H * (0.016 + r() * 0.012), base = H - r() * 3;
        if (r() < 0.2) {                                         // a palm
          cc.strokeStyle = trunk; cc.lineWidth = 1.1; cc.beginPath(); cc.moveTo(x, base); cc.quadraticCurveTo(x + s * 0.2, base - s, x + s * 0.3, base - s * 1.8); cc.stroke();
          cc.strokeStyle = rgba(greens[1], 0.9);
          for (let i = 0; i < 6; i++) { const ang = Math.PI * (0.05 + 0.9 * i / 5); cc.beginPath(); cc.moveTo(x + s * 0.3, base - s * 1.8); cc.quadraticCurveTo(x + s * 0.3 + Math.cos(ang) * s * 0.4, base - s * 2.1, x + s * 0.3 + Math.cos(ang) * s * 0.75, base - s * 1.75 + (1 - Math.sin(ang)) * s * 0.3); cc.stroke(); }
          continue;
        }
        cc.fillStyle = trunk; cc.fillRect(x - 0.6, base - s * 0.9, 1.2, s * 0.9);
        for (let j = 0; j < 4; j++) {
          const bx = x + r.g() * s * 0.5, by = base - s * (1.0 + r() * 0.5), br = s * (0.4 + r() * 0.25);
          const pts = Array.from({ length: 10 }, (_, i) => [bx + Math.cos(i / 10 * 6.283) * br, by + Math.sin(i / 10 * 6.283) * br * 0.75]);
          wash(cc, pts, greens[j % 3], r, { layers: 2, alpha: 0.4, jitter: br * 0.2, edge: 0.25, solid: 0.7 });
        }
      }
    }
  }

  tintLayer(cc) {
    cc.save(); cc.globalCompositeOperation = 'source-atop';
    cc.fillStyle = rgba(this.base, this.model.darkSky ? 0.55 : 0.12); cc.fillRect(0, 0, this.w, this.h);
    cc.restore();
  }

  // ---------------------------------------------------------- facades
  paintBuildingRelief(c, specs, clipPath, main) {
    const dark = this.model.darkSky, base = this.base;
    const facades = ['#F0DDB8', '#B3B6C2', '#D0704F', '#3F9AB0', '#6A82A8', '#E0A8A8', '#F2E2C4'];
    const op = dark ? 0.88 : 0.80;
    const shade = '#26305C';
    const slabLight = rgba('#FFFFFF', dark ? 0.10 : 0.16);
    const slabShadow = rgba(shade, 0.20);
    const rim = dark ? rgba('#FFE0B0', 0.16) : rgba('#FFFFFF', 0.32);
    const ink = rgba('#141A33', dark ? 0.30 : 0.42);
    const mullion = rgba('#FFFFFF', 0.10);
    const stain = 'rgba(0,0,0,0.09)';
    const core = rgba('#FFFFFF', 0.07);
    const mast = 'rgba(0,0,0,0.35)';
    const castShadow = rgba(shade, 0.22);
    const extras = [];
    c.save();
    c.clip(clipPath);

    const block = (col, l, top, r, bottom, kind = 0, floorH = 0, seed = 0) => {
      const sideW = Math.max(2, (r - l) * 0.20), fr = r - sideW;
      this.rectLTRB(l, top, fr, bottom, rgba(col, op));
      if (kind === 1) {
        const g = c.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, rgba('#FFFFFF', dark ? 0.10 : 0.30)); g.addColorStop(1, 'rgba(0,0,0,0.18)');
        this.rectLTRB(l, top, fr, bottom, g);
        for (let x = l + 3.5; x < fr; x += 7) this.rect(x, top, 0.7, bottom - top, mullion);
        const w = fr - l;
        c.save(); c.beginPath(); c.rect(l, top, fr - l, bottom - top); c.clip();
        this.poly([[l - w * 0.2, top], [l + w * 0.25, top], [l + w * 1.05, bottom], [l + w * 0.6, bottom]], rgba('#FFFFFF', dark ? 0.06 : 0.16));
        this.poly([[l + w * 0.05, top], [l + w * 0.16, top], [l + w * 0.96, bottom], [l + w * 0.85, bottom]], rgba('#FFFFFF', dark ? 0.10 : 0.30));
        c.restore();
      } else {
        if (kind === 0 && seed % 5 < 2) this.rectLTRB(l + (fr - l) * 0.08, top, l + (fr - l) * 0.22, bottom, core);
        if (floorH > 0) {
          for (let y = top + floorH; y < bottom - 2; y += floorH) {
            this.rectLTRB(l, y, fr, y + 0.9, slabLight);
            this.rectLTRB(l, y + 0.9, fr, y + 1.8, slabShadow);
          }
        }
        if (kind === 2) {
          const rnd = new Rnd(seed + 5);
          for (let i = 0; i < 3; i++) {
            const x = l + (fr - l) * rnd.nextDouble();
            this.rect(x, top, 1.2, (bottom - top) * (0.25 + rnd.nextDouble() * 0.35), stain);
          }
        }
      }
      this.rectLTRB(fr, top, r, bottom, rgba(lerpColor(col, shade, dark ? 0.58 : 0.48), op));
      this.rectLTRB(l, top, r, top + 1.6, rgba(lerpColor(col, '#FFFFFF', 0.30), op));
      this.rectLTRB(l, top + 1.6, r, top + 2.6, slabShadow);
      this.rectLTRB(l, top, l + 1.0, bottom, rim);
      this.rectLTRB(fr - 0.3, top, fr + 0.4, bottom, ink);
      this.rectLTRB(r, top + 3, r + (r - l) * 0.30, bottom, castShadow);
    };

    for (const b of specs) {
      const rnd = new Rnd(b.seed + 2);
      let col = facades[rnd.nextInt(facades.length)];
      if (b.kind === 1) col = '#5F8FA8';
      col = lerpColor(col, base, dark ? 0.62 : 0.30);
      const l = b.xFrac * this.w, r = l + b.wFrac * this.w, top = this.h * (1 - b.hFrac);
      const floorH = 2 * (this.h - top) / (2 * b.rows + 1);
      block(col, l, top, r, this.h, b.kind, floorH, b.seed);
      extras.push([b, l, r, top, floorH]);
      if (b.setback) {
        const inset = (r - l) * 0.22;
        block(col, l + inset, this.roofY(b), r - inset, top, b.kind, floorH, b.seed);
        this.rectLTRB(l, top, r, top + 2.5, slabShadow);
      }
      const f = this.furniture(b);
      if (f.cap) block(col, ...f.cap);
      if (f.tank) {
        const [tl, tt, tr, tb] = f.tank;
        c.beginPath(); c.roundRect(tl, tt, tr - tl, tb - tt, 1.5); c.fillStyle = rgba(lerpColor(col, '#000000', 0.25), op); c.fill();
        this.rect(tl + 1, tt + 0.8, 1.2, tb - tt - 1.6, 'rgba(255,255,255,0.25)');
      }
      if (f.antenna) this.rectLTRB(...f.antenna, mast);
    }
    c.restore();
    for (const e of extras) this.decorate(c, main, ...e);
  }

  // ------------------------------------------------------------- sea link
  paintSeaLink(c, t, base) {
    const dark = this.model.darkSky, W = this.w, H = this.h;
    this.paintDeckTraffic(c, t);
    if (!dark) return;
    this.paintTricolor(c);
    const deckY = this.deckY(), lampC = '#FFE2A8';
    c.save(); c.beginPath(); c.rect(W * (0.040 + 0.020 * 1.55) + 4, deckY + 2, W * 0.224 - W * (0.040 + 0.020 * 1.55) - 4, H); c.clip();   // open water only
    for (const g of SEA_GLINTS) {
      const tw = 0.5 + 0.5 * Math.sin(t * g.speed + g.phase);
      const x = W * g.xFrac + Math.sin(t * 0.12 + g.phase * 3) * 6, y = H * g.yFrac;
      this.line(x, y, x + g.len, y, rgba('#FFFFFF', 0.028 + 0.075 * tw), 1, 'round');
    }
    for (let i = 0; i < 17; i++) {
      const x = W * (0.012 + i * 0.0135), sway = Math.sin(t * 0.9 + i * 1.3);
      this.line(x + sway * 1.2, deckY + H * 0.010, x - sway * 1.2, deckY + H * 0.034, rgba(lampC, 0.05 + 0.03 * sway), 1.6, 'round');
    }
    c.restore();
    for (let i = 0; i < 17; i++) this.circle(W * (0.012 + i * 0.0135), deckY - 3.5, 0.9, rgba(lampC, 0.70));
    this.pylonTips.forEach(([px, py], i) => {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 4.7 + i * PI), 4);
      this.circle(px, py, 3.0, rgba('#FF6B6B', 0.10 * pulse));
      this.circle(px, py, 1.1, rgba('#FF8A8A', 0.25 + 0.50 * pulse));
      this.line(px, deckY + H * 0.012, px, deckY + H * 0.045, rgba('#FF8A8A', 0.07 * pulse), 1.6, 'round');
    });
  }

  paintDeckTraffic(c, t) {
    const dark = this.model.darkSky, hour = new Date().getHours();
    const rush = (hour >= 8 && hour <= 11) || (hour >= 18 && hour <= 22);
    const cars = rush ? 9 : (hour >= 1 && hour <= 5 ? 2 : 5);
    for (let i = 0; i < cars; i++) {
      const period = 9 + (i * 2.9) % 7, crossing = 6.5 + (i * 0.83) % 2.5;
      const local = (t + i * 4.1) % period;
      if (local >= crossing) continue;
      const f = local / crossing, ltr = i % 2 === 0;
      const xf = ltr ? -0.01 + f * 0.255 : 0.245 - f * 0.255;      // the whole deck: in from behind the construction site, out behind the mill
      const x = this.w * xf, y = this.deckY() - 2;
      const fade = 1;
      if (x > this.w * 0.2405) continue;                              // gone behind the mill shed
      if (dark) {
        const col = ltr ? '#FFE9B8' : '#FF7A6B';
        this.circle(x, y, 2.6, rgba(col, 0.10 * fade));
        this.circle(x, y, 1.0, rgba(col, 0.75 * fade));
      } else {
        c.beginPath(); c.roundRect(x - 2.25, y - 1.1, 4.5, 2.2, 1); c.fillStyle = rgba('#33415C', 0.50 * fade); c.fill();
      }
    }
  }

  paintTricolor(c) {
    const now = new Date(), mo = now.getMonth() + 1, d = now.getDate();
    if (!((mo === 8 && d === 15) || (mo === 1 && d === 26))) return;
    const cs = ['#FF9933', '#FFFFFF', '#138808'];
    for (let i = 0; i < 3; i++) {
      const r = this.w * 0.045;
      this.radial(this.w * (0.075 + 0.055 * i), this.deckY() - this.h * 0.020, r, [rgba(cs[i], 0.20), rgba(cs[i], 0)], null, 1, 0.45);
    }
  }

  /** A cruise liner far out, sailing slowly behind the Sea Link: hull on the water, the bridge in front. */
  paintCruise(c, t) {
    const dark = this.model.darkSky, W = this.w, H = this.h;
    const tone = (hex, a = 1) => rgba(lerpColor(hex, this.base, dark ? 0.65 : 0.45), a);   // far out: the haze mutes it
    const period = 240, crossing = 200, local = t % period;
    if (local >= crossing) return;
    const ltr = Math.floor(t / period) % 2 === 0, f = local / crossing, L = 74, S = 0.42, Ls = L * S;   // drawn small: it's far out at sea
    const x = ltr ? -Ls + (W * 0.3 + Ls) * f : W * 0.3 - (W * 0.3 + Ls) * f;    // enters and leaves behind the headlands
    const wl = H * 0.965;                                                        // waterline, just under the bridge, well behind the flamingos
    c.save(); c.translate(x, wl); c.scale(S, S);
    c.save(); if (!ltr) { c.translate(L, 0); c.scale(-1, 1); }
    c.fillStyle = tone('#1E2C48'); c.beginPath(); c.moveTo(0, -2); c.lineTo(L, -2); c.lineTo(L - 4, 1.5); c.lineTo(3, 1.5); c.closePath(); c.fill();   // dark bottom
    c.fillStyle = tone('#F4F2EC'); c.beginPath(); c.moveTo(0, -7); c.lineTo(L - 6, -7); c.lineTo(L, -3.5); c.lineTo(L, -2); c.lineTo(0, -2); c.closePath(); c.fill();   // white hull, raked bow
    const decks = [[6, L - 12, -10], [10, L - 18, -13], [14, L - 26, -16]];
    for (const [a, b, y] of decks) { c.fillStyle = tone('#FAF8F2'); c.fillRect(a, y, b - a, 3); }
    c.fillStyle = tone('#2F6FA5'); c.fillRect(L * 0.32, -21, 5, 5); c.fillStyle = tone('#1E2C48'); c.fillRect(L * 0.32, -21, 5, 1.2);   // funnel
    for (const [a, b, y] of [[3, L - 8, -5], ...decks.map(([a, b, y]) => [a + 1, b - 1, y + 1])]) {      // rows of cabin windows
      for (let wx = a; wx < b; wx += 2.2) {
        c.fillStyle = dark ? (Math.sin(wx * 7.1 + y) > -0.3 ? 'rgba(255,220,150,0.9)' : tone('#3A4656', 0.6)) : tone('#5A6878', 0.6);
        c.fillRect(wx, y, 1.2, 1);
      }
    }
    c.restore();
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(ltr ? L - 8 : 0, 1.2, 10, 1.4);   // bow wave
    for (let k = 0; k < 3; k++) {                                                   // its reflection, broken by the swell
      c.fillStyle = tone('#F4F2EC', 0.2 - k * 0.05);
      c.fillRect(4 + k * 3 + Math.sin(t * 1.3 + k) * 1.5, 2.5 + k * 2.4, L - 12 - k * 10, 1.4);
    }
    c.restore();
  }

  paintCrane(c, t, base) {
    const sw = this.w, sh = this.h, dark = this.model.darkSky;
    const bx = sw * 0.040, bw = sw * 0.020, top = sh * 0.868;
    const frame = rgba(lerpColor('#C9922E', base, dark ? 0.5 : 0.12), 0.9), slab = rgba(lerpColor('#8A8378', base, dark ? 0.5 : 0.12), 0.9);
    const rebar = 'rgba(60,50,46,0.6)';
    const railX = bx + bw + 1.5;
    this.rect(railX, top, 0.8, sh - top, rebar);
    const cageY = top + (sh - top) * (0.5 + 0.42 * Math.sin(t * 0.08));
    this.rect(railX - 1.5, cageY, 3.8, 4.5, rgba('#E0B040', 0.8));
    const mastX = bx + bw + sw * 0.006, mastW = 2.4, mastTop = top - sh * 0.050;
    this.line(mastX - mastW, sh, mastX - mastW, mastTop, frame, 1);
    this.line(mastX + mastW, sh, mastX + mastW, mastTop, frame, 1);
    for (let y = mastTop; y < sh; y += 5) this.line(mastX - mastW, y, mastX + mastW, y + 5, frame, 0.5);
    const reach = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.045));
    const jib = sw * 0.034 * reach;
    const tip = [mastX + jib, mastTop], tail = [mastX - jib * 0.38, mastTop], apex = [mastX, mastTop - sh * 0.014];
    const lerpP = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    this.line(...tail, ...tip, frame, 1);
    this.line(tail[0], tail[1] - 2.5, tip[0], tip[1] - 2.5, frame, 0.5);
    for (let i = 0; i < 8; i++) {
      const a = lerpP(tail, tip, i / 8), b = lerpP(tail, tip, (i + 1) / 8);
      this.line(a[0], a[1], b[0], b[1] - 2.5, frame, 0.5);
    }
    this.line(mastX, mastTop, ...apex, frame, 1);
    this.line(...apex, ...lerpP(tail, tip, 0.78), frame, 0.5);
    this.line(...apex, ...tail, frame, 0.5);
    this.rect(tail[0] - 2.5, tail[1] + 0.5, 5, 4, slab);
    const trolley = lerpP([mastX, mastTop], tip, 0.7);
    const hy = mastTop + sh * (0.020 + 0.012 * Math.sin(t * 0.03 + 1));
    const swing = Math.sin(t * 0.6) * 1.2;
    this.line(...trolley, trolley[0] + swing, hy, frame, 0.5);
    this.rect(trolley[0] + swing - 3.5, hy + 0.25, 7, 2.5, slab);
    if (dark) {
      const blink = Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 2.7), 6);
      this.circle(...apex, 1.3, rgba('#FF8A8A', 0.5 * blink));
    }
    this.paintSiteWorkers(c, t, bx, bw, top, dark, base);
  }

  /** The people building it: walking the open floors, a load on the head, welding, hammering, climbing. */
  paintSiteWorkers(c, t, bx, bw, top, dark, base) {
    if (this.simple) return;
    const floorH = this.h * 0.011, tone = (hex, a = 1) => rgba(lerpColor(hex, base, dark ? 0.45 : 0.1), a);
    const helmets = ['#F2C230', '#E8762C', '#F4F2EC', '#F2C230', '#3B6EA5'];
    const person = (x, feet, k, step = 0, arm = null, load = false) => {
      c.strokeStyle = tone('#2A2420', 0.9); c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(x, feet - 2); c.lineTo(x - step, feet); c.moveTo(x, feet - 2); c.lineTo(x + step, feet); c.stroke();
      c.fillStyle = tone(['#3B6EA5', '#C8473A', '#6A6A5A', '#E0A030', '#7A4C8C'][k % 5]); c.fillRect(x - 0.9, feet - 4.4, 1.8, 2.6);
      c.fillStyle = tone('#6A4A38'); c.beginPath(); c.arc(x, feet - 5.2, 0.8, 0, TAU); c.fill();
      c.fillStyle = tone(helmets[k % 5]); c.beginPath(); c.arc(x, feet - 5.4, 0.9, Math.PI, TAU); c.fill();
      if (arm) { c.strokeStyle = tone('#6A4A38', 0.9); c.lineWidth = 0.5; c.beginPath(); c.moveTo(x, feet - 4); c.lineTo(...arm); c.stroke(); }
      if (load) { c.fillStyle = tone('#8A8378'); c.beginPath(); c.ellipse(x, feet - 6.6, 1.6, 0.7, 0, 0, TAU); c.fill(); }   // a pan of mortar on the head
    };
    const inL = bx + 2.5, inW = bw - 5;
    [[1, 0.0, true], [2, 2.1, false], [4, 4.2, false]].forEach(([fl, ph, load], k) => {      // walking the floors
      const u = 0.5 + 0.5 * Math.sin(t * 0.12 + ph), feet = top + floorH * (fl + 1) - 0.1;
      const x = inL + inW * u, step = Math.sin(t * 4 + ph) * 0.7;
      person(x, feet, k, step, load ? [x + 1, feet - 6.4] : null, load);
    });
    {                                                                                         // hammering on the top slab
      const x = bx + bw * 0.25, feet = top, hit = Math.abs(Math.sin(t * 3.2));
      person(x, feet, 3, 0.4, [x + 1.6, feet - 5 + hit * 2.2]);
      c.fillStyle = tone('#3A3A40'); c.fillRect(x + 1.2, feet - 5.6 + hit * 2.2, 1.4, 0.8);
    }
    {                                                                                         // welding on a column: sparks in bursts
      const x = bx + bw * 0.67 + 2.5, feet = top + floorH * 3 - 0.1;
      person(x, feet, 4, 0.3, [x - 1.6, feet - 3.6]);
      if (Math.sin(t * 1.3) > -0.2) for (let i = 0; i < 4; i++) {
        const a = t * 17 + i * 2.4, rr = 0.8 + ((t * 9 + i * 3.1) % 2.2);
        c.fillStyle = `rgba(255,${200 + i * 12},${110 + i * 20},${dark ? 0.95 : 0.85})`;
        c.fillRect(x - 2.2 + Math.cos(a) * rr, feet - 3.6 + Math.abs(Math.sin(a)) * rr, 0.6, 0.6);
      }
      if (dark) this.circle(x - 2.2, feet - 3.6, 3, 'rgba(170,210,255,0.25)');
    }
    {                                                                                         // climbing the bamboo scaffold
      const v = 0.5 + 0.5 * Math.sin(t * 0.05), feet = top + floorH * (2 + v * 5);
      person(bx - 1.5, feet, 0, 0, [bx - 1.5, feet - 6.4 - Math.abs(Math.sin(t * 2)) * 0.8]);
    }
  }

  paintNecklace(c, t) {
    const amber = '#FFC77D', n = 32;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const x = this.w * (0.03 + 0.94 * f), y = this.h * (0.982 - 0.012 * Math.sin(f * PI));
      const tw = 0.75 + 0.25 * Math.sin(t * 0.9 + i * 1.7);
      this.circle(x, y, 3.6, rgba(amber, 0.10 * tw));
      this.circle(x, y, 1.1, rgba(amber, 0.60 * tw));
      this.line(x, y + 3, x, y + 8 + 3 * tw, rgba(amber, 0.07 * tw), 1.4, 'round');
    }
  }

  paintWindows(c, t, specs, unlit = 0.45, scale = 1) {
    const warm = '#FFD98A', cool = '#DCE8FF', tv = '#8FBCFF';
    const dayGlass = rgba('#1E2A3A', 0.22);
    const dark = this.model.darkSky;
    for (const b of specs) {
      const bx = b.xFrac * this.w, bw = b.wFrac * this.w, bh = b.hFrac * this.h, top = this.h - bh;
      const cellW = bw / (2 * b.cols + 1), cellH = bh / (2 * b.rows + 1);
      const ww = Math.min(cellW, 3.5 * scale), wh = Math.min(cellH, 4.5 * scale);
      const rnd = new Rnd(b.seed);
      rnd.nextDouble();
      const office = b.kind === 1;
      for (let r = 0; r < b.rows; r++) {
        const floorOn = rnd.nextDouble() < 0.6;
        for (let col = 0; col < b.cols; col++) {
          const isUnlit = rnd.nextDouble() < (office ? 0.10 : unlit);
          const onAt = rnd.nextDouble() * 50;
          const bright = 0.30 + rnd.nextDouble() * 0.40;
          const cycle = 90 + rnd.nextDouble() * 150;
          const cyclePhase = rnd.nextDouble() * cycle;
          const kind = rnd.nextDouble();
          const x = bx + cellW * (2 * col + 1), y = top + cellH * (2 * r + 1);
          if (x > this.w * 0.236 && x < this.w * 0.302 && y > this.h * 0.918) continue;   // hidden behind the mill and its ground
          if (!dark) { if (!office) this.rect(x, y, ww, wh, dayGlass); continue; }
          if (isUnlit || (office && !floorOn)) continue;
          const fadeIn = clamp((t - onAt) / 4, 0, 1);
          if (fadeIn === 0) continue;
          const local = (t + cyclePhase) % cycle, darkStart = cycle * 0.85;
          let onF = 1;
          if (local > darkStart) {
            const into = local - darkStart, left = cycle - local;
            onF = into < 2 ? 1 - into / 2 : (left < 2 ? 1 - left / 2 : 0);
          }
          if (onF === 0) continue;
          const colr = office ? cool : kind < 0.72 ? warm : kind < 0.90 ? cool : tv;
          let op = bright * fadeIn * onF;
          if (!office && kind >= 0.90) op *= 0.55 + 0.45 * Math.sin(t * 5.3 + cyclePhase) * Math.sin(t * 1.7 + onAt);
          this.rect(x, y, ww, wh, rgba(colr, clamp(op, 0, 1)));
        }
      }
    }
  }

  // ---------------------------------------------------------- atmosphere
  paintRain(c, t, light) {
    const total = this.h + 60;
    RAIN.forEach((d, idx) => {
      if (light && (idx + 1) % 2 === 1) return;
      const y = (d.phase * total + t * d.speed) % total - 40, x = d.xFrac * this.w;
      this.line(x, y, x + 3.5, y + d.len, rgba('#FFFFFF', d.op), 1.2, 'round');
    });
  }

  paintSnow(c, t) {
    const total = this.h + 20;
    for (const f of SNOW) {
      const y = (f.phase * total + t * f.speed) % total - 10;
      const x = f.xFrac * this.w + Math.sin(t * f.swayFreq + f.phase * 7) * f.sway;
      this.circle(x, y, f.r, rgba('#FFFFFF', f.op));
    }
  }

  paintLightning(c, t) {
    const period = 16, dur = 0.55, local = t % period;
    if (local >= dur) return;
    const p = local / dur;
    const spike = (cc, w) => Math.max(0, 1 - Math.abs((p - cc) / w));
    const env = Math.max(spike(0.10, 0.10), 0.6 * spike(0.48, 0.16));
    this.rect(0, 0, this.w, this.h, rgba('#FFFFFF', 0.15 * env));
    if (p < 0.30) {
      const rnd = new Rnd(Math.floor(t / period) * 2477 + 19);
      let x = this.w * (0.30 + rnd.nextDouble() * 0.50), y = this.h * 0.16;
      const bolt = new Path2D(); bolt.moveTo(x, y);
      while (y < this.h * 0.80) {
        x += (rnd.nextDouble() - 0.5) * 44; y += this.h * (0.05 + rnd.nextDouble() * 0.06);
        bolt.lineTo(x, y);
      }
      c.lineCap = 'butt';
      c.strokeStyle = rgba('#BFD9FF', 0.22 * env); c.lineWidth = 5.5; c.stroke(bolt);
      c.strokeStyle = rgba('#FFFFFF', 0.80 * env); c.lineWidth = 2; c.stroke(bolt);
    }
  }

  paintMist(c, t) {
    const dim = this.model.darkSky ? 0.6 : 1;
    const fogBoost = this.weather && this.weather.foggy ? 2.2 : 1;
    for (let k = 0; k < 2; k++) {
      const baseY = this.h * (0.90 + 0.05 * k), amp = 10 + 6 * k, shift = t * (k === 0 ? 4 : -3);
      const topAt = x => baseY + amp * Math.sin((x + shift) * 0.006 + k * 2);
      c.beginPath(); c.moveTo(0, topAt(0));
      for (let i = 1; i <= 24; i++) { const x = this.w * i / 24; c.lineTo(x, topAt(x)); }
      c.lineTo(this.w, this.h); c.lineTo(0, this.h); c.closePath();
      const op = clamp(0.10 * (k === 0 ? 1 : 1.3) * dim * fogBoost, 0, 0.35);
      const g = c.createLinearGradient(0, baseY - amp, 0, this.h);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, rgba('#FFFFFF', op));
      c.fillStyle = g; c.fill();
    }
  }

  paintPigeons(c, t) {
    if (this.model.darkSky) return;
    const period = 33, dur = 3.2, local = t % period;
    if (local >= dur) return;
    const rnd = new Rnd(Math.floor(t / period) * 911 + 23);
    const b = VISIBLE_ROOFS[rnd.nextInt(VISIBLE_ROOFS.length)];
    const ox = (b.xFrac + b.wFrac / 2) * this.w, oy = this.h * (1 - b.hFrac);
    const p = local / dur, fade = Math.min(1, (1 - p) / 0.3);
    c.strokeStyle = rgba('#1B2A4A', 0.40 * fade); c.lineWidth = 1.2; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = PI * (0.20 + 0.60 * rnd.nextDouble()), sp = 55 + rnd.nextDouble() * 45;
      const side = i % 2 === 0 ? 1 : -1;
      const x = ox + Math.cos(a) * side * sp * p, y = oy - Math.sin(a) * sp * p;
      const flap = Math.sin(t * 14 + i * 2.1) * 2.2;
      c.beginPath(); c.moveTo(x - 3.5, y);
      c.quadraticCurveTo(x - 1.7, y - 2.5 - flap, x, y); c.quadraticCurveTo(x + 1.7, y - 2.5 - flap, x + 3.5, y);
      c.stroke();
    }
  }

  paintFlamingos(c, t, now) {
    if (this.model.darkSky) return;
    const mins = now.getHours() * 60 + now.getMinutes();
    if (mins < 345 || mins > 435) return;
    const period = 65, crossing = 30, local = t % period;
    if (local >= crossing) return;
    const rnd = new Rnd(Math.floor(t / period) * 3301 + 31);
    const yBase = this.h * (0.50 + rnd.nextDouble() * 0.18);
    const head = this.w + 60 - (this.w + 160) * (local / crossing);
    const col = rgba('#E58AA0', 0.60);
    for (let i = 0; i < 7; i++) {
      const row = Math.floor((i + 1) / 2), side = i % 2 === 0 ? 1 : -1;
      const x = head + row * 26, y = yBase + side * row * 9 + Math.sin(t * 0.9 + i) * 3;
      this.line(x - 9, y, x + 9, y + 1.5, col, 1.4, 'round');
      const flap = Math.sin(t * 7 + i * 1.1) * 4;
      c.beginPath(); c.moveTo(x - 2, y); c.quadraticCurveTo(x, y - 5 - flap, x + 3, y - 1);
      c.strokeStyle = col; c.lineWidth = 1.6; c.stroke();
    }
  }

  paintMotes(c, t) {
    const col = this.model.darkSky ? '#CFF6FF' : '#FFF3D6';
    for (const m of MOTES) {
      const yFrac = 1.1 - ((t * m.rise + m.phase) % 1.25);
      if (yFrac < -0.05) continue;
      const x = m.xFrac * this.w + Math.sin(t * m.wobbleFreq + m.phase * 6) * m.wobble, y = yFrac * this.h;
      const tw = 0.30 + 0.30 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.phase * 9));
      this.circle(x, y, m.r * 3, rgba(col, tw * 0.25));
      this.circle(x, y, m.r, rgba(col, tw));
    }
  }

  // ------------------------------------------- sky life (boids, fireworks)
  get festivalNight() {
    if (!this.model.darkSky) return false;
    const n = new Date();
    const diwali = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] }[n.getFullYear()];
    const mo = n.getMonth() + 1, d = n.getDate();
    const isDiwali = diwali && mo === diwali[0] && Math.abs(d - diwali[1]) <= 1;
    return isDiwali || (mo === 12 && d === 31) || (mo === 1 && d === 1);
  }

  updateLife(dt) {
    this.clock += dt;
    const W = this.w, H = this.h, R = Math.random;
    if (this.clock >= this.nextFlock) {
      this.nextFlock = this.clock + 40 + R() * 25;
      const ltr = R() < 0.5, yBase = H * (0.12 + R() * 0.30), x0 = ltr ? -60 : W + 60;
      const boids = Array.from({ length: 11 }, () => ({
        x: x0 - (ltr ? 1 : -1) * R() * 120, y: yBase + (R() - 0.5) * 70,
        vx: (ltr ? 1 : -1) * (55 + R() * 15), vy: (R() - 0.5) * 12, phase: R() * TAU,
      }));
      this.flocks.push({ ltr, boids, life: 0 });
    }
    const show = this.festivalNight || SkyEvents.now < SkyEvents.fireworksUntil;
    if (show && this.clock >= this.nextRocket) {
      this.nextRocket = this.clock + 0.9 + R() * 1.6;
      const left = R() < 0.5;
      const palette = ['#FFC46B', '#FF7A9E', '#7BE0A0', '#8FB8FF', '#FFF0A0'];
      this.rockets.push({
        x: left ? W * (0.04 + R() * 0.14) : W * (0.82 + R() * 0.14), y: H * 0.92,
        targetY: H * (0.06 + R() * 0.16), vy: -H * 0.60, color: palette[Math.floor(R() * 5)],
      });
    }
    // Boids: cohesion, alignment, separation, plus a steady drift.
    for (const f of this.flocks) {
      f.life += dt;
      const dir = f.ltr ? 1 : -1;
      for (const b of f.boids) {
        let cx = 0, cy = 0, hx = 0, hy = 0, sx = 0, sy = 0, n = 0;
        for (const o of f.boids) {
          if (o === b) continue;
          const d = Math.hypot(o.x - b.x, o.y - b.y);
          if (d < 90) { cx += o.x; cy += o.y; hx += o.vx; hy += o.vy; n++; }
          if (d < 22 && d > 0.01) { sx += (b.x - o.x) / (d * d); sy += (b.y - o.y) / (d * d); }
        }
        if (n > 0) {
          cx /= n; cy /= n; b.vx += (cx - b.x) * 0.6 * dt; b.vy += (cy - b.y) * 0.6 * dt;
          hx /= n; hy /= n; b.vx += (hx - b.vx) * 0.8 * dt; b.vy += (hy - b.vy) * 0.8 * dt;
        }
        b.vx += sx * 260 * dt; b.vy += sy * 260 * dt;
        b.vx += dir * 18 * dt;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 85) { b.vx *= 85 / sp; b.vy *= 85 / sp; }
        if (sp > 0 && sp < 40) { b.vx *= 40 / sp; b.vy *= 40 / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.phase += dt * 6;
      }
      f.gone = (f.ltr ? f.boids.every(b => b.x > W + 80) : f.boids.every(b => b.x < -80)) || f.life > 60;
    }
    this.flocks = this.flocks.filter(f => !f.gone);
    for (const r of this.rockets) {
      r.y += r.vy * dt; r.vy *= Math.pow(0.6, dt);
      if (r.y <= r.targetY || r.vy > -30) {
        r.done = true;
        this.bursts.push({
          color: r.color, life: 0,
          sparks: Array.from({ length: 46 }, () => {
            const a = R() * TAU, sp = 45 + R() * 95;
            return { x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp };
          }),
        });
      }
    }
    this.rockets = this.rockets.filter(r => !r.done);
    for (const b of this.bursts) {
      b.life += dt;
      const drag = Math.pow(0.35, dt);
      for (const s of b.sparks) { s.vy += 60 * dt; s.vx *= drag; s.vy *= drag; s.x += s.vx * dt; s.y += s.vy * dt; }
    }
    this.bursts = this.bursts.filter(b => b.life < 1.9);
  }

  paintLife(c) {
    const dark = this.model.darkSky;
    c.strokeStyle = dark ? 'rgba(255,255,255,0.20)' : rgba('#1B2A4A', 0.38);
    c.lineWidth = 1.8; c.lineCap = 'round';
    for (const f of this.flocks) for (const b of f.boids) {
      const flap = Math.sin(b.phase) * 3.2;
      c.beginPath(); c.moveTo(b.x - 7, b.y);
      c.quadraticCurveTo(b.x - 3.5, b.y - 5 - flap, b.x, b.y);
      c.quadraticCurveTo(b.x + 3.5, b.y - 5 - flap, b.x + 7, b.y);
      c.stroke();
    }
    for (const r of this.rockets) {
      this.line(r.x, r.y, r.x, r.y + 10, rgba(r.color, 0.5), 1.2);
      this.circle(r.x, r.y, 1.6, 'rgba(255,255,255,0.85)');
    }
    for (const b of this.bursts) {
      const fade = clamp(1 - b.life / 1.9, 0, 1);
      c.globalCompositeOperation = 'lighter';
      for (const s of b.sparks) this.circle(s.x, s.y, 3.4, rgba(b.color, 0.25 * fade));
      c.globalCompositeOperation = 'source-over';
      const core = rgba(lerpColor(b.color, '#FFFFFF', 0.4), 0.9 * fade);
      for (const s of b.sparks) this.circle(s.x, s.y, 1.1, core);
    }
  }
}
