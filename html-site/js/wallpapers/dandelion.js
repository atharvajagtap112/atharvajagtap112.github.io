// Galaxy S3-style dandelion live wallpaper: a still, glowing seed head on a
// blue sky while loose seeds float past. Touch ripples the screen like water
// and gusts the floating seeds. Canvas 2D from pre-rendered pappus sprites,
// a WebGL ripple pass on top, sounds synthesized with Web Audio.

import { loopCanvas } from '../fx.js';
import { AmbientAudio } from '../audio.js';
import { rippleLayer } from './ripple.js';

const SEEDS = 180;
const TILTS = 7;            // pappus sprites from side-on (0) to face-on (6)
const AIR = 9;              // loose seeds kept floating
const TAU = Math.PI * 2;
const R = Math.random;

/** A pappus: a feathery umbrella of hairs fanning from its apex, seen at
 *  `tilt` (0 = side-on, 1 = face-on). Apex at the sprite centre, axis +x. */
function pappusSprite(len, tilt, px, N = 46, gain = 1) {
  const S = Math.ceil(len * 2.3 * px);
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.translate(S / 2, S / 2);
  c.scale(px, px);
  c.lineCap = 'round';
  const el = tilt * Math.PI / 2, cone = 1.22; // ~70° half-angle: nearly flat
  const ax = [Math.cos(el), 0, Math.sin(el)], u = [0, 1, 0];
  const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  for (let i = 0; i < N; i++) {
    const phi = (i / N) * TAU + R() * 0.12, th = cone + (R() - 0.5) * 0.25, l = len * (0.85 + R() * 0.2);
    const s = Math.sin(th), co = Math.cos(th);
    const d = [0, 1, 2].map(k => ax[k] * co + (u[k] * Math.cos(phi) + v[k] * Math.sin(phi)) * s);
    const tx = d[0] * l, ty = d[1] * l;
    // hairs pointing at the viewer read brighter, like the real thing
    const a = Math.min(0.9, (0.32 + 0.25 * Math.max(0, d[2])) * gain);
    c.strokeStyle = `rgba(240,246,255,${a})`;
    c.lineWidth = 0.55;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(tx, ty); c.stroke();
    // feathery barbs on the outer part of each hair
    const nx = -ty / l, ny = tx / l;
    c.strokeStyle = `rgba(235,242,255,${a * 0.55})`;
    c.lineWidth = 0.4;
    c.beginPath();
    for (let j = 0; j < 6; j++) {
      const f = 0.35 + j * 0.11, bx = tx * f, by = ty * f, b = len * 0.11 * (1 - f * 0.5);
      c.moveTo(bx, by); c.lineTo(bx + (tx / l) * b * 0.8 + nx * b * 0.55, by + (ty / l) * b * 0.8 + ny * b * 0.55);
      c.moveTo(bx, by); c.lineTo(bx + (tx / l) * b * 0.8 - nx * b * 0.55, by + (ty / l) * b * 0.8 - ny * b * 0.55);
    }
    c.stroke();
  }
  // soft bright core where the hairs meet
  const g = c.createRadialGradient(0, 0, 0, 0, 0, len * 0.18);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, len * 0.18, 0, TAU); c.fill();
  return { cv, S: S / px };
}

/** Breathy puff + airy wind bed, gated by the site's sound toggle. */
function makeSound() {
  let bed = null, noise = null, lastPuff = 0;
  const ctx = () => AmbientAudio.enabled && AmbientAudio.ctx;
  const buffer = c => {
    if (noise) return noise;
    const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let p = 0;
    for (let i = 0; i < n; i++) { p = p * 0.6 + (R() * 2 - 1) * 0.4; d[i] = p; } // pinkish
    return (noise = b);
  };
  return {
    puff(strength) {
      const c = ctx(); if (!c) return;
      const now = c.currentTime;
      if (now - lastPuff < 0.12) return;
      lastPuff = now;
      const src = c.createBufferSource(); src.buffer = buffer(c);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.6;
      f.frequency.setValueAtTime(1800, now); f.frequency.exponentialRampToValueAtTime(450, now + 0.4);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18 * strength + 0.04, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(now, R() * 1.5, 0.5);
    },
    /** Called every frame once the wallpaper has been touched. */
    tick(wind) {
      const c = ctx();
      if (!c) { if (bed) bed.g.gain.setTargetAtTime(0, bed.c.currentTime, 0.3); return; }
      if (!bed) {
        const src = c.createBufferSource(); src.buffer = buffer(c); src.loop = true;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 0.4;
        const g = c.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(c.destination); src.start();
        bed = { c, src, f, g };
      }
      bed.g.gain.setTargetAtTime(document.hidden ? 0 : 0.03 + wind * 0.03, c.currentTime, 0.5);
      bed.f.frequency.setTargetAtTime(500 + wind * 400, c.currentTime, 0.5);
    },
    destroy() {
      if (!bed) return;
      const { c, src, g } = bed;
      g.gain.setTargetAtTime(0, c.currentTime, 0.1);
      setTimeout(() => { try { src.stop(); g.disconnect(); } catch {} }, 400);
      bed = null;
    },
  };
}

/** Mounts the wallpaper; `target` receives pointer input (taps on `.app-tile`
 *  are ignored). Returns { el, destroy }. */
export function dandelion(target) {
  const seeds = [];
  // Fibonacci sphere, jittered, so seeds cover the head evenly.
  for (let i = 0; i < SEEDS; i++) {
    const z = 1 - (2 * (i + 0.5)) / SEEDS, r = Math.sqrt(1 - z * z), a = i * 2.39996 + R() * 0.3;
    seeds.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z, len: 0.93 + R() * 0.1, v: (R() * 3) | 0 });
  }
  seeds.sort((a, b) => a.z - b.z); // back to front
  const free = [];            // loose seeds floating past
  const sound = makeSound();
  const rip = rippleLayer();
  let W = 0, H = 0, HR = 0, CX = 0, CY = 0, sprites = null, fans = null, bg = null, t = 0, last = 0, touched = false;
  let ptr = null, lastRip = null;

  /** One loose seed. `s` = depth scale: small ones are far away, dimmer, slower. */
  const spawn = (x, y, s = 0.3 + R() * 0.55) => free.push({
    x, y, s, vx: 0, vy: 0, ang: -Math.PI / 2 + 0.15 + (R() - 0.5) * 0.3,
    spin: R() * TAU, spinV: 0.6 + R() * 1.2, flut: R() * TAU, tilt: R() * 0.3, v: (R() * 3) | 0,
  });
  // new seeds drift in from the left edge or rise from below
  const respawn = () => R() < 0.7
    ? spawn(-HR * 0.3, H * (0.05 + R() * 0.55))
    : spawn(W * (0.35 + R() * 0.5), H + HR * 0.2);

  const layout = (w, h) => {
    W = w; H = h;
    HR = Math.min(w * 0.49, h * 0.31);
    CX = w * 0.28; CY = h * 0.637;
    const px = Math.min(devicePixelRatio || 1, 2);
    sprites = Array.from({ length: TILTS }, (_, i) => [0, 1, 2].map(() => pappusSprite(HR * 0.3, i / (TILTS - 1), px)));
    // loose seeds: dense bright half-dome tufts, a few view angles to turn through
    fans = [0.1, 0.22, 0.34].map(tl => [0, 1, 2].map(() => pappusSprite(HR * 0.3, tl, px, 120, 1.5)));
    bg = document.createElement('canvas');
    bg.width = w * px; bg.height = h * px;
    const c = bg.getContext('2d');
    c.scale(px, px);
    // sampled from the original: flat slate blue, brightening to near white
    const g = c.createLinearGradient(0, 0, 0, h);
    [[0, '#476392'], [0.2, '#45608d'], [0.42, '#4c6794'], [0.56, '#607da7'], [0.7, '#87a5cb'],
      [0.8, '#a7c2e0'], [0.9, '#c9d9f2'], [1, '#e6eefc']].forEach(([o, col]) => g.addColorStop(o, col));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const hz = c.createRadialGradient(w * 0.85, h * 1.02, 0, w * 0.85, h * 1.02, h * 0.35);
    hz.addColorStop(0, 'rgba(255,255,255,.3)'); hz.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hz; c.fillRect(0, 0, w, h);
    if (!free.length) {
      // the original's composition top-right, plus a few more scattered about
      [[0.94, 0.07, 0.5], [0.89, 0.17, 0.85], [0.71, 0.3, 0.62], [0.83, 0.45, 0.3]]
        .forEach(([x, y, s]) => spawn(w * x, h * y, s));
      while (free.length < AIR) spawn(w * (0.45 + R() * 0.55), h * (0.05 + R() * 0.5));
    }
  };

  const wind = () => 0.5 + 0.3 * Math.sin(t * 0.21) + 0.2 * Math.sin(t * 0.53 + 1.3);

  /** Gusts the floating seeds near (x, y) away from the finger. */
  const blow = (x, y, pvx = 0, pvy = 0) => {
    const far = HR * 0.55;
    let n = 0;
    for (const f of free) {
      const st = HR * 0.9 * f.s;
      const cx = f.x - Math.cos(f.ang) * st * 0.4, cy = f.y - Math.sin(f.ang) * st * 0.4; // mid-seed
      const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy);
      if (d > far) continue;
      const k = 1 - d / far, dl = d || 1, sp = 170 * k;
      f.vx += (dx / dl) * sp + pvx * 0.3 * k; f.vy += (dy / dl) * sp + pvy * 0.3 * k;
      const v = Math.hypot(f.vx, f.vy), cap = 420; // drags fire many moves: don't let them stack up
      if (v > cap) { f.vx *= cap / v; f.vy *= cap / v; }
      f.spinV = Math.min(10, f.spinV + 4 * k);
      n++;
    }
    if (n) sound.puff(Math.min(1, n / 4));
  };

  const local = e => {
    const r = fx.canvas.getBoundingClientRect(), k = fx.canvas.offsetWidth / r.width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  };
  const down = e => {
    if (e.target.closest('.app-tile')) return;
    touched = true;
    const [x, y] = local(e);
    ptr = { x, y, vx: 0, vy: 0, t: performance.now() };
    rip.add(x, y, t); lastRip = [x, y];
    blow(x, y);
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

  const fx = loopCanvas((c, w, h, time) => {
    if (w !== W || h !== H) layout(w, h);
    const dt = Math.max(0, Math.min(1 / 20, time - last || 0)); // clamp after a hidden tab
    last = time; t += dt;
    const px = c.getTransform().a;
    const reset = () => c.setTransform(px, 0, 0, px, 0, 0);
    c.drawImage(bg, 0, 0, w, h);
    const wd = wind();
    if (touched) sound.tick(wd);

    // the whole flower sways from the ground with the wind
    const sway = (wd - 0.5) * 0.05 + Math.sin(t * 0.9) * 0.012 + Math.sin(t * 2.3) * 0.004;
    c.translate(CX, h); c.rotate(sway); c.translate(0, -(h - CY));
    // stem: straight down, a grey-green lit left edge and a near-black body
    const sw = HR * 0.11;
    const sg = c.createLinearGradient(-sw / 2, 0, sw / 2, 0);
    sg.addColorStop(0, '#7d9585'); sg.addColorStop(0.28, '#5d7466'); sg.addColorStop(0.42, '#1f2c38');
    sg.addColorStop(0.6, '#06080c'); sg.addColorStop(1, '#030405');
    c.fillStyle = sg; c.fillRect(-sw / 2, 0, sw, h - CY + HR);

    // head: halo, back seeds, dark bed, front seeds
    const halo = c.createRadialGradient(0, 0, HR * 0.4, 0, 0, HR * 1.2);
    halo.addColorStop(0, 'rgba(225,236,255,.22)'); halo.addColorStop(0.75, 'rgba(210,225,250,.1)'); halo.addColorStop(1, 'rgba(210,225,250,0)');
    c.fillStyle = halo; c.beginPath(); c.arc(0, 0, HR * 1.2, 0, TAU); c.fill();
    const base = c.getTransform(), bed = HR * 0.25;
    let bedDrawn = false;
    for (const s of seeds) {
      if (!bedDrawn && s.z >= 0) {
        bedDrawn = true;
        const bg2 = c.createRadialGradient(-bed * 0.2, -bed * 0.2, 0, 0, 0, bed);
        bg2.addColorStop(0, '#121a28'); bg2.addColorStop(0.85, '#05080f'); bg2.addColorStop(1, 'rgba(7,11,20,0)');
        c.fillStyle = bg2; c.beginPath(); c.arc(0, 0, bed, 0, TAU); c.fill();
      }
      const proj = Math.hypot(s.x, s.y), ang = Math.atan2(s.y, s.x);
      const reach = HR * s.len * 0.76 * proj, back = s.z < 0;
      // long dark achene + beak, then a short pale tip into the tuft
      const ca = Math.cos(ang), sa = Math.sin(ang), r0 = bed * 0.5 * proj;
      c.globalAlpha = back ? 0.45 : 1;
      c.strokeStyle = 'rgba(8,12,22,.88)'; c.lineWidth = back ? 1.2 : 2.1;
      c.beginPath(); c.moveTo(ca * r0, sa * r0); c.lineTo(ca * reach * 0.45, sa * reach * 0.45); c.stroke();
      c.lineWidth = back ? 0.7 : 1;
      c.beginPath(); c.moveTo(ca * reach * 0.45, sa * reach * 0.45); c.lineTo(ca * reach * 0.88, sa * reach * 0.88); c.stroke();
      c.strokeStyle = 'rgba(225,235,250,.5)'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(ca * reach * 0.88, sa * reach * 0.88); c.lineTo(ca * reach, sa * reach); c.stroke();
      const sp = sprites[Math.round(Math.abs(s.z) * (TILTS - 1))][s.v];
      c.translate(ca * reach, sa * reach); c.rotate(ang + Math.sin(t * 2.6 + s.x * 9 + s.y * 5) * 0.05 * (0.4 + wd));   // tufts flutter in the wind
      c.globalAlpha = back ? 0.55 : s.z > 0.6 ? 0.32 : 1; // face-on tufts stay see-through over the dark core
      c.drawImage(sp.cv, -sp.S / 2, -sp.S / 2, sp.S, sp.S);
      c.setTransform(base);
    }
    c.globalAlpha = 1;
    reset();

    // loose seeds: float on a gentle breeze (near ones faster), bob, rock and
    // turn; a gust kicks them, then drag eases them back to the breeze
    free.sort((a, b) => a.s - b.s); // far first
    for (let i = free.length - 1; i >= 0; i--) {
      const f = free[i], st = HR * 0.9 * f.s;
      const eddy = 14 * (0.5 + f.s);                            // swirls in the air: paths loop, lift and sink
      const wx = (10 + wd * 22) * (0.5 + f.s) + Math.sin(t * 0.7 + f.flut) * 5 + Math.sin(f.y * 0.011 + t * 0.45 + f.flut) * eddy;
      const wy = -7 * (0.5 + f.s) + Math.sin(t * 1.1 + f.flut) * 6 + Math.cos(f.x * 0.009 - t * 0.35 + f.flut) * eddy;
      f.s = Math.min(0.95, Math.max(0.25, f.s + Math.sin(t * 0.25 + f.flut * 2) * 0.012 * dt));   // drifting nearer, further
      f.vx += (wx - f.vx) * 0.9 * dt; f.vy += (wy - f.vy) * 0.9 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.spin += f.spinV * dt; f.spinV += (0.9 - f.spinV) * 0.5 * dt;
      // hang pappus-up, leaning with the wind, rocking gently
      const goal = -Math.PI / 2 + 0.12 + Math.min(0.5, f.vx * 0.004) + Math.sin(t * 1.4 + f.flut) * 0.1;
      let da = goal - f.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      f.ang += da * Math.min(1, dt * 1.6);
      f.tilt = Math.abs(Math.sin(f.spin)) * 0.4;
      if (f.x - st > W + 20 || f.y + st < -20 || f.y - st > H + HR || f.x + st < -HR) { free.splice(i, 1); continue; }
      const ca = Math.cos(f.ang), sa = Math.sin(f.ang), ox = f.x - ca * st, oy = f.y - sa * st;
      c.globalAlpha = 0.55 + 0.45 * f.s;
      c.lineCap = 'round';
      c.strokeStyle = '#7a6a3e'; c.lineWidth = 2.4 * f.s + 0.6; // seed body
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + ca * st * 0.14, oy + sa * st * 0.14); c.stroke();
      c.strokeStyle = 'rgba(20,26,40,.8)'; c.lineWidth = 0.6 + 0.6 * f.s; // beak
      c.beginPath(); c.moveTo(ox + ca * st * 0.14, oy + sa * st * 0.14); c.lineTo(f.x, f.y); c.stroke();
      const sp = fans[Math.min(2, Math.round(f.tilt * 5))][f.v], S = sp.S * f.s * 1.15;
      c.translate(f.x, f.y); c.rotate(f.ang);
      c.drawImage(sp.cv, -S / 2, -S / 2, S, S);
      reset();
    }
    c.globalAlpha = 1;
    while (free.length < AIR) respawn();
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
