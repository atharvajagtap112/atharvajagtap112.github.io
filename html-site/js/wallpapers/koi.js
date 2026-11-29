// Koi pond live wallpaper (Galaxy S3/S4 era): a procedural sandy floor with river stones and leafy plants under a
// teal tint, drifting caustic light, floating clovers and leaves, and koi
// (koi-fish.js) that dart away from a touch and come to food on a double-tap.

import { loopCanvas } from '../fx.js';
import { AmbientAudio } from '../audio.js';
import { rippleLayer } from './ripple.js';
import { VARIETIES, SEGS, paintKoi, drawKoi } from './koi-fish.js';

const TAU = Math.PI * 2;
const R = Math.random;
const CAUSTIC = 256;        // caustic tile size, css px (tiles seamlessly)

/** A seamless tile of bright caustic web lines (white, alpha = intensity). */
function causticTile(px) {
  const n = Math.round(CAUSTIC * px), img = new ImageData(n, n), d = img.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    // integer frequencies only, so the tile wraps without seams
    const X = (x / n) * TAU, Y = (y / n) * TAU;
    const f = Math.sin(3 * X + 1.4 * Math.sin(2 * Y + 0.5)) + Math.sin(3 * Y + 1.4 * Math.sin(2 * X + 1.3))
      + 0.6 * Math.sin(2 * (X + Y) + 1.1 * Math.sin(3 * X - 2 * Y));
    const v = Math.pow(Math.max(0, 1 - Math.abs(f) * 0.75), 5);
    const i = (y * n + x) * 4;
    d[i] = 225; d[i + 1] = 255; d[i + 2] = 235; d[i + 3] = v * 255;
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  cv.getContext('2d').putImageData(img, 0, 0);
  return cv;
}

/** A soft-edged blob path: an ellipse with a little wobble, for stones. */
function blob(c, x, y, rx, ry, rot, seed) {
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU, k = 1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 5 + seed * 2);
    const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
    const X = x + px * Math.cos(rot) - py * Math.sin(rot), Y = y + px * Math.sin(rot) + py * Math.cos(rot);
    i ? c.lineTo(X, Y) : c.moveTo(X, Y);
  }
  c.closePath();
}

/** Kidney-shaped leaf outline in local coords: stalk notch on +x, round elsewhere. */
function leafPath(c, r, seed) {
  c.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * TAU - Math.PI; // -pi..pi, notch at a = 0
    const n = Math.min(1, Math.abs(a) / 0.26), notch = 0.62 + 0.38 * n * n * (3 - 2 * n); // small stalk notch
    const rr = r * notch * (1 + 0.035 * Math.sin(a * 7 + seed) + 0.02 * Math.sin(a * 13 + seed * 2));
    const X = Math.cos(a) * rr, Y = Math.sin(a) * rr;
    i ? c.lineTo(X, Y) : c.moveTo(X, Y);
  }
  c.closePath();
}

/** One pennywort-style leaf: tilted (squashed), lit from the top-left,
 *  veins fanning from the stalk, darker with depth (`lit`). */
function paintLeaf(c, x, y, r, rot, sq, lit, hue) {
  const seed = R() * 9;
  const tone = [[92, 148, 58], [70, 122, 44], [112, 160, 66], [56, 100, 40]][hue];
  const col = k => `rgb(${Math.min(255, tone[0] * lit * k) | 0},${Math.min(255, tone[1] * lit * k) | 0},${Math.min(255, tone[2] * lit * k) | 0})`;
  // contact shadow: two soft layers so it reads as depth, not an outline
  for (const [o, a, s] of [[0.32, 0.28, 1.12], [0.2, 0.35, 1.02]]) {
    c.save(); c.translate(x + r * o * 0.6, y + r * o); c.rotate(rot); c.scale(s, sq * s);
    leafPath(c, r, seed); c.fillStyle = `rgba(8,16,4,${a})`; c.fill(); c.restore();
  }
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, sq);
  // light comes from the top-left in world space; turn it into leaf space
  const lx = Math.cos(-rot) * -1 - Math.sin(-rot) * -1, ly = (Math.sin(-rot) * -1 + Math.cos(-rot) * -1) / sq;
  const ll = Math.hypot(lx, ly) || 1;
  const g = c.createLinearGradient((lx / ll) * r, (ly / ll) * r, (-lx / ll) * r, (-ly / ll) * r);
  g.addColorStop(0, col(1.3)); g.addColorStop(0.5, col(1)); g.addColorStop(1, col(0.62));
  leafPath(c, r, seed); c.fillStyle = g; c.fill();
  c.save(); leafPath(c, r, seed); c.clip();
  // veins: pale, fanning out from the stalk point
  c.strokeStyle = `rgba(205,235,165,${0.05 + lit * 0.06})`; c.lineWidth = 0.6 / Math.max(0.6, sq);
  c.beginPath();
  for (let k = -3; k <= 3; k++) {
    const a = Math.PI + k * 0.42, ex = Math.cos(a) * r * 0.7, ey = Math.sin(a) * r * 0.7;
    c.moveTo(r * 0.5, 0); c.quadraticCurveTo(r * 0.05 + ex * 0.4, ey * 0.55, ex, ey);
  }
  c.stroke();
  // soft wet sheen on the lit side
  const sh = c.createRadialGradient((lx / ll) * r * 0.45, (ly / ll) * r * 0.45, 0, (lx / ll) * r * 0.45, (ly / ll) * r * 0.45, r * 0.55);
  sh.addColorStop(0, `rgba(245,255,230,${0.32 * lit})`); sh.addColorStop(1, 'rgba(240,255,220,0)');
  c.fillStyle = sh; c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
  // edge: dark rim, bright on the lit side
  leafPath(c, r, seed);
  c.strokeStyle = 'rgba(15,35,8,.45)'; c.lineWidth = 0.8 / Math.max(0.6, sq); c.stroke();
  c.restore();
}

/** Dark slate stone: streaked layers, mottling, glossy wet top. */
function paintStone(c, x, y, RX, RY, rot, kind, u) {
  const seed = R() * 9;
  c.filter = `blur(${u * 0.018}px)`;
  c.fillStyle = 'rgba(30,20,8,.6)'; blob(c, x + RX * 0.05, y + RY * 0.18, RX * 1.06, RY * 1.12, rot, seed); c.fill();
  c.filter = 'none';
  const slate = kind === 'slate';
  const g = c.createRadialGradient(x - RX * 0.25, y - RY * 0.35, 0, x, y, Math.max(RX, RY) * 1.05);
  if (slate) { g.addColorStop(0, '#5d6a5e'); g.addColorStop(0.55, '#38423a'); g.addColorStop(1, '#171c17'); }
  else { g.addColorStop(0, '#c4c6c0'); g.addColorStop(0.6, '#8e928c'); g.addColorStop(1, '#4d514c'); }
  c.fillStyle = g; blob(c, x, y, RX, RY, rot, seed); c.fill();
  c.save(); blob(c, x, y, RX, RY, rot, seed); c.clip();
  c.translate(x, y); c.rotate(rot);
  // mottling: blurred light and dark patches
  c.filter = `blur(${Math.max(RX, RY) * 0.12}px)`;
  for (let i = 0; i < 14; i++) {
    c.fillStyle = R() < 0.5 ? (slate ? 'rgba(120,140,110,.18)' : 'rgba(240,240,232,.2)') : 'rgba(10,14,10,.2)';
    c.beginPath(); c.ellipse((R() - 0.5) * RX * 1.6, (R() - 0.5) * RY * 1.6, RX * (0.15 + R() * 0.3), RY * (0.1 + R() * 0.25), R() * 0.6, 0, TAU); c.fill();
  }
  c.filter = 'none';
  if (slate) { // strata: long faint streaks along the stone
    for (let i = 0; i < 70; i++) {
      const yy = (R() - 0.5) * RY * 2, bend = (R() - 0.5) * RY * 0.3, len = RX * (0.5 + R() * 1.2), x0 = (R() - 0.5) * RX;
      c.strokeStyle = R() < 0.5 ? `rgba(170,190,160,${0.05 + R() * 0.08})` : `rgba(5,10,5,${0.08 + R() * 0.1})`;
      c.lineWidth = 0.4 + R() * 1.2;
      c.beginPath(); c.moveTo(x0 - len / 2, yy); c.quadraticCurveTo(x0, yy + bend, x0 + len / 2, yy); c.stroke();
    }
  }
  // grain / speckle
  for (const [col, n, sz] of slate
    ? [['rgba(200,210,190,.16)', 160, 0.8], ['rgba(0,0,0,.22)', 120, 0.9]]
    : [['rgba(30,30,30,.5)', 420, 1.1], ['rgba(255,255,250,.55)', 360, 0.9], ['rgba(120,110,100,.45)', 260, 1.3]]) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < n; i++) { const s = 0.3 + R() * sz; c.rect((R() - 0.5) * RX * 2, (R() - 0.5) * RY * 2, s, s); }
    c.fill();
  }
  // wet gloss: a soft highlight across the top and a bright rim at the lit edge
  c.filter = `blur(${Math.max(RX, RY) * 0.06}px)`;
  c.fillStyle = slate ? 'rgba(220,235,225,.3)' : 'rgba(255,255,255,.35)';
  c.beginPath(); c.ellipse(-RX * 0.15, -RY * 0.42, RX * 0.55, RY * 0.17, -0.1, 0, TAU); c.fill();
  c.filter = 'none';
  c.restore();
  blob(c, x, y, RX, RY, rot, seed);
  c.strokeStyle = slate ? 'rgba(160,180,160,.25)' : 'rgba(255,255,255,.4)'; c.lineWidth = 1.2; c.stroke();
}

/** The pond floor, painted once per size, after the classic koi wallpaper:
 *  fine warm sand, wet slate and granite stones, and a deep, layered bed of
 *  tilted pennywort leaves, under clear water with only a faint tint. */
function paintFloor(w, h, px) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  const c = cv.getContext('2d');
  c.scale(px, px);
  const u = Math.min(w, h);

  // sand: warm base, soft large mottling, then fine grain and small pebbles
  const sg = c.createLinearGradient(0, 0, w * 0.6, h);
  sg.addColorStop(0, '#b0946a'); sg.addColorStop(1, '#957650');
  c.fillStyle = sg; c.fillRect(0, 0, w, h);
  c.filter = `blur(${u * 0.06}px)`;
  for (let i = 0; i < 26; i++) {
    c.fillStyle = R() < 0.5 ? 'rgba(80,60,32,.16)' : 'rgba(225,205,160,.13)';
    c.beginPath(); c.ellipse(R() * w, R() * h, u * (0.08 + R() * 0.15), u * (0.05 + R() * 0.1), R() * TAU, 0, TAU); c.fill();
  }
  c.filter = 'none';
  {
    const lo = document.createElement('canvas'); // soft mid-scale mottling
    lo.width = Math.ceil(w / 5); lo.height = Math.ceil(h / 5);
    const lc = lo.getContext('2d'), li = lc.createImageData(lo.width, lo.height);
    for (let i = 0; i < li.data.length; i += 4) { const v = R() * 255; li.data[i] = li.data[i + 1] = li.data[i + 2] = v; li.data[i + 3] = 255; }
    lc.putImageData(li, 0, 0);
    c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.28; c.imageSmoothingEnabled = true;
    c.drawImage(lo, 0, 0, w, h);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    // crisp grain at device resolution: each pixel a light or dark speck
    const gw = cv.width, gh = cv.height, gr = new ImageData(gw, gh), d = gr.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = R();
      if (r < 0.5) { d[i] = 60; d[i + 1] = 44; d[i + 2] = 22; d[i + 3] = r * 150; }
      else { d[i] = 245; d[i + 1] = 228; d[i + 2] = 190; d[i + 3] = (r - 0.5) * 120; }
    }
    const gc = document.createElement('canvas'); gc.width = gw; gc.height = gh;
    gc.getContext('2d').putImageData(gr, 0, 0);
    c.drawImage(gc, 0, 0, w, h);
  }
  const grains = ['rgba(222,202,158,.5)', 'rgba(110,86,52,.5)', 'rgba(240,226,190,.35)', 'rgba(80,62,36,.45)', 'rgba(176,150,106,.45)'];
  for (const col of grains) {
    c.fillStyle = col; c.beginPath();
    for (let i = (w * h) / 12; i > 0; i--) { const s = 0.4 + R() * 1.1; c.rect(R() * w, R() * h, s, s); }
    c.fill();
  }
  for (let i = (w * h) / 1600; i > 0; i--) { // little pebbles
    const x = R() * w, y = R() * h, r = 0.8 + R() * 2.2, l = 70 + R() * 80 | 0;
    c.fillStyle = 'rgba(40,28,12,.35)'; c.beginPath(); c.arc(x + r * 0.3, y + r * 0.4, r, 0, TAU); c.fill();
    c.fillStyle = `rgba(${l},${l - 8},${l - 20},.85)`;
    blob(c, x, y, r, r * (0.6 + R() * 0.3), R() * TAU, R() * 9); c.fill();
    c.fillStyle = 'rgba(255,245,220,.35)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); c.fill();
  }

  // stones: granite bottom-left and along the bottom, slate in the middle
  for (const [sx, sy, rx, ry, rot, kind] of [
    [0.04, 0.97, 0.22, 0.1, 0.15, 'granite'], [0.6, 0.66, 0.17, 0.09, -0.6, 'slate'],
    [0.48, 1.02, 0.34, 0.07, 0.03, 'granite'], [0.1, 0.25, 0.09, 0.055, 0.5, 'slate']]) {
    paintStone(c, sx * w, sy * h, rx * u * 1.6, ry * u * 1.6, rot, kind, u);
  }

  // leaf bed: down the right side and along the top, ragged edge
  const edgeX = y => w * (0.6 + 0.08 * Math.sin((y / h) * 9) + 0.05 * Math.sin((y / h) * 23 + 1));
  const inBed = (x, y) => x > edgeX(y) || (y < h * (0.07 + 0.03 * Math.sin(x / w * 11)) && x > w * 0.3);
  c.filter = `blur(${u * 0.06}px)`; // the bed's shade falling on the sand beside it
  c.fillStyle = 'rgba(30,22,8,.4)'; c.beginPath();
  for (let y = -20; y <= h + 20; y += 8) c.rect(edgeX(y) - u * 0.04, y + u * 0.02, w, 8);
  c.rect(w * 0.3, -20, w, h * 0.1 + 20); c.fill();
  c.filter = `blur(${u * 0.035}px)`; // deep shade under and between the leaves
  c.fillStyle = 'rgba(14,24,8,.82)';
  c.beginPath();
  for (let y = -20; y <= h + 20; y += 8) c.rect(edgeX(y) + u * 0.02, y, w, 8);
  c.rect(w * 0.32, -20, w, h * 0.08 + 20);
  c.fill();
  c.filter = 'none';
  const leaves = [];
  for (let tries = 0; leaves.length < (w * h) / (u * u * 0.0062) && tries < 20000; tries++) {
    const x = R() * w * 1.05, y = R() * h * 1.02 - h * 0.01;
    if (inBed(x, y)) leaves.push({ x, y, layer: R() });
  }
  leaves.sort((a, b) => a.layer - b.layer); // deep leaves first, top layer last
  for (const l of leaves) {
    const r = u * (0.036 + R() * 0.03) * (0.85 + l.layer * 0.3);
    paintLeaf(c, l.x, l.y, r, R() * TAU, 0.5 + R() * 0.45, 0.55 + l.layer * 0.55, (R() * 4) | 0);
  }
  // a few clusters of small round buds, like the reference's lower right
  for (let k = 0; k < 4; k++) {
    let bx, by;
    do { bx = R() * w; by = R() * h; } while (!inBed(bx, by));
    for (let i = 0; i < 9; i++) {
      const x = bx + (R() - 0.5) * u * 0.06, y = by + (R() - 0.5) * u * 0.06, r = u * (0.006 + R() * 0.005);
      c.fillStyle = 'rgba(8,16,4,.4)'; c.beginPath(); c.arc(x + r * 0.4, y + r * 0.5, r, 0, TAU); c.fill();
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r);
      g.addColorStop(0, '#b8e08a'); g.addColorStop(1, '#3f7a2a');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
  }

  // clear water: barely tinted, a touch deeper at the edges
  c.fillStyle = 'rgba(20,70,60,.08)'; c.fillRect(0, 0, w, h);
  const v = c.createRadialGradient(w / 2, h / 2, u * 0.4, w / 2, h / 2, Math.hypot(w, h) * 0.62);
  v.addColorStop(0, 'rgba(0,20,18,0)'); v.addColorStop(1, 'rgba(0,22,18,.3)');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
  return cv;
}

/** Floating surface things, pre-rendered: [sprite, shadow sprite]. */
function surfaceSprite(kind, r, px) {
  const S = Math.ceil(r * 2.4), cv = document.createElement('canvas'), sh = document.createElement('canvas');
  cv.width = cv.height = sh.width = sh.height = Math.ceil(S * px);
  const draw = (c, shadow) => {
    c.setTransform(px, 0, 0, px, S * px / 2, S * px / 2);
    const fill = col => { c.fillStyle = shadow ? 'rgba(0,18,12,.4)' : col; c.fill(); };
    if (kind === 'clover') {
      for (let k = 0; k < 4; k++) {
        c.save(); c.rotate(k * TAU / 4 + 0.2);
        // heart-shaped leaflet pointing in to the centre
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-r * 0.55, -r * 0.15, -r * 0.62, -r * 0.95, -r * 0.22, -r * 0.92);
        c.quadraticCurveTo(0, -r * 0.88, 0, -r * 0.7);
        c.quadraticCurveTo(0, -r * 0.88, r * 0.22, -r * 0.92);
        c.bezierCurveTo(r * 0.62, -r * 0.95, r * 0.55, -r * 0.15, 0, 0);
        if (shadow) fill();
        else {
          const g = c.createRadialGradient(0, -r * 0.55, r * 0.05, 0, -r * 0.5, r * 0.6);
          g.addColorStop(0, '#a8f06a'); g.addColorStop(0.6, '#5cc52e'); g.addColorStop(1, '#2f8a1c');
          fill(g);
          c.strokeStyle = 'rgba(230,255,200,.55)'; c.lineWidth = r * 0.04;
          c.beginPath(); c.moveTo(-r * 0.18, -r * 0.5); c.quadraticCurveTo(0, -r * 0.38, r * 0.18, -r * 0.5); c.stroke();
        }
        c.restore();
      }
    } else if (kind === 'pad') {
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, 0.25, TAU - 0.05); c.closePath();
      if (shadow) fill();
      else {
        const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        g.addColorStop(0, '#6fae45'); g.addColorStop(0.8, '#3d7a2a'); g.addColorStop(1, '#2a5a1f');
        fill(g);
        c.strokeStyle = 'rgba(160,210,120,.35)'; c.lineWidth = r * 0.025;
        for (let k = 0; k < 9; k++) { const a = 0.4 + k * 0.68; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); c.stroke(); }
        c.strokeStyle = 'rgba(200,230,150,.5)'; c.lineWidth = r * 0.04;
        c.beginPath(); c.arc(0, 0, r * 0.97, 0.3, TAU - 0.1); c.stroke();
      }
    } else { // autumn leaf: a ginkgo-like fan, orange to red
      c.beginPath(); c.moveTo(0, r * 0.9);
      c.lineTo(-r * 0.06, r * 0.2);
      c.bezierCurveTo(-r * 1.0, -r * 0.1, -r * 0.8, -r * 0.95, -r * 0.1, -r * 0.8);
      c.lineTo(0, -r * 0.55); c.lineTo(r * 0.1, -r * 0.8);
      c.bezierCurveTo(r * 0.8, -r * 0.95, r * 1.0, -r * 0.1, r * 0.06, r * 0.2);
      c.closePath();
      if (shadow) fill();
      else {
        const g = c.createLinearGradient(0, r * 0.3, 0, -r * 0.9);
        g.addColorStop(0, '#e0702a'); g.addColorStop(0.6, '#f2a23c'); g.addColorStop(1, '#f6c35a');
        fill(g);
        c.strokeStyle = 'rgba(150,60,20,.35)'; c.lineWidth = r * 0.025;
        for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(0, r * 0.2); c.lineTo(k * r * 0.22, -r * 0.8); c.stroke(); }
      }
    }
  };
  draw(cv.getContext('2d'), false);
  draw(sh.getContext('2d'), true);
  return { cv, sh, S };
}

/** Water-drop bloop on tap and a gentle water bed, gated by the sound toggle. */
function makeSound() {
  let bed = null, noise = null;
  const ctx = () => AmbientAudio.enabled && AmbientAudio.ctx;
  const buffer = c => {
    if (noise) return noise;
    const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let br = 0;
    for (let i = 0; i < n; i++) { br = (br + 0.02 * (R() * 2 - 1)) / 1.02; d[i] = br * 3.5; } // brown: water hush
    return (noise = b);
  };
  return {
    /** Sine sweeping ~1200 -> 300 Hz over 0.15s with a soft echo. */
    bloop(vol = 1) {
      const c = ctx(); if (!c) return;
      const now = c.currentTime, f0 = 1100 + R() * 250;
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(300, now + 0.15);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.22 * vol, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      const dl = c.createDelay(1); dl.delayTime.value = 0.17;
      const fb = c.createGain(); fb.gain.value = 0.3;
      const wet = c.createGain(); wet.gain.value = 0.35;
      o.connect(g); g.connect(c.destination); g.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(c.destination);
      o.start(now); o.stop(now + 0.25);
      setTimeout(() => { try { dl.disconnect(); fb.disconnect(); wet.disconnect(); g.disconnect(); } catch {} }, 1800);
    },
    tick() {
      const c = ctx();
      if (!c) { if (bed) bed.g.gain.setTargetAtTime(0, bed.c.currentTime, 0.3); return; }
      if (!bed) {
        const src = c.createBufferSource(); src.buffer = buffer(c); src.loop = true;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 650;
        const g = c.createGain(); g.gain.value = 0;
        // slow swell, like water lapping
        const lfo = c.createOscillator(); lfo.frequency.value = 0.12;
        const lg = c.createGain(); lg.gain.value = 0.015;
        lfo.connect(lg); lg.connect(g.gain); lfo.start();
        src.connect(f); f.connect(g); g.connect(c.destination); src.start();
        bed = { c, src, g, lfo };
      }
      bed.g.gain.setTargetAtTime(document.hidden ? 0 : 0.05, c.currentTime, 0.5);
    },
    destroy() {
      if (!bed) return;
      const { c, src, g, lfo } = bed;
      g.gain.setTargetAtTime(0, c.currentTime, 0.1);
      setTimeout(() => { try { src.stop(); lfo.stop(); g.disconnect(); } catch {} }, 400);
      bed = null;
    },
  };
}

/** Mounts the wallpaper; `target` receives pointer input (taps on `.app-tile`
 *  are ignored). Returns { el, destroy }. */
export function koi(target) {
  const sound = makeSound();
  const rip = rippleLayer();
  let W = 0, H = 0, U = 0, floor = null, caustic = null, sprites = null, t = 0, last = 0, touched = false;
  let ptr = null, lastRip = null, lastTap = null;
  const floaters = [];  // clovers, lily pads and leaves on the surface
  const fish = [];
  const food = [];      // pellets from a double-tap
  const shade = document.createElement('canvas'); // fish shadow layer

  /** Builds the school once, sized to the screen: big and small, like the photos. */
  const makeSchool = px => {
    const sizes = [0.5, 0.42, 0.36, 0.31, 0.27, 0.33];
    const n = U < 500 ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const v = VARIETIES[i % VARIETIES.length], L = U * sizes[i] * (0.92 + R() * 0.16);
      const look = paintKoi(v, L, px), seg = look.Lb / SEGS;
      const x = W * (0.2 + R() * 0.6), y = H * (0.15 + R() * 0.7), a = R() * TAU;
      fish.push({
        v, L, look, seg, heading: a, speed: 0, phase: R() * TAU, flee: 0, tx: x, ty: y, retarget: 0,
        pts: Array.from({ length: SEGS + 1 }, (_, j) => [x - Math.cos(a) * seg * j, y - Math.sin(a) * seg * j]),
      });
    }
  };

  const layout = (w, h) => {
    W = w; H = h; U = Math.min(w, h);
    const px = Math.min(devicePixelRatio || 1, 2);
    floor = paintFloor(w, h, px);
    caustic = causticTile(px);
    sprites = { clover: surfaceSprite('clover', U * 0.065, px), pad: surfaceSprite('pad', U * 0.11, px), leaf: surfaceSprite('leaf', U * 0.06, px) };
    if (!floaters.length) {
      [['clover', 0.18, 0.42], ['clover', 0.8, 0.55], ['clover', 0.35, 0.86], ['clover', 0.9, 0.9], ['clover', 0.62, 0.2],
        ['pad', 0.12, 0.7], ['pad', 0.85, 0.32], ['leaf', 0.5, 0.62], ['leaf', 0.25, 0.12]]
        .forEach(([kind, x, y]) => floaters.push({ kind, x: x * w, y: y * h, rot: R() * TAU, vr: (R() - 0.5) * 0.08, vx: 0, vy: 0, s: 0.85 + R() * 0.3 }));
    }
    if (!fish.length) makeSchool(px);
    else fish.forEach(k => { k.look = paintKoi(k.v, k.L, px); }); // repaint at the new pixel ratio
  };

  // fish may slip a little past the edges, like swimming under the bank
  const clampX = (x, k) => Math.max(-k.L * 0.15, Math.min(W + k.L * 0.15, x));
  const clampY = (y, k) => Math.max(-k.L * 0.15, Math.min(H + k.L * 0.15, y));

  /** Pushes surface things and nearby koi away from the finger, like the seeds. */
  const blow = (x, y, pvx = 0, pvy = 0, spook = true) => {
    const far = U * 0.32;
    for (const f of floaters) {
      const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy);
      if (d > far) continue;
      const k = 1 - d / far, dl = d || 1, sp = 120 * k;
      f.vx += (dx / dl) * sp + pvx * 0.2 * k; f.vy += (dy / dl) * sp + pvy * 0.2 * k;
      const v = Math.hypot(f.vx, f.vy), cap = 260;
      if (v > cap) { f.vx *= cap / v; f.vy *= cap / v; }
      f.vr += (R() - 0.5) * 1.5 * k;
    }
    if (!spook) return;
    for (const k of fish) {
      // nearest point of the body to the touch
      let best = Infinity;
      for (let j = 0; j <= SEGS; j += 2) best = Math.min(best, Math.hypot(k.pts[j][0] - x, k.pts[j][1] - y));
      if (best > U * 0.38) continue;
      const [hx, hy] = k.pts[0], dx = hx - x, dy = hy - y, dl = Math.hypot(dx, dy) || 1;
      const run = U * (0.45 + R() * 0.25);
      k.tx = clampX(hx + (dx / dl) * run + (R() - 0.5) * U * 0.2, k);
      k.ty = clampY(hy + (dy / dl) * run + (R() - 0.5) * U * 0.2, k);
      k.flee = 0.9 + R() * 0.6;
    }
  };

  const local = e => {
    const r = fx.canvas.getBoundingClientRect(), k = fx.canvas.offsetWidth / r.width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  };
  const down = e => {
    if (e.target.closest('.app-tile')) return;
    touched = true;
    const [x, y] = local(e), now = performance.now();
    ptr = { x, y, vx: 0, vy: 0, t: now };
    rip.add(x, y, t); lastRip = [x, y];
    sound.bloop();
    const dbl = lastTap && now - lastTap.t < 330 && Math.hypot(x - lastTap.x, y - lastTap.y) < 50;
    lastTap = dbl ? null : { x, y, t: now };
    if (dbl) { // double-tap: scatter a few food pellets; the koi come to eat
      for (let i = 0; i < 5; i++) food.push({ x: x + (R() - 0.5) * U * 0.12, y: y + (R() - 0.5) * U * 0.12, born: t, r: U * (0.007 + R() * 0.004) });
      blow(x, y, 0, 0, false);
    } else blow(x, y);
  };
  const move = e => {
    if (!ptr) return;
    const [x, y] = local(e), now = performance.now(), dt = Math.max(1, now - ptr.t) / 1000;
    ptr = { x, y, vx: (x - ptr.x) / dt, vy: (y - ptr.y) / dt, t: now };
    if (Math.hypot(x - lastRip[0], y - lastRip[1]) > 45) { rip.add(x, y, t, 0.6); lastRip = [x, y]; }
    blow(x, y, ptr.vx, ptr.vy);
  };
  const up = () => { ptr = null; };
  target.addEventListener('pointerdown', down);
  target.addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  /** Steering for one koi: wander, flee, or go for food; keep apart. */
  const swim = (k, dt) => {
    const [hx, hy] = k.pts[0];
    let mode = 'wander';
    if (k.flee > 0) { k.flee -= dt; mode = 'flee'; }
    else if (food.length) {
      let best = null, bd = Infinity;
      for (const p of food) { const d = Math.hypot(p.x - hx, p.y - hy); if (d < bd) { bd = d; best = p; } }
      k.tx = best.x; k.ty = best.y; mode = 'food';
      if (bd < k.L * 0.08) { // gulp
        food.splice(food.indexOf(best), 1);
        rip.add(best.x, best.y, t, 0.3); sound.bloop(0.35);
      }
    }
    if (mode === 'wander' && (t > k.retarget || Math.hypot(k.tx - hx, k.ty - hy) < k.L * 0.6)) {
      k.tx = W * (0.08 + R() * 0.84); k.ty = H * (0.08 + R() * 0.84); k.retarget = t + 6 + R() * 8;
    }
    // desired direction: to target, plus a nudge away from close neighbours
    let dx = k.tx - hx, dy = k.ty - hy;
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    for (const o of fish) {
      if (o === k) continue;
      for (let j = 0; j <= SEGS; j += 4) {
        const ox = hx - o.pts[j][0], oy = hy - o.pts[j][1], d = Math.hypot(ox, oy), near = (k.L + o.L) * 0.22;
        if (d < near && d > 0) { dx += (ox / d) * (1 - d / near) * 1.2; dy += (oy / d) * (1 - d / near) * 1.2; }
      }
    }
    const want = Math.atan2(dy, dx);
    let da = want - k.heading; da = Math.atan2(Math.sin(da), Math.cos(da));
    const turn = mode === 'flee' ? 3.2 : mode === 'food' ? 1.6 : 0.7;
    k.heading += Math.max(-turn * dt, Math.min(turn * dt, da));
    const vTarget = k.L * (mode === 'flee' ? 1.7 : mode === 'food' ? 0.6 : 0.24) * (Math.abs(da) > 1.4 && mode !== 'flee' ? 0.6 : 1);
    k.speed += (vTarget - k.speed) * Math.min(1, dt * (mode === 'flee' ? 4 : 1.2));
    k.phase += dt * (2.2 + (k.speed / k.L) * 5);
    // head leads, the rest of the spine follows at fixed spacing
    const p0 = k.pts[0];
    p0[0] += Math.cos(k.heading) * k.speed * dt; p0[1] += Math.sin(k.heading) * k.speed * dt;
    for (let j = 1; j <= SEGS; j++) {
      const a = k.pts[j - 1], b = k.pts[j], ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey) || 1;
      b[0] = a[0] + (ex / el) * k.seg; b[1] = a[1] + (ey / el) * k.seg;
    }
  };

  /** Spine with the swimming wave added: still head, swishing tail. */
  const waved = k => {
    const amp = k.L * (k.flee > 0 ? 0.05 : 0.03);
    return k.pts.map((p, j) => {
      const a = k.pts[Math.max(0, j - 1)], b = k.pts[Math.min(SEGS, j + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const off = Math.sin(k.phase - j * 0.42) * amp * Math.pow(j / SEGS, 1.5);
      return [p[0] - (dy / l) * off, p[1] + (dx / l) * off];
    });
  };

  const fx = loopCanvas((c, w, h, time) => {
    if (w !== W || h !== H) layout(w, h);
    const dt = Math.max(0, Math.min(1 / 20, time - last || 0)); // clamp after a hidden tab
    last = time; t += dt;
    if (touched) sound.tick();
    const px = c.getTransform().a;
    c.drawImage(floor, 0, 0, w, h);

    // caustics: two drifting layers of the same tile at different scales
    c.globalCompositeOperation = 'lighter';
    for (const [sc, sx, sy, a] of [[1, 9, 6, 0.09], [1.6, -6, 8, 0.07]]) {
      const pat = c.createPattern(caustic, 'repeat');
      const k = sc / Math.min(devicePixelRatio || 1, 2);
      pat.setTransform(new DOMMatrix([k, 0, 0, k, (t * sx) % (CAUSTIC * sc), (t * sy) % (CAUSTIC * sc)]));
      c.globalAlpha = a * (0.85 + 0.15 * Math.sin(t * 0.8 + sc));
      c.fillStyle = pat; c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';

    // surface drift (drawn later, above the fish), shadows first on the floor
    for (const f of floaters) {
      f.vx += (4 - f.vx) * 0.6 * dt; f.vy += (Math.sin(t * 0.3 + f.rot) * 2 - f.vy) * 0.6 * dt; // lazy current
      f.vr += (0 - f.vr) * 0.5 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      const m = sprites[f.kind].S * f.s / 2;
      if (f.x - m > w) f.x = -m; if (f.x + m < 0) f.x = w + m;
      if (f.y - m > h) f.y = -m; if (f.y + m < 0) f.y = h + m;
    }
    const drawFloat = (f, shadow) => {
      const sp = sprites[f.kind], S = sp.S * f.s, m = S / 2, bob = 1 + Math.sin(t * 1.3 + f.rot * 3) * 0.015;
      c.setTransform(px, 0, 0, px, (f.x + (shadow ? U * 0.025 : 0)) * px, (f.y + (shadow ? U * 0.04 : 0)) * px);
      c.rotate(f.rot); c.scale(bob, bob);
      c.drawImage(shadow ? sp.sh : sp.cv, -m, -m, S, S);
    };
    floaters.forEach(f => drawFloat(f, true));

    // food pellets (they sink slowly and fade if nobody eats them)
    for (let i = food.length - 1; i >= 0; i--) if (t - food[i].born > 25) food.splice(i, 1);
    c.setTransform(px, 0, 0, px, 0, 0);
    for (const p of food) {
      c.fillStyle = 'rgba(30,20,5,.3)'; c.beginPath(); c.arc(p.x + U * 0.012, p.y + U * 0.018, p.r, 0, TAU); c.fill();
      c.fillStyle = '#8a5a2b'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,230,190,.6)'; c.beginPath(); c.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, TAU); c.fill();
    }

    // koi: steer, then shadows on the floor, then bodies (small ones first)
    fish.forEach(k => swim(k, dt));
    const shapes = fish.map(k => [k, waved(k)]).sort((a, b) => a[0].L - b[0].L);
    // shadows go solid into one layer, then blend once, so overlapping
    // strips and fins don't stack into darker bands
    if (shade.width !== c.canvas.width || shade.height !== c.canvas.height) { shade.width = c.canvas.width; shade.height = c.canvas.height; }
    const sc = shade.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, shade.width, shade.height);
    for (const [k, pts] of shapes) drawKoi(sc, k, pts.map(([x, y]) => [x + U * 0.035, y + U * 0.055]), k.phase, px, true);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.45;
    c.drawImage(shade, 0, 0);
    c.globalAlpha = 1; c.setTransform(px, 0, 0, px, 0, 0);
    for (const [k, pts] of shapes) drawKoi(c, k, pts, k.phase * 0.8, px, false);

    floaters.forEach(f => drawFloat(f, false));
    c.setTransform(px, 0, 0, px, 0, 0);
    rip.render(c.canvas, w, h, t);
  });
  const el = document.createElement('div');
  el.className = 'fx-canvas wallpaper';
  el.append(fx.canvas, rip.canvas);
  return {
    el,
    destroy() {
      fx.destroy(); sound.destroy(); rip.destroy();
      target.removeEventListener('pointerdown', down);
      target.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    },
  };
}
