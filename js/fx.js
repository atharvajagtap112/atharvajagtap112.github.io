// Reusable animated bits: ASCII glitch ripple text, the cosmic background,
// the About screen's ripple field, and a small Rive wrapper.

const ASCII = '.,·-─~+:;=*π""┐┌┘┴┬╗╔╝╚╬╠╣╩╦║░▒▓█▄▀▌▐■!?&#$@0123456789*';

/**
 * Text that ripples into ASCII noise from wherever it is pointed at or
 * tapped (port of VengeanceUI's ascii-glitch-ripple). The box is locked to
 * the real text's size so layout never moves while it scrambles.
 */
export function asciiRipple(text, { duration = 1000, spread = 1, onTap, onHover } = {}) {
  const outer = document.createElement('span');
  outer.className = 'ascii';
  const inner = document.createElement('span');
  inner.textContent = text;
  outer.appendChild(inner);
  const waves = [];
  let lastPos = -1, raf = 0, w = 0;
  const lock = () => {
    if (w || !outer.isConnected) return;
    const r = inner.getBoundingClientRect();
    // Measure in layout px, not the scaled device px.
    w = inner.offsetWidth;
    if (!w) return;
    outer.style.width = `${w}px`;
    outer.style.height = `${inner.offsetHeight}px`;
    void r;
  };
  const scramble = now => {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === ' ') { out += ' '; continue; }
      let anim = false, res = ch;
      for (const wv of waves) {
        const age = now - wv.start;
        const prog = Math.min(age / duration, 1);
        const dist = Math.abs(i - wv.pos);
        const maxDist = Math.max(wv.pos, text.length - wv.pos - 1);
        const rad = (prog * (maxDist + 5)) / spread;
        if (dist <= rad) {
          anim = true;
          const intens = Math.max(0, rad - dist);
          if (intens > 0 && intens <= 3) res = ASCII[(dist * 3 + Math.floor(age / 40)) % ASCII.length];
        }
      }
      out += anim ? res : ch;
    }
    return out;
  };
  const tick = () => {
    const now = performance.now();
    for (let i = waves.length - 1; i >= 0; i--) if (now - waves[i].start >= duration) waves.splice(i, 1);
    if (!waves.length) { inner.textContent = text; raf = 0; return; }
    inner.textContent = scramble(now);
    raf = requestAnimationFrame(tick);
  };
  const spawn = (e, force) => {
    lock();
    const r = outer.getBoundingClientRect();
    if (!r.width) return;
    const pos = Math.max(0, Math.min(text.length - 1, Math.round(((e.clientX - r.left) / r.width) * text.length)));
    if (!force && pos === lastPos) return;
    lastPos = pos;
    if (waves.length >= 12) waves.shift();
    waves.push({ pos, start: performance.now() });
    if (!raf) raf = requestAnimationFrame(tick);
  };
  outer.addEventListener('pointerenter', e => { onHover && onHover(true); if (e.pointerType === 'mouse') spawn(e, true); });
  outer.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') spawn(e, false); });
  outer.addEventListener('pointerleave', () => { onHover && onHover(false); lastPos = -1; });
  outer.addEventListener('pointerdown', e => spawn(e, true));
  if (onTap) outer.addEventListener('click', e => { e.stopPropagation(); onTap(); });
  requestAnimationFrame(lock);
  return outer;
}

/** A canvas that fills its parent and redraws on rAF until destroyed. */
export function loopCanvas(draw, { fps = 60 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  const ctx = canvas.getContext('2d');
  let raf = 0, alive = true, last = 0;
  const start = performance.now();
  const frame = now => {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / fps - 2) return;
    last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h, (now - start) / 1000);
  };
  raf = requestAnimationFrame(frame);
  return { canvas, destroy() { alive = false; cancelAnimationFrame(raf); } };
}

/** Purple space backdrop with shimmering particles and orbiting stars. */
export function cosmicBackground() {
  const R = Math.random;
  const particles = Array.from({ length: 30 }, () => ({
    x: R(), y: 0.7 + R() * 0.3, brightness: R() * 0.7 + 0.3, angle: R() * Math.PI * 2,
    phase: R() * Math.PI * 2, size: R() * 2 + 0.5,
  }));
  const stars = [0, 1, 2].map(i => ({ path: i, dur: 3 + Math.floor(R() * 4), brightness: 0.3 + R() * 0.7 }));
  const wrap = document.createElement('div');
  wrap.className = 'cosmic';
  const fx = loopCanvas((c, w, h, t) => {
    // particles, 10s loop
    const a = (t % 10) / 10;
    for (const p of particles) {
      const ang = p.angle + a * Math.PI * 2 + p.phase;
      const sh = (Math.cos(ang) + 1) / 2;
      const x = (p.x + Math.cos(ang) * 2 / w) * w, y = (p.y + Math.sin(ang) * 2 / h) * h;
      const b = p.brightness * (0.3 + sh * 0.7);
      c.save();
      c.filter = `blur(${(p.size * (0.5 + sh)) / 2}px)`;
      c.fillStyle = `rgba(255,255,255,${b * 0.6})`;
      c.beginPath(); c.arc(x, y, p.size * (1 + sh * 0.5), 0, Math.PI * 2); c.fill();
      c.restore();
      if (sh > 0.7) {
        c.fillStyle = `rgba(255,255,255,${sh * 0.9})`;
        c.beginPath(); c.arc(x, y, p.size * 0.3, 0, Math.PI * 2); c.fill();
      }
    }
    // orbital arcs
    const cx = w / 2, cy = h * 1.05;
    c.lineWidth = 0.5;
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = `rgba(225,190,231,${Math.max(0, 0.15 - i * 0.02)})`;
      c.beginPath(); c.arc(cx, cy, w * (0.3 + i * i * 0.08), Math.PI, Math.PI * 2); c.stroke();
    }
    // stars with trails
    for (const s of stars) {
      const anim = (t % s.dur) / s.dur;
      const rad = w * (0.3 + s.path * s.path * 0.08);
      const ang = Math.PI + Math.PI * anim;
      c.fillStyle = `rgba(255,255,255,${s.brightness})`;
      c.beginPath(); c.arc(cx + rad * Math.cos(ang), cy + rad * Math.sin(ang), 1.5, 0, Math.PI * 2); c.fill();
      for (let i = 1; i <= 5; i++) {
        const ta = ang - i * 0.1;
        c.fillStyle = `rgba(255,255,255,${Math.max(0, s.brightness * (1 - i * 0.2))})`;
        c.beginPath(); c.arc(cx + rad * Math.cos(ta), cy + rad * Math.sin(ta), Math.max(0, 1 - i * 0.15), 0, Math.PI * 2); c.fill();
      }
    }
  }, { fps: 30 });
  wrap.appendChild(fx.canvas);
  return { el: wrap, destroy: fx.destroy };
}

// ------------------------------------------------------------------ Rive
let riveReady = null;
function whenRive() {
  if (!riveReady) {
    riveReady = new Promise(res => {
      const check = () => {
        if (window.rive) {
          window.rive.RuntimeLoader.setWasmUrl('vendor/rive.wasm');
          res(window.rive);
        } else setTimeout(check, 50);
      };
      check();
    });
  }
  return riveReady;
}

/** Mounts a .riv file in a canvas; returns { canvas, destroy, ready }. */
export function riveCanvas(src, { stateMachines, onLoad, className = '' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = `rive ${className}`;
  let r = null, dead = false;
  const ready = whenRive().then(rive => {
    if (dead) return null;
    return new Promise(res => {
      r = new rive.Rive({
        src, canvas, autoplay: true, stateMachines,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: () => {
          if (dead) return;
          fit();
          onLoad && onLoad(r);
          res(r);
        },
        onLoadError: () => res(null),
      });
    });
  });
  // The canvas lives inside scaled / tilted / zooming-in parents, so the
  // on-screen rect is a bad guide (sampled mid-animation it is tiny, which
  // made the books and Dash blurry). Use layout size x DPR x 2 for headroom.
  const fit = () => {
    if (!r) return;
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    if (!w || !h) return;
    const q = Math.min(4, (window.devicePixelRatio || 1) * 2);
    const W = Math.round(w * q), H = Math.round(h * q);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
      r.resizeToCanvas();
    }
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  return {
    canvas, ready,
    destroy() { dead = true; ro.disconnect(); if (r) r.cleanup(); },
  };
}
