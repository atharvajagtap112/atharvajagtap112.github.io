// Watercolour landmarks for the harbour at the right of the city: the Taj
// Mahal Palace (with the Taj Tower hazy behind it) and the Gateway of India,
// painted from their front elevations. Every paint* function draws natural
// daylight colour into a cached layer; the scene tints it for the theme and
// then calls the matching *Lights function, so lit windows stay bright at night.

import { rng, wash, gradedWash, ink, granulate, blooms, rectPts, archPts, domePts } from './watercolor.js';

const SEPIA = 'rgb(74,52,40)';

// ---- Taj Mahal Palace -------------------------------------------------------------
const STONE = [236, 221, 192], STONE_SH = [196, 172, 140], TRIM = [250, 244, 232];
const RED = [190, 80, 50], RED_LIT = [226, 128, 86], WIN = [96, 76, 64], HAZE = [172, 184, 198];

/** Geometry shared by the paint and lights passes. x = left, base = ground, W = width. */
function tajPlan(x, base, W) {
  const u = v => v * W, X = f => x + f * W, Y = f => base - f * W;
  const towers = [[0.00, 0.06, 0.40], [0.94, 1.00, 0.40], [0.35, 0.39, 0.47], [0.61, 0.65, 0.47]];
  const cols = [];
  for (let k = 0; k < 8; k++) cols.push(0.085 + k * 0.034, 0.655 + k * 0.034);
  const centreCols = [0.415, 0.457, 0.5, 0.543, 0.585];
  return { u, X, Y, towers, cols, centreCols };
}

export function paintTaj(c, x, base, W, seed = 7) {
  const r = rng(seed), { u, X, Y, towers, cols, centreCols } = tajPlan(x, base, W);
  // the Taj Tower: a plain modern block standing behind, softened by haze
  const tw0 = 0.64, tw1 = 0.86, tTop = 0.6;
  const crown = [[X(tw0), base], [X(tw0), Y(tTop)]];
  for (let k = 0; k < 5; k++) {                                  // a row of arches along the roofline
    const a0 = tw0 + (tw1 - tw0) * k / 5, a1 = tw0 + (tw1 - tw0) * (k + 1) / 5;
    for (let i = 0; i <= 6; i++) { const ang = Math.PI * i / 6; crown.push([X((a0 + a1) / 2 - Math.cos(ang) * (a1 - a0) / 2), Y(tTop + Math.sin(ang) * 0.025)]); }
  }
  crown.push([X(tw1), Y(tTop)], [X(tw1), base]);
  wash(c, crown, HAZE, r, { layers: 3, alpha: 0.18, jitter: 0.3, edge: 0.5, solid: 0.8 });
  for (let f = 0.36; f < tTop - 0.02; f += 0.036) {
    for (let k = 0; k < 9; k++) {
      const cx = X(tw0 + 0.012 + k * (tw1 - tw0 - 0.024) / 8);
      c.fillStyle = 'rgba(96,108,130,0.6)';
      c.beginPath(); c.roundRect(cx - u(0.006), Y(f + 0.02), u(0.012), u(0.02), [u(0.006), u(0.006), 0, 0]); c.fill();
    }
  }
  // main block and the raised central bay
  gradedWash(c, rectPts(X(0), Y(0.34), X(1), base), '242,230,206', '218,198,166', r, { layers: 7, alpha: 0.22, jitter: 1.1 });
  wash(c, rectPts(X(0.37), Y(0.40), X(0.63), base), STONE, r, { layers: 6, alpha: 0.16 });
  // corner and bay towers, each with its shaded right flank
  for (const [a, b, h] of towers) {
    wash(c, rectPts(X(a), Y(h), X(b), base), STONE, r, { layers: 6, alpha: 0.2 });
    wash(c, rectPts(X(a + (b - a) * 0.58), Y(h), X(b), base), STONE_SH, r, { layers: 4, alpha: 0.18, edge: 0 });
  }
  // shadow cast by the central bay onto the right wing, light from the left
  wash(c, rectPts(X(0.63), Y(0.33), X(0.66), base), STONE_SH, r, { layers: 4, alpha: 0.16, edge: 0 });
  // string courses between floors
  for (let f = 0; f < 6; f++) {
    const y = Y(0.058 + f * 0.054);
    ink(c, [[X(0.06), y], [X(0.94), y]], `rgb(${TRIM})`, r, { alpha: 0.75, width: 1.1, gaps: 0.02, wobble: 0.2 });
    ink(c, [[X(0.06), y + 1.1], [X(0.94), y + 1.1]], 'rgba(150,120,90,1)', r, { alpha: 0.22, width: 0.6, gaps: 0.1 });
  }
  // ground-floor arcade
  for (let k = 0; k < 26; k++) {
    const l = X(0.05 + k * 0.035);
    if (l > X(0.93)) break;
    wash(c, archPts(l, l + u(0.022), Y(0.03), base, 0.4, 8), [128, 104, 86], r, { layers: 3, alpha: 0.3, jitter: 0.4, edge: 0.2 });
  }
  // arched windows with a white balcony rail under each
  const win = (cx, y, w, h) => {
    wash(c, archPts(cx - w / 2, cx + w / 2, y - h + w / 2, y, 0.5, 8), WIN, r, { layers: 3, alpha: 0.32, jitter: 0.3, edge: 0 });
    ink(c, [[cx - w * 0.75, y + 0.6], [cx + w * 0.75, y + 0.6]], `rgb(${TRIM})`, r, { alpha: 0.85, width: 0.9, gaps: 0, wobble: 0.1 });
  };
  for (let f = 1; f < 6; f++) {
    const y = Y(0.058 + (f - 1) * 0.054) - u(0.01);
    for (const cf of cols) win(X(cf), y, u(0.016), u(0.03));
    for (const cf of centreCols) win(X(cf), y, u(0.02), u(0.034));
  }
  // parapet: small merlons along the cornice
  for (let k = 0; k < 44; k++) {
    const l = X(0.06 + k * 0.02);
    if (l > X(0.93)) break;
    c.fillStyle = `rgba(${STONE},0.9)`;
    c.fillRect(l, Y(0.348), u(0.009), u(0.01));
  }
  // chhatris on the wings: little pavilions with red caps
  for (const f of [0.2, 0.8]) {
    wash(c, rectPts(X(f - 0.014), Y(0.375), X(f + 0.014), Y(0.34)), STONE, r, { layers: 3, alpha: 0.3 });
    wash(c, domePts(X(f), Y(0.375), u(0.036), u(0.03), 0.25), RED, r, { layers: 4, alpha: 0.3, jitter: 0.5 });
  }
  // tower domes
  const dome = (cx, b, w, h, ogee) => {
    wash(c, domePts(cx, b, w, h, ogee), RED, r, { layers: 6, alpha: 0.24, jitter: 0.6, edge: 0.4 });
    wash(c, domePts(cx - w * 0.14, b - h * 0.05, w * 0.42, h * 0.75, ogee), RED_LIT, r, { layers: 3, alpha: 0.22, jitter: 0.5, edge: 0 });
    ink(c, [[cx, b - h * 1.02], [cx, b - h * 1.18]], SEPIA, r, { alpha: 0.6, width: 0.8, gaps: 0 });
  };
  for (const [a, b, h] of towers) {
    const cx = X((a + b) / 2), w = X(b) - X(a);
    wash(c, rectPts(cx - w * 0.6, Y(h + 0.012), cx + w * 0.6, Y(h)), TRIM, r, { layers: 3, alpha: 0.4, jitter: 0.4, edge: 0.2 });
    dome(cx, Y(h + 0.012), w * 1.15, w * 1.2, 0.3);
  }
  // the great central dome on its drum, ribbed, with a lantern
  wash(c, rectPts(X(0.42), Y(0.445), X(0.58), Y(0.40)), STONE, r, { layers: 5, alpha: 0.25 });
  for (let k = 0; k < 7; k++) {
    const l = X(0.43 + k * 0.021);
    wash(c, archPts(l, l + u(0.011), Y(0.432), Y(0.41), 0.3, 6), WIN, r, { layers: 2, alpha: 0.3, jitter: 0.3, edge: 0 });
  }
  const dcx = X(0.5), db = Y(0.445), dw = u(0.18), dh = u(0.16);
  dome(dcx, db, dw, dh, 0.16);
  for (const s of [-0.62, -0.3, 0.3, 0.62]) {                // ribs follow the dome's curve
    const rib = [];
    for (let i = 0; i <= 8; i++) {
      const v = i / 8, half = dw / 2 * Math.pow(1 - v, 0.55) * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, v * 1.6)));
      rib.push([dcx + s * half, db - dh * v]);
    }
    ink(c, rib, `rgb(${TRIM})`, r, { alpha: 0.5, width: 0.8, gaps: 0.05, wobble: 0.15 });
  }
  wash(c, rectPts(dcx - u(0.01), db - dh * 1.17, dcx + u(0.01), db - dh * 1.02), TRIM, r, { layers: 3, alpha: 0.4, jitter: 0.3 });
  wash(c, domePts(dcx, db - dh * 1.17, u(0.022), u(0.02), 0.3), RED, r, { layers: 3, alpha: 0.35, jitter: 0.3 });
  // loose pen over the main lines
  ink(c, rectPts(X(0), Y(0.34), X(1), base), SEPIA, r, { closed: true, alpha: 0.6, width: 0.8, gaps: 0.02, wobble: 0.08 });
  for (const [a, b, h] of towers) ink(c, rectPts(X(a), Y(h), X(b), base), SEPIA, r, { closed: true, alpha: 0.55, width: 0.7, gaps: 0.02, wobble: 0.08 });
  ink(c, rectPts(X(0.37), Y(0.40), X(0.63), base), SEPIA, r, { closed: true, alpha: 0.5, width: 0.7, gaps: 0.02, wobble: 0.08 });
  ink(c, rectPts(X(0.42), Y(0.445), X(0.58), Y(0.40)), SEPIA, r, { closed: true, alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.05 });
  blooms(c, X(0), Y(0.62), u(1), u(0.62), r, 9);
  granulate(c, X(0), Y(0.62), u(1), u(0.62), 'rgb(120,96,70)', r, 0.05, 0.16);
  return { roof: [X(0.97), Y(0.42)] };
}

/** Warm windows and the floodlit dome, drawn after the night tint. */
export function tajLights(c, x, base, W, seed = 7) {
  const r = rng(seed + 1), { u, X, Y, cols, centreCols } = tajPlan(x, base, W);
  for (let f = 1; f < 6; f++) {
    const y = Y(0.058 + (f - 1) * 0.054) - u(0.01);
    for (const cf of [...cols, ...centreCols]) {
      if (r() < 0.25) continue;
      const w = u(cf > 0.4 && cf < 0.6 ? 0.02 : 0.016), h = u(0.026);
      c.fillStyle = `rgba(255,${200 + r() * 30 | 0},${120 + r() * 40 | 0},${0.55 + r() * 0.35})`;
      c.beginPath(); c.roundRect(X(cf) - w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]); c.fill();
    }
  }
  for (let k = 0; k < 26; k++) {                              // the arcade glows from inside
    const l = X(0.05 + k * 0.035);
    if (l > X(0.93)) break;
    c.fillStyle = 'rgba(255,196,120,0.5)';
    c.fillRect(l + 0.5, Y(0.026), u(0.02), u(0.026));
  }
  const g = c.createRadialGradient(X(0.5), Y(0.52), 0, X(0.5), Y(0.52), u(0.2));
  g.addColorStop(0, 'rgba(255,190,120,0.35)'); g.addColorStop(1, 'rgba(255,190,120,0)');
  c.fillStyle = g; c.fillRect(X(0.3), Y(0.75), u(0.4), u(0.45));
}

// ---- Gateway of India -------------------------------------------------------------
const HONEY = [218, 186, 132], HONEY_SH = [176, 140, 94], HONEY_DK = [110, 84, 60];

function gatePlan(x, base, G) {
  const u = v => v * G, X = f => x + f * G, Y = f => base - f * G;
  return { u, X, Y };
}

/** The Gateway's great arch opening, shared so the Taj behind can be cut away to the sky. */
export function gatewayArch(x, base, G) {
  const { X, Y } = gatePlan(x, base, G);
  return archPts(X(0.405), X(0.595), Y(0.318), Y(0.035), 0.15, 18);
}

export function paintGateway(c, x, base, G, seed = 11) {
  const r = rng(seed), { u, X, Y } = gatePlan(x, base, G);
  // plinth and steps down to the water
  wash(c, rectPts(X(-0.03), Y(0.035), X(1.03), base), HONEY_SH, r, { layers: 4, alpha: 0.25 });
  ink(c, [[X(-0.03), Y(0.018)], [X(1.03), Y(0.018)]], SEPIA, r, { alpha: 0.3, width: 0.6 });
  // back pair of turrets peeking over the central block
  for (const f of [0.355, 0.645]) {
    wash(c, rectPts(X(f - 0.025), Y(0.66), X(f + 0.025), Y(0.5)), HONEY_SH, r, { layers: 4, alpha: 0.2 });
    wash(c, domePts(X(f), Y(0.66), u(0.06), u(0.05), 0.25), HONEY_SH, r, { layers: 4, alpha: 0.24, jitter: 0.4 });
  }
  // the low central dome behind the parapet
  wash(c, domePts(X(0.5), Y(0.58), u(0.2), u(0.07), 0.05), HONEY_SH, r, { layers: 4, alpha: 0.22 });
  // side wings and central block
  for (const [a, b] of [[0, 0.29], [0.71, 1]]) gradedWash(c, rectPts(X(a), Y(0.38), X(b), Y(0.035)), '226,198,148', '200,166,112', r, { layers: 6, alpha: 0.24 });
  gradedWash(c, rectPts(X(0.27), Y(0.58), X(0.73), Y(0.035)), '232,204,152', '204,170,116', r, { layers: 7, alpha: 0.24 });
  wash(c, rectPts(X(0.6), Y(0.58), X(0.73), Y(0.035)), HONEY_SH, r, { layers: 4, alpha: 0.14, edge: 0 });   // right flank in shade
  // the great arch: you look through it to brighter water and sky
  const arch = archPts(X(0.39), X(0.61), Y(0.33), Y(0.035), 0.15, 18);
  wash(c, arch, HONEY_DK, r, { layers: 5, alpha: 0.3, jitter: 0.5, edge: 0.45 });
  {                                                     // open: the sky shows through (the Taj layer is cut too), harbour water below
    const hole = gatewayArch(x, base, G);
    c.save(); c.globalCompositeOperation = 'destination-out'; poly(c, hole); c.fill(); c.restore();
    c.save(); poly(c, hole); c.clip();
    const hz = Y(0.10), l = X(0.40), w = X(0.60) - l;
    gradedWash(c, rectPts(l, hz, l + w, Y(0.03)), '160,186,196', '104,138,156', r, { layers: 3, alpha: 0.25, jitter: 0.5, solid: 0.85 });
    crisp(c, rectPts(l, hz, l + w, hz + 0.6), '230,238,242', 0.7);                       // the bright line of the horizon
    for (let k = 0; k < 3; k++) { const y = hz + (Y(0.035) - hz) * (0.3 + k * 0.25); crisp(c, rectPts(l + w * (0.15 + r() * 0.3), y, l + w * (0.5 + r() * 0.35), y + 0.5), '250,252,255', 0.45); }
    c.restore();
    crisp(c, rectPts(X(0.405), Y(0.30), X(0.425), Y(0.035)), '150,112,70', 0.5);   // the arch's deep inner face, in shadow
  }
  ink(c, arch.slice(1, -1), SEPIA, r, { alpha: 0.55, width: 0.8, gaps: 0.04 });
  // carved spandrels and the band of jali windows above the arch
  for (const s of [-1, 1]) {
    const cx = X(0.5 + s * 0.135);
    wash(c, [[cx - u(0.03), Y(0.36)], [cx + u(0.03), Y(0.36)], [cx, Y(0.44)]], HONEY_SH, r, { layers: 3, alpha: 0.25, jitter: 0.3, edge: 0.2 });
  }
  for (let k = 0; k < 5; k++) {
    const l = X(0.355 + k * 0.06);
    wash(c, archPts(l, l + u(0.04), Y(0.5), Y(0.445), 0.4, 8), HONEY_DK, r, { layers: 3, alpha: 0.35, jitter: 0.3, edge: 0 });
    for (let j = 1; j < 4; j++) ink(c, [[l + u(0.01 * j), Y(0.5)], [l + u(0.01 * j), Y(0.445)]], 'rgba(230,200,150,1)', r, { alpha: 0.5, width: 0.5, gaps: 0 });
  }
  ink(c, [[X(0.27), Y(0.43)], [X(0.73), Y(0.43)]], SEPIA, r, { alpha: 0.4, width: 0.7 });
  ink(c, [[X(0.27), Y(0.52)], [X(0.73), Y(0.52)]], SEPIA, r, { alpha: 0.35, width: 0.7 });
  // crenellated parapet on the central block
  for (let k = 0; k < 15; k++) {
    const l = X(0.285 + k * 0.03);
    c.fillStyle = `rgba(${HONEY},0.95)`;
    c.fillRect(l, Y(0.6), u(0.016), u(0.022));
  }
  // side wings: an arched opening each, a jali screen above, little domes on the outer corners
  for (const [a, b] of [[0, 0.29], [0.71, 1]]) {
    const cx = X((a + b) / 2), hw = u(0.06);
    wash(c, archPts(cx - hw, cx + hw, Y(0.17), Y(0.035), 0.3, 12), HONEY_DK, r, { layers: 4, alpha: 0.32, jitter: 0.4, edge: 0.3 });
    wash(c, rectPts(cx - hw * 0.9, Y(0.32), cx + hw * 0.9, Y(0.24)), HONEY_SH, r, { layers: 3, alpha: 0.3, jitter: 0.3 });
    for (let j = 0; j < 5; j++) ink(c, [[cx - hw * 0.8 + j * hw * 0.4, Y(0.32)], [cx - hw * 0.8 + j * hw * 0.4, Y(0.24)]], SEPIA, r, { alpha: 0.3, width: 0.5, gaps: 0 });
    for (let k = 0; k < 9; k++) {
      c.fillStyle = `rgba(${HONEY},0.9)`;
      c.fillRect(X(a) + k * u(0.032) + u(0.005), Y(0.395), u(0.014), u(0.016));
    }
  }
  for (const f of [0.025, 0.975]) {                               // outer corner turrets of the wings
    wash(c, rectPts(X(f - 0.022), Y(0.45), X(f + 0.022), Y(0.035)), HONEY, r, { layers: 4, alpha: 0.24 });
    wash(c, domePts(X(f), Y(0.45), u(0.05), u(0.05), 0.25), HONEY_SH, r, { layers: 4, alpha: 0.3, jitter: 0.4 });
  }
  // the four front turrets of the central block, banded, with small domes and finials
  for (const f of [0.30, 0.70]) {
    wash(c, rectPts(X(f - 0.03), Y(0.7), X(f + 0.03), Y(0.035)), HONEY, r, { layers: 5, alpha: 0.24 });
    wash(c, rectPts(X(f + 0.005), Y(0.7), X(f + 0.03), Y(0.035)), HONEY_SH, r, { layers: 3, alpha: 0.2, edge: 0 });
    for (const b of [0.2, 0.38, 0.58]) ink(c, [[X(f - 0.032), Y(b)], [X(f + 0.032), Y(b)]], SEPIA, r, { alpha: 0.4, width: 0.8, gaps: 0 });
    wash(c, rectPts(X(f - 0.04), Y(0.715), X(f + 0.04), Y(0.7)), HONEY, r, { layers: 3, alpha: 0.4, jitter: 0.3 });
    wash(c, domePts(X(f), Y(0.715), u(0.075), u(0.07), 0.28), HONEY_SH, r, { layers: 5, alpha: 0.28, jitter: 0.5, edge: 0.4 });
    ink(c, [[X(f), Y(0.79)], [X(f), Y(0.83)]], SEPIA, r, { alpha: 0.6, width: 0.8, gaps: 0 });
  }
  ink(c, rectPts(X(0.27), Y(0.58), X(0.73), Y(0.035)), SEPIA, r, { closed: true, alpha: 0.6, width: 0.8, gaps: 0.02, wobble: 0.08 });
  for (const [a, b] of [[0, 0.29], [0.71, 1]]) ink(c, rectPts(X(a), Y(0.38), X(b), Y(0.035)), SEPIA, r, { closed: true, alpha: 0.55, width: 0.7, gaps: 0.02, wobble: 0.08 });
  blooms(c, X(0), Y(0.85), u(1), u(0.85), r, 6, [[200, 140, 80], [150, 120, 100], [226, 170, 100]]);
  granulate(c, X(0), Y(0.85), u(1), u(0.85), 'rgb(120,88,50)', r, 0.06, 0.18);
}

/** The Gateway is floodlit gold at night. */
export function gatewayLights(c, x, base, G) {
  const { u, X, Y } = gatePlan(x, base, G);
  const g = c.createLinearGradient(0, base, 0, Y(0.8));
  g.addColorStop(0, 'rgba(255,196,110,0.42)'); g.addColorStop(1, 'rgba(255,196,110,0.08)');
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = g;
  c.fillRect(X(-0.05), Y(0.85), u(1.1), u(0.85));
  c.restore();
  c.fillStyle = 'rgba(255,214,150,0.35)';
  const arch = archPts(X(0.42), X(0.58), Y(0.30), Y(0.035), 0.15, 14);
  c.beginPath(); arch.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.fill();
}

// ---- Apollo Bunder: the promenade and its trees between the Taj and the water ----------
export function paintPromenade(c, l, rr, top, bottom, dark, seed = 13) {
  const r = rng(seed), w = rr - l;
  gradedWash(c, [[l + 12, top], [rr, top - 1], [rr, bottom], [l, bottom]], '196,186,168', '170,160,146', r, { layers: 5, alpha: 0.3, jitter: 1.5 });
  // rain trees: clustered blobs of green, darker underneath
  for (let k = 0; k < Math.floor(w / 26); k++) {
    const cx = l + 20 + r() * (w - 30), base = top + (bottom - top) * (0.3 + r() * 0.5), s = (bottom - top) * (1.0 + r() * 0.8);
    ink(c, [[cx, base], [cx + r.g(), base - s * 0.5]], 'rgb(80,60,44)', r, { alpha: 0.6, width: 1, gaps: 0 });
    for (let j = 0; j < 5; j++) {
      const bx = cx + r.g() * s * 0.45, by = base - s * (0.55 + r() * 0.4), br = s * (0.28 + r() * 0.2);
      const pts = Array.from({ length: 10 }, (_, i) => [bx + Math.cos(i / 10 * 6.283) * br, by + Math.sin(i / 10 * 6.283) * br * 0.8]);
      wash(c, pts, j < 2 ? [74, 104, 70] : [112, 142, 88], r, { layers: 3, alpha: 0.28, jitter: br * 0.25, edge: 0.25 });
    }
  }
  // lamp posts along the sea wall
  for (let x = l + 16; x < rr; x += 24 + r() * 10) {
    ink(c, [[x, bottom], [x, bottom - (bottom - top) * 1.3]], 'rgb(60,56,60)', r, { alpha: 0.55, width: 0.8, gaps: 0 });
    c.fillStyle = dark ? 'rgba(255,214,140,0.9)' : 'rgba(250,244,226,0.9)';
    c.beginPath(); c.arc(x, bottom - (bottom - top) * 1.35, 1.3, 0, 6.283); c.fill();
  }
}

// ---- the waterfront around Rajabai: paving, a hedge, and the boulder sea wall --------
export function paintGarden(c, l, rr, top, bottom, seed = 17) {
  const r = rng(seed);
  crisp(c, rectPts(l, top, rr, bottom), '196,186,168', 0.97);                   // paving, level with the promenade
  gradedWash(c, rectPts(l, top, rr, bottom), '206,196,178', '170,160,146', r, { layers: 3, alpha: 0.3, jitter: 1, solid: 0 });
  for (let x = l + 2; x < rr - 4; x += 5 + r() * 4) {                           // a clipped hedge along the back
    const br = 2.6 + r() * 1.6;
    wash(c, ring(x, top + 0.5, br, br * 0.75), r() < 0.5 ? [86, 120, 74] : [70, 104, 64], r, { layers: 2, alpha: 0.4, jitter: 0.4, edge: 0.3, solid: 0.8 });
  }
  ink(c, [[l, top + 4], [rr, top + 4]], 'rgb(60,56,52)', r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.05 });     // iron railing
  for (let x = l + 1; x < rr; x += 2.5) ink(c, [[x, top + 4], [x, top + 7]], 'rgb(60,56,52)', r, { alpha: 0.4, width: 0.4, gaps: 0, wobble: 0 });
}

/** Where the paving meets the sea: a stone sea wall straight down to the water, and rocks
 *  piled against its foot, each resting on the ones below. */
export function paintBoulders(c, x, top, bottom, wallL = x - 3, seed = 23) {
  const r = rng(seed), h = bottom - top;
  // the sea wall, with a coping and stone courses
  // the quay wall runs the whole waterfront, from the garden to the water
  crisp(c, rectPts(wallL, top - 1, x + 6, bottom + 1), '150,140,126', 1);
  crisp(c, rectPts(x + 3, top - 1, x + 6, bottom + 1), '110,102,92', 0.5);
  crisp(c, rectPts(wallL, top - 2.2, x + 7, top), '196,188,172', 1);
  for (let y = top + 2.5, row = 0; y < bottom; y += 2.6, row++) {
    ink(c, [[wallL, y], [x + 6, y]], 'rgb(96,88,80)', r, { alpha: 0.4, width: 0.4, gaps: 0, wobble: 0 });
    for (let bx = wallL + (row % 2) * 3; bx < x + 6; bx += 6) ink(c, [[bx, y - 2.6], [bx, y]], 'rgb(96,88,80)', r, { alpha: 0.25, width: 0.4, gaps: 0, wobble: 0 });
  }
  ink(c, [[wallL, top - 2.2], [x + 7, top - 2.2], [x + 7, top], [x + 6, top], [x + 6, bottom + 1]], SEPIA, r, { alpha: 0.5, width: 0.5, gaps: 0, wobble: 0.03 });
  // the riprap: a dark bed against the wall's foot, then rocks stacked from the bottom up
  const foot = top + h * 0.45, spread = 14;
  crisp(c, [[x + 6, foot], [x + 9, foot + 1], [x + 6 + spread, bottom + 1], [x + 6, bottom + 1]], '84,78,70', 1);
  const rocks = [];
  for (let row = 0; row < 4; row++) {
    const y = bottom - 1 - row * (h - (foot - top)) / 4, reach = spread * (1 - row / 4.5);
    for (let bx = x + 7; bx < x + 6 + reach; bx += 3.4 + r() * 1.6) rocks.push({ x: bx + r() * 1.2, y: y - r() * 0.8, s: 2 + r() * 1.6 });
  }
  for (const { x: bx, y, s } of rocks) {
    const pts = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.283 + r() * 0.5; return [bx + Math.cos(a) * s * (0.8 + r() * 0.35), y + Math.sin(a) * s * 0.62 * (0.8 + r() * 0.35)]; });
    const g = 110 + r() * 46 | 0, warm = r() * 12 | 0;
    crisp(c, pts, `${g + warm},${g},${g - 10}`, 1);
    crisp(c, [[bx - s * 0.6, y - s * 0.25], [bx + s * 0.1, y - s * 0.5], [bx + s * 0.4, y - s * 0.12]], `${g + 40},${g + 34},${g + 24}`, 0.5);
    ink(c, pts, SEPIA, r, { closed: true, alpha: 0.4, width: 0.45, gaps: 0.1, wobble: 0.04 });
  }
  for (let k = 0; k < 5; k++) {                                     // foam along the waterline at the rocks
    const y = foot + 3 + r() * (bottom - foot - 4), xx = x + 6 + spread * (y - foot) / (bottom - foot) + 0.5;
    ink(c, [[xx, y], [xx + 2 + r() * 3, y + 0.2]], 'rgb(250,252,255)', r, { alpha: 0.55, width: 0.6, gaps: 0, wobble: 0.08 });
  }
}

// ---- harbour water ------------------------------------------------------------------
/** Washes of water with soft horizontal strokes; reflections are added by the caller. */
export function paintWater(c, l, top, w, h, dark, seed = 3) {
  const r = rng(seed);
  gradedWash(c, rectPts(l + 8, top, l + w, top + h + 4), dark ? '58,72,96' : '150,178,190', dark ? '30,40,62' : '104,138,156', r, { layers: 7, alpha: 0.22, jitter: 3, solid: 0.7 });
  for (let i = 0; i < Math.floor(h / 2.2); i++) {
    const y = top + 2 + r() * h, x0 = l + r() * w, len = 10 + r() * 40;
    ink(c, [[x0, y], [x0 + len * 0.5, y + r.g() * 0.3], [x0 + len, y]], dark ? 'rgba(150,170,200,1)' : 'rgba(255,255,255,1)', r, { alpha: 0.14 + r() * 0.14, width: 0.8, gaps: 0, wobble: 0.15 });
  }
}

// ---- the rest of the skyline's landmarks ----------------------------------------------
// Each painter returns the window polygons it drew, so the scene can light them after
// tinting the layer for the theme (lit windows stay bright at night).

const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const ring = (x, y, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * rx, y + Math.sin(i / n * 6.283) * ry]);
const quad = (a, b, cpt, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, s = 1 - t;
  return [s * s * a[0] + 2 * s * t * b[0] + t * t * cpt[0], s * s * a[1] + 2 * s * t * b[1] + t * t * cpt[1]];
});
const crisp = (c, pts, col, a = 0.9) => { c.fillStyle = `rgba(${col},${a})`; poly(c, pts); c.fill(); };

/** Decide once which windows are lit, their colour and switch-off rhythm. */
export function prepWindows(polys, seed = 4, frac = 0.7) {
  const r = rng(seed), cols = ['rgba(255,214,140,0.85)', 'rgba(255,226,160,0.65)', 'rgba(255,200,120,0.75)', 'rgba(206,226,255,0.6)'];
  const buckets = cols.map(fill => ({ fill, wins: [] }));
  for (const pts of polys) {
    if (r() > frac) continue;
    const cycle = 60 + r() * 140;
    buckets[r() < 0.85 ? (r() * 3 | 0) : 3].wins.push({ pts, cycle, ph: r() * cycle });
  }
  return buckets;
}

/** Night lights, one fill per colour per frame; now and then someone switches off. */
export function glowWindows(c, buckets, t) {
  for (const { fill, wins } of buckets) {
    c.beginPath();
    for (const { pts, cycle, ph } of wins) {
      if ((t + ph) % cycle > cycle * 0.9) continue;
      c.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]);
      c.closePath();
    }
    c.fillStyle = fill; c.fill();
  }
}

// ---- Rajabai Clock Tower: buff Kurla stone, Venetian Gothic, a slate spire ----------
const BUFF = [214, 190, 146], BUFF_SH = [158, 130, 96], SLATE = [112, 104, 102];

export function rajabaiPlan(cx, base, h) {
  const w = h * 0.16, Y = v => base - v * h;
  return { w, Y, clock: [cx, Y(0.765)], clockR: w * 0.24, tip: [cx, Y(1)] };
}

export function paintRajabai(c, cx, base, h, seed = 21) {
  const r = rng(seed), { w, Y, clock, clockR } = rajabaiPlan(cx, base, h), wins = [];
  const box = (v0, v1, k) => rectPts(cx - w * k / 2, Y(v1), cx + w * k / 2, Y(v0));
  crisp(c, [[cx - w * 0.3, Y(0.835)], [cx, Y(1)], [cx + w * 0.3, Y(0.835)]], SLATE);
  crisp(c, [[cx, Y(0.835)], [cx, Y(1)], [cx + w * 0.3, Y(0.835)]], '80,74,74', 0.35);
  for (const [v0, v1, k] of [[0, 0.55, 1], [0.55, 0.585, 1.2], [0.585, 0.72, 0.84], [0.72, 0.81, 0.78], [0.81, 0.835, 0.92]]) {
    crisp(c, box(v0, v1, k), BUFF, 0.92);
    gradedWash(c, box(v0, v1, k), '236,216,172', '196,170,124', r, { layers: 3, alpha: 0.2, jitter: 0.25 });
    crisp(c, rectPts(cx + w * k * 0.1, Y(v1), cx + w * k / 2, Y(v0)), BUFF_SH, 0.35);
    ink(c, box(v0, v1, k), SEPIA, r, { closed: true, alpha: 0.55, width: 0.7, gaps: 0.04, wobble: 0.1 });
  }
  for (const s of [-1, 1]) {                                       // corner buttresses up the shaft
    const a = cx + s * w * 0.5, b = cx + s * w * 0.38;
    crisp(c, rectPts(Math.min(a, b), Y(0.55), Math.max(a, b), base), s < 0 ? '232,212,170' : BUFF_SH, 0.6);
    for (const v of [0.12, 0.3, 0.48]) ink(c, [[a, Y(v)], [b, Y(v)]], SEPIA, r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.05 });
  }
  for (const v of [0.18, 0.365]) ink(c, [[cx - w * 0.5, Y(v)], [cx + w * 0.5, Y(v)]], SEPIA, r, { alpha: 0.55, width: 0.8, gaps: 0, wobble: 0.05 });
  const lancet = (x, top, bot, lw) => {
    const pts = archPts(x - lw / 2, x + lw / 2, top + lw * 0.7, bot, 1, 8);
    crisp(c, pts, '86,70,62', 0.75);
    wins.push(pts);
  };
  for (const [v0, v1] of [[0.03, 0.16], [0.2, 0.345], [0.385, 0.53]]) for (const s of [-0.13, 0.13]) lancet(cx + w * s, Y(v1), Y(v0), w * 0.16);
  for (const s of [-0.22, 0, 0.22]) lancet(cx + w * s, Y(0.705), Y(0.6), w * 0.13);
  for (let k = 0; k <= 8; k++) {                                   // gallery balustrade
    const x = cx - w * 0.58 + k * w * 0.145;
    ink(c, [[x, Y(0.553)], [x, Y(0.58)]], SEPIA, r, { alpha: 0.45, width: 0.5, gaps: 0, wobble: 0 });
  }
  const pin = (x, b, ph) => crisp(c, [[x - w * 0.055, b], [x, b - ph], [x + w * 0.055, b]], SLATE);
  for (const s of [-1, 1]) { pin(cx + s * w * 0.55, Y(0.585), h * 0.05); pin(cx + s * w * 0.43, Y(0.835), h * 0.06); }
  c.fillStyle = 'rgba(246,238,220,0.95)'; c.beginPath(); c.arc(clock[0], clock[1], clockR, 0, 6.283); c.fill();
  c.strokeStyle = SEPIA; c.lineWidth = 0.7; c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1;
  blooms(c, cx - w, Y(1), w * 2, h, r, 4, [[214, 150, 90], [150, 130, 110]]);
  granulate(c, cx - w, Y(1), w * 2, h, 'rgb(120,96,70)', r, 0.05, 0.14);
  return wins;
}

// ---- Antilia: floors stacked off-centre, glass, stone and hanging gardens ----------
export function paintAntilia(c, l, base, w, h, seed = 31) {
  const r = rng(seed), Y = v => base - v * h, cx = l + w / 2, wins = [];
  crisp(c, rectPts(cx - w * 0.2, Y(1), cx + w * 0.2, base), '96,100,108');
  const floors = [[0, 0.16, 0, 1, 's'], [0.16, 0.22, 0.08, 1.16, 'g'], [0.22, 0.33, -0.06, 0.92, 'p'], [0.33, 0.40, 0.07, 1.12, 's'],
    [0.40, 0.50, -0.08, 1.0, 'g'], [0.50, 0.56, 0.05, 1.22, 's'], [0.56, 0.67, 0, 0.9, 'p'], [0.67, 0.75, -0.06, 1.12, 'g'],
    [0.75, 0.86, 0.04, 1.0, 's'], [0.86, 0.94, -0.03, 1.15, 'g'], [0.94, 0.975, 0, 1.3, 's']];
  for (const [v0, v1, off, k, kind] of floors) {
    const x0 = cx + off * w - k * w / 2, x1 = x0 + k * w, t = Y(v1), b = Y(v0);
    if (kind === 'p') {                                            // open garden floor
      crisp(c, rectPts(x0, t, x1, b), '58,64,70', 0.85);
      for (let j = 0; j < 7; j++) {
        const bx = x0 + (x1 - x0) * r(), br = (b - t) * (0.2 + r() * 0.25);
        wash(c, ring(bx, b - br * 0.6, br, br * 0.8), j % 2 ? [92, 132, 82] : [62, 100, 66], r, { layers: 3, alpha: 0.45, jitter: br * 0.15, edge: 0.3 });
      }
      for (let j = 0; j < 4; j++) {                                // creepers over the slab edge
        const x = x0 + (x1 - x0) * r();
        ink(c, [[x, b], [x + r.g() * 0.5, b + (b - t) * 0.4]], 'rgb(70,110,70)', r, { alpha: 0.7, width: 0.8, gaps: 0 });
      }
    } else if (kind === 'g') {                                     // glass floors
      crisp(c, rectPts(x0, t, x1, b), '96,114,134');
      gradedWash(c, rectPts(x0, t, x1, b), '150,172,190', '70,84,104', r, { layers: 2, alpha: 0.3, jitter: 0.2 });
      for (let x = x0 + 2; x < x1 - 2; x += (x1 - x0) / 6) {
        ink(c, [[x, t + 1], [x, b - 1]], 'rgb(230,236,240)', r, { alpha: 0.3, width: 0.5, gaps: 0, wobble: 0.05 });
        wins.push(rectPts(x + 0.6, t + 1.5, x + (x1 - x0) / 6 - 0.6, b - 1));
      }
    } else {                                                       // stone and timber
      crisp(c, rectPts(x0, t, x1, b), '222,208,184');
      for (let y = t + 2.5; y < b - 1; y += 2.5) ink(c, [[x0 + 1, y], [x1 - 1, y]], 'rgb(150,126,100)', r, { alpha: 0.35, width: 0.5, gaps: 0.2, wobble: 0.05 });
    }
    ink(c, [[x0, t], [x1, t]], 'rgb(250,246,236)', r, { alpha: 0.9, width: 1.2, gaps: 0, wobble: 0.05 });
    crisp(c, rectPts(x1 - (x1 - x0) * 0.25, t, x1, b), '60,64,80', 0.22);
    ink(c, rectPts(x0, t, x1, b), SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.05, wobble: 0.08 });
  }
  ink(c, [[cx + w * 0.1, Y(0.975)], [cx + w * 0.1, Y(1.03)]], SEPIA, r, { alpha: 0.7, width: 0.7, gaps: 0, wobble: 0 });
  granulate(c, l - w * 0.3, Y(1.03), w * 1.6, h * 1.03, 'rgb(90,90,100)', r, 0.04, 0.12);
  return wins;
}

// ---- twin residential towers: cream shafts, balcony bands, latticed stepped crowns ---
export function paintTwin(c, l, base, w, h, seed = 61) {
  const r = rng(seed), Y = v => base - v * h, cx = l + w / 2, rr = l + w, wins = [];
  crisp(c, rectPts(l, Y(0.88), rr, base), '226,216,196');
  gradedWash(c, rectPts(l, Y(0.88), rr, base), '244,238,224', '200,188,166', r, { layers: 3, alpha: 0.25, jitter: 0.25 });
  crisp(c, rectPts(cx - w * 0.09, Y(0.88), cx + w * 0.09, base), '150,140,128', 0.5);
  crisp(c, rectPts(rr - w * 0.3, Y(0.88), rr, base), '140,130,128', 0.3);
  for (let v = 0.04; v < 0.86; v += 0.034) {
    ink(c, [[l - 0.6, Y(v)], [rr + 0.6, Y(v)]], 'rgb(252,250,244)', r, { alpha: 0.8, width: 0.9, gaps: 0.02, wobble: 0.05 });
    for (const [a, b] of [[0.12, 0.36], [0.62, 0.86]]) {
      const p = rectPts(l + w * a, Y(v + 0.026), l + w * b, Y(v + 0.006));
      crisp(c, p, '96,100,112', 0.35);
      wins.push(p);
    }
  }
  for (const [v0, v1, k] of [[0.88, 0.925, 0.84], [0.925, 0.965, 0.56]]) {   // stepped crown with lattice
    const p = rectPts(cx - w * k / 2, Y(v1), cx + w * k / 2, Y(v0));
    crisp(c, p, '220,210,190');
    const a = cx - w * k / 2, b = cx + w * k / 2, step = (b - a) / 4;
    for (let x = a; x < b - 0.5; x += step) {
      ink(c, [[x, Y(v0)], [x + step, Y(v1)]], SEPIA, r, { alpha: 0.35, width: 0.5, gaps: 0, wobble: 0 });
      ink(c, [[x + step, Y(v0)], [x, Y(v1)]], SEPIA, r, { alpha: 0.35, width: 0.5, gaps: 0, wobble: 0 });
    }
    ink(c, p, SEPIA, r, { closed: true, alpha: 0.5, width: 0.6, gaps: 0.05, wobble: 0.05 });
  }
  ink(c, [[cx, Y(0.965)], [cx, Y(1.04)]], SEPIA, r, { alpha: 0.75, width: 0.8, gaps: 0, wobble: 0 });
  ink(c, rectPts(l, Y(0.88), rr, base), SEPIA, r, { closed: true, alpha: 0.5, width: 0.6, gaps: 0.05, wobble: 0.08 });
  granulate(c, l - 2, Y(1.04), w + 4, h * 1.04, 'rgb(120,104,90)', r, 0.04, 0.12);
  return wins;
}

// ---- World One: a tall glass blade with a curved crown and a spire ----------------
export function paintWorldOne(c, l, base, w, h, seed = 41) {
  const r = rng(seed), Y = v => base - v * h, cx = l + w / 2, rr = l + w, wins = [];
  const body = [[l, base], [l, Y(0.86)], ...quad([l, Y(0.86)], [l + w * 0.08, Y(0.97)], [cx, Y(1)]).slice(1),
    ...quad([cx, Y(1)], [rr - w * 0.05, Y(0.97)], [rr, Y(0.9)]).slice(1), [rr, base]];
  crisp(c, body, '110,146,170');
  gradedWash(c, body, '186,216,230', '74,106,136', r, { layers: 3, alpha: 0.35, jitter: 0.25 });
  c.save(); poly(c, body); c.clip();
  c.globalAlpha = 0.2; c.fillStyle = '#fff';                        // a band of sky reflected on the glass
  poly(c, [[l, Y(0.55)], [rr, Y(0.75)], [rr, Y(0.66)], [l, Y(0.46)]]); c.fill();
  c.globalAlpha = 1;
  c.restore();
  crisp(c, rectPts(rr - w * 0.32, Y(0.9), rr, base), '50,72,100', 0.25);
  for (let k = 1; k < 6; k++) ink(c, [[l + w * k / 6, Y(0.88)], [l + w * k / 6, base]], 'rgb(230,240,246)', r, { alpha: 0.25, width: 0.5, gaps: 0.05, wobble: 0.05 });
  for (let v = 0.03; v < 0.84; v += 0.025) {
    ink(c, [[l, Y(v)], [rr, Y(v)]], 'rgb(40,60,86)', r, { alpha: 0.16, width: 0.5, gaps: 0.1, wobble: 0.05 });
    for (let k = 0; k < 6; k++) wins.push(rectPts(l + w * k / 6 + 0.8, Y(v + 0.02), l + w * (k + 1) / 6 - 0.8, Y(v + 0.006)));
  }
  for (let v = 0.86; v < 0.99; v += 0.025) ink(c, [[l + w * 0.1, Y(v)], [rr - w * 0.05, Y(v)]], SEPIA, r, { alpha: 0.3, width: 0.5, gaps: 0.05, wobble: 0.05 });
  ink(c, [[cx, Y(1)], [cx, Y(1.2)]], SEPIA, r, { alpha: 0.75, width: 0.9, gaps: 0, wobble: 0 });
  ink(c, body, SEPIA, r, { closed: true, alpha: 0.5, width: 0.6, gaps: 0.04, wobble: 0.08 });
  granulate(c, l - 2, Y(1.2), w + 4, h * 1.2, 'rgb(60,80,110)', r, 0.03, 0.12);
  return { wins, tip: [cx, Y(1.2)] };
}

// ---- Bandra-Worli Sea Link: headlands, deck, piers, inverted-Y pylons -------------
export function paintSeaLinkWC(c, W, H, deckY, deckH, piers, pylons, seed = 51) {
  const r = rng(seed), deckB = deckY + deckH, wins = [];
  const palm = (x, b, ph, lean) => {
    const tx = x + lean * ph * 3, ty = b - ph;
    ink(c, quad([x, b], [x + lean * ph, b - ph * 0.5], [tx, ty], 5), 'rgb(96,74,54)', r, { alpha: 0.85, width: 1.3, gaps: 0, wobble: 0.05 });
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.05 + 0.9 * i / 5);
      ink(c, quad([tx, ty], [tx + Math.cos(a) * ph * 0.35, ty - ph * 0.22], [tx + Math.cos(a) * ph * 0.6, ty + ph * 0.12 - Math.sin(a) * ph * 0.15], 5),
        i % 2 ? 'rgb(70,112,64)' : 'rgb(96,140,80)', r, { alpha: 0.9, width: 1.2, gaps: 0, wobble: 0.08 });
    }
  };
  const bandra = [[-4, H], [-4, H * 0.938], ...quad([-4, H * 0.938], [W * 0.016, H * 0.928], [W * 0.038, H * 0.958]).slice(1),
    ...quad([W * 0.038, H * 0.958], [W * 0.05, H * 0.975], [W * 0.058, H]).slice(1)];
  const worli = [[W * 0.238, H], ...quad([W * 0.238, H], [W * 0.256, H * 0.952], [W * 0.28, H * 0.93]).slice(1),
    ...quad([W * 0.28, H * 0.93], [W * 0.3, H * 0.918], [W * 0.32, H * 0.924]).slice(1), [W * 0.332, H]];
  for (const land of [bandra, worli]) {
    crisp(c, land, '128,126,96', 0.85);
    gradedWash(c, land, '160,160,118', '104,98,80', r, { layers: 3, alpha: 0.3, jitter: 0.6 });
    const xs = land.map(p => p[0]), ys = land.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), top = Math.min(...ys);
    for (let k = 0; k < (x1 - x0) / 9; k++) {                       // shrubs along the crest
      const x = x0 + 6 + r() * (x1 - x0 - 12), br = 3 + r() * 4, y = top + (H - top) * (0.15 + r() * 0.3);
      wash(c, ring(x, y, br, br * 0.7), k % 2 ? [86, 120, 74] : [62, 96, 62], r, { layers: 3, alpha: 0.4, jitter: br * 0.15, edge: 0.3 });
    }
  }
  palm(W * 0.018, H * 0.938, H * 0.03, 0.12);
  palm(W * 0.030, H * 0.952, H * 0.024, -0.1);
  palm(W * 0.29, H * 0.926, H * 0.026, 0.08);
  for (const x of piers) crisp(c, rectPts(x - 1.5, deckB, x + 1.5, H), '176,176,172');
  for (const { cx, topY, legW } of pylons) {
    const join = topY + (deckY - topY) * 0.5, spread = legW * 2.4;
    crisp(c, [[cx - legW * 0.55, topY], [cx + legW * 0.55, topY], [cx + legW * 0.75, join], [cx - legW * 0.75, join]], '206,204,198');
    for (const s of [-1, 1]) {
      crisp(c, [[cx + s * legW * 0.1, join], [cx + s * legW * 0.75, join], [cx + s * (spread + legW * 0.6), H], [cx + s * (spread - legW * 0.6), H]],
        s < 0 ? '206,204,198' : '160,158,156');
    }
    crisp(c, rectPts(cx, topY, cx + legW * 0.55, join), '150,148,148', 0.4);
    for (let y = topY + legW; y < join - 2; y += legW * 1.6) ink(c, [[cx - legW * 0.5, y], [cx + legW * 0.5, y]], 'rgb(120,118,118)', r, { alpha: 0.4, width: 0.5, gaps: 0, wobble: 0 });
    wins.push(ring(cx, topY - 1, 1.2, 1.2, 6));
  }
  crisp(c, rectPts(-2, deckY, W * 0.28, deckB), '196,194,190');
  ink(c, [[0, deckB + 0.6], [W * 0.28, deckB + 0.6]], 'rgb(70,70,80)', r, { alpha: 0.55, width: 0.8, gaps: 0, wobble: 0.05 });
  ink(c, [[0, deckY - 0.6], [W * 0.28, deckY - 0.6]], 'rgb(252,250,246)', r, { alpha: 0.75, width: 0.7, gaps: 0, wobble: 0.05 });
  granulate(c, 0, H * 0.85, W * 0.34, H * 0.15, 'rgb(90,90,80)', r, 0.03, 0.12);
  return wins;
}

// ---- CST (Victoria Terminus): Gothic, striped stone, a great ribbed dome --------------
export function paintCST(c, x, base, W, seed = 71) {
  const r = rng(seed), X = f => x + f * W, Y = f => base - f * W, u = v => v * W, wins = [];
  const STONE = '226,206,170', BAND = '186,104,74', DOMEC = '132,150,138';
  // side wings with pointed gables, then the taller centre block
  for (const [a, b] of [[0, 0.34], [0.66, 1]]) {
    crisp(c, rectPts(X(a), Y(0.42), X(b), base), STONE);
    crisp(c, [[X(a + 0.06), Y(0.42)], [X((a + b) / 2), Y(0.53)], [X(b - 0.06), Y(0.42)]], STONE);
    crisp(c, rectPts(X(a + (b - a) * 0.7), Y(0.42), X(b), base), '170,146,112', 0.35);
  }
  crisp(c, rectPts(X(0.3), Y(0.56), X(0.7), base), STONE);
  crisp(c, [[X(0.33), Y(0.56)], [X(0.5), Y(0.7)], [X(0.67), Y(0.56)]], STONE);
  crisp(c, rectPts(X(0.56), Y(0.56), X(0.7), base), '170,146,112', 0.3);
  gradedWash(c, rectPts(X(0), Y(0.56), X(1), base), '238,220,186', '204,180,140', r, { layers: 3, alpha: 0.18, jitter: 0.3, solid: 0 });
  // terracotta string courses
  for (const f of [0.1, 0.2, 0.31, 0.41]) ink(c, [[X(0), Y(f)], [X(1), Y(f)]], `rgb(${BAND})`, r, { alpha: 0.75, width: 1.1, gaps: 0.02, wobble: 0.05 });
  ink(c, [[X(0.3), Y(0.5)], [X(0.7), Y(0.5)]], `rgb(${BAND})`, r, { alpha: 0.75, width: 1.1, gaps: 0, wobble: 0.05 });
  // rows of pointed Gothic windows
  for (const [f0, f1] of [[0.02, 0.085], [0.12, 0.185], [0.22, 0.29], [0.33, 0.395]]) {
    for (let k = 0; k < 24; k++) {
      const cx = X(0.03 + k * 0.0405), lw = u(0.022);
      const p = archPts(cx - lw / 2, cx + lw / 2, Y(f1) + lw * 0.6, Y(f0), 1, 6);
      crisp(c, p, '92,72,62', 0.7); wins.push(p);
    }
  }
  for (const f of [0.42, 0.48]) for (let k = 0; k < 6; k++) {
    const cx = X(0.35 + k * 0.06), lw = u(0.026);
    const p = archPts(cx - lw / 2, cx + lw / 2, Y(f + 0.04) + lw * 0.6, Y(f), 1, 6);
    crisp(c, p, '92,72,62', 0.7); wins.push(p);
  }
  // rose window in the central gable
  c.fillStyle = 'rgba(110,84,72,0.75)'; c.beginPath(); c.arc(X(0.5), Y(0.6), u(0.028), 0, 6.283); c.fill();
  ink(c, ring(X(0.5), Y(0.6), u(0.028), u(0.028), 12), 'rgb(246,236,214)', r, { closed: true, alpha: 0.8, width: 0.6, gaps: 0, wobble: 0 });
  // corner turrets with slate spires
  for (const f of [0.015, 0.325, 0.675, 0.985, 0.3, 0.7]) {
    const tall = f === 0.3 || f === 0.7, top = tall ? 0.62 : 0.47;
    crisp(c, rectPts(X(f - 0.018), Y(top), X(f + 0.018), base), STONE);
    crisp(c, [[X(f - 0.022), Y(top)], [X(f), Y(top + (tall ? 0.14 : 0.1))], [X(f + 0.022), Y(top)]], '112,104,102');
    ink(c, rectPts(X(f - 0.018), Y(top), X(f + 0.018), base), SEPIA, r, { closed: true, alpha: 0.35, width: 0.5, gaps: 0.1, wobble: 0.05 });
  }
  // the drum and great ribbed dome, a lantern and the statue of Progress on top
  crisp(c, rectPts(X(0.42), Y(0.66), X(0.58), Y(0.56)), STONE);
  for (let k = 0; k < 5; k++) { const l = X(0.43 + k * 0.03); crisp(c, archPts(l, l + u(0.016), Y(0.645), Y(0.585), 1, 6), '92,72,62', 0.7); }
  const dcx = X(0.5), db = Y(0.66), dw = u(0.2), dh = u(0.18);
  crisp(c, domePts(dcx, db, dw, dh, 0.06), DOMEC);
  wash(c, domePts(dcx - dw * 0.15, db - dh * 0.05, dw * 0.45, dh * 0.8, 0.06), [176, 192, 180], r, { layers: 3, alpha: 0.25, jitter: 0.3, edge: 0, solid: 0.2 });
  for (const s of [-0.66, -0.33, 0, 0.33, 0.66]) {
    const rib = [];
    for (let i = 0; i <= 8; i++) { const v = i / 8, half = dw / 2 * Math.pow(1 - v, 0.55) * (1 + 0.06 * Math.sin(Math.PI * Math.min(1, v * 1.6))); rib.push([dcx + s * half, db - dh * v]); }
    ink(c, rib, 'rgb(230,236,226)', r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.05 });
  }
  crisp(c, rectPts(dcx - u(0.012), db - dh - u(0.04), dcx + u(0.012), db - dh + u(0.005)), STONE);
  ink(c, [[dcx, db - dh - u(0.04)], [dcx, db - dh - u(0.085)]], SEPIA, r, { alpha: 0.85, width: 1.4, gaps: 0, wobble: 0 });
  ink(c, [[dcx, db - dh - u(0.075)], [dcx + u(0.012), db - dh - u(0.09)]], SEPIA, r, { alpha: 0.85, width: 0.8, gaps: 0, wobble: 0 });
  ink(c, domePts(dcx, db, dw, dh, 0.06), SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.06, wobble: 0.05 });
  ink(c, rectPts(X(0.3), Y(0.56), X(0.7), base), SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.06, wobble: 0.05 });
  for (const [a, b] of [[0, 0.34], [0.66, 1]]) ink(c, rectPts(X(a), Y(0.42), X(b), base), SEPIA, r, { closed: true, alpha: 0.4, width: 0.6, gaps: 0.08, wobble: 0.05 });
  blooms(c, X(0), Y(0.95), u(1), u(0.95), r, 6, [[214, 150, 90], [190, 110, 80], [150, 140, 120]]);
  granulate(c, X(0), Y(0.95), u(1), u(0.95), 'rgb(120,96,70)', r, 0.05, 0.14);
  return wins;
}

// ---- Bombay Stock Exchange (P.J. Towers): ribbed concrete shaft, wide crown --------
export function paintBSE(c, l, base, w, h, seed = 81) {
  const r = rng(seed), Y = v => base - v * h, cx = l + w / 2, rr = l + w, wins = [];
  crisp(c, rectPts(l, Y(0.86), rr, base), '204,200,190');
  gradedWash(c, rectPts(l, Y(0.86), rr, base), '226,222,212', '176,170,160', r, { layers: 3, alpha: 0.25, jitter: 0.25, solid: 0 });
  crisp(c, rectPts(rr - w * 0.3, Y(0.86), rr, base), '120,118,120', 0.3);
  for (let v = 0.03; v < 0.84; v += 0.028) {                       // floors: dark glass band between fins
    const p = rectPts(l + w * 0.12, Y(v + 0.02), rr - w * 0.12, Y(v + 0.006));
    crisp(c, p, '84,90,104', 0.45); wins.push(p);
  }
  for (let k = 0; k <= 6; k++) ink(c, [[l + w * k / 6, Y(0.86)], [l + w * k / 6, base]], 'rgb(236,232,224)', r, { alpha: 0.55, width: 0.8, gaps: 0, wobble: 0.04 });
  // mid-height service floor, then the overhanging crown and the roof mast
  crisp(c, rectPts(l - w * 0.06, Y(0.47), rr + w * 0.06, Y(0.44)), '186,182,174');
  crisp(c, rectPts(l - w * 0.14, Y(0.95), rr + w * 0.14, Y(0.86)), '196,192,184');
  for (let k = 0; k < 8; k++) ink(c, [[l - w * 0.1 + k * w * 0.18, Y(0.94)], [l - w * 0.1 + k * w * 0.18, Y(0.87)]], 'rgb(110,108,110)', r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0 });
  crisp(c, rectPts(cx - w * 0.25, Y(0.98), cx + w * 0.25, Y(0.95)), '170,166,160');
  ink(c, [[cx, Y(0.98)], [cx, Y(1.06)]], SEPIA, r, { alpha: 0.75, width: 0.8, gaps: 0, wobble: 0 });
  ink(c, rectPts(l, Y(0.86), rr, base), SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.05, wobble: 0.05 });
  ink(c, rectPts(l - w * 0.14, Y(0.95), rr + w * 0.14, Y(0.86)), SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.05, wobble: 0.05 });
  granulate(c, l - w * 0.2, Y(1.06), w * 1.4, h * 1.06, 'rgb(100,100,100)', r, 0.04, 0.12);
  return wins;
}

// ---- Marine Drive art deco: low pastel blocks, rounded corners, eyebrow shades -----
export function paintDecoRow(c, l, rr, base, H, seed = 91) {
  const r = rng(seed), wins = [], cols = ['240,226,200', '206,226,214', '238,206,200', '226,220,236', '244,236,210'];
  let x = l;
  while (x < rr - 8) {
    const w = Math.min(rr - x, H * (0.035 + r() * 0.025)), h = H * (0.045 + r() * 0.03), top = base - h, rad = Math.min(w * 0.35, h * 0.3);
    const round = r() < 0.6, col = cols[(r() * cols.length) | 0];
    const pts = round ? [[x, base], [x, top], ...quad([x + w - rad, top], [x + w, top], [x + w, top + rad], 4), [x + w, base]] : rectPts(x, top, x + w, base);
    crisp(c, pts, col);
    crisp(c, rectPts(x + w * 0.72, top, x + w, base), '150,140,140', 0.22);
    for (let y = top + h * 0.16; y < base - 3; y += h * 0.17) {
      ink(c, [[x + 1, y], [x + w - 1, y]], 'rgb(120,104,96)', r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.04 });  // eyebrow shade
      for (let wx = x + w * 0.1; wx < x + w * 0.85; wx += w * 0.2) {
        const p = rectPts(wx, y + 1, wx + w * 0.12, y + h * 0.1);
        crisp(c, p, '90,96,110', 0.4); wins.push(p);
      }
    }
    // a stepped deco parapet
    crisp(c, rectPts(x + w * 0.35, top - h * 0.08, x + w * 0.65, top), col);
    ink(c, pts, SEPIA, r, { closed: true, alpha: 0.4, width: 0.6, gaps: 0.06, wobble: 0.05 });
    x += w + 1 + r() * 3;
  }
  granulate(c, l, base - H * 0.09, rr - l, H * 0.09, 'rgb(120,104,90)', r, 0.04, 0.12);
  return wins;
}

// ---- Worli: the tower going up under green netting, and the old mill with its chimney --
export function paintConstruction(c, bx, bw, top, H, seed = 77) {
  const r = rng(seed), floorH = H * 0.011, floors = Math.ceil((H - top) / floorH), wins = [];
  const OPEN = 5, BRICK = Math.floor(floors * 0.62);         // bare frame above OPEN; patchy brick to BRICK; finished below
  const d = bw * 0.3, rise = d * 0.45, R = bx + bw;          // the side wall, for depth like the rest of the city
  // the plot it stands on, painted first: a strip of shore ending in a stone sea wall
  const gTop = H * 0.957, gR = R + d + bw * 0.25, W0 = gR + 3;
  crisp(c, [[bx - 14, H + 1], [bx - 14, gTop], [gR, gTop], [W0, H + 1]], '128,124,98', 1);
  crisp(c, [[gR - 1, gTop], [gR, gTop], [W0, H + 1], [W0 - 2.5, H + 1]], '170,162,146', 1);
  for (let y = gTop + 2.2; y < H; y += 2.2) ink(c, [[gR - 1, y], [gR + 3 * (y - gTop) / (H - gTop), y]], 'rgb(96,88,80)', r, { alpha: 0.5, width: 0.4, gaps: 0, wobble: 0 });
  ink(c, [[gR, gTop], [W0, H]], SEPIA, r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.04 });
  crisp(c, [[W0 - 0.5, H - 3], [W0 + 2.5, H - 2.6], [W0 + 3, H + 1], [W0, H + 1]], '84,78,70', 0.9);
  ink(c, [[W0 + 0.5, H - 3.2], [W0 + 4, H - 3]], 'rgb(250,252,255)', r, { alpha: 0.55, width: 0.6, gaps: 0, wobble: 0.05 });
  // side wall: the same story in shadow, skewed back
  const side = [[R, top], [R + d, top - rise], [R + d, H - rise], [R, H]];
  crisp(c, side, '120,116,112', 1);
  for (let i = 0; i < floors; i++) {
    const y = top + floorH * i, open = i < OPEN, done = i >= BRICK;
    const col = open ? '46,44,48' : done ? '176,166,148' : '138,80,62';
    crisp(c, [[R, y + 1.6], [R + d, y + 1.6 - rise], [R + d, y + floorH - rise], [R, y + floorH]], col, 0.95);
    crisp(c, [[R, y], [R + d, y - rise], [R + d, y + 1.6 - rise], [R, y + 1.6]], '150,146,140', 1);
  }
  // front face, bay by bay: open frame up top, a patchwork of brick and plaster below, finished flats at the bottom
  const bays = 3, bayW = bw / bays;
  for (let i = 0; i < floors; i++) {
    const y = top + floorH * i, y0 = y + 1.6, y1 = y + floorH;
    for (let b = 0; b < bays; b++) {
      const x0 = bx + bayW * b, x1 = x0 + bayW, mx = (x0 + x1) / 2;
      let state = i < OPEN ? 0 : i >= BRICK ? 3 : r() < 0.25 ? 0 : r() < 0.55 ? 1 : 2;    // 0 open, 1 brick, 2 fresh plaster, 3 finished
      if (i === OPEN && b === 2) state = 0;
      if (state === 0) {
        crisp(c, rectPts(x0, y0, x1, y1), '42,40,46', 0.95);
        crisp(c, rectPts(x0 + bayW * 0.5, y0 + 1, x1, y1), '96,94,96', 0.3);              // light from the far side
      } else if (state === 1) {
        crisp(c, rectPts(x0, y0, x1, y1), '162,90,66', 0.98);
        for (let by = y0 + 1.3; by < y1; by += 1.4) crisp(c, rectPts(x0, by, x1, by + 0.3), '214,196,170', 0.5);
        crisp(c, rectPts(mx - 2, y0 + 2.2, mx + 2, y1 - 2), '40,38,42', 0.92);             // opening left for a window
      } else if (state === 2) {
        crisp(c, rectPts(x0, y0, x1, y1), '196,190,178', 0.98);
        crisp(c, rectPts(x0, y0, x0 + bayW * (0.3 + r() * 0.4), y1), '178,168,150', 0.6);  // still drying in patches
        crisp(c, rectPts(mx - 2, y0 + 2.2, mx + 2, y1 - 2), '40,38,42', 0.92);
      } else {
        crisp(c, rectPts(x0, y0, x1, y1), '222,212,190', 1);
        crisp(c, rectPts(mx - 2.2, y0 + 2, mx + 2.2, y1 - 2.2), '104,128,148', 0.95);       // glazed
        crisp(c, rectPts(mx - 2.2, y0 + 2, mx - 0.4, y1 - 2.2), '170,196,214', 0.6);
        if (r() < 0.35) crisp(c, rectPts(x1 - 3.2, y1 - 3, x1 - 0.6, y1 - 1), '236,236,230', 1);   // an AC unit
      }
    }
  }
  for (let i = 0; i <= floors; i++) {                                           // slab edges, grey concrete
    const y = top + floorH * i;
    crisp(c, rectPts(bx - 0.5, y, R + 0.3, y + 1.6), '188,184,176');
    crisp(c, rectPts(bx, y + 1.6, R, y + 2.2), '40,38,40', 0.3);
  }
  for (let b = 0; b <= bays; b++) crisp(c, rectPts(bx + bayW * b - 0.7, top, bx + bayW * b + 0.7, H), '176,172,164');
  // the floor going up: shuttering on part of the roof slab, rebar from the columns
  crisp(c, [[bx + bw * 0.5, top - floorH * 0.5], [R, top - floorH * 0.5], [R + d, top - floorH * 0.5 - rise], [R + d, top - rise], [R, top], [bx + bw * 0.5, top]], '196,152,92', 0.97);
  for (let x = bx + bw * 0.5; x < R; x += 2.6) ink(c, [[x, top - floorH * 0.5], [x, top]], 'rgb(140,100,60)', r, { alpha: 0.45, width: 0.35, gaps: 0, wobble: 0 });
  for (let b = 0; b <= 1; b++) for (let k = 0; k < 3; k++) { const x = bx + bayW * b - 0.6 + k * 0.6; ink(c, [[x, top], [x + r.g() * 0.2, top - 4 - r() * 2]], 'rgb(70,56,50)', r, { alpha: 0.85, width: 0.35, gaps: 0, wobble: 0 }); }
  // bamboo scaffolding up the front's left bay, over the floors still being built
  const sb = top + floorH * BRICK, bamboo = 'rgb(176,138,80)';
  for (const x of [bx - 1.5, bx + bayW * 0.9]) ink(c, [[x, top - 4], [x, sb]], bamboo, r, { alpha: 0.95, width: 0.55, gaps: 0, wobble: 0.02 });
  for (let i = 0; i <= BRICK; i++) {
    const y = top + floorH * i - 0.6;
    ink(c, [[bx - 3, y], [bx + bayW * 0.9 + 1, y]], bamboo, r, { alpha: 0.9, width: 0.45, gaps: 0, wobble: 0 });
    if (i % 2 === 0 && i < BRICK) ink(c, [[bx - 1.5, y], [bx + bayW * 0.9, y + floorH * 2]], bamboo, r, { alpha: 0.6, width: 0.35, gaps: 0, wobble: 0 });
  }
  // a green safety net hung down the side wall
  const n0 = top + floorH * 1.5, n1 = top + floorH * (OPEN + 2);
  crisp(c, [[R, n0], [R + d, n0 - rise], [R + d, n1 - rise + 1], [R + d * 0.5, n1 - rise * 0.5 + 2.5], [R, n1]], '70,150,104', 0.5);
  // blue tin hoarding round the site, sand and bricks waiting
  crisp(c, rectPts(bx - 9, H - 7, R + d + 2, H + 1), '52,92,150', 0.97);
  crisp(c, rectPts(bx - 9, H - 5, R + d + 2, H - 4.2), '236,236,230', 0.9);
  for (let x = bx - 9; x < R + d + 2; x += 1.6) crisp(c, rectPts(x, H - 7, x + 0.4, H + 1), '30,60,104', 0.35);
  crisp(c, [[bx - 13, H - 7], [bx - 11, H - 10], [bx - 8, H - 10.4], [bx - 6, H - 7]], '196,170,120', 0.95);
  ink(c, [...rectPts(bx, top, R, H)], SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.04, wobble: 0.05 });
  ink(c, side, SEPIA, r, { closed: true, alpha: 0.35, width: 0.5, gaps: 0.05, wobble: 0.04 });
  for (const i of [1, 3]) wins.push(rectPts(bx + bayW * 0.3, top + floorH * i + 3, bx + bayW * 0.6, top + floorH * i + 4.5));   // work lamps
  for (let i = BRICK; i < floors; i++) for (let b = 0; b < bays; b++) {                 // the finished flats: people already live there
    const mx = bx + bayW * (b + 0.5), y = top + floorH * i;
    wins.push(rectPts(mx - 2.2, y + 3.6, mx + 2.2, y + floorH - 2.2));
    wins.push(rectPts(R + d * 0.3, y + 3.6 - rise * 0.3, R + d * 0.7, y + floorH - 2.2 - rise * 0.7));   // and round the side
  }
  return wins;
}

export function paintMill(c, W, H, seed = 79) {
  const r = rng(seed), x = W * 0.262, top = H * 0.862, bottom = H * 0.935;
  const shedL = W * 0.240, shedR = W * 0.292, shedTop = H * 0.922, shedBase = H * 0.965;
  // the ground the mill stands on: part of the Worli headland, with a stone quay to the sea
  const ground = [[W * 0.224, H], [W * 0.229, H * 0.962], [W * 0.236, H * 0.958], [W * 0.302, H * 0.957], [W * 0.302, H]];
  crisp(c, ground, '128,126,96', 0.97);
  gradedWash(c, ground, '160,160,118', '104,98,80', r, { layers: 3, alpha: 0.3, jitter: 0.6, solid: 0 });
  crisp(c, [[W * 0.224, H], [W * 0.229, H * 0.962], [W * 0.233, H * 0.962], [W * 0.229, H]], '176,168,150', 0.95);
  ink(c, [[W * 0.229, H * 0.962], [W * 0.224, H]], SEPIA, r, { alpha: 0.5, width: 0.6, gaps: 0, wobble: 0.05 });
  // the brick chimney, standing behind the shed: painted first so the roof hides its foot
  { const bottom = shedBase;
  crisp(c, rectPts(x - 4.2, bottom - 6, x + 4.2, bottom), '150,96,76');
  const stack = [[x - 2.6, bottom], [x + 2.6, bottom], [x + 1.6, top], [x - 1.6, top]];
  crisp(c, stack, '176,104,80');
  crisp(c, [[x + 0.4, bottom], [x + 2.6, bottom], [x + 1.6, top], [x + 0.3, top]], '110,64,52', 0.45);
  crisp(c, rectPts(x - 2.2, top, x + 2.2, top + 3), '120,72,58');
  for (let i = 1; i <= 3; i++) { const y = top + (bottom - top) * i / 4; ink(c, [[x - 2.3, y], [x + 2.3, y]], 'rgb(236,220,200)', r, { alpha: 0.6, width: 0.6, gaps: 0, wobble: 0 }); }
  ink(c, stack, SEPIA, r, { closed: true, alpha: 0.5, width: 0.5, gaps: 0, wobble: 0.04 });
  }
  // saw-tooth roofed shed in weathered corrugated grey
  const roof = [[shedL, shedBase]];
  for (let i = 0; i < 4; i++) {
    const a = shedL + (shedR - shedL) * i / 4, b = shedL + (shedR - shedL) * (i + 1) / 4;
    roof.push([a, shedTop], [b - (b - a) * 0.35, shedTop], [b, shedTop + (shedBase - shedTop) * 0.35]);
  }
  roof.push([shedR, shedBase]);
  crisp(c, roof, '178,170,160', 1);
  for (let i = 0; i < 4; i++) {
    const a = shedL + (shedR - shedL) * i / 4, b = shedL + (shedR - shedL) * (i + 1) / 4;
    crisp(c, [[b - (b - a) * 0.35, shedTop], [b, shedTop + (shedBase - shedTop) * 0.35], [b, shedTop + (shedBase - shedTop) * 0.55], [b - (b - a) * 0.3, shedTop + (shedBase - shedTop) * 0.2]], '120,140,150', 0.7);
  }
  for (let xx = shedL + 2; xx < shedR; xx += 2.2) ink(c, [[xx, shedTop + (shedBase - shedTop) * 0.4], [xx, shedBase]], 'rgb(130,122,114)', r, { alpha: 0.35, width: 0.4, gaps: 0, wobble: 0 });
  ink(c, roof, SEPIA, r, { closed: true, alpha: 0.45, width: 0.6, gaps: 0.04, wobble: 0.05 });
}

// ---- the back row: hazy high-rises that make the skyline -----------------------------
const TOWER_SKINS = [[112, 146, 188, 1], [92, 156, 160, 1], [196, 140, 112, 0], [214, 192, 152, 0], [196, 158, 168, 0], [150, 172, 142, 0], [228, 226, 218, 0], [132, 132, 176, 1]];

export function paintHazeTowers(c, W, H, ranges, seed = 101) {
  const r = rng(seed), wins = [];
  for (const [a, b, lo, hi] of ranges) {
    for (let x = W * a; x < W * b;) {
      const w = W * (0.009 + r() * 0.009), h = H * (lo + r() * (hi - lo)), top = H - h, kind = r() * 4 | 0;
      let body;
      if (kind === 1) body = [[x, H], [x, top + h * 0.06], [x + w, top], [x + w, H]];                  // slanted roof
      else body = rectPts(x, top, x + w, H);
      // each tower its own facade: blue or teal glass, terracotta, sandstone, dusty pink, sage, white
      const [fr, fg, fb, glass] = TOWER_SKINS[r() * TOWER_SKINS.length | 0], v = (r() - 0.5) * 16 | 0;
      const face = `${fr + v},${fg + v},${fb + v}`, side = `${fr * 0.7 | 0},${fg * 0.7 | 0},${fb * 0.72 | 0}`;
      crisp(c, body, face, 1);
      crisp(c, rectPts(x + w * 0.68, top + (kind === 1 ? h * 0.06 * 0.3 : 0), x + w, H), side, 0.5);
      if (glass) crisp(c, rectPts(x + w * 0.12, top + h * 0.05, x + w * 0.24, H), '255,255,255', 0.18);   // a sky reflection running down the glass
      if (kind === 2) crisp(c, rectPts(x + w * 0.2, top - h * 0.05, x + w * 0.8, top), face, 0.95);   // stepped crown
      if (kind === 3) ink(c, [[x + w / 2, top], [x + w / 2, top - h * 0.12]], 'rgb(110,118,134)', r, { alpha: 0.7, width: 0.7, gaps: 0, wobble: 0 });   // spire
      if (kind === 0) crisp(c, rectPts(x - 0.5, top, x + w + 0.5, top + 2), `${Math.min(255, fr + 40)},${Math.min(255, fg + 40)},${Math.min(255, fb + 40)}`, 0.95);       // crown band
      for (let y = top + 6; y < H - 4; y += 4.2) {
        ink(c, [[x + 1, y], [x + w - 1, y]], 'rgb(226,232,242)', r, { alpha: 0.35, width: 0.6, gaps: 0.05, wobble: 0 });
        for (let wx = x + 1.5; wx < x + w * 0.66 - 2; wx += 3.2) {
          const p = rectPts(wx, y - 3, wx + 1.8, y - 1);
          c.fillStyle = 'rgba(60,70,90,0.35)'; c.fillRect(wx, y - 3, 1.8, 2);
          if (r() < 0.5) wins.push(p);
        }
      }
      ink(c, body, 'rgb(96,104,120)', r, { closed: true, alpha: 0.3, width: 0.5, gaps: 0.05, wobble: 0.04 });
      x += w + W * (0.002 + r() * 0.01);
    }
  }
  return wins;
}

/** The sea under the Sea Link, in its own layer so ships can sail between it and the bridge. */
export function paintSea(c, W, H, reflect = () => {}, seed = 53) {
  const r = rng(seed), seaTop = H * 0.957;
  gradedWash(c, rectPts(-2, seaTop, W * 0.335, H + 2), '176,198,204', '96,130,150', r, { layers: 5, alpha: 0.22, jitter: 2, solid: 0.75 });
  reflect(c, seaTop);
  for (let i = 0; i < 40; i++) {
    const y = seaTop + 2 + r() * (H - seaTop - 2), x0 = r() * W * 0.32, len = 8 + r() * 30;
    ink(c, [[x0, y], [x0 + len, y]], 'rgb(255,255,255)', r, { alpha: 0.14 + r() * 0.14, width: 0.7, gaps: 0, wobble: 0.1 });
  }
}
