// The four frosted glass cards beside the phone (desktop only).

import { PALETTES, LINKS, GMAIL_COMPOSE } from './data.js';
import { icon } from './icons.js';
import { paletteCss, rgba } from './util.js';
import { riveCanvas } from './fx.js';
import { leetCalendar } from './stats.js';

// Wallpaper picker tiles: tiny hand-drawn previews (Off shows the current paint).
const WALL_ART = {
  dandelion: `<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="wpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#476392"/><stop offset=".6" stop-color="#7f9cc4"/><stop offset="1" stop-color="#d9e5f6"/></linearGradient>
    <radialGradient id="wpHead"><stop offset=".25" stop-color="#fff" stop-opacity=".2"/><stop offset=".8" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="60" height="40" fill="url(#wpSky)"/>
    <rect x="41.6" y="27" width="2.2" height="13" fill="#1a231e"/><rect x="41.6" y="27" width=".8" height="13" fill="#7d9585"/>
    <circle cx="43" cy="27" r="13" fill="url(#wpHead)"/>
    <g stroke="#0b1220" stroke-width=".45" opacity=".8">${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `<line x1="43" y1="27" x2="${(43 + Math.cos(a) * 9).toFixed(1)}" y2="${(27 + Math.sin(a) * 9).toFixed(1)}"/>`; }).join('')}</g>
    <circle cx="43" cy="27" r="2.6" fill="#0b1220"/>
    <g stroke="#fff" stroke-width=".4" fill="none"><path d="M14 7l-2 8M12 15l-.6 2" stroke="#2a3346"/><path d="M11 6q3-3 6 0M12 5q2-2.5 4 0"/><path d="M24 12l-1.5 6" stroke="#2a3346"/><path d="M21.5 11q2.5-2.5 5 0"/></g>
  </svg>`,
  koi: `<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="60" height="40" fill="#a88c62"/>
    <ellipse cx="33" cy="30" rx="8" ry="4.5" fill="#2e3630" transform="rotate(-25 33 30)"/>
    <g fill="#4f8a3a">${[[46, 6, 5], [54, 13, 6], [44, 18, 4.5], [55, 27, 6], [47, 32, 5], [56, 38, 5], [40, 4, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .55}" fill="#7cb85a" opacity=".7"/>`).join('')}</g>
    <g transform="rotate(-30 22 18)">
      <path d="M8 18 l-5 -3.5 v7z" fill="#fff" opacity=".75"/>
      <ellipse cx="17" cy="18" rx="10" ry="3.4" fill="#f6f2ea"/>
      <ellipse cx="22" cy="17.6" rx="3" ry="2.3" fill="#e0331d"/><ellipse cx="14" cy="18.4" rx="2.6" ry="2" fill="#e0331d"/>
      <ellipse cx="21" cy="14.4" rx="2.4" ry="1.1" fill="#fff" opacity=".7"/><ellipse cx="21" cy="21.6" rx="2.4" ry="1.1" fill="#fff" opacity=".7"/>
    </g>
    <g transform="rotate(20 30 10)">
      <path d="M22 10 l-3.5 -2.4 v4.8z" fill="#f5b04a" opacity=".8"/>
      <ellipse cx="28" cy="10" rx="6.5" ry="2.3" fill="#efa21f"/>
    </g>
  </svg>`,
};
const WALLS = [['none', 'Off'], ['dandelion', 'Dandelion'], ['koi', 'Koi']];
const ROLES = ['Flutter apps', 'Spring Boot backends', 'AI-powered platforms', 'pixel-perfect UIs'];

export function buildSideCards(left, right, state) {
  left.innerHTML = `
    <div class="tilt tl"><section class="glass intro" aria-label="Intro">
      <i class="drift"></i>
      <div class="mono-lbl">// hello_world</div>
      <div class="shimmer">Atharva<br>Jagtap</div>
      <div class="role"><div class="role-pre">I build</div><div class="role-line"><span class="role-tx"></span><i class="caret"></i></div></div>
      <div class="grow"></div>
      <div class="heat-lbl">// leetcode · last 6 months</div>
      <div class="heat"><div class="heat-msg"><i class="spin light"></i></div></div>
      <a class="otw" href="${LINKS.linkedin}" target="_blank" rel="noopener"><i class="pulse"></i>open to work</a>
    </section></div>
    <div class="tilt bl"><section class="glass connect" aria-label="Contact">
      <i class="drift"></i>
      <div class="bird" title="Tap me"></div>
      <div class="connect-tx">
        <div class="mono-lbl sm">// say_hi</div>
        <div class="connect-h">Let's connect</div>
        <div class="socials">
          <a href="${LINKS.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn"><img src="assets/icons/linkedin.svg" alt=""></a>
          <a href="${LINKS.github}" target="_blank" rel="noopener" aria-label="GitHub"><img src="assets/icons/github.svg" alt=""></a>
          <a href="${LINKS.twitter}" target="_blank" rel="noopener" aria-label="X"><img src="assets/icons/x.svg" alt=""></a>
          <a href="${GMAIL_COMPOSE}" target="_blank" rel="noopener" aria-label="Email"><img src="assets/icons/gmail.svg" alt=""></a>
        </div>
      </div>
    </section></div>`;
  right.innerHTML = `
    <div class="tilt tr"><section class="glass sky" aria-label="Theme">
      <i class="drift"></i>
      <div class="mono-lbl">// sky_lab</div>
      <div class="sky-h">Paint the sky</div>
      <div class="sky-grid">${PALETTES.map((p, i) => `<button type="button" class="sky-tile" data-i="${i}" aria-label="Theme ${i + 1}"></button>`).join('')}</div>
      <div class="wp-lbl">live wallpaper</div>
      <div class="wp-row" role="group" aria-label="Live wallpaper">${WALLS.map(([id, name]) =>
        `<button type="button" class="wp-tile" data-wp="${id}" aria-label="${name} wallpaper">${WALL_ART[id] || ''}<span>${name}</span></button>`).join('')}</div>
      <div class="sky-foot">&gt; repaints the entire OS</div>
    </section></div>
    <div class="tilt br"><section class="glass quote" aria-label="Quote">
      <i class="drift"></i>
      <div class="q-mark">“</div>
      <blockquote>Don't run after success. Run after perfection — success will follow.</blockquote>
      <div class="q-by">— Baba Ranchhoddas</div>
    </section></div>`;

  // --- typewriter
  const roleEl = left.querySelector('.role-tx');
  let ri = 0, chars = 0, erasing = false, tw = 0;
  const tick = () => {
    const role = ROLES[ri];
    let delay;
    if (!erasing) {
      if (chars < role.length) { chars++; delay = 65; } else { erasing = true; delay = 1500; }
    } else if (chars > 0) { chars--; delay = 28; } else { erasing = false; ri = (ri + 1) % ROLES.length; delay = 300; }
    roleEl.textContent = ROLES[ri].slice(0, chars);
    tw = setTimeout(tick, delay);
  };
  tick();

  // --- theme tiles
  const grid = right.querySelector('.sky-grid');
  grid.addEventListener('click', e => {
    const b = e.target.closest('.sky-tile');
    if (b) state.set({ palette: PALETTES[+b.dataset.i] });
  });

  // --- live wallpaper picker
  const wpRow = right.querySelector('.wp-row');
  const paintWp = () => wpRow.querySelectorAll('.wp-tile').forEach(b => {
    const on = b.dataset.wp === state.wallpaper;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
  wpRow.addEventListener('click', e => {
    const b = e.target.closest('.wp-tile');
    if (b) { state.set({ wallpaper: b.dataset.wp }); paintWp(); }
  });
  paintWp();

  // --- Dash the bird (Rive): dances by default, looks up on hover, tap toggles.
  const birdBox = left.querySelector('.bird');
  let dance = null, lookUp = null;
  const bird = riveCanvas('assets/rive/dash_flutter_muscot.riv', {
    stateMachines: 'birb',
    onLoad: r => {
      const inputs = r.stateMachineInputs('birb') || [];
      dance = inputs.find(i => i.name === 'dance');
      lookUp = inputs.find(i => i.name === 'look up');
      if (dance) dance.value = true;
    },
  });
  birdBox.appendChild(bird.canvas);
  birdBox.addEventListener('pointerenter', () => lookUp && lookUp.fire());
  birdBox.addEventListener('pointerdown', () => { if (dance) dance.value = !dance.value; });

  // --- LeetCode heatmap
  const heat = left.querySelector('.heat');
  let calendar = null;
  let heatState = 'loading';
  leetCalendar().then(c => {
    calendar = c;
    heatState = c && Object.keys(c).length ? 'ok' : 'none';
    drawHeat();
  });
  function drawHeat() {
    if (heatState === 'loading') return;
    if (heatState === 'none') { heat.innerHTML = '<div class="heat-msg">streak unavailable</div>'; return; }
    const w = heat.clientWidth;
    if (!w) return;
    heat.innerHTML = '';
    heat.appendChild(heatmapCanvas(calendar, w));
  }

  return {
    applyTheme() {
      const p = state.palette;
      document.querySelectorAll('.glass').forEach(g => {
        g.style.setProperty('--acc14', rgba(p.color, 0.14));
      });
      left.querySelector('.shimmer').style.setProperty('--acc', p.color);
      left.querySelector('.caret').style.background = '#fff';
      grid.querySelectorAll('.sky-tile').forEach(t => {
        const q = PALETTES[+t.dataset.i];
        t.style.background = paletteCss(q, t.clientWidth || 100, t.clientHeight || 66);
        const on = q === p;
        t.classList.toggle('on', on);
        t.setAttribute('aria-pressed', on);
        t.style.boxShadow = on ? `0 0 14px -2px ${rgba(q.color, 0.55)}` : 'none';
        t.innerHTML = on ? icon('check', 18) : '';
      });
      const off = wpRow.querySelector('[data-wp=none]'); // "Off" previews the current paint
      off.style.background = paletteCss(p, off.clientWidth || 60, off.clientHeight || 40);
    },
    layout({ wr, hr, phone }) {
      const set = (sel, w, h) => {
        const el = document.querySelector(sel);
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
      };
      if (phone) return;
      set('.glass.intro', 247.5 * wr, 395 * hr);
      set('.glass.connect', 245 * wr, 175.5 * hr);
      set('.glass.sky', 247.5 * wr, 395 * hr);
      set('.glass.quote', 245 * wr, 175.5 * hr);
      set('.bird', 0.52 * 175.5 * hr, 0.52 * 175.5 * hr); // Flutter: Bird(height * 0.52) of the card
      document.querySelectorAll('.tilt.tl,.tilt.tr').forEach(t => { t.style.marginBottom = `${10 * hr}px`; });
      // Square-ish tiles keep the 1.5 aspect of the 2-column grid.
      requestAnimationFrame(() => { this.applyTheme(); drawHeat(); });
    },
    destroy() { clearTimeout(tw); bird.destroy(); },
  };
}

/** 6-month LeetCode heatmap, grouped by month like GitHub's. */
function heatmapCanvas(calendar, maxW) {
  const DAY = 86400000;
  const now = new Date();
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = end - 181 * DAY;
  const sundayOnOrBefore = t => t - new Date(t).getUTCDay() * DAY;
  const saturdayOnOrAfter = t => t + (6 - new Date(t).getUTCDay()) * DAY;
  const segs = [];
  let m = new Date(start);
  m = Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), 1);
  const afterEnd = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  while (m < afterEnd) {
    const d = new Date(m), y = d.getUTCFullYear(), mo = d.getUTCMonth();
    const monthEnd = Date.UTC(y, mo + 1, 0);
    const weeks = [];
    for (let s = sundayOnOrBefore(m); s <= saturdayOnOrAfter(monthEnd); s += 7 * DAY) weeks.push(s);
    segs.push({ y, mo, weeks });
    m = Date.UTC(y, mo + 1, 1);
  }
  const cols = [], spans = [];
  for (const s of segs) {
    const st = cols.length;
    s.weeks.forEach(w => cols.push({ sunday: w, y: s.y, mo: s.mo }));
    spans.push({ mo: s.mo, start: st, end: cols.length - 1 });
  }
  const gaps = new Set(spans.slice(1).map(s => s.start));
  const colSp = 1, rowSp = 1, monthGap = 3, labelH = 13;
  let cell = (maxW - colSp * (cols.length - 1) - monthGap * gaps.size) / cols.length - 0.2;
  cell = Math.max(1, Math.min(cell, 9));
  const colW = cell + 0.2;
  const gridH = 7 * colW + 6 * rowSp;
  const lefts = [];
  let x = 0;
  cols.forEach((_, i) => { if (gaps.has(i)) x += monthGap; lefts.push(x); x += colW + colSp; });

  const ramp = ['#0E4429', '#006D32', '#26A641', '#39D353'];
  const color = n => n <= 0 ? 'rgba(255,255,255,0.133)' : n === 1 ? ramp[0] : n <= 3 ? ramp[1] : n <= 6 ? ramp[2] : ramp[3];
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'LeetCode submissions over the last six months');
  const dpr = Math.min(devicePixelRatio || 1, 2) * 1.5;
  const H = gridH + labelH;
  canvas.width = maxW * dpr; canvas.height = H * dpr;
  canvas.style.width = `${maxW}px`; canvas.style.height = `${H}px`;
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  cols.forEach((col, i) => {
    for (let d = 0; d < 7; d++) {
      const t = col.sunday + d * DAY, dt = new Date(t);
      if (t < start || t > end || dt.getUTCFullYear() !== col.y || dt.getUTCMonth() !== col.mo) continue;
      c.fillStyle = color(calendar[String(t / 1000)] || 0);
      c.beginPath();
      c.roundRect(lefts[i] + 0.1, d * (colW + rowSp) + 0.1, cell, cell, 2);
      c.fill();
    }
  });
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const labels = spans.length >= 2 && spans[0].mo === spans.at(-1).mo ? spans.slice(0, -1) : spans;
  c.font = '500 8px Inter, sans-serif';
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.textAlign = 'center';
  c.textBaseline = 'top';
  for (const s of labels) {
    const l = lefts[s.start], r = lefts[s.end] + colW;
    c.fillText(MONTHS[s.mo], (l + r) / 2, gridH + 3);
  }
  return canvas;
}
