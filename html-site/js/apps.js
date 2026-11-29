// Screens that open inside the phone. Each renderer returns
// { el, destroy? } and may use `os` to navigate (open/home) or open links.

import {
  ACHIEVEMENTS, EDUCATION, EMAIL, EXPERIENCE, FLUTTER_PROJECTS, JAVA_PROJECTS, LANGUAGES,
  LINKS, SKILLS, GITHUB_USER, LEETCODE_USER,
} from './data.js';
import { icon } from './icons.js';
import { esc, rgba, openLink } from './util.js';
import { asciiRipple, cosmicBackground, riveCanvas } from './fx.js';
import { githubStats, leetStats } from './stats.js';
import { SkyEvents } from './scene.js';
import { clownfishScene } from './clownfish.js';
import { trophyScene } from './trophy.js';
import { devicesScene } from './devices.js';

const div = (cls, html = '') => {
  const d = document.createElement('div');
  if (cls) d.className = cls;
  d.innerHTML = html;
  return d;
};

export function renderApp(name, os) {
  const fn = {
    about, skills, experience, education, achievements, terminal, devstats,
    projects, 'projects-flutter': projectsFlutter, 'projects-java': projectsJava,
  }[name];
  return fn ? fn(os) : { el: div('', 'Coming soon') };
}

// ===================================================================== about
const BIO = [
  ["I'm a final-year Computer Engineering student at "],
  ['DYPCOE', 'D.Y. Patil College of Engineering, Pune', ['Computer Engineering, final year', '8.9 CGPA']],
  [", in Pune.\n\nI got into this because I liked making things that actually run, and I'd rather understand the whole thing than one slice of it. So I work at both ends: "],
  ['Java and Spring', 'Behind the scenes', ['Spring Boot · Spring Security · JWT', 'Microservices · Kafka · MySQL · Docker', 'JUnit and Mockito for the tests']],
  [' behind the scenes, '],
  ['React or Flutter', 'In front', ['Flutter with Riverpod, GetX and Firebase', 'React with Redux and Tailwind', 'This phone started life in Flutter; now it is plain HTML, CSS and JS']],
  [" in front.\n\nAway from the screen I'm usually drawing, behind a camera, or gaming."],
];

function about() {
  const el = div('app about');
  const reef = clownfishScene();
  const sc = div('scroll');
  sc.innerHTML = `
    <div class="about-name rise" style="--d:0ms" role="heading" aria-level="2"></div>
    <div class="about-sub rise" style="--d:90ms">full-stack  ·  flutter  ·  pune</div>
    <hr>
    <p class="about-bio rise" style="--d:180ms">${BIO.map((s, i) => s[1]
      ? `<button type="button" class="bio-link" data-i="${i}">${esc(s[0])}</button>`
      : esc(s[0]).replace(/\n/g, '<br>')).join('')}</p>
    <div class="note-wrap"><div class="note-slot"></div></div>`;
  const name = sc.querySelector('.about-name');
  name.append(asciiRipple('Atharva'), document.createElement('br'), asciiRipple('Jagtap'));
  let active = null;
  const slot = sc.querySelector('.note-slot');
  const wrap = sc.querySelector('.note-wrap');
  sc.querySelector('.about-bio').addEventListener('click', e => {
    const b = e.target.closest('.bio-link');
    if (!b) return;
    const i = +b.dataset.i;
    active = active === i ? null : i;
    sc.querySelectorAll('.bio-link').forEach(x => x.classList.toggle('on', +x.dataset.i === active));
    const before = wrap.offsetHeight;
    slot.innerHTML = active == null ? '' : `
      <div class="bio-note">
        <div class="bio-note-title">${esc(BIO[active][1])}</div>
        ${BIO[active][2].map(l => `<div class="bio-note-line">${esc(l)}</div>`).join('')}
      </div>`;
    const after = slot.offsetHeight;
    wrap.animate([{ height: `${before}px` }, { height: `${after}px` }], { duration: 340, easing: 'cubic-bezier(0.22,1,0.36,1)' });
    wrap.style.height = `${after}px`;
  });
  sc.prepend(reef.el);
  el.appendChild(sc);
  return { el, destroy: reef.destroy };
}

// ==================================================================== skills
const GROUP_ACCENTS = {
  client: '#D7FF3E', server: '#B9A7FF', data: '#8FE3C4',
  tooling: '#E8B08A', languages: '#FFD66B', design: '#F5A3C7',
};

function skills() {
  const el = div('app skills');
  const groups = new Set(SKILLS.map(s => s.group)).size;
  el.innerHTML = `
    <div class="scroll">
      <div class="sk-head">
        <div class="sk-robot"></div>
        <div>
          <div class="sk-count">${SKILLS.length} tools   ·   ${groups} areas</div>
          <div class="sk-hint">tap one to see what it groups with</div>
        </div>
      </div>
      <div class="sk-words"></div>
      <hr>
      <div class="sk-lang-label">Languages</div>
      <div class="sk-lang">${LANGUAGES.join('   ·   ')}</div>
    </div>`;
  const robot = riveCanvas('assets/rive/robot.riv');
  el.querySelector('.sk-robot').appendChild(robot.canvas);
  const words = el.querySelector('.sk-words');
  const hint = el.querySelector('.sk-hint');
  let selected = null;
  const paint = () => {
    words.classList.toggle('has-sel', !!selected);
    words.querySelectorAll('.sk-word').forEach(w => {
      const on = selected && w.dataset.group === selected;
      w.classList.toggle('in', !!on);
      w.style.color = on ? GROUP_ACCENTS[selected] : '';
    });
    if (selected) {
      hint.textContent = `${selected} · ${SKILLS.filter(s => s.group === selected).length}`;
      hint.style.color = GROUP_ACCENTS[selected];
      hint.classList.add('sel');
    } else {
      hint.textContent = 'tap one to see what it groups with';
      hint.style.color = '';
      hint.classList.remove('sel');
    }
  };
  for (const s of SKILLS) {
    const w = document.createElement('span');
    w.className = `sk-word t${s.tier}`;
    w.dataset.group = s.group;
    w.style.animationDelay = `${[0, 0, 119, 238][s.tier]}ms`;
    w.setAttribute('role', 'button');
    w.setAttribute('aria-label', `${s.name}, ${s.group}`);
    w.appendChild(asciiRipple(s.name, {
      onTap: () => { selected = selected === s.group ? null : s.group; paint(); },
    }));
    words.appendChild(w);
  }
  el.addEventListener('click', e => { if (!e.target.closest('.sk-word')) { selected = null; paint(); } });
  return { el, destroy: robot.destroy };
}

// ================================================================ experience
function experience() {
  const el = div('app experience');
  const bg = cosmicBackground();
  el.appendChild(bg.el);
  const sc = div('scroll');
  sc.innerHTML = EXPERIENCE.map((x, i) => `
    <div class="xp" style="--c:${x.color};--c20:${rgba(x.color, 0.2)};--c50:${rgba(x.color, 0.5)};--c10:${rgba(x.color, 0.1)};--c30:${rgba(x.color, 0.3)};--c70:${rgba(x.color, 0.7)};--c80:${rgba(x.color, 0.8)};--c15:${rgba(x.color, 0.15)};--c40:${rgba(x.color, 0.4)};--c03:${rgba(x.color, 0.03)}">
      <button type="button" class="xp-head" aria-expanded="false" aria-controls="xp${i}">
        <span class="xp-bar"><i></i></span>
        <span class="xp-main">
          <span class="xp-top"><span class="xp-title">${esc(x.title)}</span><span class="xp-chev">${icon('chevron_right', 24)}</span></span>
          <span class="xp-co">${esc(x.company)}</span>
          <span class="xp-meta">${icon('calendar_today', 14)}<span>${esc(x.start)} - ${esc(x.end)}</span>${icon('location_on', 14)}<span>${esc(x.location)}</span></span>
        </span>
      </button>
      <div class="xp-body" id="xp${i}"><div class="xp-inner">
        ${x.bullets.map(b => `<div class="xp-pt"><i></i><span>${esc(b)}</span></div>`).join('')}
      </div></div>
    </div>`).join('');
  sc.addEventListener('click', e => {
    const h = e.target.closest('.xp-head');
    if (!h) return;
    const card = h.parentElement;
    const open = !card.classList.contains('open');
    card.classList.toggle('open', open);
    h.setAttribute('aria-expanded', open);
    expand(card.querySelector('.xp-body'), open, 300);
  });
  el.appendChild(sc);
  return { el, destroy: bg.destroy };
}

/** Animate a collapsible region's height open/closed. */
function expand(body, open, ms) {
  const from = body.offsetHeight;
  body.style.height = open ? 'auto' : '0px';
  const to = body.offsetHeight;
  body.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: ms, easing: 'ease-in-out' });
}

// ================================================================= education
function education() {
  const el = div('app education');
  const books = riveCanvas('assets/rive/books_drop.riv', { className: 'books' });
  el.appendChild(books.canvas);
  const sc = div('scroll');
  sc.innerHTML = EDUCATION.map((x, i) => `
    <div class="edu" style="--c:${x.color};--c08:${rgba(x.color, 0.08)};--c20:${rgba(x.color, 0.2)};--c30:${rgba(x.color, 0.3)};--c80:${rgba(x.color, 0.8)}">
      <button type="button" class="edu-head" aria-expanded="false" aria-controls="edu${i}">
        <span class="edu-bar"></span>
        <span class="edu-main">
          <span class="edu-title">${esc(x.title)}</span>
          <span class="edu-co">${esc(x.company)}</span>
          <span class="edu-pill">${icon('calendar_today', 14)}<span>${esc(x.start)} - ${esc(x.end)}</span>${icon('location_on', 14)}<span class="edu-loc">${esc(x.location)}</span></span>
        </span>
        <span class="edu-chev">${icon('keyboard_arrow_down', 24)}</span>
      </button>
      <div class="edu-body" id="edu${i}"><div class="edu-inner">
        ${x.bullets.map(b => `<div class="edu-pt"><i></i><span>${esc(b)}</span></div>`).join('')}
      </div></div>
    </div>`).join('');
  sc.addEventListener('click', e => {
    const h = e.target.closest('.edu-head');
    if (!h) return;
    const card = h.parentElement;
    const open = !card.classList.contains('open');
    card.classList.toggle('open', open);
    h.setAttribute('aria-expanded', open);
    expand(card.querySelector('.edu-body'), open, 200);
  });
  el.appendChild(sc);
  return { el, destroy: books.destroy };
}

// ============================================================== achievements
const RANK_ACCENT = { 1: '#D7FF3E', 2: '#B9A7FF', 3: '#E8B08A' };
const ORD = { 1: 'st', 2: 'nd', 3: 'rd' };

function achievements() {
  const el = div('app achievements');
  const bg = cosmicBackground();
  el.appendChild(bg.el);
  const n = ACHIEVEMENTS.length;
  const firsts = ACHIEVEMENTS.filter(a => a.rank === 1).length;
  const years = ACHIEVEMENTS.map(a => (a.date.match(/\d{4}/) || [])[0]).filter(Boolean).sort();
  const summary = [`${n} ${n === 1 ? 'win' : 'wins'}`, firsts ? `${firsts}× 1st place` : null,
    years.length ? (years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`) : null]
    .filter(Boolean).join('   ·   ');
  const rows = [[0]];
  for (let i = 1; i < n; i += 2) rows.push(i + 1 < n ? [i, i + 1] : [i]);
  const tile = (i, hero) => {
    const a = ACHIEVEMENTS[i];
    const acc = RANK_ACCENT[a.rank] || '#F4F1EA';
    return `
      <button type="button" class="ach${hero ? ' hero' : ''}" data-i="${i}" style="--acc:${acc};--acc72:${rgba(acc, 0.72)};--acc42:${rgba(acc, 0.42)};--acc85:${rgba(acc, 0.85)};--acc20:${rgba(acc, 0.2)};--acc14:${rgba(acc, 0.14)};animation-delay:${70 * i}ms">
        <span class="ach-top">
          <span class="ach-rank">${a.rank == null ? '—' : a.rank}${a.rank != null ? `<small>${ORD[a.rank] || 'th'}</small>` : ''}</span>
          <span class="ach-date">${esc(a.date)}</span>
        </span>
        <span class="ach-title">${esc(a.title)}</span>
        ${a.project ? `<span class="ach-proj">${esc(a.project)}</span>` : ''}
        <span class="ach-more">
          ${a.org ? `<span class="ach-org">${esc(a.org)}</span>` : ''}
          <span class="ach-desc">${esc(a.description)}</span>
        </span>
        ${a.prize ? `<span class="ach-prize${hero ? ' show' : ''}">${icon('emoji_events', 13)}${esc(a.prize)}</span>` : ''}
      </button>`;
  };
  const sc = div('scroll');
  sc.innerHTML = `<div class="ach-sum">${esc(summary)}</div>` + rows.map((r, ri) => `
    <div class="ach-row">${r.map(i => tile(i, ri === 0)).join('')}${ri > 0 && r.length === 1 ? '<span class="ach-pad"></span>' : ''}</div>`).join('');
  sc.addEventListener('click', e => {
    const t = e.target.closest('.ach');
    if (!t) return;
    const was = t.classList.contains('open');
    sc.querySelectorAll('.ach.open').forEach(o => { if (o !== t) toggleTile(o, false); });
    toggleTile(t, !was);
  });
  const cup = trophyScene();
  sc.prepend(cup.el);
  el.appendChild(sc);
  return { el, destroy() { bg.destroy(); cup.destroy(); } };
}

function toggleTile(t, open) {
  const from = t.offsetHeight;
  t.classList.toggle('open', open);
  const to = t.offsetHeight;
  t.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 340, easing: 'cubic-bezier(0.22,1,0.36,1)' });
}

// ================================================================== projects
function projects(os) {
  const el = div('app pick');
  const card = (i, title, sub, count, accent, ic, tech) => `
    <button type="button" class="pick-card" data-i="${i}" style="--acc:${accent};--acc18:${rgba(accent, 0.18)};--acc22:${rgba(accent, 0.22)};--acc35:${rgba(accent, 0.35)};--acc20:${rgba(accent, 0.2)};--acc90:${rgba(accent, 0.9)};animation-delay:${150 + 120 * i}ms">
      <span class="pick-glow"></span>
      <span class="pick-top">
        <span class="pick-ic">${icon(ic, 24)}</span>
        <span class="pick-count"><b>${String(count).padStart(2, '0')}</b><small>PROJECTS</small></span>
      </span>
      <span class="pick-title">${title}</span>
      <span class="pick-sub">${sub}</span>
      <span class="chips">${tech.map(t => `<span class="chip">${t}</span>`).join('')}</span>
      <span class="pick-go">Explore ${icon('arrow_forward', 17)}</span>
    </button>`;
  const rig = devicesScene();
  el.innerHTML = `
    <div class="pick-h">Two tracks. Pick one.</div>
    <div class="pick-p">Explore what I build across mobile and the full stack.</div>
    ${card(0, 'Flutter Projects', 'Cross-platform mobile apps, shipped to the Play Store.', FLUTTER_PROJECTS.length, '#13B9FD', 'phone_iphone', ['Flutter', 'Firebase', 'Dart'])}
    ${card(1, 'Java Full Stack', 'AI-powered systems, microservices &amp; real-time platforms.', JAVA_PROJECTS.length, '#34D399', 'dns', ['Spring Boot', 'React', 'Microservices'])}`;
  el.addEventListener('click', e => {
    const c = e.target.closest('.pick-card');
    if (!c) return;
    const i = +c.dataset.i;
    os.open(i === 0
      ? { name: 'projects-flutter', title: 'Flutter Projects', bg: '#0A0E17' }
      : { name: 'projects-java', title: 'Java Full Stack Projects', bg: '#0A0E17' });
  });
  // the card under the pointer (or with focus) lights up its device above
  el.querySelectorAll('.pick-card').forEach(c => {
    const on = () => rig.focus(+c.dataset.i), off = () => rig.focus(-1);
    c.addEventListener('pointerenter', on); c.addEventListener('focus', on);
    c.addEventListener('pointerleave', off); c.addEventListener('blur', off);
  });
  el.prepend(rig.el);
  return { el, destroy: rig.destroy };
}

function projectList(items) {
  const el = div('app plist');
  el.innerHTML = items.map((p, i) => {
    const shown = p.tech.slice(0, 5), hidden = p.tech.length - shown.length;
    return `
    <article class="pc" style="--acc:${p.accent};--acc25:${rgba(p.accent, 0.25)};--acc15:${rgba(p.accent, 0.15)};--acc16:${rgba(p.accent, 0.16)};--acc30:${rgba(p.accent, 0.3)};--acc40:${rgba(p.accent, 0.4)};--acc90:${rgba(p.accent, 0.9)};animation-delay:${60 * i}ms">
      <button type="button" class="pc-head" aria-expanded="false">
        <span class="pc-row"><i class="pc-dot"></i><h3 class="pc-title">${esc(p.title)}</h3><span class="pc-arrow">${icon('keyboard_arrow_down', 24)}</span></span>
        <span class="chips pc-chips">
          ${p.tech.map((t, k) => `<span class="chip${k >= 5 ? ' extra' : ''}">${esc(t)}</span>`).join('')}
          ${hidden > 0 ? `<span class="chip more">+${hidden}</span>` : ''}
        </span>
      </button>
      <div class="pc-body"><div class="pc-inner">
        <p class="pc-desc">${esc(p.description)}</p>
        ${p.bullets.map(b => `<div class="pc-pt"><i></i><span>${esc(b)}</span></div>`).join('')}
        <div class="pc-links">${p.links.map(l => `<a class="pill" href="${esc(l.url)}" target="_blank" rel="noopener">${icon(l.icon, 16)}${esc(l.label)}</a>`).join('')}</div>
      </div></div>
    </article>`;
  }).join('');
  el.addEventListener('click', e => {
    const h = e.target.closest('.pc-head');
    if (!h) return;
    const card = h.parentElement;
    const open = !card.classList.contains('open');
    card.classList.toggle('open', open);
    h.setAttribute('aria-expanded', open);
    expand(card.querySelector('.pc-body'), open, 240);
  });
  return { el };
}

function projectsFlutter() {
  return projectList(FLUTTER_PROJECTS.map(p => ({
    ...p, accent: '#13B9FD',
    links: [
      p.repo && { label: 'Code', icon: 'code', url: p.repo },
      p.video && { label: 'Watch', icon: 'play_circle_outline', url: p.video },
    ].filter(Boolean),
  })));
}

function projectsJava() {
  return projectList(JAVA_PROJECTS.map(p => {
    const f = p.repoFront, b = p.repoBack;
    const links = [];
    if (f && b && f !== b) links.push({ label: 'Frontend', icon: 'web', url: f }, { label: 'Backend', icon: 'dns', url: b });
    else if (f || b) links.push({ label: 'Code', icon: 'code', url: f || b });
    if (p.live) links.push({ label: 'Live Demo', icon: 'open_in_new', url: p.live });
    if (p.video) links.push({ label: 'Watch', icon: 'play_circle_outline', url: p.video });
    return { ...p, accent: p.color, links };
  }));
}

// ================================================================== dev stats
function devstats() {
  const el = div('app devstats');
  el.innerHTML = `<div class="scroll"><div class="ds-intro">Live from GitHub &amp; LeetCode — no screenshots, real data.</div><div class="ds-gh"></div><div class="ds-lc"></div></div>`;
  const gh = el.querySelector('.ds-gh'), lc = el.querySelector('.ds-lc');
  let alive = true;
  const loading = label => `<div class="ds-card"><div class="ds-load"><i class="spin"></i>${label}</div></div>`;
  const error = (label, url) => `<div class="ds-card"><div class="ds-err">${label}</div>
    <div class="ds-err-actions"><button type="button" class="ds-retry">${icon('refresh', 16)}Retry</button>
    <a href="${url}" target="_blank" rel="noopener">${icon('open_in_new', 16)}Open profile</a></div></div>`;
  const header = (ic, color, title, sub, url) => `
    <div class="ds-hd"><span style="color:${color}">${icon(ic, 26)}</span>
      <span class="ds-hd-tx"><b>${title}</b><small>${sub}</small></span>
      <a href="${url}" target="_blank" rel="noopener" aria-label="Open ${title}">${icon('open_in_new', 16)}</a></div>`;
  const mini = (v, l) => `<div class="ds-mini"><b>${v}</b><small>${l}</small></div>`;
  const compact = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${n}`;
  const LEVELS = ['#161B22', '#0E4429', '#006D32', '#26A641', '#39D353'];

  const load = () => {
    gh.innerHTML = loading('Fetching GitHub…');
    lc.innerHTML = loading('Fetching LeetCode…');
    githubStats().then(s => {
      if (!alive) return;
      const url = `https://github.com/${GITHUB_USER}`;
      if (!s) { gh.innerHTML = error('GitHub stats unavailable right now', url); return; }
      // Columns of 7 (Sun..Sat), newest week on the right.
      const weeks = [];
      let col = new Array(7).fill(null);
      for (const d of s.days) {
        const r = d.date.getDay();
        col[r] = d;
        if (r === 6) { weeks.push(col); col = new Array(7).fill(null); }
      }
      if (col.some(Boolean)) weeks.push(col);
      gh.innerHTML = `<div class="ds-card">
        ${header('code', '#E6EDF3', 'GitHub', `@${GITHUB_USER}`, url)}
        <div class="ds-minis">${mini(s.totalContributions, 'contributions')}${mini(s.publicRepos, 'repos')}${mini(s.followers, 'followers')}</div>
        <div class="ds-heat"><div class="ds-heat-in">${weeks.map(w => `<div class="ds-wk">${w.map(d => d
          ? `<i style="background:${LEVELS[Math.max(0, Math.min(4, d.level))]}" title="${d.count} contribution${d.count === 1 ? '' : 's'} · ${d.date.getDate()}/${d.date.getMonth() + 1}/${d.date.getFullYear()}"></i>`
          : '<i class="none"></i>').join('')}</div>`).join('')}</div></div>
        <div class="ds-legend">Less ${LEVELS.map(c => `<i style="background:${c}"></i>`).join('')} More</div>
      </div>`;
      const heat = gh.querySelector('.ds-heat');
      heat.scrollLeft = heat.scrollWidth;
    });
    leetStats().then(s => {
      if (!alive) return;
      const url = `https://leetcode.com/u/${LEETCODE_USER}/`;
      if (!s) { lc.innerHTML = error('LeetCode stats unavailable right now', url); return; }
      const total = s.totalEasy + s.totalMedium + s.totalHard;
      const frac = total > 0 ? s.totalSolved / total : 0;
      const bar = (label, solved, tot, color) => `
        <div class="ds-bar"><span style="color:${color}">${label}</span>
          <span class="ds-track"><i style="background:${color};--w:${tot > 0 ? (solved / tot) * 100 : 0}%"></i></span>
          <small>${solved}/${tot}</small></div>`;
      const C = 2 * Math.PI * 43;
      lc.innerHTML = `<div class="ds-card">
        ${header('terminal', '#FFC01E', 'LeetCode', `@${LEETCODE_USER}`, url)}
        <div class="ds-lc-row">
          <div class="ds-ring">
            <svg viewBox="0 0 96 96" width="96" height="96">
              <defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00B8A3"/><stop offset=".5" stop-color="#FFC01E"/><stop offset="1" stop-color="#FF375F"/></linearGradient></defs>
              <circle cx="48" cy="48" r="43" fill="none" stroke="#30363D" stroke-width="6"/>
              <circle class="ring-arc" cx="48" cy="48" r="43" fill="none" stroke="url(#ringg)" stroke-width="6" stroke-linecap="round"
                transform="rotate(-90 48 48)" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="--off:${C * (1 - frac)}"/>
            </svg>
            <span><b>${s.totalSolved}</b><small>solved</small></span>
          </div>
          <div class="ds-bars">${bar('Easy', s.easySolved, s.totalEasy, '#00B8A3')}${bar('Med', s.mediumSolved, s.totalMedium, '#FFC01E')}${bar('Hard', s.hardSolved, s.totalHard, '#FF375F')}</div>
        </div>
        <div class="ds-minis">${mini(`🔥 ${s.currentStreak}`, 'day streak')}${mini(s.activeDays, 'active days')}${s.ranking > 0 ? mini(`#${compact(s.ranking)}`, 'ranking') : ''}</div>
      </div>`;
    });
  };
  el.addEventListener('click', e => { if (e.target.closest('.ds-retry')) load(); });
  load();
  return { el, destroy() { alive = false; } };
}

// ================================================================== terminal
const T = { green: '#39D353', blue: '#58A6FF', yellow: '#F2CC60', red: '#FF7B72', purple: '#BC8CFF', fg: '#E6EDF3', dim: '#8B949E' };
const COMMANDS = ['help', 'whoami', 'skills', 'projects', 'experience', 'education', 'achievements', 'socials',
  'resume', 'github', 'leetcode', 'neofetch', 'clear', 'date', 'pwd', 'ls', 'exit'];

function terminal(os) {
  const el = div('app terminal');
  el.innerHTML = `
    <div class="term-out" aria-live="polite"></div>
    <form class="term-in">
      <span class="term-ps"><span style="color:${T.green};font-weight:600">atharva@portfolio</span>:<span style="color:${T.blue}">~</span>$&nbsp;</span>
      <input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command">
      <button type="button" class="hist up" aria-label="Previous command">${icon('keyboard_arrow_up', 18)}</button>
      <button type="button" class="hist down" aria-label="Next command">${icon('keyboard_arrow_down', 18)}</button>
    </form>`;
  const out = el.querySelector('.term-out');
  const input = el.querySelector('input');
  const history = [];
  let hi = -1;
  const timers = new Set();
  const S = (text, color = T.fg, bold = false) => ({ text, color, bold });
  const spanHtml = s => `<span style="color:${s.color}${s.bold ? ';font-weight:700' : ''}">${esc(s.text)}</span>`;
  const scrollDown = () => { out.scrollTop = out.scrollHeight; };

  const print = (spans, typewriter = false) => {
    const line = document.createElement('div');
    line.className = 'term-line';
    out.appendChild(line);
    if (!typewriter) { line.innerHTML = spans.map(spanHtml).join(''); scrollDown(); return; }
    const total = spans.reduce((n, s) => n + s.text.length, 0);
    let visible = 0;
    const id = setInterval(() => {
      visible = Math.min(total, visible + 3);
      let rem = visible, html = '';
      for (const s of spans) {
        if (rem <= 0) break;
        html += spanHtml(s.text.length <= rem ? s : { ...s, text: s.text.slice(0, rem) });
        rem -= s.text.length;
      }
      line.innerHTML = html;
      scrollDown();
      if (visible >= total) { clearInterval(id); timers.delete(id); }
    }, 8);
    timers.add(id);
  };
  const helpRow = (c, d) => [S(`  ${c.padEnd(14)}`, T.green), S(`${d}\n`, T.dim)];

  const neofetch = () => {
    const line = document.createElement('div');
    line.className = 'term-line neo';
    out.appendChild(line);
    const uptime = (new Date().getFullYear() - 2005) - 1;
    const info = [
      [S('Atharva Jagtap', T.green, true)], [S('─────────────────', T.dim)],
      [S('OS: ', T.yellow), S('AtharvaOS 2.0')], [S('Role: ', T.yellow), S('Engineer — builds anything')],
      [S('Heart: ', T.yellow), S('backend · Java')], [S('Uptime: ', T.yellow), S(`${uptime} years`)],
      [S('Location: ', T.yellow), S('Pune, India')],
    ];
    let frame = 0;
    const draw = () => {
      const sway = frame % 2 === 0;
      const art = [
        [sway ? '      ( (' : '       ) )', T.dim], [sway ? '       ) )' : '      ( (', T.dim],
        ['   ▄▄▄▄▄▄▄▄▄▄', T.purple], ['   ██████████─┐', T.purple], ['   ██████████ │', T.purple],
        ['   ██████████─┘', T.purple], ['    ▀▀▀▀▀▀▀▀', T.purple],
      ];
      line.innerHTML = art.map(([a, c], i) => spanHtml(S(a.padEnd(19), c)) + info[i].map(spanHtml).join('') + '\n').join('');
      frame++;
    };
    draw();
    scrollDown();
    const id = setInterval(draw, 600);
    timers.add(id);
  };

  const javaHello = () => print([
    S('Compiling ceremony... done.\n', T.dim), S('Hello, World!\n', T.green, true),
    S('(one class and one method just\n', T.dim), S(' to print a line. worth it.)\n', T.dim)], true);

  const prompt = cmd => print([S('atharva@portfolio', T.green, true), S(':'), S('~', T.blue), S('$ '), S(cmd)]);

  const run = raw => {
    const cmd = raw.toLowerCase();
    switch (cmd) {
      case 'help':
        print([S('Available commands:\n\n', T.yellow),
          ...helpRow('whoami', 'who is this guy?'), ...helpRow('skills', 'tech I work with'),
          ...helpRow('projects', 'things I have built'), ...helpRow('experience', 'where I have worked'),
          ...helpRow('education', 'where I studied'), ...helpRow('achievements', 'hackathon wins & more'),
          ...helpRow('socials', 'find me online'), ...helpRow('resume', 'open my resume'),
          ...helpRow('github', 'open my GitHub'), ...helpRow('leetcode', 'open my LeetCode'),
          ...helpRow('neofetch', 'system info'), ...helpRow('clear', 'clear the terminal'),
          S('\nPro tip: try ', T.dim), S('sudo hire-me\n', T.red),
          S('Rumor: this shell runs on the JVM.\n', T.dim), S('       try ', T.dim), S('java -version\n', T.yellow)]);
        break;
      case 'whoami':
        print([S('Atharva Jagtap', T.blue, true), S('  ·  Computer Engineering @ DYPCOE, Pune\n', T.dim),
          S('An engineer who builds end-to-end — backend at\n'), S('heart (Java · Spring Boot · microservices),\n'),
          S('with React & Flutter on top.\n\n'), S('try ', T.dim), S('skills', T.green), S(', ', T.dim),
          S('projects', T.green), S(' or ', T.dim), S('experience', T.green), S(' for the details.\n', T.dim)], true);
        break;
      case 'skills': {
        const cs = [T.green, T.blue, T.yellow, T.purple];
        print([S('$ ls ~/skills\n', T.dim),
          ...SKILLS.map((s, i) => S(`${s.name.padEnd(18)}${(i + 1) % 3 === 0 ? '\n' : ''}`, cs[i % 4])), S('\n')]);
        break;
      }
      case 'projects':
        print([S('~/projects (full-stack)\n', T.yellow, true),
          ...JAVA_PROJECTS.flatMap(p => [S('  ▸ ', T.green), S(`${p.title}\n`, T.fg, true), S(`    ${p.tech.slice(0, 5).join(' · ')}\n`, T.dim)]),
          S('\n~/projects (flutter)\n', T.yellow, true),
          ...FLUTTER_PROJECTS.flatMap(p => [S('  ▸ ', T.green), S(`${p.title}\n`, T.fg, true), S(`    ${p.tech.join(' · ')}\n`, T.dim)]),
          S('\nOpen the '), S('Projects', T.blue), S(' app for full details.\n', T.dim)]);
        break;
      case 'experience':
        print([...EXPERIENCE.flatMap(j => [S(`▸ ${j.title}`, T.blue, true), S(` @ ${j.company}\n`),
          S(`  ${j.start} — ${j.end} · ${j.location}\n`, T.dim)]), S('\n')]);
        break;
      case 'education':
        print([...EDUCATION.flatMap(e => [S(`▸ ${e.title}\n`, T.blue, true), S(`  ${e.company}\n`),
          S(`  ${e.start} — ${e.end} · ${e.grade}\n`, T.dim)]), S('\n')]);
        break;
      case 'achievements':
        print([...ACHIEVEMENTS.flatMap(a => [S(`🏆 ${a.rank != null ? `#${a.rank} ` : ''}${a.title}\n`, T.yellow, true),
          S(`   ${a.project ? `${a.project} · ` : ''}${a.date}${a.org ? ` · ${a.org}` : ''}${a.prize ? ` · ${a.prize}` : ''}\n`, T.dim)]), S('\n')]);
        break;
      case 'socials': case 'contact':
        print([S('GitHub    ', T.yellow), S(`${LINKS.github}\n`, T.blue), S('LinkedIn  ', T.yellow), S(`${LINKS.linkedin}\n`, T.blue),
          S('X         ', T.yellow), S(`${LINKS.twitter}\n`, T.blue), S('YouTube   ', T.yellow), S(`${LINKS.youtube}\n`, T.blue),
          S('Email     ', T.yellow), S(`${EMAIL}\n`, T.blue)]);
        break;
      case 'resume': print([S('Opening resume...\n', T.green)]); openLink(LINKS.resume); break;
      case 'github': print([S('Opening GitHub...\n', T.green)]); openLink(LINKS.github); break;
      case 'leetcode': print([S('Opening LeetCode...\n', T.green)]); openLink(LINKS.leetcode); break;
      case 'neofetch': neofetch(); break;
      case 'java': case 'java -version': case 'java --version':
        print([S('openjdk version "21" LTS\n'), S('Atharva Runtime Environment\n'), S('(build 21+chai, Pune HotSpot VM)\n', T.dim),
          S('\n// write once, love forever ☕\n', T.green)]);
        break;
      case 'javac': print([S('javac: nothing to compile.\n'), S('prod is already perfect.\n', T.dim)]); break;
      case 'psvm': javaHello(); break;
      case 'spring': case 'spring boot':
        print([S('@SpringBootApplication\n', T.yellow), S('Started AtharvaApp in 0.042s\n', T.green), S('(the JVM warmed up years ago)\n', T.dim)]);
        break;
      case 'coffee': case 'chai': case 'brew':
        print([S('brewing java... '), S('████████ done ☕\n', T.green), S('0 NullPointerExceptions today.\n', T.dim)], true);
        break;
      case 'gc':
        print([S('System.gc() requested...\n'), S('freed 0 bytes.\n', T.yellow), S('(everything here is a strong reference)\n', T.dim)]);
        break;
      case 'sudo rm -rf /': case 'rm -rf /':
        print([S("rm: refusing to remove '/'\n", T.red), S('nice try. this portfolio is\n'), S('garbage-collected, not deleted.\n')]);
        break;
      case 'sudo hire-me': case 'hire-me': case 'sudo hire me':
        print([S('[sudo] password for recruiter: '), S('********\n', T.dim), S('Access granted ✔\n', T.green, true),
          S('Initializing onboarding sequence...\n'), S('█████████████████████ 100%\n', T.green),
          S('Great choice! Reach me at '), S(`${EMAIL}\n`, T.blue)], true);
        break;
      case 'fireworks': case 'diwali':
        SkyEvents.fireworksUntil = SkyEvents.now + 30;
        print([S('lighting up the sky... '), S('🎆\n', T.yellow), S('(watch the sky beside the phone for 30s)\n', T.dim)], true);
        break;
      case 'clear': out.innerHTML = ''; timers.forEach(clearInterval); timers.clear(); break;
      case 'date': print([S(`${new Date().toString()}\n`)]); break;
      case 'pwd': print([S('/home/atharva/portfolio\n')]); break;
      case 'ls':
        print([S('about  ', T.blue), S('skills  ', T.blue), S('projects  ', T.blue), S('experience  ', T.blue),
          S('achievements  ', T.blue), S('resume.pdf\n', T.green)]);
        break;
      case 'exit': os.home(); break;
      default: {
        const m = raw.match(/^system\.out\.println\s*\((.*)\)\s*;?\s*$/i);
        if (m) {
          let msg = m[1].trim();
          if (msg.length >= 2 && msg.startsWith('"') && msg.endsWith('"')) msg = msg.slice(1, -1);
          print([S(`${msg}\n`), S('// verbose? yes. reliable? also yes.\n', T.dim)]);
        } else if (cmd.startsWith('echo ')) {
          print([S(`${raw.slice(5)}\n`)]);
        } else if (cmd === 'mvn' || cmd.startsWith('mvn ')) {
          print([S('[INFO] ', T.blue), S('Scanning for projects...\n'), S('[INFO] ', T.blue), S('Downloading the internet... ☕\n'),
            S('[WARNING] ', T.yellow), S('47 deps you will never use\n'), S('[INFO] ', T.blue), S('────────────────────\n', T.dim),
            S('[INFO] ', T.blue), S('BUILD SUCCESS\n', T.green, true), S('[INFO] ', T.blue), S('────────────────────\n', T.dim),
            S('[INFO] ', T.blue), S('Total time: one chai break\n')], true);
        } else if (cmd.startsWith('public static void main')) {
          javaHello();
        } else if (cmd.startsWith('java ')) {
          print([S('did you mean ', T.dim), S('java -version', T.yellow), S('? (yes, you did)\n', T.dim)]);
        } else {
          print([S('command not found: ', T.red), S(`${cmd}\n`), S('Type ', T.dim), S('help', T.yellow), S(' for available commands.\n', T.dim)]);
        }
      }
    }
  };

  const setInput = v => { input.value = v; input.setSelectionRange(v.length, v.length); };
  const navigate = d => {
    if (!history.length) return;
    hi = Math.max(0, Math.min(history.length, hi + d));
    setInput(hi < history.length ? history[hi] : '');
  };
  const autocomplete = () => {
    const prefix = input.value.trimStart().toLowerCase();
    if (!prefix) return;
    const matches = COMMANDS.filter(c => c.startsWith(prefix));
    if (!matches.length) return;
    if (matches.length === 1) { setInput(matches[0]); return; }
    let common = matches[0];
    for (const w of matches.slice(1)) while (!w.startsWith(common)) common = common.slice(0, -1);
    if (common.length > prefix.length) setInput(common);
    else print([...matches.map(m => S(m.padEnd(14), T.green)), S('\n')]);
  };

  el.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const cmd = input.value.trim();
    input.value = '';
    if (!cmd) return;
    history.push(cmd);
    hi = history.length;
    prompt(cmd);
    run(cmd);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') { e.preventDefault(); navigate(-1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); navigate(1); }
    else if (e.key === 'Tab') { e.preventDefault(); autocomplete(); }
  });
  el.querySelector('.hist.up').addEventListener('click', () => navigate(-1));
  el.querySelector('.hist.down').addEventListener('click', () => navigate(1));
  el.addEventListener('click', e => { if (!e.target.closest('a,button') && !getSelection().toString()) input.focus({ preventScroll: true }); });

  // banner
  print([S('  ▄▀█ ░░█\n', T.purple), S('  █▀█ █▄█  ', T.purple), S('atharva@portfolio\n', T.green), S('  ─────────────────────────\n', T.dim)]);
  print([S('Welcome to '), S('AtharvaOS Terminal', T.blue), S(' v2.0\n'), S('Type ', T.dim), S('help', T.yellow), S(' to see available commands.\n', T.dim)]);
  if (matchMedia('(pointer: fine)').matches) setTimeout(() => input.focus({ preventScroll: true }), 400);
  return { el, destroy() { timers.forEach(clearInterval); } };
}
