// The virtual phone: device frame, boot -> lock -> home, app screens.

import { APPS, ACHIEVEMENTS, JAVA_PROJECTS } from './data.js';
import { icon } from './icons.js';
import { esc, openLink, paletteCss } from './util.js';
import { renderApp, prewarmJourney } from './apps.js';
import { dandelion } from './wallpapers/dandelion.js';
import { koi } from './wallpapers/koi.js';

const WALLPAPERS = { dandelion, koi };

/**
 * Frames are the device_frame painters (Devices.android.onePlus8Pro,
 * Devices.ios.iPhone13, Devices.ios.iPad) ported to assets/frames/*.svg.
 * Everything here is in the screen's logical px: frameSize / s, where s is
 * DeviceFrame's FittedBox scale of screenSize into the screenPath bounds.
 * clip = screenPath (evenOdd) in screen coords; the notch / punch hole are
 * holes in it, so the frame's own camera shows through. iPad is a plain rect.
 */
export const DEVICES = {
  android: { kind: 'android', svg: 'oneplus8pro', frameW: 383.375, frameH: 839.195, sx: 11.688, sy: 18.582, sw: 360, sh: 800,
    clip: 'M1.958 15.504C-1.907 22.407 -1.907 31.613 -1.907 50.025L-1.907 749.977C-1.907 768.39 -1.907 777.596 1.958 784.499C4.69 789.376 8.718 793.403 13.596 796.135C20.499 800 29.705 800 48.117 800L311.883 800C330.295 800 339.501 800 346.403 796.135C351.282 793.403 355.31 789.376 358.042 784.499C361.907 777.596 361.907 768.39 361.907 749.977L361.907 50.025C361.907 31.613 361.907 22.407 358.042 15.504C355.31 10.626 351.282 6.598 346.403 3.866C339.501 0 330.295 0 311.883 0L48.117 0C29.705 0 20.499 0 13.596 3.866C8.718 6.598 4.69 10.626 1.958 15.504ZM47.02 21.346C47.02 26.747 42.641 31.126 37.24 31.126C31.839 31.126 27.46 26.747 27.46 21.346C27.46 15.945 31.839 11.566 37.24 11.566C42.641 11.566 47.02 15.945 47.02 21.346Z' },
  iphone: { kind: 'iphone', svg: 'iphone13', frameW: 434.828, frameH: 882.107, sx: 22.414, sy: 19.552, sw: 390, sh: 844,
    clip: 'M0.065 45.186C0.022 46.019 0 46.857 0 47.701L0 796.3C0 822.714 21.419 844.126 47.84 844.126L342.16 844.126C368.581 844.126 390 822.714 390 796.3L390 47.701C390 47.598 390 47.494 389.999 47.391C389.833 21.12 368.478 -0.126 342.16 -0.126L274.823 -0.126C271.24 1.134 268.671 4.549 268.671 8.563C268.671 21.278 258.36 31.585 245.642 31.585L143.362 31.585C130.644 31.585 120.333 21.278 120.333 8.563C120.333 4.549 117.764 1.134 114.18 -0.126L47.84 -0.126C35.919 -0.126 25.016 4.233 16.64 11.443C13.413 14.221 10.561 17.422 8.17 20.96C3.451 27.943 0.529 36.239 0.065 45.186Z' },
  ipad: { kind: 'ipad', svg: 'ipad', frameW: 880.479, frameH: 1267.826, sx: 35.218, sy: 93.208, sw: 810, sh: 1080,
    clip: null },
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const clock = d => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
const EASE_OUT_CUBIC = 'cubic-bezier(0.33, 1, 0.68, 1)';
const EASE_IN_CUBIC = 'cubic-bezier(0.32, 0, 0.67, 0)';
const EASE_APP = 'cubic-bezier(0.2, 0.9, 0.25, 1)';     // quick start, long soft landing

export class PhoneOS {
  constructor(slot, state) {
    this.slot = slot;
    this.state = state;
    this.phase = 'boot';
    this.screen = null;          // null = home, otherwise { name, title, bg }
    this.origin = [50, 50];      // % within the screen, where the last app icon was
    this.cleanup = null;
    this.timers = [];
    this.el = document.createElement('div');
    this.el.className = 'device';
    slot.appendChild(this.el);
    state.on(p => { if ('wallpaper' in p && this.views && !this.screen && this.phase === 'unlocked') this.showView(false); });
  }

  // ------------------------------------------------------------- frame
  setDevice(id) {
    const d = DEVICES[id];
    this.dev = d;
    this.el.className = `dev ${d.kind}`;
    this.el.style.width = `${d.frameW}px`;
    this.el.style.height = `${d.frameH}px`;
    // Frame below, the live screen clipped to device_frame's screenPath on top.
    this.el.innerHTML = `
      <img class="frame" src="assets/frames/${d.svg}.svg" alt="" aria-hidden="true" draggable="false">
      <div class="screen" role="application" aria-label="Atharva's portfolio phone"
           style="left:${d.sx}px;top:${d.sy}px;width:${d.sw}px;height:${d.sh}px;${d.clip ? `clip-path:path(evenodd,'${d.clip}')` : ''}"></div>`;
    this.scr = this.el.querySelector('.screen');
    this.applyTheme();
    this.render(false);
    if (this.k) this.setScale(this.k);
  }

  get tab() { return this.dev.kind === 'ipad'; }

  setScale(k) {
    this.k = k;
    const d = this.dev;
    this.el.style.transform = `scale(${k})`;
    this.slot.style.width = `${d.frameW * k}px`;
    this.slot.style.height = `${d.frameH * k}px`;
  }

  applyTheme() {
    if (!this.scr) return;
    const d = this.dev;
    this.scr.style.background = paletteCss(this.state.palette, d.sw, d.sh);
  }

  // ------------------------------------------------------------- phases
  clearTimers() {
    this.timers.forEach(t => clearInterval(t));
    this.timers = [];
  }

  render(animate = true) {
    this.clearTimers();
    if (this.cleanup) { this.cleanup(); this.cleanup = null; }
    const old = [...this.scr.children];
    let layer;
    if (this.phase === 'boot') layer = this.bootScreen();
    else if (this.phase === 'lock') layer = this.lockScreen();
    else layer = this.osScreen();
    this.scr.appendChild(layer);
    if (!animate) { old.forEach(o => o.remove()); return layer; }
    return { layer, old };
  }

  /** AnimatedSwitcher(500ms): lock slides from/to the top, others fade+scale. */
  switchPhase(phase) {
    const prev = this.phase;
    this.phase = phase;
    const { layer, old } = this.render(true);
    const opts = { duration: 560, fill: 'both', easing: EASE_APP };
    if (phase === 'lock') {
      layer.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], opts);
    } else {
      layer.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], opts);
      if (phase === 'unlocked') layer.querySelectorAll('.app-tile').forEach((t, i) =>
        t.animate([{ opacity: 0, transform: 'translateY(16px) scale(.9)' }, { opacity: 1, transform: 'none' }],
          { duration: 520, delay: 120 + i * 28, easing: EASE_APP, fill: 'backwards' }));
    }
    old.forEach(o => {
      o.style.pointerEvents = 'none';
      const a = prev === 'lock'
        ? o.animate([{ transform: o.style.transform || 'none', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0.6 }], opts)
        : o.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], opts);
      a.onfinish = () => o.remove();
    });
  }

  // ---------------------------------------------------------------- boot
  bootScreen() {
    const el = document.createElement('div');
    el.className = 'layer boot';
    el.innerHTML = `
      <div class="boot-logo">AJ</div>
      <div class="boot-name">ATHARVA OS</div>
      <div class="boot-bar"><i></i></div>
      <div class="boot-ver">portfolio_os v2.0</div>`;
    // Real loading: the bar fills as the app icons, the device frame and the fonts arrive.
    // At least ~1.4 s so the logo is seen, at most 8 s so a slow network never blocks the phone.
    const bar = el.querySelector('.boot-bar i');
    const img = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = src; });
    const jobs = [...new Set(APPS.filter(a => a.asset).map(a => `assets/icons/${a.asset}`))].map(img);
    jobs.push(img(`assets/frames/${this.dev.svg}.svg`));
    if (document.fonts) for (const f of ['600 16px Exo', '400 16px Inter', '600 16px Inter', '700 12px "Open Sans"', '600 16px Poppins', '400 16px "JetBrains Mono"'])
      jobs.push(document.fonts.load(f).catch(() => {}));
    let done = 0;
    for (const j of jobs) j.then(() => { bar.style.transform = `scaleX(${++done / jobs.length})`; });
    const t0 = performance.now();
    Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 8000))]).then(() => {
      if (this.phase !== 'boot') return;
      this.timers.push(setTimeout(() => { if (this.phase === 'boot') this.switchPhase('lock'); },
        Math.max(0, 1400 - (performance.now() - t0)) + 250));
    });
    return el;
  }

  // ---------------------------------------------------------------- lock
  lockScreen() {
    prewarmJourney(this.dev.sw);
    const a = ACHIEVEMENTS[0];
    const el = document.createElement('div');
    el.className = 'layer lock';
    el.style.background = paletteCss(this.state.palette, this.dev.sw, this.dev.sh);
    const note = (ic, color, app, title, body, delay) => `
      <div class="note" style="animation-delay:${delay}ms">
        <div class="note-ic" style="color:${color}">${icon(ic, 20)}</div>
        <div class="note-tx">
          <div class="note-hd"><span>${esc(app.toUpperCase())}</span><span>now</span></div>
          <div class="note-title">${esc(title)}</div>
          ${body ? `<div class="note-body">${esc(body)}</div>` : ''}
        </div>
      </div>`;
    el.innerHTML = `
      <div class="lock-inner">
        <div class="lock-ic">${icon('lock', 22)}</div>
        <div class="lock-time"></div>
        <div class="lock-date"></div>
        <div class="notes">
          ${note('emoji_events', '#D7FF3E', 'Achievements', `Won ${a.title}`, a.prize ? `Prize: ${a.prize}` : a.date, 200)}
          ${note('rocket_launch', '#00D4FF', 'Projects', 'New project shipped 🚀', JAVA_PROJECTS[0].title, 350)}
          ${note('waving_hand', '#6C63FF', 'Messages', 'Atharva', 'Hey! Swipe up to explore my portfolio 👆', 500)}
        </div>
        <button class="unlock" type="button">
          <span class="unlock-tx">Swipe up to unlock</span>
          <span class="unlock-arrow">${icon('keyboard_arrow_up', 26)}</span>
        </button>
        <div class="home-bar"></div>
      </div>`;
    const tEl = el.querySelector('.lock-time'), dEl = el.querySelector('.lock-date');
    const tick = () => {
      const n = new Date();
      tEl.textContent = clock(n);
      dEl.textContent = `${WEEKDAYS[n.getDay()]}, ${MONTHS[n.getMonth()]} ${n.getDate()}`;
    };
    tick();
    this.timers.push(setInterval(tick, 1000));

    // Drag up (mouse or touch) to unlock; a tap on the hint, a wheel flick or
    // a key press also does it so nobody gets stuck.
    const inner = el.querySelector('.lock-inner');
    let startY = null, drag = 0, lastY = 0, lastT = 0, vel = 0;
    const unlock = () => { if (this.phase === 'lock') { this.unlockedAt = Date.now(); this.switchPhase('unlocked'); } };
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('.unlock')) return;
      startY = e.clientY; lastY = e.clientY; lastT = performance.now(); drag = 0;
      el.setPointerCapture(e.pointerId);
      inner.style.transition = 'none';
    });
    el.addEventListener('pointermove', e => {
      if (startY == null) return;
      const dy = (e.clientY - startY) / this.k;
      drag = Math.max(-420, Math.min(0, dy));
      const now = performance.now();
      vel = (e.clientY - lastY) / this.k / Math.max(1, now - lastT) * 1000;
      lastY = e.clientY; lastT = now;
      inner.style.transform = `translateY(${drag}px)`;
      inner.style.opacity = 1 + drag / 700;
    });
    const end = () => {
      if (startY == null) return;
      startY = null;
      if (drag < -80 || vel < -300) { unlock(); return; }
      inner.style.transition = `transform 380ms ${EASE_APP}, opacity 380ms`;
      inner.style.transform = 'none'; inner.style.opacity = 1;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { if (e.deltaY > 20) unlock(); }, { passive: true });
    el.querySelector('.unlock').addEventListener('click', unlock);
    el.tabIndex = 0;
    el.addEventListener('keydown', e => { if (['Enter', ' ', 'ArrowUp'].includes(e.key)) { e.preventDefault(); unlock(); } });
    return el;
  }

  // ------------------------------------------------------------------ os
  osScreen() {
    const el = document.createElement('div');
    el.className = 'layer os';
    el.innerHTML = `
      <div class="views"></div>
      <div class="status"><span class="st-time"></span><span class="st-ic">${icon('signal_cellular_alt', this.tab ? 18 : 14)}${icon('wifi', this.tab ? 18 : 14)}${icon('battery_5_bar', this.tab ? 19 : 15)}</span></div>
      <button class="lock-btn" type="button" title="Lock" aria-label="Lock">${icon('lock', this.tab ? 22 : 18)}</button>`;
    const st = el.querySelector('.status');
    st.classList.toggle('tab', this.tab);
    st.classList.toggle('punch', this.dev.kind === 'android');
        const tEl = el.querySelector('.st-time');
    const tick = () => { tEl.textContent = clock(new Date()); };
    tick();
    this.timers.push(setInterval(tick, 15000));
    el.querySelector('.lock-btn').addEventListener('click', () => {
      this.screen = null;
      this.switchPhase('lock');
    });
    this.osEl = el;
    this.views = el.querySelector('.views');
    this.showView(false);
    return el;
  }

  /** Opens an app screen (or home when `screen` is null). */
  open(screen) {
    this.screen = screen;
    this.showView(true);
  }
  home() { this.open(null); }

  showView(animate) {
    if (this.cleanup) { this.cleanup(); this.cleanup = null; }
    const view = document.createElement('div');
    view.className = 'view';
    const s = this.screen;
    const light = s && s.bg.toUpperCase() === '#FFFFFF' && !s.immersive;
    view.classList.toggle('immersive', !!(s && s.immersive));
    this.osEl.classList.toggle('on-home', !s);
    this.osEl.querySelector('.status').classList.toggle('dark', !!light);
    this.osEl.querySelector('.status').classList.toggle('over', !!(s && s.immersive));
    if (!s) {
      const home = this.homeScreen();
      const wp = WALLPAPERS[this.state.wallpaper];
      if (wp) {
        const { el, destroy } = wp(home);
        view.append(el);
        home.classList.add('live');
        this.cleanup = destroy;
      }
      view.appendChild(home);
    } else {
      view.innerHTML = `
        <header class="appbar${light ? ' light' : ''}" style="background:${s.bg}">
          <h2>${esc(s.title)}</h2>
          <button type="button" class="close" aria-label="Close ${esc(s.title)}">${icon('close', 24)}</button>
        </header>
        <div class="app-body"></div>`;
      view.querySelector('.close').addEventListener('click', () => this.home());
      const { el, destroy } = renderApp(s.name, this);
      view.querySelector('.app-body').appendChild(el);
      this.cleanup = destroy || null;
    }
    const old = [...this.views.children];
    this.views.appendChild(view);
    if (!animate) { old.forEach(o => o.remove()); return; }
    // iOS-style: the app grows out of the icon that was tapped and shrinks back into it.
    const origin = `${this.origin[0]}% ${this.origin[1]}%`;
    const opts = { duration: s ? 480 : 440, easing: EASE_APP, fill: 'both' };
    const fromIcon = [{ transform: 'scale(0.14)', opacity: 0, borderRadius: '48px' }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1, borderRadius: '0px' }];
    const behind = [{ transform: 'none', opacity: 1 }, { transform: 'scale(0.94)', opacity: 0.4 }];
    old.forEach(o => { o.style.pointerEvents = 'none'; o.style.transformOrigin = origin; });
    if (s) {
      view.style.transformOrigin = origin;
      view.animate(fromIcon, opts);
      old.forEach(o => { o.animate(behind, opts).onfinish = () => o.remove(); });
    } else {
      this.views.insertBefore(view, this.views.firstChild);      // the closing app stays on top
      view.animate([...behind].reverse(), opts);
      old.forEach(o => { o.animate([...fromIcon].reverse(), opts).onfinish = () => o.remove(); });
    }
  }

  homeScreen() {
    const el = document.createElement('div');
    el.className = `home ${this.dev.kind}`;
    el.innerHTML = APPS.map((a, i) => `
      <a class="app-tile" href="${a.link ? esc(a.link) : `#${a.screen}`}" data-i="${i}"
         ${a.link ? 'target="_blank" rel="noopener"' : ''} aria-label="${esc(a.title)}">
        <span class="app-ic">${a.asset
          ? `<img src="assets/icons/${a.asset}" alt="" width="${this.tab ? 56 : 32}" height="${this.tab ? 56 : 32}" decoding="async">`
          : icon(a.icon, this.tab ? 50 : 35)}</span>
        <span class="app-name">${esc(a.title)}</span>
      </a>`).join('');
    el.addEventListener('click', e => {
      const a = e.target.closest(".app-tile");
      if (!a) return;
      const app = APPS[+a.dataset.i];
      if (app.link) return; // the anchor opens it in a new tab
      e.preventDefault();
      const r = this.scr.getBoundingClientRect();
      const ir = a.querySelector('.app-ic').getBoundingClientRect();
      this.origin = [
        ((ir.left + ir.width / 2 - r.left) / r.width) * 100,
        ((ir.top + ir.height / 2 - r.top) / r.height) * 100,
      ];
      this.open({ name: app.screen, title: app.title, bg: app.bg, immersive: app.immersive });
    });
    return el;
  }

  link(url) { openLink(url); }
}
