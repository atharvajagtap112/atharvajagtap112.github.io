// Entry point: app state, page layout, theme and device switching.

import { PALETTES, paletteIndexForLocalHour } from './data.js';
import { Scene } from './scene.js';
import { PhoneOS, DEVICES } from './os.js';
import { buildSideCards } from './cards.js';
import { icon } from './icons.js';
import { AmbientAudio } from './audio.js';
import { isPhone, paletteCss } from './util.js';

const BASE_W = 1440, BASE_H = 790;

// ------------------------------------------------------------------ state
const listeners = new Set();
export const state = {
  palette: PALETTES[paletteIndexForLocalHour()],
  device: 'iphone',
  wallpaper: (() => { try { return localStorage.getItem('wallpaper') || 'dandelion'; } catch { return 'dandelion'; } })(),
  set(patch) {
    Object.assign(this, patch);
    if ('wallpaper' in patch) try { localStorage.setItem('wallpaper', patch.wallpaper); } catch {}
    listeners.forEach(fn => fn(patch));
  },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

// ------------------------------------------------------------------ scene
const scene = new Scene(document.getElementById('scene'));
scene.setModel(state.palette);

// ------------------------------------------------------------------ phone
const slot = document.getElementById('deviceSlot');
const os = new PhoneOS(slot, state);

// ------------------------------------------------------------------ cards
const left = document.getElementById('sideLeft');
const right = document.getElementById('sideRight');
const cards = buildSideCards(left, right, state);

// ------------------------------------------------------------ device bar
const bar = document.getElementById('deviceBar');
const DEVICE_BUTTONS = [
  { id: 'android', icon: 'android', label: 'Android phone' },
  { id: 'iphone', icon: 'apple', label: 'iPhone' },
];
bar.innerHTML = DEVICE_BUTTONS.map(d =>
  `<button type="button" class="dev-btn" data-device="${d.id}" aria-label="${d.label}" title="${d.label}">${icon(d.icon, 22)}</button>`).join('');
bar.addEventListener('click', e => {
  const b = e.target.closest('.dev-btn');
  if (b) state.set({ device: b.dataset.device });
});

// ------------------------------------------------------------ sound toggle
const sound = document.getElementById('sound');
const paintSound = () => {
  sound.innerHTML = icon(AmbientAudio.enabled ? 'volume_up' : 'volume_off', 18);
  const label = AmbientAudio.enabled ? 'Mute city ambience' : 'City ambience';
  sound.title = label; sound.setAttribute('aria-label', label);
};
sound.addEventListener('click', () => { AmbientAudio.toggle(); paintSound(); });
paintSound();

// ----------------------------------------------------------------- layout
function layout() {
  const W = innerWidth, H = innerHeight, phone = isPhone();
  const wr = W / BASE_W, hr = H / BASE_H;
  document.body.classList.toggle('phone', phone);
  scene.simple = phone;

  // Device fills the height minus room for the device bar.
  const dev = DEVICES[state.device];
  const devH = Math.max(320, H - 100);
  let k = devH / dev.frameH;
  // Never wider than the space left between the side cards (or the
  // viewport on phones), whichever device is selected.
  const cardsW = phone ? 0 : 2 * 247.5 * wr + 32;
  k = Math.min(k, (W - 16 - cardsW) / dev.frameW);
  os.setScale(k);

  cards.layout({ wr, hr, phone });

  bar.querySelectorAll('.dev-btn').forEach(b => {
    b.classList.toggle('pressed', b.dataset.device === state.device);
    b.style.margin = `0 ${phone ? 50 : 150}px`;
  });
}

function applyTheme() {
  const p = state.palette;
  scene.setModel(p);
  document.documentElement.style.setProperty('--accent', p.color);
  document.querySelector('meta[name="theme-color"]').content = p.color;
  os.applyTheme();
  cards.applyTheme();
  // Small mobile layout: the page itself wears the gradient.
  document.body.style.setProperty('--page-gradient', paletteCss(p, innerWidth, innerHeight));
}

state.on(patch => {
  if ('palette' in patch) applyTheme();
  if ('device' in patch) {
    os.setDevice(state.device);
    layout();
  }
});

addEventListener('resize', () => {
  layout();
});

os.setDevice(state.device);
applyTheme();
layout();
document.body.classList.add('ready');
