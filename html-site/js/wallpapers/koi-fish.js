// Koi for the pond wallpaper. Each fish's body is painted once, straight, into
// a texture (patches, scale net, shading, eyes); every frame that texture is
// cut into strips and laid along the fish's bending spine, so the detail
// flexes with the swim. Fins and tail are drawn live so they can flap.

const TAU = Math.PI * 2;
const R = Math.random;
export const SEGS = 16;   // spine segments the body texture is cut into

// top-view half-width along the body (u: 0 nose -> 1 tail root)
const PROFILE = [[0, 0], [0.025, 0.42], [0.07, 0.66], [0.16, 0.88], [0.3, 1], [0.45, 0.95], [0.6, 0.78], [0.75, 0.52], [0.88, 0.31], [1, 0.18]];
export function halfWidth(u) {
  u = Math.max(0, Math.min(1, u));
  for (let i = 1; i < PROFILE.length; i++) {
    const [u1, k1] = PROFILE[i];
    if (u <= u1) {
      const [u0, k0] = PROFILE[i - 1], f = (u - u0) / (u1 - u0), s = f * f * (3 - 2 * f);
      return k0 + (k1 - k0) * s;
    }
  }
  return PROFILE.at(-1)[1];
}

/** Varieties, from the reference photos. Patches: [u, v (-1..1 across), size, colour]. */
export const VARIETIES = [
  { name: 'kohaku', base: '#f5f1ea', fin: [255, 255, 255], patches: [
    [0.1, 0, 0.6, 'red'], [0.33, 0.15, 0.8, 'red'], [0.56, -0.25, 0.62, 'red'], [0.78, 0.2, 0.42, 'red']] },
  { name: 'sanke', base: '#f4f0e8', fin: [255, 255, 255], patches: [
    [0.12, 0.05, 0.55, 'red'], [0.34, -0.15, 0.75, 'red'], [0.57, 0.25, 0.6, 'red'], [0.78, -0.1, 0.4, 'red'],
    [0.27, 0.4, 0.32, 'black'], [0.36, 0.05, 0.25, 'black'], [0.48, -0.45, 0.3, 'black'], [0.6, 0.15, 0.22, 'black'], [0.77, 0.35, 0.25, 'black'], [0.86, -0.2, 0.2, 'black']] },
  { name: 'ogon', base: '#efa21f', metallic: true, fin: [255, 196, 96], patches: [
    [0.1, 0, 0.8, 'gold'], [0.4, 0, 0.9, 'gold'], [0.7, 0, 0.6, 'gold']] },
  { name: 'utsuri', base: '#f3f1ec', fin: [255, 255, 255], patches: [
    [0.06, 0.35, 0.45, 'black'], [0.2, -0.3, 0.75, 'black'], [0.38, 0.35, 0.8, 'black'], [0.52, -0.2, 0.65, 'black'], [0.7, 0.3, 0.55, 'black'], [0.86, -0.15, 0.4, 'black']] },
  { name: 'asagi', base: '#3f73c4', net: true, fin: [235, 245, 255], patches: [
    [0.06, 0, 0.75, 'pale'], [0.3, 0.95, 0.5, 'orange'], [0.3, -0.95, 0.5, 'orange'], [0.55, 0.95, 0.4, 'orange'], [0.55, -0.95, 0.4, 'orange']] },
  { name: 'tancho', base: '#f6f3ee', fin: [255, 255, 255], patches: [[0.075, 0, 0.62, 'tancho']] },
];
const PATCH = {
  red: ['#f0451f', '#d8261a'], black: ['#2a2a2a', '#0d0d0d'], gold: ['#ffd36a', '#f2b23a'],
  pale: ['#e6f0ff', '#bcd2f2'], orange: ['#f0703a', '#d9471f'], tancho: ['#ff3a24', '#d81e14'],
};

/** Wobbly closed blob (irregular patch edge). */
function blob(c, x, y, rx, ry, seed) {
  c.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU, k = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 1.7) + 0.05 * Math.sin(a * 9 + seed * 3);
    const X = x + Math.cos(a) * rx * k, Y = y + Math.sin(a) * ry * k;
    i ? c.lineTo(X, Y) : c.moveTo(X, Y);
  }
  c.closePath();
}

function outline(c, Lb, HW, cy) {
  c.beginPath();
  for (let i = 0; i <= 48; i++) { const u = i / 48; c.lineTo(u * Lb, cy - halfWidth(u) * HW); }
  for (let i = 48; i >= 0; i--) { const u = i / 48; c.lineTo(u * Lb, cy + halfWidth(u) * HW); }
  c.closePath();
}

/** Paints one fish, straight (nose at x=0), and its blurred shadow. */
export function paintKoi(v, L, px) {
  const Lb = L * 0.76, HW = L * 0.118, Th = HW * 2 + 4, cy = Th / 2;
  const mk = () => { const cv = document.createElement('canvas'); cv.width = Math.ceil((Lb + 2) * px); cv.height = Math.ceil(Th * px); return cv; };
  const tex = mk(), c = tex.getContext('2d');
  c.scale(px, px);
  c.save(); outline(c, Lb, HW, cy); c.clip();

  // base colour, a touch translucent/pink at the head like real koi
  c.fillStyle = v.base; c.fillRect(0, 0, Lb, Th);
  const head = c.createLinearGradient(0, 0, Lb * 0.2, 0);
  head.addColorStop(0, 'rgba(255,214,200,.45)'); head.addColorStop(1, 'rgba(255,214,200,0)');
  c.fillStyle = head; c.fillRect(0, 0, Lb * 0.2, Th);

  // patches: soft-edged irregular blobs, each with its own light-to-deep gradient
  c.filter = `blur(${Math.max(0.6, L * 0.006)}px)`;
  for (const [u, vv, size, kind] of v.patches) {
    const x = u * Lb, hw = halfWidth(u) * HW, y = cy + vv * hw * 0.8;
    const rx = size * HW * (kind === 'tancho' ? 0.62 : 1.05), ry = size * HW * (kind === 'tancho' ? 0.62 : 0.78);
    const [c0, c1] = PATCH[kind];
    const g = c.createRadialGradient(x - rx * 0.2, y - ry * 0.3, 0, x, y, Math.max(rx, ry) * 1.2);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    c.fillStyle = g;
    if (kind === 'tancho') { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); } else blob(c, x, y, rx, ry, R() * 9);
    c.fill();
  }
  c.filter = 'none';

  // scale net: rows of small arcs convex toward the tail
  const s = L * 0.034;
  const net = (stroke, dx, lw) => {
    c.strokeStyle = stroke; c.lineWidth = lw; c.beginPath();
    for (let x = Lb * 0.18, row = 0; x < Lb * 0.97; x += s * 0.8, row++) {
      const hw = halfWidth(x / Lb) * HW;
      for (let y = cy - hw + (row % 2) * s * 0.45; y < cy + hw; y += s * 0.9) {
        c.moveTo(x + dx + Math.cos(-1.35) * s * 0.62, y + Math.sin(-1.35) * s * 0.62);
        c.arc(x + dx, y, s * 0.62, -1.35, 1.35);
      }
    }
    c.stroke();
  };
  if (v.net) { net('rgba(255,255,255,.55)', 0, 0.9); net('rgba(10,30,80,.35)', -0.6, 0.6); }
  else { net('rgba(90,50,40,.14)', 0, 0.6); net('rgba(255,255,255,.22)', 0.6, 0.5); }

  // round body shading: darker flanks, bright ridge along the back
  const sh = c.createLinearGradient(0, cy - HW, 0, cy + HW);
  sh.addColorStop(0, 'rgba(40,30,30,.32)'); sh.addColorStop(0.28, 'rgba(40,30,30,0)');
  sh.addColorStop(0.72, 'rgba(40,30,30,0)'); sh.addColorStop(1, 'rgba(40,30,30,.32)');
  c.fillStyle = sh; c.fillRect(0, 0, Lb, Th);
  c.filter = `blur(${L * 0.012}px)`;
  c.fillStyle = v.metallic ? 'rgba(255,250,215,.55)' : 'rgba(255,255,255,.42)';
  c.beginPath(); c.ellipse(Lb * 0.42, cy - HW * 0.12, Lb * 0.36, HW * 0.18, 0, 0, TAU); c.fill();
  c.filter = 'none';
  if (v.metallic) { // metallic koi: a broad sheen across the shoulders
    const m = c.createLinearGradient(0, 0, Lb, 0);
    m.addColorStop(0.1, 'rgba(255,240,180,0)'); m.addColorStop(0.3, 'rgba(255,240,180,.35)'); m.addColorStop(0.55, 'rgba(255,240,180,0)');
    c.fillStyle = m; c.fillRect(0, 0, Lb, Th);
  }
  // dorsal fin ridge (seen edge-on from above)
  c.strokeStyle = 'rgba(60,40,40,.28)'; c.lineWidth = L * 0.008;
  c.beginPath(); c.moveTo(Lb * 0.3, cy); c.quadraticCurveTo(Lb * 0.48, cy + HW * 0.03, Lb * 0.66, cy); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = L * 0.004;
  c.beginPath(); c.moveTo(Lb * 0.3, cy - L * 0.006); c.lineTo(Lb * 0.66, cy - L * 0.006); c.stroke();
  // gill plates
  c.strokeStyle = 'rgba(90,60,50,.25)'; c.lineWidth = 0.8;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(Lb * 0.16, cy + sd * HW * 0.85); c.quadraticCurveTo(Lb * 0.2, cy + sd * HW * 0.35, Lb * 0.15, cy + sd * HW * 0.12); c.stroke(); }
  c.restore();

  // eyes, bulging a little past the head outline
  for (const sd of [-1, 1]) {
    const ex = Lb * 0.08, ey = cy + sd * halfWidth(0.08) * HW * 0.7, er = L * 0.011;
    c.fillStyle = 'rgba(200,170,140,.75)'; c.beginPath(); c.arc(ex, ey, er * 1.35, 0, TAU); c.fill();
    c.fillStyle = '#151515'; c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ex - er * 0.3, ey - er * 0.35, er * 0.35, 0, TAU); c.fill();
  }
  // nostrils + thin bright rim around the body
  c.fillStyle = 'rgba(80,50,40,.35)';
  for (const sd of [-1, 1]) { c.beginPath(); c.arc(Lb * 0.03, cy + sd * HW * 0.18, L * 0.005, 0, TAU); c.fill(); }
  outline(c, Lb, HW, cy); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.7; c.stroke();

  const shadow = mk(), d = shadow.getContext('2d');
  d.scale(px, px);
  d.filter = `blur(${L * 0.018}px)`;
  d.fillStyle = 'rgba(25,18,8,1)'; outline(d, Lb, HW * 0.95, cy); d.fill();
  return { tex, shadow, Lb, HW, Th };
}

/** A translucent fin with rays. Local coords: base at 0,0, pointing +x. */
function fin(c, len, wid, col, alpha, tail, shadow) {
  c.beginPath();
  if (tail) { // forked, flowing tail
    c.moveTo(0, -wid * 0.18);
    c.bezierCurveTo(len * 0.35, -wid * 0.35, len * 0.75, -wid * 0.95, len, -wid);
    c.quadraticCurveTo(len * 0.72, -wid * 0.35, len * 0.62, 0);
    c.quadraticCurveTo(len * 0.72, wid * 0.35, len, wid);
    c.bezierCurveTo(len * 0.75, wid * 0.95, len * 0.35, wid * 0.35, 0, wid * 0.18);
  } else { // rounded paddle
    c.moveTo(0, -wid * 0.2);
    c.bezierCurveTo(len * 0.4, -wid * 0.75, len * 1.05, -wid * 0.7, len, 0);
    c.bezierCurveTo(len * 1.05, wid * 0.7, len * 0.4, wid * 0.75, 0, wid * 0.2);
  }
  c.closePath();
  if (shadow) { c.fillStyle = 'rgb(25,18,8)'; c.fill(); return; } // opacity applied when the layer is blended
  const g = c.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(1, `rgba(${col},${alpha * 0.4})`);
  c.fillStyle = g; c.fill();
  c.strokeStyle = `rgba(${col},${alpha * 0.8})`; c.lineWidth = 0.7; c.stroke();
  c.strokeStyle = 'rgba(120,110,100,.22)'; c.lineWidth = 0.5; c.beginPath(); // rays
  const n = tail ? 11 : 7;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) * 2 - 1;
    c.moveTo(0, f * wid * 0.15);
    c.quadraticCurveTo(len * 0.5, f * wid * 0.45, len * (tail ? 0.92 - Math.abs(f) * 0.0 : 0.95 - f * f * 0.25), f * wid * (tail ? 0.95 : 0.6));
  }
  c.stroke();
}

/** Draws one fish (fins, then the bent body). `pts`: SEGS+1 spine points,
 *  nose first, already wave-displaced. `flap`: fin phase. */
export function drawKoi(c, k, pts, flap, px, shadowPass) {
  const { L, look } = k, seg = look.Lb / SEGS;
  const at = u => { // point + backward direction on the spine at u
    const f = u * SEGS, i = Math.min(SEGS - 1, Math.floor(f)), t = f - i;
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [a[0] + dx * t, a[1] + dy * t, dx / l, dy / l];
  };
  const strips = img => {
    for (let i = 0; i < SEGS; i++) {
      const a = pts[i], b = pts[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.setTransform(px, 0, 0, px, a[0] * px, a[1] * px); c.rotate(ang);
      // overlap neighbours a little so bends never open a seam
      c.drawImage(img, i * seg * px, 0, (seg * 1.25 + 0.5) * px, look.Th * px, -0.3, -look.Th / 2, seg * 1.25 + 0.5, look.Th);
    }
  };
  const col = k.v.fin.join(',');
  const place = (u, side, ang, len, wid, alpha, tail) => {
    const [x, y, bx, by] = at(u), hw = halfWidth(u) * look.HW;
    const nx = -by * side, ny = bx * side; // outward normal on this side
    c.setTransform(px, 0, 0, px, (x + nx * hw * 0.8) * px, (y + ny * hw * 0.8) * px);
    c.rotate(Math.atan2(by, bx) + side * ang); // swing out from the back axis toward this side
    fin(c, len, wid, col, alpha, tail, shadowPass);
  };
  // pectoral and pelvic fins under the body, flapping in turn
  for (const side of [-1, 1]) {
    const f = Math.sin(flap + (side > 0 ? 0 : Math.PI)) * 0.22;
    place(0.19, side, 1.05 + f, L * 0.2, L * 0.13, 0.62, false);
    place(0.55, side, 0.75 + f * 0.6, L * 0.1, L * 0.065, 0.5, false);
  }
  // tail: from the tail root, swishing with the body
  {
    const [x, y, bx, by] = at(1);
    c.setTransform(px, 0, 0, px, x * px, y * px);
    c.rotate(Math.atan2(by, bx) + Math.sin(flap * 0.5 - 1.2) * 0.25);
    c.scale(1, 0.85 + 0.15 * Math.sin(flap * 0.7));
    fin(c, L * 0.27, L * 0.15, col, 0.72, true, shadowPass);
  }
  strips(shadowPass ? look.shadow : look.tex);
  c.setTransform(px, 0, 0, px, 0, 0);
}
