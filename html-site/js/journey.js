// Education as a journey: a watercolour isometric diorama of the three campuses on one
// winding road. School (blue, Priyadarshini) at the bottom, junior college (Shree Samarth)
// in the middle, and the D.Y. Patil Akurdi gate (the ring canopy on two cream pillars) and
// campus at the top, with the road running on into fog. Each campus has its own
// surroundings and compound wall. Tap a building: the card shows it at once and the
// character travels there (scooty between school and junior college, Hunter 350 on to
// engineering), growing up or back down as they pass the year stones.
//
// The world is painted once per size into an offscreen canvas (watercolor.js does the
// paint), tinted once per time-of-day palette, and each frame only adds the sky, the
// flag, night lights, the cap, the character and the labels.

import { loopCanvas } from './fx.js';
import { rng, wash, gradedWash, granulate, blooms } from './watercolor.js';
import { EDUCATION, PALETTES } from './data.js';
import { state } from './main.js';
import { esc } from './util.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const AF = 2.0;                                              // character height, in ground units

// stops in travel order; edu = index into EDUCATION
const STOPS = [
  { edu: 2, label: 'Class 10 · 2021', short: 'School', acc: '#3B82F6' },
  { edu: 1, label: 'Class 12 · 2023', short: '12th', acc: '#F08A4B' },
  { edu: 0, label: 'Final year · now', short: 'College', acc: '#E5484D' },
];

// ---- time of day: follows the palette picked on the page ---------------------------------
const LIGHT = {
  dawn: { top: [150, 160, 205], bot: [250, 214, 196], tint: [238, 218, 220], night: false },
  day: { top: [132, 186, 236], bot: [226, 240, 250], tint: [255, 255, 255], night: false },
  golden: { top: [236, 170, 120], bot: [252, 226, 190], tint: [255, 230, 200], night: false },
  dusk: { top: [70, 70, 130], bot: [220, 140, 130], tint: [190, 165, 190], night: true },
  night: { top: [10, 18, 44], bot: [38, 50, 92], tint: [84, 96, 150], night: true },
};
// PALETTES order: sunrise, deep night, teal night, blue day, purple evening, sunset
const BY_PALETTE = ['dawn', 'night', 'night', 'day', 'dusk', 'golden'];
function palette() {
  const name = BY_PALETTE[PALETTES.indexOf(state.palette)] || 'day';
  return { name, ...LIGHT[name] };
}

// ---- the world ---------------------------------------------------------------------------
function build(w) {
  const k = w / 14, oy = 4.6 * k, ox = w / 2;
  const P = (x, y, z = 0) => [ox + (x - y) * k, oy + (x + y) * k / 2 - z * k];
  const G = (u, v, z = 0) => [ox + u * k, oy + v * k / 2 - z * k];       // ground coords: u across, v down the page
  const uv = (x, y) => [x - y, x + y], xy = (u, v) => [(v + u) / 2, (v - u) / 2];
  const Hw = Math.ceil(oy + 74 * k / 2);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * dpr); cv.height = Math.round(Hw * dpr);
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  const r = rng(29);
  const W = { k, oy, ox, Hw, cv, P, G, windows: [], lamps: [], hits: [], labels: [] };

  const boxAt = (uc, vc, bw, bd) => { const [x, y] = xy(uc, vc); return { x0: x - bw / 2, y0: y - bd / 2, W: bw, D: bd }; };
  const L = (b, s, z) => P(b.x0 + s * b.W, b.y0 + b.D, z);              // left-front face, s runs left to right
  const R = (b, s, z) => P(b.x0 + b.W, b.y0 + b.D * (1 - s), z);        // right-front face
  const T = (b, s, t, z) => P(b.x0 + s * b.W, b.y0 + t * b.D, z);
  const quad = (F, b, s0, s1, z0, z1) => [F(b, s0, z0), F(b, s1, z0), F(b, s1, z1), F(b, s0, z1)];
  const top = (b, z) => [T(b, 0, 0, z), T(b, 1, 0, z), T(b, 1, 1, z), T(b, 0, 1, z)];
  const fill = (pts, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const outline = (pts, col, lw = 1, a = 1) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.globalAlpha = 1; };
  const line = (a, b, col, lw = 1, al = 1) => { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.globalAlpha = 1; };
  const ring = (u, v, rad, n = 14, sq = 1) => Array.from({ length: n }, (_, i) => G(u + Math.cos(TAU * i / n) * rad, v + Math.sin(TAU * i / n) * rad * sq));

  function box(b, z0, z1, cl, cr, ct, opt = {}) {
    wash(c, quad(L, b, 0, 1, z0, z1), cl, r, { layers: 4, alpha: 0.14, jitter: 0.6, edge: 0.35, solid: 0.85, ...opt });
    wash(c, quad(R, b, 0, 1, z0, z1), cr, r, { layers: 4, alpha: 0.14, jitter: 0.6, edge: 0.35, solid: 0.85, ...opt });
    wash(c, top(b, z1), ct, r, { layers: 3, alpha: 0.14, jitter: 0.5, edge: 0.3, solid: 0.9 });
  }
  const flat = (b, z0, z1, cl, cr, ct) => { fill(quad(L, b, 0, 1, z0, z1), cl); fill(quad(R, b, 0, 1, z0, z1), cr); fill(top(b, z1), ct); };
  // text painted onto a face: runs along the face, letters stay upright
  function faceText(F, b, s, z, text, size, col, weight = 700) {
    const a = F(b, s, z), d = F(b, s + 0.1, z), dx = d[0] - a[0], dy = d[1] - a[1], l = Math.hypot(dx, dy);
    c.save(); c.transform(dx / l, dy / l, 0, 1, a[0], a[1]);
    c.font = `${weight} ${size}px Inter, 'Open Sans', 'Nirmala UI', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = col; c.fillText(text, 0, 0); c.restore();
  }
  // one window: glass, frame, a centre mullion and a sill
  function win(F, b, s0, s1, z0, z1, glass, frame, lit = true) {
    const q = quad(F, b, s0, s1, z0, z1);
    fill(q, glass);
    fill(quad(F, b, s0, s0 + (s1 - s0) * 0.45, z0 + (z1 - z0) * 0.55, z1 - (z1 - z0) * 0.08), 'rgba(255,255,255,.16)');
    line(F(b, (s0 + s1) / 2, z0), F(b, (s0 + s1) / 2, z1), frame, 0.9, 0.9);
    outline(q, frame, 1, 0.95);
    line(F(b, s0 - 0.01, z0 - 0.02), F(b, s1 + 0.01, z0 - 0.02), 'rgba(255,255,255,.85)', 1.3);
    if (lit) W.windows.push(q);
  }
  const winRow = (F, b, s0, s1, n, z0, z1, glass, frame, lit) => {
    const g = (s1 - s0) / n;
    for (let i = 0; i < n; i++) win(F, b, s0 + g * (i + 0.2), s0 + g * (i + 0.8), z0, z1, glass, frame, lit);
  };
  function tank(x, y, z) {                                   // the black rooftop water tank every Pune building has
    const [sx, sy] = P(x, y, z), rr = 0.3 * k, hh = 0.48 * k;
    c.fillStyle = '#2A2D33'; c.fillRect(sx - rr, sy - hh, rr * 2, hh);
    c.beginPath(); c.ellipse(sx, sy, rr, rr / 2, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#4A4F58'; c.beginPath(); c.ellipse(sx, sy - hh, rr, rr / 2, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(sx - rr * 0.7, sy - hh, rr * 0.22, hh);
    for (const f of [0.35, 0.7]) { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(sx, sy - hh * f, rr, rr / 2, 0, 0, Math.PI); c.stroke(); }
  }
  const blobPts = (cx, cy, rad, n = 14) => Array.from({ length: n }, (_, i) => [cx + Math.cos(TAU * i / n) * rad * (0.9 + 0.2 * r()), cy + Math.sin(TAU * i / n) * rad * 0.85]);
  function tree(u, v, s = 1, kind = 'round') {
    const [x, y] = G(u, v), hk = k * s;
    c.fillStyle = 'rgba(40,70,40,.2)'; c.beginPath(); c.ellipse(x + hk * 0.45, y, hk * 0.8, hk * 0.28, 0, 0, TAU); c.fill();
    if (kind === 'palm') {
      c.strokeStyle = '#8A6A4A'; c.lineWidth = hk * 0.13; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - hk * 0.15, y - hk * 1.2, x + hk * 0.1, y - hk * 2.2); c.stroke();
      for (let i = 1; i < 9; i++) { const yy = y - hk * 0.24 * i; line([x - hk * 0.06, yy], [x + hk * 0.06, yy - 1], 'rgba(90,64,40,.55)', 0.8); }
      const tx = x + hk * 0.1, ty = y - hk * 2.2;
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.4 + (r() - 0.5) * 0.15, l = hk * (0.85 + 0.3 * r());
        const ex = tx + Math.cos(a) * l, ey = ty + Math.sin(a) * l * 0.55 + l * 0.5;
        c.strokeStyle = i % 2 ? '#3F7D3A' : '#5AA04E'; c.lineWidth = hk * 0.15;
        c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo((tx + ex) / 2, ty - l * 0.35, ex, ey); c.stroke();
      }
      c.fillStyle = '#6B5A2E'; c.beginPath(); c.arc(tx, ty + hk * 0.05, hk * 0.1, 0, TAU); c.fill();
      return;
    }
    c.strokeStyle = '#6E4F38'; c.lineWidth = hk * 0.17; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + hk * 0.03, y - hk * 1.0); c.stroke();
    c.lineWidth = hk * 0.07; c.beginPath(); c.moveTo(x + hk * 0.02, y - hk * 0.7); c.lineTo(x - hk * 0.35, y - hk * 1.15); c.moveTo(x + hk * 0.03, y - hk * 0.8); c.lineTo(x + hk * 0.4, y - hk * 1.2); c.stroke();
    const [dark, mid, light] = kind === 'gulmohar' ? [[176, 52, 34], [222, 86, 44], [246, 140, 70]]
      : kind === 'neem' ? [[66, 112, 60], [96, 146, 76], [146, 186, 100]] : [[78, 128, 70], [110, 160, 86], [150, 192, 108]];
    wash(c, blobPts(x, y - hk * 1.45, hk * 0.85), dark, r, { layers: 5, alpha: 0.2, jitter: 2.4, edge: 0.3, solid: 0.8 });
    wash(c, blobPts(x - hk * 0.15, y - hk * 1.6, hk * 0.62), mid, r, { layers: 4, alpha: 0.2, jitter: 1.8, edge: 0, solid: 0.6 });
    wash(c, blobPts(x - hk * 0.32, y - hk * 1.8, hk * 0.32), light, r, { layers: 3, alpha: 0.2, jitter: 1.2, edge: 0, solid: 0.5 });
    if (kind === 'gulmohar') for (let i = 0; i < 30; i++) { c.fillStyle = i % 3 ? '#FF7A3D' : '#FFC04D'; c.beginPath(); c.arc(x + (r() - 0.5) * hk * 1.5, y - hk * (1.0 + r() * 1.0), hk * 0.05, 0, TAU); c.fill(); }
  }
  const bush = (u, v, s = 1) => { const [x, y] = G(u, v); wash(c, blobPts(x, y - k * 0.22 * s, k * 0.32 * s, 10), [86, 140, 72], r, { layers: 3, alpha: 0.2, jitter: 1, edge: 0.3, solid: 0.85 }); c.fillStyle = 'rgba(160,200,110,.6)'; c.beginPath(); c.arc(x - k * 0.1 * s, y - k * 0.32 * s, k * 0.12 * s, 0, TAU); c.fill(); };
  function shadow(b, h) {                                     // light from the upper left: shadows fall right and back
    const du = 0.55 * h, dv = -0.15 * h, dx = (du + dv) / 2, dy = (dv - du) / 2;
    const pts = [[b.x0, b.y0], [b.x0 + b.W, b.y0], [b.x0 + b.W, b.y0 + b.D], [b.x0, b.y0 + b.D]];
    const all = [...pts, ...pts.map(([x, y]) => [x + dx, y + dy])].map(([x, y]) => P(x, y));
    all.sort((a, e) => a[0] - e[0] || a[1] - e[1]);
    const cross = (o, a, e) => (a[0] - o[0]) * (e[1] - o[1]) - (a[1] - o[1]) * (e[0] - o[0]);
    const lo = [], hi = [];
    for (const p of all) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
    for (const p of [...all].reverse()) { while (hi.length > 1 && cross(hi.at(-2), hi.at(-1), p) <= 0) hi.pop(); hi.push(p); }
    fill([...lo.slice(0, -1), ...hi.slice(0, -1)], 'rgb(52,84,56)', 0.2);
  }
  const bbox = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const corners = (b, h) => [0, 1].flatMap(s => [0, 1].flatMap(t => [0, h].map(z => T(b, s, t, z))));

  // ---- layout (ground coords u, v) --------------------------------------------------------
  const school = boxAt(-2.0, 50, 2.6, 4.4), jr = boxAt(3.4, 36, 4.4, 2.6);
  const dyp = boxAt(-0.9, 15.4, 5.6, 2.6), wing = boxAt(3.7, 12.6, 2.4, 3.0);
  const gU = -1.0, gV = 23.6, gR = 1.9;
  // compounds (x, y). The road only ever runs outside them; each has one gate facing the road,
  // and the stop is on the road right outside that gate.
  const sc = { x0: school.x0 - 0.8, x1: school.x0 + school.W + 1.3, y0: school.y0 - 0.8, y1: school.y0 + school.D + 3.6 };
  const jc = { x0: jr.x0 - 0.4, x1: jr.x0 + jr.W + 0.6, y0: jr.y0 - 0.6, y1: jr.y0 + jr.D + 1.3 };
  const sGate = school.y0 + school.D / 2, jGate = jr.x0 + jr.W / 2;
  const sStop = uv(sc.x1 + 1.2, sGate), jStop = uv(jGate, jc.y1 + 1.1);
  const gStop = [gU + 0.15, gV + gR + 1.3];
  const WAY = [[-0.4, 76], [0.6, 61], sStop, [5.8, 49.8], [2.0, 43], jStop, [-3.5, 35.7], [-1.7, 33.6], [-0.9, 30.2], gStop];
  const STOPW = [2, 5, 9];
  const atrium = { x0: dyp.x0 + dyp.W * 0.42, y0: dyp.y0 + dyp.D, W: dyp.W * 0.16, D: 0.7 };

  // centreline sampled in ground coords (u, v), Catmull-Rom through the waypoints
  function spline(way, per = 24) {
    const out = [], idx = [];
    for (let i = 0; i < way.length - 1; i++) {
      const p0 = way[Math.max(0, i - 1)], p1 = way[i], p2 = way[i + 1], p3 = way[Math.min(way.length - 1, i + 2)];
      idx.push(out.length);
      for (let j = 0; j < per; j++) {
        const t = j / per, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
      }
    }
    idx.push(out.length); out.push(way.at(-1));
    return { pts: out, idx };
  }
  const walk = spline(WAY);
  const tail = spline([gStop, [gU, gV + 0.4], [gU - 0.6, gV - gR - 0.4], uv(atrium.x0 + atrium.W / 2, atrium.y0 + atrium.D + 0.9)], 16);
  const fog = spline([[-5.6, 13.6], [-6.1, 9.5], [-5.2, 6.5], [-5.8, 3.0]], 16);

  // ---- ground: rough grass outside, a different floor for each campus ------------------------
  gradedWash(c, [[0, 0], [w, 0], [w, Hw], [0, Hw]], '172,198,142', '154,184,128', r, { layers: 4, alpha: 0.2, jitter: 2 });
  for (let i = 0; i < 30; i++) {
    const u = -7 + 14 * r(), v = 26 + 48 * r(), rad = 0.8 + 1.8 * r();
    wash(c, ring(u, v, rad, 12), r() < 0.5 ? [196, 206, 150] : [176, 160, 120], r, { layers: 3, alpha: 0.1, jitter: 3, edge: 0, solid: 0.1 });
  }
  granulate(c, 0, 0, w, Hw, '60,90,50', r, 0.05, 0.14);
  blooms(c, 0, 0, w, Hw, r, 6, [[120, 160, 100], [200, 200, 140]]);
  // D.Y. Patil: mown lawn inside the boundary wall, with stripes and a parking lot
  wash(c, [G(-8, 0), G(8, 0), G(8, gV), G(-8, gV)], [150, 198, 112], r, { layers: 3, alpha: 0.16, jitter: 1, edge: 0, solid: 0.7 });
  for (let v = 1; v < gV - 0.4; v += 1.3) fill([G(-8, v), G(8, v), G(8, v + 0.65), G(-8, v + 0.65)], '#E6F2C8', 0.13);
  const lot = [G(2.9, 17.9), G(7.2, 17.9), G(7.2, 22.3), G(2.9, 22.3)];
  wash(c, lot, [150, 150, 150], r, { layers: 3, alpha: 0.14, jitter: 0.6, edge: 0.3, solid: 0.85 });
  for (const row of [18.1, 20.15]) for (let u = 3.1; u <= 7.0; u += 0.55) line(G(u, row), G(u, row + 1.9), '#F4F4F0', 1, 0.8);
  line(G(2.9, 20.1), G(7.2, 20.1), '#F4F4F0', 1.2, 0.8);
  // school compound: greener grass and a mud playground with a chalk track
  const rectXY = q => [P(q.x0, q.y0), P(q.x1, q.y0), P(q.x1, q.y1), P(q.x0, q.y1)];
  wash(c, rectXY(sc), [164, 206, 128], r, { layers: 3, alpha: 0.16, jitter: 1, edge: 0, solid: 0.6 });
  wash(c, ring(-5.0, 55.4, 1.2, 20, 0.85), [196, 160, 118], r, { layers: 4, alpha: 0.16, jitter: 1.2, edge: 0.25, solid: 0.75 });
  for (const f of [1.0, 0.65]) outline(ring(-5.0, 55.4, f, 28, 0.85), '#FBF7EE', 1, 0.75);
  // junior college: a paved forecourt
  const court = { x0: jc.x0, x1: jc.x1, y0: jr.y0 + jr.D, y1: jc.y1 };
  wash(c, rectXY(court), [204, 196, 182], r, { layers: 3, alpha: 0.14, jitter: 0.5, edge: 0.2, solid: 0.9 });
  for (let x = court.x0; x <= court.x1; x += 0.45) line(P(x, court.y0), P(x, court.y1), 'rgba(140,128,110,.35)', 0.6);
  for (let y = court.y0; y <= court.y1; y += 0.45) line(P(court.x0, y), P(court.x1, y), 'rgba(140,128,110,.35)', 0.6);
  // driveways from each gate out to the road
  for (const d of [{ x0: school.x0 + school.W + 0.5, x1: sc.x1 + 1.2, y0: sGate - 0.42, y1: sGate + 0.42 }, { x0: jGate - 0.42, x1: jGate + 0.42, y0: jc.y1 - 0.2, y1: jc.y1 + 1.1 }])
    wash(c, rectXY(d), [214, 200, 172], r, { layers: 3, alpha: 0.18, jitter: 0.5, edge: 0.3, solid: 0.9 });

  // ---- the road --------------------------------------------------------------------------
  function roadBand(pts, half, col, edge = 0.35) {
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], e = pts[Math.min(pts.length - 1, i + 1)];
      let tu = e[0] - a[0], tv = e[1] - a[1]; const l = Math.hypot(tu, tv) || 1; tu /= l; tv /= l;
      left.push(G(pts[i][0] - tv * half, pts[i][1] + tu * half)); right.push(G(pts[i][0] + tv * half, pts[i][1] - tu * half));
    }
    wash(c, [...left, ...right.reverse()], col, r, { layers: 4, alpha: 0.18, jitter: 0.8, edge, solid: 0.85 });
  }
  roadBand(walk.pts, 1.08, [196, 184, 160], 0.25);           // kerb
  roadBand(tail.pts, 1.08, [196, 184, 160], 0.25);
  roadBand(walk.pts, 0.95, [214, 200, 172]);
  roadBand(tail.pts, 0.95, [214, 200, 172]);
  roadBand(walk.pts, 0.07, [240, 232, 212], 0);
  for (let i = 0; i < fog.pts.length - 1; i += 2) {           // a dotted trail into the fog: what comes next
    const p = G(...fog.pts[i]); c.fillStyle = `rgba(214,200,172,${0.9 * (1 - i / fog.pts.length)})`;
    c.beginPath(); c.ellipse(p[0], p[1], k * 0.28, k * 0.14, 0, 0, TAU); c.fill();
  }
  const sp = walk.pts.map(p => G(...p)), len = [0];
  for (let i = 1; i < sp.length; i++) len.push(len[i - 1] + Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]));
  W.path = { sp, len, total: len.at(-1) };
  W.stopS = STOPW.map(i => len[walk.idx[i]]);
  W.mile = [(W.stopS[0] + W.stopS[1]) / 2, (W.stopS[1] + W.stopS[2]) / 2];

  // ---- things on the ground, drawn back to front ---------------------------------------
  const items = [];
  const at = (v, f) => items.push({ v, f });
  const near = s => { let i = 0; while (i < len.length - 1 && len[i] < s) i++; return i; };
  const side = (s, off) => { const i = near(s), p = walk.pts[i], q = walk.pts[Math.min(i + 1, walk.pts.length - 1)]; const tu = q[0] - p[0], tv = q[1] - p[1], l = Math.hypot(tu, tv) || 1; return [p[0] + (tv / l) * off, p[1] - (tu / l) * off]; };

  function pillar(x, y, st, gate) {
    const s = gate ? 0.34 : 0.22, h = gate ? st.pH + 0.45 : st.pH;
    const b = { x0: x - s / 2, y0: y - s / 2, W: s, D: s };
    flat(b, 0, h, st.pL, st.pR, st.pT);
    if (gate && st.gateCol) { fill(quad(L, b, 0, 1, h - 0.3, h - 0.12), st.gateCol); fill(quad(R, b, 0, 1, h - 0.3, h - 0.12), st.gateCol); }
    flat({ x0: b.x0 - 0.04, y0: b.y0 - 0.04, W: s + 0.08, D: s + 0.08 }, h, h + 0.07, st.pT, st.pR, st.pT);
    if (gate) { const [gx, gy] = P(x, y, h + 0.07); c.fillStyle = st.knob || '#F4EFE4'; c.beginPath(); c.arc(gx, gy - k * 0.08, k * 0.09, 0, TAU); c.fill(); }
  }
  // compound wall: four straight runs with evenly spaced pillars, and one gate (taller pillars) on side `gate`
  function compound(q, st, gate, at0, half = 0.55) {
    const t = 0.14, runs = { y0: [true, q.y0, q.x0, q.x1], x0: [false, q.x0, q.y0, q.y1], y1: [true, q.y1, q.x0, q.x1], x1: [false, q.x1, q.y0, q.y1] };
    for (const [id, [alongX, c0, a0, a1]] of Object.entries(runs)) {
      const spans = id === gate ? [[a0, at0 - half, false, true], [at0 + half, a1, true, false]] : [[a0, a1, false, false]];
      for (const [p0, p1, gateStart0, gateEnd] of spans) {
        const n = Math.max(1, Math.round((p1 - p0) / 1.05));
        for (let i = 0; i < n; i++) {
          const e0 = p0 + (p1 - p0) * i / n, e1 = p0 + (p1 - p0) * (i + 1) / n;
          const XY = a => (alongX ? [a, c0] : [c0, a]);
          const mid = XY((e0 + e1) / 2);
          const gateStart = i === 0 && gateStart0, last = i === n - 1;
          at(mid[0] + mid[1], () => {
            pillar(...XY(e0), st, gateStart);
            const b = alongX ? { x0: e0, y0: c0 - t / 2, W: e1 - e0, D: t } : { x0: c0 - t / 2, y0: e0, W: t, D: e1 - e0 };
            flat(b, 0, st.h, st.L, st.R, st.T);
            const F = alongX ? L : R, sA = alongX ? 0 : 1, sB = alongX ? 1 : 0;
            if (st.band) fill(quad(F, b, 0, 1, st.h - 0.13, st.h - 0.05), st.band);
            if (st.grille) {
              for (let a = e0 + 0.12; a < e1 - 0.05; a += 0.13) { const [x, y] = XY(a); line(P(x, y, st.h), P(x, y, st.h + st.gH), st.grille, 0.8, 0.85); }
              line(F(b, sA, st.h + st.gH), F(b, sB, st.h + st.gH), st.grille, 1.2, 0.9);
            }
            if (last) pillar(...XY(e1), st, gateEnd);
          });
        }
      }
    }
  }

  // keep roadside props off the compound walls and the chai stall
  const blocked = (u, v) => { const [x, y] = xy(u, v); return [sc, jc].some(q => x > q.x0 - 0.5 && x < q.x1 + 0.5 && y > q.y0 - 0.5 && y < q.y1 + 0.5) || Math.hypot(u + 4.9, v - 37.2) < 1.6; };
  // year stones where the character grows up
  ['2021', '2023'].forEach((yr, m) => {
    const [su, sv] = side(W.mile[m], m ? 1.45 : -1.45);
    at(sv, () => {
      const b = boxAt(su, sv, 0.45, 0.45);
      box(b, 0, 0.55, [226, 220, 206], [186, 178, 162], [240, 236, 226]);
      faceText(L, b, 0.5, 0.3, yr, k * 0.2, '#6A5A48', 800);
    });
  });
  // street lamps along the road
  for (let s = 60, n = 0; s < W.path.total - 40; s += 150, n++) {
    const o = n % 2 ? 1.35 : -1.35;
    let [lu, lv] = side(s, o);
    if (blocked(lu, lv)) [lu, lv] = side(s, -o);
    if (blocked(lu, lv)) continue;
    at(lv, () => {
      const a = G(lu, lv), tp = G(lu, lv, 1.6);
      line(a, tp, '#3C4048', k * 0.07);
      line(tp, [tp[0] + k * 0.25, tp[1] + k * 0.02], '#3C4048', k * 0.05);
      c.fillStyle = '#3C4048'; c.fillRect(tp[0] + k * 0.12, tp[1] - k * 0.02, k * 0.26, k * 0.09);
      c.fillStyle = '#F3E6C0'; c.fillRect(tp[0] + k * 0.15, tp[1] + k * 0.06, k * 0.2, k * 0.04);
      W.lamps.push([tp[0] + k * 0.25, tp[1] + k * 0.08]);
    });
  }

  // ============ SCHOOL: Priyadarshini English Medium School, painted blue =====================
  compound(sc, { h: 0.5, L: '#EDE7D6', R: '#CFC6B0', T: '#F6F2E8', band: '#3B7DD8', pH: 0.72, pL: '#F3EEE2', pR: '#D6CDB8', pT: '#FBF8F0', gateCol: '#3B7DD8', knob: '#3B7DD8' }, 'x1', sGate);
  at(50, () => {
    shadow(school, 2.4);
    const H = 2.3, BL = [150, 196, 242], BR = [98, 148, 214], BT = [204, 226, 248];
    box(school, 0, H, BL, BR, BT);
    for (const F of [L, R]) {
      fill(quad(F, school, 0, 1, 0, 0.18), '#6E8FB8');                                 // plinth
      fill(quad(F, school, 0, 1, 1.06, 1.16), '#FFFFFF', 0.95);                        // floor band
      for (const s of [0.0, 0.33, 0.66, 0.995]) fill(quad(F, school, Math.max(0, s - 0.012), Math.min(1, s + 0.012), 0.18, H), '#E8F1FC', 0.9);
    }
    box(school, H, H + 0.22, [236, 244, 252], [200, 218, 240], [176, 200, 230], { edge: 0.2 });   // parapet
    const inset = { x0: school.x0 + 0.14, y0: school.y0 + 0.14, W: school.W - 0.28, D: school.D - 0.28 };
    fill(top(inset, H + 0.22), '#A9C2DE');
    for (const [z0, z1] of [[0.34, 0.86], [1.42, 1.94]]) {
      winRow(L, school, 0.04, 0.96, 3, z0, z1, '#36557F', '#F4F8FF');
      winRow(R, school, 0.02, 0.36, 2, z0, z1, '#2D4A72', '#E8F0FF');
      winRow(R, school, 0.64, 0.98, 2, z0, z1, '#2D4A72', '#E8F0FF');
    }
    winRow(R, school, 0.40, 0.60, 1, 1.42, 1.94, '#2D4A72', '#E8F0FF');
    // entrance porch on the road side, steps, and the name board above it
    const porch = { x0: school.x0 + school.W, y0: school.y0 + school.D * 0.36, W: 0.6, D: school.D * 0.28 };
    box(porch, 0, 1.02, [240, 246, 252], [206, 220, 238], [228, 238, 250]);
    fill(quad(R, porch, 0.26, 0.74, 0, 0.8), '#5A3E2E'); fill(quad(R, porch, 0.495, 0.505, 0, 0.8), '#3A2A20');
    for (let i = 0; i < 2; i++) flat({ x0: porch.x0 + porch.W + i * 0.18, y0: porch.y0 + 0.1, W: 0.18, D: porch.D - 0.2 }, 0, 0.12 - i * 0.06, '#E4E0D6', '#C8C2B4', '#F2EFE8');
    fill(quad(R, school, 0.17, 0.83, 1.22, 1.38), '#FFFFFF');
    outline(quad(R, school, 0.17, 0.83, 1.22, 1.38), '#2F5FA8', 0.8);
    faceText(R, school, 0.5, 1.3, 'PRIYADARSHINI ENGLISH MEDIUM SCHOOL', k * 0.14, '#2F5FA8', 800);
    tank(school.x0 + 0.7, school.y0 + 0.8, H + 0.22); tank(school.x0 + 0.7, school.y0 + 1.6, H + 0.22);
    // potted plants along the front
    for (let i = 0; i < 4; i++) { const p = P(school.x0 + school.W + 0.25, school.y0 + 0.3 + i * 0.45 + (i > 1 ? 2.0 : 0)); c.fillStyle = '#B5653A'; c.fillRect(p[0] - k * 0.08, p[1] - k * 0.14, k * 0.16, k * 0.14); c.fillStyle = '#4F8A3E'; c.beginPath(); c.arc(p[0], p[1] - k * 0.2, k * 0.12, 0, TAU); c.fill(); }
    const fp = [school.x0 + school.W + 1.15, school.y0 + school.D * 0.12];
    flat({ x0: fp[0] - 0.2, y0: fp[1] - 0.2, W: 0.4, D: 0.4 }, 0, 0.15, '#E9E4D8', '#CBC4B4', '#F5F2EA');
    line(P(...fp, 0.15), P(...fp, 2.9), '#C9CED6', k * 0.06);
    W.flag = P(...fp, 2.9);
    const lb = bbox([...corners(school, H + 0.6), P(...fp, 3)]);
    W.labels[0] = [(lb[0] + lb[2]) / 2, lb[1]];
    W.hits[0] = bbox([...corners(school, H + 0.6), P(...fp, 3), ...rectXY(sc)]);     // the whole campus is tappable
  });
  // playground: swing frame, slide and track (the kids on them are animated in the frame loop)
  at(54.9, () => {
    const a = G(-5.75, 54.9), b = G(-4.25, 54.9), h = 1.3 * k;
    for (const p of [a, b]) { line([p[0] - k * 0.25, p[1]], [p[0], p[1] - h], '#B0473A', k * 0.07); line([p[0] + k * 0.25, p[1]], [p[0], p[1] - h], '#B0473A', k * 0.07); }
    line([a[0], a[1] - h], [b[0], b[1] - h], '#B0473A', k * 0.08);
    for (const f of [0.3, 0.7]) {
      const x = a[0] + (b[0] - a[0]) * f;
      line([x - k * 0.12, a[1] - h], [x - k * 0.12, a[1] - k * 0.35], '#5A5F68', 0.8);
      line([x + k * 0.12, a[1] - h], [x + k * 0.12, a[1] - k * 0.35], '#5A5F68', 0.8);
      c.fillStyle = '#F2C14E'; c.fillRect(x - k * 0.17, a[1] - k * 0.37, k * 0.34, k * 0.07);
    }
  });
  at(54.4, () => {
    const [x, y] = G(-3.3, 54.4);
    line([x - k * 0.6, y], [x - k * 0.6, y - k * 1.0], '#6B7280', k * 0.05); line([x - k * 0.35, y], [x - k * 0.35, y - k * 1.0], '#6B7280', k * 0.05);
    for (let i = 1; i < 4; i++) line([x - k * 0.6, y - k * 0.25 * i], [x - k * 0.35, y - k * 0.25 * i], '#6B7280', 1);
    fill([[x - k * 0.62, y - k * 1.02], [x - k * 0.33, y - k * 1.02], [x + k * 0.6, y - k * 0.05], [x + k * 0.35, y - k * 0.05]], '#F2B33D');
    fill([[x - k * 0.62, y - k * 1.02], [x - k * 0.33, y - k * 1.02], [x - k * 0.33, y - k * 0.95], [x - k * 0.62, y - k * 0.95]], '#E05A47');
  });
  // the yellow school bus waiting outside
  at(60.2, () => schoolBus(c, ...G(4.4, 60.2), k * AF * 0.85));
  for (const [u, v, s, kind] of [[3.9, 55.6, 1.15, 'gulmohar'], [-6.4, 47.2, 1, 'round'], [5.6, 62, 0.9, 'round'], [-6.3, 60.5, 1, 'gulmohar'], [-4.6, 65.5, 1.05, 'round'], [4.6, 66.5, 1, 'gulmohar'], [-2.8, 70.5, 0.95, 'neem'], [3.4, 71.5, 1, 'round'], [-6.2, 72, 0.9, 'round'], [6.3, 70, 0.9, 'neem']]) at(v, () => tree(u, v, s, kind));

  // ============ JUNIOR COLLEGE: Shree Samarth, peach, open corridors ===========================
  compound(jc, { h: 0.42, L: '#D9A57C', R: '#B98762', T: '#E9C7A6', grille: '#2C2F36', gH: 0.36, pH: 0.9, pL: '#E8C29C', pR: '#C99D76', pT: '#F2DCC2', gateCol: '#2C2F36', knob: '#E8C29C' }, 'y1', jGate);
  at(36, () => {
    shadow(jr, 3.6);
    const H = 3.3, CL = [246, 214, 172], CR = [212, 168, 126], CT = [242, 226, 200];
    box(jr, 0, H, CL, CR, CT);
    for (let f = 0; f < 3; f++) {
      const z0 = f * 1.1;
      fill(quad(L, jr, 0.03, 0.97, z0 + 0.1, z0 + 0.98), '#9A7356', 0.85);              // recessed corridor
      for (let d = 0; d < 6; d++) {
        const s = 0.07 + d * 0.15;
        fill(quad(L, jr, s, s + 0.05, z0 + 0.12, z0 + 0.8), '#5E4434');                 // classroom door
        win(L, jr, s + 0.07, s + 0.12, z0 + 0.42, z0 + 0.78, '#3E5670', '#F3E2CC');
      }
      for (let p = 0; p <= 8; p++) { const s = 0.03 + p * 0.1175; fill(quad(L, jr, s - 0.009, s + 0.009, z0 + 0.1, z0 + 0.98), '#F6D8B0'); }
      if (f > 0) {
        fill(quad(L, jr, 0.03, 0.97, z0 + 0.1, z0 + 0.42), '#F6D6AC', 0.95);         // corridor parapet
        line(L(jr, 0.03, z0 + 0.42), L(jr, 0.97, z0 + 0.42), '#FFF6E6', 1.4);
        for (let s = 0.05; s < 0.96; s += 0.03) line(L(jr, s, z0 + 0.42), L(jr, s, z0 + 0.58), 'rgba(60,50,40,.6)', 0.6);
        line(L(jr, 0.03, z0 + 0.58), L(jr, 0.97, z0 + 0.58), '#5A4A3A', 0.9);
      }
      winRow(R, jr, 0.12, 0.88, 2, z0 + 0.35, z0 + 0.85, '#3E5670', '#FBEBD8');
      line(L(jr, 0, z0 + 1.08), L(jr, 1, z0 + 1.08), '#C98E5E', 1.2, 0.8);
      line(R(jr, 0, z0 + 1.08), R(jr, 1, z0 + 1.08), '#B07848', 1.2, 0.8);
    }
    const st = { x0: jr.x0 + jr.W - 0.95, y0: jr.y0, W: 0.95, D: 0.9 };             // stair tower
    box(st, H, H + 0.6, [236, 196, 152], [200, 150, 108], [232, 210, 180]);
    for (const s of [0.3, 0.55, 0.8]) fill(quad(R, st, s - 0.06, s + 0.06, H + 0.12, H + 0.45), '#8D6A50');
    line(L(jr, 0.14, H), L(jr, 0.14, H + 0.1), '#555', 1.2); line(L(jr, 0.64, H), L(jr, 0.64, H + 0.1), '#555', 1.2);
    fill(quad(L, jr, 0.08, 0.7, H + 0.08, H + 0.5), '#1F5E45');
    outline(quad(L, jr, 0.08, 0.7, H + 0.08, H + 0.5), '#E9D8B4', 0.8);
    faceText(L, jr, 0.39, H + 0.29, 'SHREE SAMARTH JR. COLLEGE', k * 0.17, '#FFFFFF', 800);
    tank(jr.x0 + 3.0, jr.y0 + 0.9, H);
    // notice board on the forecourt
    const nb = P(jr.x0 + 0.5, jr.y0 + jr.D + 0.55);
    line(nb, [nb[0], nb[1] - k * 0.5], '#5A4A3A', 1.2); line([nb[0] + k * 0.5, nb[1] + k * 0.25], [nb[0] + k * 0.5, nb[1] - k * 0.25], '#5A4A3A', 1.2);
    fill([[nb[0], nb[1] - k * 0.5], [nb[0] + k * 0.5, nb[1] - k * 0.25], [nb[0] + k * 0.5, nb[1] - k * 0.75], [nb[0], nb[1] - k * 1.0]], '#2F5540');
    for (let i = 0; i < 3; i++) fill([[nb[0] + k * (0.06 + i * 0.15), nb[1] - k * (0.6 - i * 0.07)], [nb[0] + k * (0.17 + i * 0.15), nb[1] - k * (0.55 - i * 0.07)], [nb[0] + k * (0.17 + i * 0.15), nb[1] - k * (0.75 - i * 0.07)], [nb[0] + k * (0.06 + i * 0.15), nb[1] - k * (0.8 - i * 0.07)]], '#F6F1E1');
    const lb = bbox(corners(jr, H + 0.7));
    W.labels[1] = [(lb[0] + lb[2]) / 2, lb[1]];
    W.hits[1] = bbox([...corners(jr, H + 0.7), ...rectXY(jc)]);
  });
  at(39.9, () => {                                            // bicycles parked on the forecourt
    for (let i = 0; i < 4; i++) {
      const [x, y] = G(2.7 + i * 0.55, 39.9 - i * 0.12), rw = k * 0.17;
      c.strokeStyle = '#2E3440'; c.lineWidth = 1;
      c.beginPath(); c.arc(x - rw * 1.3, y - rw, rw, 0, TAU); c.stroke();
      c.beginPath(); c.arc(x + rw * 1.3, y - rw, rw, 0, TAU); c.stroke();
      c.strokeStyle = ['#C0392B', '#2E86C1', '#27AE60', '#8E44AD'][i]; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x - rw * 1.3, y - rw); c.lineTo(x, y - rw); c.lineTo(x + rw * 0.6, y - rw * 2.2); c.lineTo(x - rw * 0.4, y - rw * 2.2); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(x + rw * 1.3, y - rw); c.lineTo(x + rw * 0.6, y - rw * 2.2); c.lineTo(x + rw * 0.8, y - rw * 2.7); c.stroke();
    }
  });
  // outside the wall: an Amruttulya chai stall, an auto, a bus stop
  at(37.2, () => {
    const b = boxAt(-4.9, 37.2, 1.1, 0.8);
    shadow(b, 1.0);
    box(b, 0, 0.95, [170, 120, 80], [140, 96, 62], [190, 150, 110]);
    fill(quad(L, b, 0.05, 0.95, 0.42, 0.9), '#3A2A20');                                  // open front
    fill(quad(L, b, 0, 1, 0.38, 0.46), '#D9C7A5');                                       // counter
    for (const [s, col] of [[0.2, '#C9D2DA'], [0.42, '#E8B04A'], [0.62, '#C9D2DA']]) { const p = L(b, s, 0.46); c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1] - k * 0.07, k * 0.07, 0, TAU); c.fill(); }
    const roof = [T(b, -0.12, -0.15, 1.28), T(b, 1.12, -0.15, 1.28), T(b, 1.12, 1.35, 1.0), T(b, -0.12, 1.35, 1.0)];
    fill(roof, '#2F6DB5'); outline(roof, '#1F4E86', 0.8);
    fill(quad(L, b, 0.05, 0.95, 0.98, 1.22), '#F2D54B');
    faceText(L, b, 0.5, 1.1, 'अमृततुल्य  CHAI', k * 0.15, '#B3261E', 800);
    flat(boxAt(-4.0, 38.2, 0.9, 0.25), 0, 0.3, '#7A5A40', '#5E4430', '#9A7656');     // bench
  });
  at(55.6, () => autoRickshaw(c, ...G(6.1, 55.6), k * AF * 0.85));
  at(33.6, () => {
    const b = boxAt(-5.7, 33.6, 1.4, 0.5);
    for (const s of [0.08, 0.92]) line(L(b, s, 0), L(b, s, 1.25), '#5B6270', 1.6);
    fill(top({ x0: b.x0 - 0.1, y0: b.y0 - 0.1, W: b.W + 0.2, D: b.D + 0.2 }, 1.28), '#5B8C6A');
    fill(quad(L, b, 0.1, 0.9, 0.3, 0.38), '#8D6E50');
    const sg = L(b, 0.95, 1.5); line(L(b, 0.95, 0), sg, '#5B6270', 1); c.fillStyle = '#E2E8EE'; c.fillRect(sg[0] - k * 0.22, sg[1] - k * 0.16, k * 0.44, k * 0.2);
    c.font = `800 ${k * 0.11}px Inter, sans-serif`; c.fillStyle = '#1F3B5C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUS STOP', sg[0], sg[1] - k * 0.06);
  });
  for (const [u, v, s] of [[-6.2, 30.0, 1.1], [6.3, 30.2, 1.05], [6.2, 44.0, 1], [-6.4, 37.5, 0.95]]) at(v, () => tree(u, v, s, 'neem'));

  // ============ D.Y. PATIL: the campus behind the gate =========================================
  at(12.6, () => {
    shadow(wing, 3.4);
    const H = 3.3;
    box(wing, 0, H, [238, 226, 202], [204, 186, 156], [246, 238, 222]);
    for (let f = 0; f < 3; f++) {
      const z0 = f * 1.1;
      winRow(L, wing, 0.04, 0.96, 5, z0 + 0.34, z0 + 0.84, '#6F8796', '#F2E8D6', false);
      winRow(R, wing, 0.04, 0.96, 6, z0 + 0.34, z0 + 0.84, '#5A707E', '#E6DCC8', false);
      line(L(wing, 0, z0 + 1.05), L(wing, 1, z0 + 1.05), '#C9B48E', 1.2); line(R(wing, 0, z0 + 1.05), R(wing, 1, z0 + 1.05), '#B5A07A', 1.2);
    }
    tank(wing.x0 + 0.8, wing.y0 + 1.0, H);
  });
  at(15.4, () => {
    shadow(dyp, 4.6);
    const H = 4.4;
    box(dyp, 0, H, [240, 228, 204], [206, 188, 158], [246, 238, 222]);
    for (const F of [L, R]) fill(quad(F, dyp, 0, 1, 0, 0.22), '#B49A78');               // plinth
    for (let f = 0; f < 4; f++) {
      const z0 = f * 1.1;
      // floor slab band
      fill(quad(L, dyp, 0, 1, z0 + 1.0, z0 + 1.1), '#D9C7A5'); fill(quad(R, dyp, 0, 1, z0 + 1.0, z0 + 1.1), '#C2AE8A');
      for (let m = 0; m < 12; m++) {
        const s = 0.035 + m * 0.0775;
        if (s > 0.37 && s < 0.6 && f < 2) continue;                                      // the atrium covers these
        win(L, dyp, s + 0.008, s + 0.062, z0 + 0.32, z0 + 0.86, '#6D8CA3', '#EFE6D4');
      }
      for (let m = 0; m < 5; m++) {
        const s = 0.06 + m * 0.19;
        win(R, dyp, s, s + 0.12, z0 + 0.32, z0 + 0.86, '#5D7A90', '#E3D8C2', false);
        if (m % 2 === 0) { const a = R(dyp, s + 0.15, z0 + 0.25); c.fillStyle = '#E8E8E4'; c.fillRect(a[0], a[1] - k * 0.22, k * 0.2, k * 0.16); c.strokeStyle = '#9A9A94'; c.lineWidth = 0.6; c.strokeRect(a[0], a[1] - k * 0.22, k * 0.2, k * 0.16); c.beginPath(); c.arc(a[0] + k * 0.1, a[1] - k * 0.14, k * 0.05, 0, TAU); c.stroke(); }   // AC unit
      }
    }
    for (let m = 0; m <= 4; m++) { const s = 0.03 + m * 0.2325; fill(quad(L, dyp, s - 0.008, s + 0.008, 0.22, H), '#F7F0E2'); }   // pilasters
    // roof: parapet with the final-year banner, solar panels, lift room, tanks
    box(dyp, H, H + 0.35, [246, 238, 222], [214, 198, 170], [228, 216, 192], { edge: 0.2 });
    fill(top({ x0: dyp.x0 + 0.15, y0: dyp.y0 + 0.15, W: dyp.W - 0.3, D: dyp.D - 0.3 }, H + 0.35), '#D6CCB6');
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const pb = { x0: dyp.x0 + 0.5 + i * 0.62, y0: dyp.y0 + 0.4 + row * 0.95, W: 0.52, D: 0.7 };
      const pts = [T(pb, 0, 0, H + 0.62), T(pb, 1, 0, H + 0.62), T(pb, 1, 1, H + 0.4), T(pb, 0, 1, H + 0.4)];
      fill(pts, '#263B5C'); outline(pts, '#8FA6C4', 0.6);
      line(T(pb, 0.5, 0, H + 0.62), T(pb, 0.5, 1, H + 0.4), 'rgba(143,166,196,.6)', 0.5);
    }
    box({ x0: dyp.x0 + dyp.W - 1.1, y0: dyp.y0 + 0.3, W: 0.8, D: 0.8 }, H + 0.35, H + 1.05, [232, 220, 196], [200, 182, 152], [240, 232, 216]);
    tank(dyp.x0 + dyp.W - 0.6, dyp.y0 + 2.0, H + 0.35);
    fill(quad(L, dyp, 0.12, 0.88, H + 0.04, H + 0.31), '#D93A3A');
    faceText(L, dyp, 0.5, H + 0.175, 'FINAL YEAR  ·  CLASS OF 2027', k * 0.17, '#FFFFFF', 800);
    // glass entrance atrium with a canopy carrying the college name, and steps
    box(atrium, 0, 2.3, [126, 168, 204], [98, 138, 174], [220, 226, 230], { edge: 0.4 });
    for (let s = 0.2; s < 1; s += 0.2) { line(L(atrium, s, 0), L(atrium, s, 2.3), 'rgba(235,240,245,.8)', 0.9); line(R(atrium, s, 0), R(atrium, s, 2.3), 'rgba(235,240,245,.7)', 0.9); }
    for (const z of [0.9, 1.6]) { line(L(atrium, 0, z), L(atrium, 1, z), 'rgba(235,240,245,.8)', 0.9); line(R(atrium, 0, z), R(atrium, 1, z), 'rgba(235,240,245,.7)', 0.9); }
    fill(quad(L, atrium, 0.32, 0.68, 0, 0.8), '#2E4A63');
    W.windows.push(quad(L, atrium, 0.05, 0.95, 0.9, 2.2));
    const can = { x0: atrium.x0 - 0.4, y0: dyp.y0 + dyp.D, W: atrium.W + 0.8, D: 1.3 };
    box(can, 2.3, 2.55, [246, 244, 238], [214, 210, 200], [250, 250, 246], { edge: 0.25 });
    faceText(L, can, 0.5, 2.425, 'D.Y. PATIL COLLEGE OF ENGINEERING', k * 0.1, '#7A2E2E', 800);
    for (let i = 0; i < 3; i++) flat({ x0: atrium.x0 - 0.1, y0: atrium.y0 + atrium.D + i * 0.16, W: atrium.W + 0.2, D: 0.16 }, 0, 0.18 - i * 0.06, '#E6E2DA', '#C6C0B4', '#F4F2EE');
    const lb = bbox([...corners(dyp, H + 0.4), ...corners(wing, 3.3)]);
    W.labels[2] = [(lb[0] + lb[2]) / 2, lb[1]];
    W.hits[2] = bbox([...corners(dyp, H + 0.4), ...corners(wing, 3.3), G(gU - gR - 0.6, gV + 0.6), G(gU + gR + 0.6, gV + 0.6)]);
    W.cap = P(dyp.x0 + dyp.W * 0.86, dyp.y0 + dyp.D * 0.5, H + 1.6);
  });
  // hedges lining the inner drive
  for (let i = 2; i < tail.pts.length - 1; i += 2) {
    const p = tail.pts[i], q = tail.pts[i + 1], tu = q[0] - p[0], tv = q[1] - p[1], l = Math.hypot(tu, tv) || 1;
    if (p[1] > gV - 0.6) continue;
    for (const sd of [-1, 1]) { const u = p[0] + sd * (tv / l) * 1.35, v = p[1] - sd * (tu / l) * 1.35; at(v, () => bush(u, v, 0.8)); }
  }
  // parking: rows of two-wheelers
  const BIKE = ['#3E6FB0', '#C0392B', '#E8E4DA', '#2B2D33', '#6D8F4E'];
  for (const [row, fac] of [[19.6, 1], [21.7, -1]]) for (let i = 0; i < 7; i++) {
    const u = 3.35 + i * 0.55, kind = (i + row | 0) % 3 === 0 ? 'hunter' : 'scooty';
    at(row + 0.01 * i, () => { c.save(); c.translate(...G(u, row)); c.scale(fac * 0.62, 0.62); (kind === 'hunter' ? hunter : scooty)(c, k * AF, 0, 0, BIKE[(i + 2 * (row | 0)) % 5]); c.restore(); });
  }
  // canteen kiosk with umbrella tables on the left lawn
  at(19.6, () => {
    const b = boxAt(-5.6, 19.6, 1.2, 0.9);
    shadow(b, 1.1);
    box(b, 0, 1.0, [246, 236, 214], [214, 198, 170], [236, 226, 204]);
    fill(quad(L, b, 0.1, 0.9, 0.45, 0.85), '#4A3A2E');
    for (let i = 0; i < 6; i++) fill([L(b, i / 6, 1.05), L(b, (i + 1) / 6, 1.05), L(b, (i + 1) / 6 + 0.02, 0.86), L(b, i / 6 + 0.02, 0.86)], i % 2 ? '#FFFFFF' : '#D93A3A');
    faceText(L, b, 0.5, 1.18, 'CANTEEN', k * 0.17, '#7A2E2E', 800);
  });
  for (const [u, v, col] of [[-4.4, 21.2, '#D93A3A'], [-6.0, 22.3, '#2F6DB5'], [-3.6, 22.6, '#E8A33D']]) at(v, () => {
    const [x, y] = G(u, v);
    c.fillStyle = '#E8E4DA'; c.beginPath(); c.ellipse(x, y - k * 0.4, k * 0.3, k * 0.15, 0, 0, TAU); c.fill();
    line([x, y], [x, y - k * 0.4], '#8A8F98', 1);
    for (const d of [-1, 1]) { c.fillStyle = '#7A6A5A'; c.fillRect(x + d * k * 0.42 - k * 0.07, y - k * 0.25, k * 0.14, k * 0.2); }
    line([x, y - k * 0.4], [x, y - k * 1.15], '#8A8F98', 1);
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y - k * 1.15, k * 0.55, k * 0.2, 0, Math.PI, TAU); c.lineTo(x + k * 0.55, y - k * 1.15); c.quadraticCurveTo(x, y - k * 1.0, x - k * 0.55, y - k * 1.15); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x - k * 0.18, y - k * 1.22, k * 0.14, k * 0.06, 0, 0, TAU); c.fill();
  });
  // palms flanking the drive just inside the gate
  for (const [u, v] of [[-3.7, 20.8], [1.6, 20.6]]) at(v, () => tree(u, v, 1.05, 'palm'));
  for (const [u, v, s] of [[-6.6, 16.6, 1.05], [6.6, 15.6, 0.95]]) at(v, () => tree(u, v, s));

  // boundary wall with railings and lamp pillars either side of the gate (as in the photo)
  const wallStyle = { h: 0.42, face: '#DDB9A6', topC: '#EED7C8', grille: '#3A3F47', gH: 0.45 };
  for (const [u0, u1] of [[-7.6, gU - gR - 0.32], [gU + gR + 0.32, 7.6]]) {
    for (let u = u0; u < u1 - 0.01; u += 1.6) {
      const ue = Math.min(u + 1.6, u1);
      at(gV - 0.05, () => {
        fill([G(u, gV, 0), G(ue, gV, 0), G(ue, gV, wallStyle.h), G(u, gV, wallStyle.h)], wallStyle.face);
        fill([G(u, gV, wallStyle.h), G(ue, gV, wallStyle.h), G(ue, gV - 0.18, wallStyle.h), G(u, gV - 0.18, wallStyle.h)], wallStyle.topC);
        for (let a = u + 0.12; a < ue; a += 0.13) line(G(a, gV - 0.09, wallStyle.h), G(a, gV - 0.09, wallStyle.h + wallStyle.gH), wallStyle.grille, 0.8, 0.85);
        line(G(u, gV - 0.09, wallStyle.h + wallStyle.gH), G(ue, gV - 0.09, wallStyle.h + wallStyle.gH), wallStyle.grille, 1.2);
        for (const pu of [u, ue]) {
          const b = boxAt(pu, gV - 0.09, 0.26, 0.26);
          flat(b, 0, 1.05, '#F1E6D6', '#D4C4AC', '#FAF4EA');
          flat({ x0: b.x0 - 0.04, y0: b.y0 - 0.04, W: 0.34, D: 0.34 }, 1.05, 1.12, '#FAF4EA', '#D4C4AC', '#FFFFFF');
          const lp = G(pu, gV - 0.09, 1.25); c.fillStyle = '#FFF6DE'; c.beginPath(); c.arc(lp[0], lp[1], k * 0.1, 0, TAU); c.fill(); c.strokeStyle = '#B9A88C'; c.lineWidth = 0.7; c.stroke();
          W.lamps.push([lp[0], lp[1], 0.45]);
        }
      });
    }
  }

  // the gate: two cream pillars carrying a ring canopy, an inner ring on a centre pole, a tall lamp mast
  at(gV, () => {
    const pil = [-1, 1].map(sd => boxAt(gU + sd * gR, gV, 0.6, 0.6));
    for (const b of pil) {
      shadow(b, 2.2);
      box(b, 0, 2.05, [244, 236, 218], [212, 198, 172], [248, 242, 230]);
      fill(quad(L, b, 0.25, 0.75, 1.15, 1.75), '#3A3A40'); fill(quad(R, b, 0.25, 0.75, 1.15, 1.75), '#2E2E34');
      line(L(b, 0, 0.95), L(b, 1, 0.95), '#CDBB98', 1.2); line(R(b, 0, 0.95), R(b, 1, 0.95), '#B8A580', 1.2);
      fill(quad(L, b, 0, 1, 0, 0.2), '#CDB79A'); fill(quad(R, b, 0, 1, 0, 0.2), '#B49F82');
    }
    const [cx, cy] = G(gU, gV), rx = gR * k, ry = rx / 2;
    line([cx, cy], [cx, cy - 4.6 * k], '#C9C3B6', k * 0.08);                          // lamp mast
    for (const d of [-1, 1]) { line([cx, cy - 4.5 * k], [cx + d * k * 0.35, cy - 4.65 * k], '#9A948A', 1.2); c.fillStyle = '#EDEAE2'; c.fillRect(cx + d * k * 0.35 - k * 0.09, cy - 4.72 * k, k * 0.18, k * 0.1); W.lamps.push([cx + d * k * 0.35, cy - 4.62 * k]); }
    line([cx, cy], [cx, cy - 2.15 * k], '#D9D2C2', k * 0.16);
    const iy = cy - 1.8 * k, irx = rx * 0.45;
    for (const a of [0.3, 1.25, 1.9, 2.85]) line([cx, cy - 2.2 * k], [cx + Math.cos(a) * rx * 0.8, cy - 2.05 * k + Math.sin(a) * ry * 0.8], '#BFB6A2', 1.4);
    c.fillStyle = '#E2DACA'; c.beginPath(); c.ellipse(cx, iy + k * 0.12, irx, irx / 2, 0, 0, Math.PI); c.lineTo(cx - irx, iy); c.ellipse(cx, iy, irx, irx / 2, 0, Math.PI, 0, true); c.fill();
    c.fillStyle = '#F1ECE0'; c.beginPath(); c.ellipse(cx, iy, irx, irx / 2, 0, 0, TAU); c.ellipse(cx, iy, irx * 0.6, irx * 0.3, 0, 0, TAU); c.fill('evenodd');
    const zt = 2.5 * k, band = 0.42 * k, tp = cy - zt, ri = 0.74;
    c.fillStyle = '#CFC4AC'; c.beginPath(); c.ellipse(cx, tp, rx * ri, ry * ri, 0, Math.PI, TAU); c.lineTo(cx + rx * ri, tp + band); c.ellipse(cx, tp + band, rx * ri, ry * ri, 0, TAU, Math.PI, true); c.fill();
    for (let i = 0; i < 24; i++) { const a = Math.PI + Math.PI * i / 24; line([cx + Math.cos(a) * rx * ri, tp + band + Math.sin(a) * ry * ri], [cx + Math.cos(a) * rx * ri, tp + Math.sin(a) * ry * ri], 'rgba(150,135,110,.45)', 0.6); }
    const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, '#F4EEE0'); g.addColorStop(0.55, '#E6DDC8'); g.addColorStop(1, '#C9BC9E');
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, tp, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, tp + band); c.ellipse(cx, tp + band, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,100,70,.5)'; c.lineWidth = 0.8; c.stroke();
    c.fillStyle = '#F8F4EA'; c.beginPath(); c.ellipse(cx, tp, rx, ry, 0, 0, TAU); c.ellipse(cx, tp, rx * ri, ry * ri, 0, 0, TAU); c.fill('evenodd');
    c.strokeStyle = 'rgba(150,130,100,.45)'; c.stroke();
    const name = 'DR D Y PATIL EDUCATIONAL COMPLEX AKURDI PUNE';
    c.font = `800 ${Math.max(5, k * 0.17)}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4E5466';
    for (let i = 0; i < name.length; i++) {
      const th = Math.PI * (0.93 - 0.86 * (i + 0.5) / name.length);
      const x = cx + rx * Math.cos(th), y = tp + band * 0.5 + ry * Math.sin(th);
      c.save(); c.translate(x, y); c.rotate(Math.atan2(-ry * Math.cos(th), rx * Math.sin(th))); c.fillText(name[i], 0, 0); c.restore();
    }
  });
  // flower beds and the DYP stone in front of the gate
  at(gV + gR + 0.4, () => {
    for (const sd of [-1, 1]) {
      const b = boxAt(gU + sd * 2.6, gV + gR + 0.4, 1.3, 0.8);
      box(b, 0, 0.18, [222, 196, 170], [196, 166, 140], [96, 146, 80]);
      for (let i = 0; i < 40; i++) {
        const p = T(b, 0.08 + 0.84 * r(), 0.1 + 0.8 * r(), 0.2);
        c.fillStyle = ['#E63946', '#F4A261', '#FFD166', '#FF8FAB', '#FFFFFF'][i % 5];
        c.beginPath(); c.arc(p[0], p[1], k * 0.055, 0, TAU); c.fill();
      }
    }
    const st = boxAt(gU + 2.0, gV + gR + 1.5, 0.7, 0.4);
    box(st, 0, 0.6, [214, 172, 150], [184, 140, 120], [226, 192, 172]);
    faceText(L, st, 0.5, 0.32, 'DYP', k * 0.24, '#C08A2A', 900);
  });

  items.sort((a, b) => a.v - b.v).forEach(it => it.f());

  // fade the far end of the world into the sky (fog)
  c.globalCompositeOperation = 'destination-out';
  const f = c.createLinearGradient(0, 0, 0, oy + 4 * k);
  f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(0.55, 'rgba(0,0,0,.55)'); f.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = f; c.fillRect(0, 0, w, oy + 4 * k);
  c.globalCompositeOperation = 'source-over';
  c.font = `italic 500 ${k * 0.32}px Inter, sans-serif`; c.fillStyle = 'rgba(90,100,110,.55)'; c.textAlign = 'center';
  const nx = G(-5.5, 3.6); c.fillText("what's next?", nx[0] + k * 0.6, nx[1]);
  return W;
}

function tinted(W, pal) {
  const t = document.createElement('canvas');
  t.width = W.cv.width; t.height = W.cv.height;
  const c = t.getContext('2d');
  c.drawImage(W.cv, 0, 0);
  if (pal.tint.join() !== '255,255,255') {
    c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${pal.tint})`; c.fillRect(0, 0, t.width, t.height);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(W.cv, 0, 0);
  }
  return t;
}

// ---- the character: proportioned figure, side profile, fair skin --------------------------
const SKIN = '#F2CFB3', SKIN_SH = '#DCAB8E', LINE = 'rgba(52,36,28,.5)';
const HAIR = '#1E1613', HAIR_HI = '#4A3A30';
const LOOKS = [
  { h: 0.74, head: 0.15, shirt: '#F3F5F9', shirtSh: '#D3DAE6', sleeve: 'short', pants: '#2C395C', shoe: '#1D1E22', sole: '#111214', tie: '#2C395C', belt: '#1D1E22', bag: '#2F6FD0', hair: 'neat' },
  { h: 0.94, head: 0.137, shirt: '#58667F', shirtSh: '#46526A', sleeve: 'long', pants: '#3D5B88', shoe: '#F1F1F1', sole: '#C9C9C9', hood: true, books: '#E2B246', hair: 'messy' },
  { h: 1.00, head: 0.13, shirt: '#A9C9E8', shirtSh: '#86A9CC', sleeve: 'rolled', pants: '#283247', shoe: '#ECECEC', sole: '#B9B9B9', bag: '#26272B', lanyard: '#C62828', collar: true, watch: true, hair: 'quiff' },
];
function capsule(c, a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  c.beginPath(); c.moveTo(a[0] + nx * ra, a[1] + ny * ra); c.lineTo(b[0] + nx * rb, b[1] + ny * rb); c.lineTo(b[0] - nx * rb, b[1] - ny * rb); c.lineTo(a[0] - nx * ra, a[1] - ny * ra); c.closePath(); c.fill();
  c.beginPath(); c.arc(a[0], a[1], ra, 0, TAU); c.fill(); c.beginPath(); c.arc(b[0], b[1], rb, 0, TAU); c.fill();
}
// a tapered limb through pts with radii rs: outline pass, then colour pass, so joints stay clean
function limb(c, pts, rs, col) {
  for (const e of [0.7, 0]) { c.fillStyle = e ? LINE : col; for (let i = 0; i < pts.length - 1; i++) capsule(c, pts[i], pts[i + 1], rs[i] + e, rs[i + 1] + e); }
}
// two-bone IK; pick chooses which of the two joint solutions to use
function ik(a, b, l1, l2, pick) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), dd = clamp(d, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const th = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
  const j = pick([a[0] + l1 * Math.cos(th + al), a[1] + l1 * Math.sin(th + al)], [a[0] + l1 * Math.cos(th - al), a[1] + l1 * Math.sin(th - al)]);
  const e = Math.atan2(b[1] - j[1], b[0] - j[0]);
  return [j, d > dd ? [j[0] + l2 * Math.cos(e), j[1] + l2 * Math.sin(e)] : b];
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) * 0.8 | 0},${(n >> 8 & 255) * 0.8 | 0},${(n & 255) * 0.8 | 0})`;
}
// ride = { hip, foot, hand, lean, helmet } in local px (facing right), or null to stand / walk
function person(c, x, y, H, look, phase, moving, facing, ride = null) {
  c.save(); c.translate(x, y);
  if (!ride) { c.fillStyle = 'rgba(30,45,30,.28)'; c.beginPath(); c.ellipse(0, 0, H * 0.17, H * 0.045, 0, 0, TAU); c.fill(); }
  c.scale(facing, 1);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const u = v => v * H, walk = moving && !ride;
  const L1 = u(0.255), L2 = u(0.245), U1 = u(0.165), U2 = u(0.155);
  const bob = walk ? -Math.abs(Math.cos(phase)) * u(0.016) : Math.sin(phase * 0.25) * u(0.003);
  const hip = ride ? ride.hip : [0, -u(0.52) + bob];
  const lean = ride ? ride.lean : walk ? 0.06 : 0;
  const fwd = [Math.cos(lean), Math.sin(lean)], up = [Math.sin(lean), -Math.cos(lean)];
  const TW = (f, h) => [hip[0] + u(f) * fwd[0] + u(h) * up[0], hip[1] + u(f) * fwd[1] + u(h) * up[1]];   // torso-local to px
  const sh = TW(0.005, 0.29);

  const leg = near => {
    if (ride) { const [kn, ft] = ik(hip, [ride.foot[0] - (near ? 0 : u(0.03)), ride.foot[1]], L1, L2, (a, b) => (a[0] > b[0] ? a : b)); return [hip, kn, ft, 0]; }
    const ph = phase + (near ? 0 : Math.PI), s = walk ? Math.sin(ph) : (near ? 0.04 : -0.04), cph = walk ? Math.cos(ph) : 0;
    const a1 = 0.42 * s, a2 = a1 - (walk ? 0.1 + 0.6 * Math.max(0, cph) : 0.02);
    const kn = [hip[0] + Math.sin(a1) * L1, hip[1] + Math.cos(a1) * L1], ft = [kn[0] + Math.sin(a2) * L2, kn[1] + Math.cos(a2) * L2];
    return [hip, kn, ft, walk ? clamp(-a2 * 0.5, -0.35, 0.5) : 0];
  };
  const arm = near => {
    const s0 = TW(0.0, 0.27);
    if (ride) { const [el, hn] = ik(s0, [ride.hand[0] - (near ? 0 : u(0.02)), ride.hand[1]], U1, U2, (a, b) => (a[1] > b[1] ? a : b)); return [s0, el, hn]; }
    const ph = phase + (near ? Math.PI : 0);
    let b1 = walk ? 0.36 * Math.sin(ph) : (near ? 0.05 : -0.03), b2 = b1 + (walk ? 0.25 + 0.25 * Math.max(0, Math.sin(ph)) : 0.12);
    if (look.books) { b1 = near ? 0.35 : 0.2; b2 = near ? 1.95 : 1.65; }
    const el = [s0[0] + Math.sin(b1) * U1, s0[1] + Math.cos(b1) * U1];
    return [s0, el, [el[0] + Math.sin(b2) * U2, el[1] + Math.cos(b2) * U2]];
  };
  const drawLeg = (p, dark) => {
    const pc = dark ? shade(look.pants) : look.pants;
    limb(c, p.slice(0, 3), [u(0.056), u(0.042), u(0.03)], pc);
    c.save(); c.translate(p[2][0], p[2][1]); c.rotate(p[3]);                       // shoe
    c.fillStyle = dark ? shade(look.shoe) : look.shoe; c.strokeStyle = LINE; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-u(0.035), -u(0.03)); c.lineTo(u(0.02), -u(0.032)); c.quadraticCurveTo(u(0.085), -u(0.022), u(0.09), u(0.012)); c.lineTo(-u(0.04), u(0.012)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = look.sole; c.fillRect(-u(0.04), u(0.006), u(0.13), u(0.012));
    c.restore();
  };
  const drawArm = (p, dark) => {
    const sl = dark ? shade(look.sleeve === 'long' ? look.shirt : look.shirt) : look.shirt, sk = dark ? SKIN_SH : SKIN;
    const [s0, el, hn] = p, mid = [el[0] + (hn[0] - el[0]) * 0.3, el[1] + (hn[1] - el[1]) * 0.3];
    if (look.sleeve === 'long') limb(c, [s0, el, hn], [u(0.034), u(0.027), u(0.021)], sl);
    else if (look.sleeve === 'rolled') { limb(c, [el, hn], [u(0.025), u(0.02)], sk); limb(c, [s0, el, mid], [u(0.035), u(0.028), u(0.027)], sl); }
    else { limb(c, [el, hn], [u(0.024), u(0.019)], sk); limb(c, [s0, [(s0[0] + el[0]) / 2, (s0[1] + el[1]) / 2]], [u(0.036), u(0.033)], sl); limb(c, [[(s0[0] + el[0]) / 2, (s0[1] + el[1]) / 2], el], [u(0.025), u(0.024)], sk); }
    c.fillStyle = sk; c.beginPath(); c.ellipse(hn[0], hn[1], u(0.024), u(0.03), 0, 0, TAU); c.fill();
    if (look.watch && !dark) { const wp = [el[0] + (hn[0] - el[0]) * 0.85, el[1] + (hn[1] - el[1]) * 0.85]; c.fillStyle = '#2A2C31'; c.beginPath(); c.arc(wp[0], wp[1], u(0.02), 0, TAU); c.fill(); }
  };

  const far = leg(false), nearL = leg(true), farA = arm(false), nearA = arm(true);
  drawLeg(far, true);
  drawArm(farA, true);
  if (look.bag) {                                                                    // backpack
    const b0 = TW(-0.13, 0.27), b1 = TW(-0.045, 0.27), b2 = TW(-0.045, 0.07), b3 = TW(-0.13, 0.07);
    c.fillStyle = look.bag; c.strokeStyle = LINE; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(...b0); c.lineTo(...b1); c.lineTo(...b2); c.quadraticCurveTo(...TW(-0.15, 0.05), ...b3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = shade(look.bag); const pk = [TW(-0.14, 0.2), TW(-0.1, 0.2), TW(-0.1, 0.1), TW(-0.14, 0.1)]; c.beginPath(); pk.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill();
  }
  // pelvis and torso
  c.fillStyle = look.pants; c.beginPath(); c.ellipse(hip[0], hip[1], u(0.062), u(0.048), lean, 0, TAU); c.fill();
  const torso = [[-0.054, 0.0], [-0.058, 0.1], [-0.063, 0.2], [-0.055, 0.26], [-0.03, 0.295], [0.01, 0.305], [0.045, 0.29], [0.064, 0.24], [0.068, 0.18], [0.058, 0.1], [0.055, 0.0]].map(([f, h]) => TW(f, h));
  c.fillStyle = look.shirt; c.strokeStyle = LINE; c.lineWidth = 0.8;
  c.beginPath(); torso.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); c.stroke();
  c.save(); c.clip(); c.fillStyle = look.shirtSh; c.beginPath(); [TW(-0.07, -0.02), TW(-0.015, -0.02), TW(-0.03, 0.32), TW(-0.07, 0.32)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.fill(); c.restore();
  if (look.belt) { c.strokeStyle = look.belt; c.lineWidth = u(0.018); c.beginPath(); c.moveTo(...TW(-0.054, 0.012)); c.lineTo(...TW(0.055, 0.012)); c.stroke(); }
  if (look.tie) { c.fillStyle = look.tie; c.beginPath(); [TW(0.04, 0.285), TW(0.056, 0.285), TW(0.064, 0.14), TW(0.05, 0.12), TW(0.045, 0.14)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); c.strokeStyle = '#C23B3B'; c.lineWidth = 0.7; for (const h of [0.24, 0.2, 0.16]) { c.beginPath(); c.moveTo(...TW(0.042, h)); c.lineTo(...TW(0.062, h - 0.012)); c.stroke(); } }
  if (look.collar) { c.fillStyle = '#E8F1FA'; c.beginPath(); [TW(0.012, 0.305), TW(0.05, 0.288), TW(0.03, 0.262)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,80,110,.45)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(...TW(0.058, 0.26)); c.lineTo(...TW(0.056, 0.02)); c.stroke(); }
  if (look.hood) {
    c.fillStyle = look.shirtSh; c.beginPath(); c.ellipse(...TW(-0.035, 0.3), u(0.045), u(0.03), lean, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(240,240,240,.8)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(...TW(0.045, 0.28)); c.lineTo(...TW(0.05, 0.2)); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(...TW(0.0, 0.11)); c.lineTo(...TW(0.058, 0.11)); c.stroke();
  }
  if (look.bag) { c.strokeStyle = shade(look.bag); c.lineWidth = u(0.016); c.beginPath(); c.moveTo(...TW(-0.035, 0.29)); c.quadraticCurveTo(...TW(0.04, 0.24), ...TW(0.02, 0.1)); c.stroke(); }
  if (look.lanyard) { c.strokeStyle = look.lanyard; c.lineWidth = 1; c.beginPath(); c.moveTo(...TW(-0.01, 0.3)); c.lineTo(...TW(0.045, 0.17)); c.stroke(); const cd = TW(0.045, 0.17); c.fillStyle = '#FFFFFF'; c.fillRect(cd[0] - u(0.015), cd[1], u(0.032), u(0.045)); c.fillStyle = '#3B82F6'; c.fillRect(cd[0] - u(0.015), cd[1], u(0.032), u(0.01)); }
  drawLeg(nearL, false);
  if (look.books) { const hn = nearA[2]; c.save(); c.translate(hn[0], hn[1]); c.rotate(-0.15); c.fillStyle = '#B03A2E'; c.fillRect(-u(0.07), -u(0.1), u(0.1), u(0.14)); c.fillStyle = look.books; c.fillRect(-u(0.065), -u(0.12), u(0.1), u(0.03)); c.restore(); }
  drawArm(nearA, false);

  // neck and head: side profile, upright even when leaning
  const nk = TW(0.012, 0.3), ry = u(look.head) / 2, rx = ry * 0.86;
  c.fillStyle = SKIN_SH; capsule(c, nk, [nk[0] + u(0.008), nk[1] - u(0.035)], u(0.024), u(0.022));
  const hc = [nk[0] + u(0.012), nk[1] - u(0.035) - ry * 0.82];
  const Hp = (fx, fy) => [hc[0] + fx * rx, hc[1] + fy * ry];
  c.fillStyle = SKIN; c.strokeStyle = LINE; c.lineWidth = 0.7;
  c.beginPath(); c.ellipse(hc[0], hc[1], rx, ry, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(...Hp(0.3, -0.9)); c.quadraticCurveTo(...Hp(0.92, -0.78), ...Hp(0.97, -0.22));
  c.lineTo(...Hp(1.0, -0.05)); c.lineTo(...Hp(1.2, 0.2)); c.lineTo(...Hp(1.02, 0.32)); c.lineTo(...Hp(1.05, 0.44)); c.lineTo(...Hp(0.98, 0.52)); c.lineTo(...Hp(1.02, 0.6));
  c.quadraticCurveTo(...Hp(1.0, 0.85), ...Hp(0.6, 0.95)); c.quadraticCurveTo(...Hp(0.1, 0.98), ...Hp(-0.25, 0.6)); c.lineTo(...Hp(-0.3, 0)); c.closePath(); c.fill();
  c.stroke();
  c.fillStyle = 'rgba(205,150,120,.35)'; c.beginPath(); c.moveTo(...Hp(-0.25, 0.6)); c.quadraticCurveTo(...Hp(0.2, 0.95), ...Hp(0.55, 0.93)); c.quadraticCurveTo(...Hp(0.15, 0.7), ...Hp(-0.1, 0.3)); c.closePath(); c.fill();   // jaw shadow
  c.fillStyle = SKIN_SH; c.beginPath(); c.ellipse(...Hp(-0.12, 0.08), rx * 0.2, ry * 0.27, 0, 0, TAU); c.fill();                  // ear
  c.strokeStyle = 'rgba(150,95,75,.6)'; c.lineWidth = 0.6; c.beginPath(); c.arc(...Hp(-0.1, 0.08), rx * 0.1, -1.2, 1.4); c.stroke();
  c.fillStyle = '#2B1E18'; c.beginPath(); c.ellipse(...Hp(0.64, -0.03), Math.max(0.7, rx * 0.12), Math.max(0.5, ry * 0.07), 0, 0, TAU); c.fill();   // eye
  c.strokeStyle = HAIR; c.lineWidth = Math.max(0.7, ry * 0.08); c.beginPath(); c.moveTo(...Hp(0.48, -0.24)); c.lineTo(...Hp(0.88, -0.27)); c.stroke();   // brow
  c.strokeStyle = '#B47868'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(...Hp(0.88, 0.52)); c.lineTo(...Hp(0.99, 0.52)); c.stroke();   // lips
  if (ride && ride.helmet) {                                                          // helmet
    c.fillStyle = ride.helmet; c.strokeStyle = LINE; c.lineWidth = 0.8;
    c.beginPath(); c.ellipse(hc[0] - rx * 0.05, hc[1] - ry * 0.05, rx * 1.18, ry * 1.12, 0, Math.PI * 0.9, Math.PI * 2.1); c.lineTo(...Hp(0.95, 0.15)); c.lineTo(...Hp(-0.6, 0.55)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(40,60,80,.6)'; c.beginPath(); c.moveTo(...Hp(0.35, -0.42)); c.lineTo(...Hp(1.15, -0.36)); c.lineTo(...Hp(1.08, 0.12)); c.lineTo(...Hp(0.45, 0.06)); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(...Hp(-0.3, -0.6), rx * 0.28, ry * 0.14, -0.4, 0, TAU); c.fill();
  } else {                                                                            // hair, styled per age
    const lift = look.hair === 'quiff' ? 0.22 : look.hair === 'messy' ? 0.12 : 0.04;
    c.fillStyle = HAIR; c.beginPath();
    c.moveTo(...Hp(0.62, -0.58)); c.quadraticCurveTo(...Hp(0.85, -0.9 - lift), ...Hp(0.45, -1.08 - lift)); c.quadraticCurveTo(...Hp(-0.2, -1.22 - lift * 0.5), ...Hp(-0.8, -0.85));
    c.quadraticCurveTo(...Hp(-1.12, -0.35), ...Hp(-0.92, 0.35)); c.lineTo(...Hp(-0.42, 0.22)); c.quadraticCurveTo(...Hp(-0.3, -0.25), ...Hp(0.05, -0.32)); c.quadraticCurveTo(...Hp(0.35, -0.42), ...Hp(0.62, -0.58)); c.closePath(); c.fill();
    if (look.hair === 'messy') for (const [fx, fy] of [[0.4, -1.18], [0.05, -1.26], [-0.35, -1.15]]) { c.beginPath(); c.moveTo(...Hp(fx - 0.15, fy + 0.15)); c.lineTo(...Hp(fx + 0.08, fy - 0.08)); c.lineTo(...Hp(fx + 0.15, fy + 0.18)); c.fill(); }
    c.strokeStyle = HAIR_HI; c.lineWidth = Math.max(0.6, ry * 0.08); c.beginPath(); c.moveTo(...Hp(0.45, -0.9 - lift)); c.quadraticCurveTo(...Hp(0.0, -1.08 - lift * 0.6), ...Hp(-0.45, -0.88)); c.stroke();
    c.fillStyle = HAIR; c.beginPath(); c.moveTo(...Hp(-0.05, -0.3)); c.lineTo(...Hp(0.06, 0.05)); c.lineTo(...Hp(-0.08, 0.05)); c.closePath(); c.fill();    // sideburn
  }
  c.restore();
}

// ---- vehicles: side views in units of the adult height A, at ground (0,0), facing right ----------
function wheel(c, x, y, wr, spin, rim, spokes) {
  c.fillStyle = '#1E2126'; c.beginPath(); c.arc(x, y, wr, 0, TAU); c.fill();
  c.fillStyle = rim; c.beginPath(); c.arc(x, y, wr * 0.68, 0, TAU); c.fill();
  c.fillStyle = '#2A2E35'; c.beginPath(); c.arc(x, y, wr * 0.54, 0, TAU); c.fill();
  c.strokeStyle = rim; c.lineWidth = Math.max(1, wr * 0.12);
  for (let i = 0; i < spokes; i++) { const a = spin + TAU * i / spokes; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * wr * 0.6, y + Math.sin(a) * wr * 0.6); c.stroke(); }
  c.fillStyle = '#9AA1AA'; c.beginPath(); c.arc(x, y, wr * 0.14, 0, TAU); c.fill();
}
const blob = (c, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1; c.stroke(); };

// a scooty (Activa-style): small wheels, step-through floorboard, front apron
const SCOOTY = { body: '#3E6FB0', helmet: '#F2F2F2', seat: [-0.22, -0.5], foot: [0.07, -0.16], hand: [0.22, -0.67], lean: 0.42 };
function scooty(c, A, spin, t, body = SCOOTY.body) {
  const wr = A * 0.13, u = v => v * A;
  c.fillStyle = 'rgba(30,45,30,.28)'; c.beginPath(); c.ellipse(0, 0, A * 0.5, A * 0.07, 0, 0, TAU); c.fill();
  wheel(c, u(-0.33), -wr, wr, spin, '#B9C0C8', 5); wheel(c, u(0.34), -wr, wr, spin, '#B9C0C8', 5);
  blob(c, [[u(-0.47), u(-0.26)], [u(-0.42), u(-0.42)], [u(-0.1), u(-0.44)], [u(-0.02), u(-0.3)], [u(0.02), u(-0.16)], [u(-0.2), u(-0.14)], [u(-0.42), u(-0.18)]], body);
  blob(c, [[u(-0.04), u(-0.17)], [u(0.22), u(-0.17)], [u(0.22), u(-0.13)], [u(-0.04), u(-0.13)]], '#2A2D33');
  blob(c, [[u(0.18), u(-0.13)], [u(0.24), u(-0.6)], [u(0.33), u(-0.66)], [u(0.4), u(-0.5)], [u(0.43), u(-0.24)], [u(0.3), u(-0.13)]], body);
  blob(c, [[u(0.3), u(-0.32)], [u(0.48), u(-0.3)], [u(0.47), u(-0.2)], [u(0.3), u(-0.22)]], body);
  c.fillStyle = '#FFF4C8'; c.beginPath(); c.ellipse(u(0.37), u(-0.6), u(0.035), u(0.025), 0, 0, TAU); c.fill();
  blob(c, [[u(-0.42), u(-0.43)], [u(-0.08), u(-0.45)], [u(-0.06), u(-0.5)], [u(-0.4), u(-0.5)]], '#1D1F24');
  c.fillStyle = '#E0484A'; c.fillRect(u(-0.48), u(-0.32), u(0.03), u(0.04));
  c.strokeStyle = '#2A2D33'; c.lineWidth = u(0.025); c.lineCap = 'round'; c.beginPath(); c.moveTo(u(0.3), u(-0.66)); c.lineTo(u(0.2), u(-0.68)); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(u(-0.38), u(-0.38)); c.quadraticCurveTo(u(-0.2), u(-0.42), u(-0.06), u(-0.36)); c.stroke();
}

// a Royal Enfield Hunter 350: round headlamp, teardrop tank, single flat seat, short tail, chrome exhaust
const HUNTER = { tank: '#1C1E22', stripe: '#E03A3A', helmet: '#2B2D33', seat: [-0.21, -0.58], foot: [-0.02, -0.27], hand: [0.22, -0.77], lean: 0.55 };
function hunter(c, A, spin, t, tank = HUNTER.tank) {
  const wr = A * 0.19, u = v => v * A, thump = Math.sin(t * 38) * 0.4;
  c.fillStyle = 'rgba(30,45,30,.28)'; c.beginPath(); c.ellipse(0, 0, A * 0.6, A * 0.08, 0, 0, TAU); c.fill();
  wheel(c, u(-0.42), -wr, wr, spin, '#3A3F47', 6); wheel(c, u(0.44), -wr, wr, spin, '#3A3F47', 6);
  c.translate(0, thump);
  c.strokeStyle = '#2C3036'; c.lineWidth = u(0.035); c.lineCap = 'round';
  c.beginPath(); c.moveTo(u(-0.42), -wr); c.lineTo(u(-0.12), u(-0.33)); c.lineTo(u(-0.3), u(-0.52)); c.stroke();
  c.strokeStyle = '#B8BEC6'; c.lineWidth = u(0.03); c.beginPath(); c.moveTo(u(0.3), u(-0.68)); c.lineTo(u(0.44), -wr); c.stroke();
  blob(c, [[u(-0.1), u(-0.38)], [u(0.16), u(-0.4)], [u(0.2), u(-0.18)], [u(0.08), u(-0.12)], [u(-0.1), u(-0.16)]], '#30343B');
  c.strokeStyle = '#8C939C'; c.lineWidth = 1;
  for (let i = 0; i < 5; i++) { const y = u(-0.36 + i * 0.035); c.beginPath(); c.moveTo(u(-0.02), y); c.lineTo(u(0.14), y - u(0.01)); c.stroke(); }
  c.fillStyle = '#9AA2AB'; c.beginPath(); c.arc(u(0.02), u(-0.2), u(0.05), 0, TAU); c.fill();
  c.strokeStyle = '#D5DAE0'; c.lineWidth = u(0.045); c.beginPath(); c.moveTo(u(0.12), u(-0.2)); c.quadraticCurveTo(u(-0.05), u(-0.12), u(-0.52), u(-0.24)); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(u(-0.1), u(-0.15)); c.lineTo(u(-0.45), u(-0.235)); c.stroke();
  blob(c, [[u(-0.06), u(-0.5)], [u(0.02), u(-0.62)], [u(0.2), u(-0.66)], [u(0.3), u(-0.6)], [u(0.26), u(-0.5)], [u(0.05), u(-0.44)]], tank);
  c.strokeStyle = HUNTER.stripe; c.lineWidth = u(0.022); c.beginPath(); c.moveTo(u(0.02), u(-0.55)); c.quadraticCurveTo(u(0.14), u(-0.6), u(0.25), u(-0.57)); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(u(0.06), u(-0.6)); c.quadraticCurveTo(u(0.14), u(-0.63), u(0.22), u(-0.62)); c.stroke();
  blob(c, [[u(-0.42), u(-0.53)], [u(-0.06), u(-0.52)], [u(-0.05), u(-0.57)], [u(-0.4), u(-0.59)]], '#17181C');
  blob(c, [[u(-0.42), u(-0.52)], [u(-0.56), u(-0.47)], [u(-0.56), u(-0.44)], [u(-0.4), u(-0.48)]], '#2C3036');
  c.fillStyle = '#E0484A'; c.fillRect(u(-0.575), u(-0.48), u(0.03), u(0.03));
  c.fillStyle = '#2C3036'; c.beginPath(); c.arc(u(0.36), u(-0.68), u(0.065), 0, TAU); c.fill();
  c.fillStyle = '#FFF4C8'; c.beginPath(); c.arc(u(0.375), u(-0.68), u(0.045), 0, TAU); c.fill();
  blob(c, [[u(0.4), u(-0.4)], [u(0.52), u(-0.38)], [u(0.5), u(-0.33)], [u(0.4), u(-0.35)]], '#2C3036');
  c.strokeStyle = '#2A2D33'; c.lineWidth = u(0.025); c.lineCap = 'round'; c.beginPath(); c.moveTo(u(0.3), u(-0.74)); c.lineTo(u(0.2), u(-0.78)); c.stroke();
  c.strokeStyle = '#8C939C'; c.lineWidth = 1; c.beginPath(); c.moveTo(u(0.25), u(-0.77)); c.lineTo(u(0.22), u(-0.88)); c.stroke();
  c.fillStyle = '#2A2D33'; c.beginPath(); c.arc(u(0.22), u(-0.9), u(0.025), 0, TAU); c.fill();
}

// a Pune auto-rickshaw: black body, yellow canopy
function autoRickshaw(c, x, y, A) {
  const u = v => v * A;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(30,45,30,.28)'; c.beginPath(); c.ellipse(0, 0, A * 0.6, A * 0.08, 0, 0, TAU); c.fill();
  wheel(c, u(-0.4), -A * 0.11, A * 0.11, 0, '#9AA1AA', 5); wheel(c, u(0.4), -A * 0.11, A * 0.11, 0, '#9AA1AA', 5);
  blob(c, [[u(-0.58), u(-0.14)], [u(0.5), u(-0.14)], [u(0.52), u(-0.3)], [u(0.4), u(-0.4)], [u(-0.6), u(-0.42)]], '#1F2226');
  blob(c, [[u(0.32), u(-0.4)], [u(0.5), u(-0.36)], [u(0.48), u(-0.78)], [u(0.36), u(-0.8)]], '#1F2226');
  blob(c, [[u(0.37), u(-0.78)], [u(0.47), u(-0.76)], [u(0.47), u(-0.5)], [u(0.38), u(-0.52)]], '#9FB7C8');
  blob(c, [[u(-0.66), u(-0.42)], [u(-0.66), u(-0.88)], [u(-0.4), u(-0.98)], [u(0.3), u(-0.98)], [u(0.42), u(-0.86)], [u(-0.58), u(-0.86)], [u(-0.58), u(-0.42)]], '#F2C531');
  blob(c, [[u(-0.62), u(-0.86)], [u(0.42), u(-0.86)], [u(0.42), u(-0.82)], [u(-0.62), u(-0.82)]], '#D9A91E');
  c.fillStyle = '#FFF4C8'; c.beginPath(); c.arc(u(0.5), u(-0.25), u(0.035), 0, TAU); c.fill();
  c.fillStyle = '#2A2D33'; c.fillRect(u(-0.3), u(-0.62), u(0.35), u(0.06));
  c.restore();
}
// a yellow school bus
function schoolBus(c, x, y, A) {
  const u = v => v * A;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(30,45,30,.28)'; c.beginPath(); c.ellipse(0, 0, A * 1.25, A * 0.12, 0, 0, TAU); c.fill();
  wheel(c, u(-0.75), -A * 0.15, A * 0.15, 0, '#9AA1AA', 6); wheel(c, u(0.75), -A * 0.15, A * 0.15, 0, '#9AA1AA', 6);
  blob(c, [[u(-1.15), u(-0.18)], [u(1.15), u(-0.18)], [u(1.18), u(-0.95)], [u(1.05), u(-1.05)], [u(-1.12), u(-1.05)], [u(-1.17), u(-0.9)]], '#F2C230');
  c.fillStyle = '#23252B'; c.fillRect(u(-1.15), u(-0.42), u(2.3), u(0.08));
  for (let i = 0; i < 6; i++) { c.fillStyle = '#6E8AA0'; c.fillRect(u(-1.02 + i * 0.32), u(-0.92), u(0.26), u(0.26)); }
  c.fillStyle = '#9FB7C8'; c.fillRect(u(0.96), u(-0.92), u(0.16), u(0.42));
  c.fillStyle = '#4A5560'; c.fillRect(u(0.7), u(-0.6), u(0.16), u(0.42));
  c.font = `900 ${u(0.11)}px Inter, sans-serif`; c.fillStyle = '#23252B'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', u(-0.25), u(-0.55));
  c.fillStyle = '#E0484A'; c.fillRect(u(-1.16), u(-0.3), u(0.04), u(0.06));
  c.restore();
}

// draws a vehicle with its rider, or parked when look is null
function ridden(c, x, y, A, H, look, kind, facing, spin, t) {
  const V = kind === 'hunter' ? HUNTER : SCOOTY;
  c.save(); c.translate(x, y); c.scale(facing, 1);
  (kind === 'hunter' ? hunter : scooty)(c, A, spin, t);
  c.restore();
  if (!look) return;
  person(c, x, y + (kind === 'hunter' ? Math.sin(t * 38) * 0.4 : 0), H, look, 0, true, facing,
    { hip: [V.seat[0] * A, V.seat[1] * A], foot: [V.foot[0] * A, V.foot[1] * A], hand: [V.hand[0] * A, V.hand[1] * A], lean: V.lean, helmet: V.helmet });
}

// ---- the screen ------------------------------------------------------------------------------
// Painting the world is the slow part (~100 ms+), so it is done once per width and kept, with one
// tinted copy per light. prewarmJourney paints it in idle time before Education is ever opened.
const worlds = new Map();
function worldFor(w, pal) {
  let W = worlds.get(w);
  if (!W) { W = build(w); W.tints = {}; worlds.set(w, W); }
  W.tints[pal.name] ||= tinted(W, pal);
  return W;
}
export function prewarmJourney(w) {
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  idle(() => worldFor(w, palette()), { timeout: 4000 });
}

export function journeyScene() {
  const el = document.createElement('div');
  el.className = 'journey';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const card = document.createElement('div');
  card.className = 'jr-card';
  card.innerHTML = `<div class="jr-steps" role="tablist">${STOPS.map((s, i) => `<button type="button" class="jr-step" data-i="${i}" role="tab" style="--acc:${s.acc}">${s.short}</button>`).join('')}</div><div class="jr-body" aria-live="polite"></div>`;
  const hint = document.createElement('div');
  hint.className = 'jr-hint'; hint.textContent = 'Tap a building to go there';
  const body = card.querySelector('.jr-body');

  let W = null, world = null, pal = palette(), size = '';
  let at = 2, target = 2, s = 0, phase = 0, moving = false, last = null, camY = null, stage = 2, facing = 1, odo = 0, smokeAt = 0;
  const puffs = [];
  const stars = Array.from({ length: 50 }, () => [Math.random(), Math.random() * 0.3, Math.random() * TAU]);
  const clouds = Array.from({ length: 4 }, (_, i) => [Math.random(), 0.03 + 0.07 * Math.random(), 0.6 + 0.6 * Math.random(), i]);
  const start = new Date(2023, 5, 1), end = new Date(2027, 5, 1);
  const progress = clamp((Date.now() - start) / (end - start), 0, 1);

  function show(i) {
    const s0 = STOPS[i], e = EDUCATION[s0.edu];
    card.style.setProperty('--acc', s0.acc);
    card.querySelectorAll('.jr-step').forEach(b => { const on = +b.dataset.i === i; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    body.innerHTML = `
      <div class="jr-top"><div><div class="jr-title">${esc(e.title)}</div><div class="jr-co">${esc(e.company)}</div></div><div class="jr-grade">${esc(e.grade)}</div></div>
      <div class="jr-meta">${esc(e.start)} – ${esc(e.end)}  ·  ${esc(e.location)}</div>
      <div class="jr-note">${esc(e.bullets[0] || '')}</div>`;
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
  }
  // tap a building: the character travels there and its card pops up on arrival;
  // tap the building you're already at to open or close its card
  let open = false, manual = null;
  const setOpen = v => { open = v; card.classList.toggle('open', v); card.setAttribute('aria-hidden', !v); };
  function go(i) {
    if (!W) return;
    hint.classList.add("gone"); manual = null;
    if (i === target) { if (at === target) { if (!open) show(i); setOpen(!open); } return; }
    target = i; setOpen(false);
    if (reduce) { s = W.stopS[i]; at = i; stage = stageAt(s); show(i); setOpen(true); }
  }
  card.addEventListener('click', e => { const b = e.target.closest('.jr-step'); if (b) go(+b.dataset.i); });

  function pos(sv) {
    const { sp, len } = W.path;
    let i = 1; while (i < len.length - 1 && len[i] < sv) i++;
    const f = clamp((sv - len[i - 1]) / ((len[i] - len[i - 1]) || 1), 0, 1);
    return [sp[i - 1][0] + (sp[i][0] - sp[i - 1][0]) * f, sp[i - 1][1] + (sp[i][1] - sp[i - 1][1]) * f, sp[i][0] - sp[i - 1][0]];
  }
  const stageAt = sv => (sv > W.mile[1] ? 2 : sv > W.mile[0] ? 1 : 0);

  const fx = loopCanvas((c, w, h, t) => {
    const key = `${Math.round(w)}`;
    if (key !== size) { size = key; W = worldFor(w, pal); world = W.tints[pal.name]; s = W.stopS[at]; stage = stageAt(s); camY = null; }
    const dt = last == null ? 0 : clamp(t - last, 0, 0.1); last = t;
    const k = W.k;

    // travelling
    const goal = W.stopS[target];
    if (Math.abs(goal - s) > 0.5) {
      const dist = Math.abs(goal - W.stopS[at]), v = Math.max(170, dist / 3.0), dir = Math.sign(goal - s), ds = Math.min(v * dt, Math.abs(goal - s));
      s += dir * ds; odo += ds;
      moving = true; phase += dt * TAU * 1.9;
      const st = stageAt(s);
      if (st !== stage) {
        stage = st;
        const [px, py] = pos(s);
        for (let i = 0; i < 14; i++) puffs.push({ x: px, y: py - k * 0.9, vx: (Math.random() - 0.5) * k * 2.2, vy: -Math.random() * k * 1.6, a: 0, col: '255,255,255', life: 0.7 });
      }
    } else if (moving || at !== target) {
      s = goal; moving = false; at = target; show(at); setOpen(true);
    } else phase += dt * 2;
    const [px, py, dx] = pos(s);
    if (moving && Math.abs(dx) > 0.2) facing = Math.sign(dx) * Math.sign(goal - s || 1);

    // camera keeps the character in the open area above the card,
    // but never so far down that the stop's label (and the cap, at college) leaves the top
    const free = h - (open ? card.offsetHeight : 0) - 16;
    const keep = Math.min(W.labels[target][1], target === 2 ? W.cap[1] - k * 0.7 : Infinity) - k * 1.6 - 56;   // 56: clear the floating title
    const want = clamp(Math.min(py - free * 0.55, keep), 0, Math.max(0, W.Hw - h));
    camY = camY == null ? want : camY + ((manual ?? want) - camY) * (1 - Math.exp(-dt * (manual == null ? 5 : 14)));

    // sky
    const sky = c.createLinearGradient(0, 0, 0, h * 0.6);
    sky.addColorStop(0, `rgb(${pal.top})`); sky.addColorStop(1, `rgb(${pal.bot})`);
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const skyOff = -camY * 0.3;
    if (pal.night) {
      for (const [sx, sy, ph] of stars) { c.globalAlpha = 0.4 + 0.4 * Math.sin(t * 1.3 + ph); c.fillStyle = '#FFF8E0'; c.fillRect(sx * w, sy * h + skyOff, 1.4, 1.4); }
      c.globalAlpha = 1;
    } else {
      for (const [cx0, cy, sc, i] of clouds) {
        const x = ((cx0 + t * 0.006 * (1 + i * 0.3)) % 1.3 - 0.15) * w, y = cy * h + skyOff, rr = k * 1.1 * sc;
        c.fillStyle = 'rgba(255,255,255,.75)';
        c.beginPath(); c.ellipse(x, y, rr * 1.6, rr * 0.5, 0, 0, TAU); c.ellipse(x - rr * 0.6, y - rr * 0.25, rr * 0.7, rr * 0.5, 0, 0, TAU); c.ellipse(x + rr * 0.4, y - rr * 0.35, rr * 0.8, rr * 0.6, 0, 0, TAU); c.fill();
      }
    }

    c.save(); c.translate(0, -camY);
    c.drawImage(world, 0, 0, w, W.Hw);

    // night: lit windows (a steady subset) and lamp pools
    if (pal.night) {
      c.globalCompositeOperation = 'lighter';
      W.windows.forEach((q, i) => {
        if ((i * 7919) % 10 > 6) return;
        c.fillStyle = 'rgba(255,196,110,.38)'; c.beginPath(); q.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
      });
      for (const [lx, ly, sz = 1] of W.lamps) {                  // sz: street lamp 1, small pillar globe < 1
        const rr = k * 1.1 * sz, g = c.createRadialGradient(lx, ly, 0, lx, ly, rr);
        g.addColorStop(0, `rgba(255,214,150,${0.32 * sz + 0.08})`); g.addColorStop(1, 'rgba(255,214,150,0)');
        c.fillStyle = g; c.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
      }
      c.globalCompositeOperation = 'source-over';
    }

    // the tricolour over the school
    {
      const [fx0, fy0] = W.flag, fw = k * 0.9, fh = k * 0.55, n = 12;
      const wave = (i, j) => [fx0 + fw * i / n, fy0 + fh * j / 3 + Math.sin(t * 3 - i * 0.6) * k * 0.05 * (i / n)];
      ['#FF9933', '#FFFFFF', '#138808'].forEach((col, j) => {
        c.fillStyle = col; c.beginPath();
        for (let i = 0; i <= n; i++) { const [x, y] = wave(i, j); i ? c.lineTo(x, y) : c.moveTo(x, y); }
        for (let i = n; i >= 0; i--) { const [x, y] = wave(i, j + 1); c.lineTo(x, y); }
        c.closePath(); c.fill();
      });
      const [mx, my] = wave(n / 2, 1.5); c.strokeStyle = '#000080'; c.lineWidth = 0.7; c.beginPath(); c.arc(mx, my, fh * 0.12, 0, TAU); c.stroke();
    }

    // a graduation cap hovering over the college, with a ring for how much of the degree is done
    {
      const [cx, cy0] = W.cap, cy = cy0 + Math.sin(t * 1.2) * k * 0.08, rr = k * 0.62;
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.5; c.beginPath(); c.arc(cx, cy, rr, 0, TAU); c.stroke();
      c.strokeStyle = '#E5484D'; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + TAU * progress); c.stroke();
      c.fillStyle = '#23252B';
      c.beginPath(); c.moveTo(cx, cy - k * 0.32); c.lineTo(cx + k * 0.42, cy - k * 0.12); c.lineTo(cx, cy + k * 0.06); c.lineTo(cx - k * 0.42, cy - k * 0.12); c.closePath(); c.fill();
      c.fillRect(cx - k * 0.22, cy - k * 0.06, k * 0.44, k * 0.2);
      c.strokeStyle = '#F2C14E'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx, cy - k * 0.13); c.lineTo(cx + k * 0.3, cy - k * 0.02); c.lineTo(cx + k * 0.3, cy + k * 0.22 + Math.sin(t * 2) * 1.5); c.stroke();
      c.font = `700 ${k * 0.26}px Inter, sans-serif`; c.textAlign = 'center'; c.fillStyle = 'rgba(40,40,48,.75)';
      c.fillText(`${Math.round(progress * 100)}%`, cx, cy + rr + k * 0.36);
    }

    // the character: on foot at a stop, on the scooty between school and junior college,
    // on the Hunter 350 between junior college and engineering; the ride waits parked at the stop
    const A = k * AF, H = A * LOOKS[stage].h, s1 = W.stopS[1];
    const kind = s < s1 - 0.5 ? 'scooty' : s > s1 + 0.5 ? 'hunter' : goal < s ? 'scooty' : 'hunter';
    if (moving) {
      ridden(c, px, py, A, H, LOOKS[stage], kind, facing, odo / (A * (kind === 'hunter' ? 0.19 : 0.13)), t);
      if (kind === 'hunter' && t - smokeAt > 0.14) {
        smokeAt = t;
        puffs.push({ x: px - facing * A * 0.58, y: py - A * 0.24, vx: -facing * k * 0.6, vy: -k * 0.3, a: 0, col: '170,170,170', life: 0.9 });
      }
    } else {
      if (at > 0) ridden(c, px - facing * A * 0.7, py - k * 0.1, A, H, null, at === 1 ? 'scooty' : 'hunter', facing, 0, 0);
      person(c, px, py, H, LOOKS[stage], phase, false, facing);
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 0.96;
      if (p.a > p.life) { puffs.splice(i, 1); continue; }
      c.fillStyle = `rgba(${p.col},${0.7 * (1 - p.a / p.life)})`; c.beginPath(); c.arc(p.x, p.y, k * (0.1 + p.a * 0.35), 0, TAU); c.fill();
    }

    // labels over the buildings; the picked stop is highlighted straight away
    c.font = `700 ${Math.max(10, k * 0.38)}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    STOPS.forEach((st, i) => {
      const [lx, ly0] = W.labels[i], ly = ly0 - k * 0.55 + Math.sin(t * 1.4 + i) * 1.5, tw = c.measureText(st.label).width + k * 0.7, th = k * 0.72;
      const on = i === target;
      c.fillStyle = on ? st.acc : 'rgba(255,255,255,.9)';
      c.beginPath(); c.roundRect(lx - tw / 2, ly - th / 2, tw, th, th / 2); c.fill();
      c.fillStyle = on ? '#FFFFFF' : '#2D3436'; c.fillText(st.label, lx, ly + 0.5);
    });
    c.restore();
  }, { fps: 30 });

  // scroll / drag to look around; picking a stop hands the camera back to the character
  const pan = d => { if (W && camY != null) manual = clamp((manual ?? camY) + d, 0, Math.max(0, W.Hw - fx.canvas.clientHeight)); };
  fx.canvas.addEventListener('wheel', e => { e.preventDefault(); pan(e.deltaY); }, { passive: false });
  let dragY = null, dragged = 0;
  fx.canvas.addEventListener('pointerdown', e => { dragY = e.clientY; dragged = 0; });
  fx.canvas.addEventListener('pointermove', e => { if (dragY == null) return; const d = dragY - e.clientY; dragY = e.clientY; dragged += Math.abs(d); if (dragged > 6) pan(d * fx.canvas.clientHeight / fx.canvas.getBoundingClientRect().height); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) fx.canvas.addEventListener(ev, () => { dragY = null; });
  fx.canvas.addEventListener('click', e => {
    if (!W || dragged > 6) return;
    const b = fx.canvas.getBoundingClientRect(), sx = fx.canvas.clientWidth / b.width, sy = fx.canvas.clientHeight / b.height;
    const x = (e.clientX - b.left) * sx, y = (e.clientY - b.top) * sy + camY;      // the phone frame may be CSS-scaled
    let i = -1, best = Infinity;
    W.hits.forEach(([l, t, rr, bb], j) => { const a = (rr - l) * (bb - t); if (x >= l && x <= rr && y >= t - W.k && y <= bb && a < best) { best = a; i = j; } });
    if (i >= 0) go(i);
  });
  fx.canvas.style.pointerEvents = 'auto';
  show(at);
  setOpen(false);
  el.append(fx.canvas, card, hint);
  const off = state.on(p => { if ('palette' in p) { pal = palette(); if (W) world = worldFor(size | 0, pal).tints[pal.name]; } });
  return { el, destroy() { off(); fx.destroy(); } };
}
