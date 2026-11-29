// Live GitHub + LeetCode numbers. LeetCode's GraphQL has no CORS for the
// browser, so it goes through the Cloudflare Worker proxy.

import { GITHUB_USER, LEETCODE_PROXY, LEETCODE_USER } from './data.js';

let leetCache = null;
function leetProfile() {
  if (!leetCache) {
    leetCache = fetch(`${LEETCODE_PROXY}/userProfile/${LEETCODE_USER}`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
    // Let a retry actually retry after a failure.
    leetCache.then(v => { if (!v) leetCache = null; });
  }
  return leetCache;
}

/** { 'unixSeconds': count } for the heatmap, or null. */
export async function leetCalendar() {
  const j = await leetProfile();
  if (!j || typeof j.submissionCalendar !== 'object') return null;
  return j.submissionCalendar;
}

function currentStreak(cal) {
  const active = new Set();
  for (const [k, v] of Object.entries(cal)) {
    if (v > 0) {
      const d = new Date(+k * 1000);
      active.add(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    }
  }
  const n = new Date();
  let day = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
  if (!active.has(day)) day -= 86400000;
  let s = 0;
  while (active.has(day) && s < 3650) { s++; day -= 86400000; }
  return s;
}

/** Third-party API values end up in innerHTML: only ever let numbers through. */
const num = v => (Number.isFinite(+v) ? +v : 0);

export async function leetStats() {
  const j = await leetProfile();
  if (!j || j.totalSolved == null) return null;
  const cal = j.submissionCalendar || {};
  return {
    totalSolved: num(j.totalSolved), easySolved: num(j.easySolved), totalEasy: num(j.totalEasy),
    mediumSolved: num(j.mediumSolved), totalMedium: num(j.totalMedium),
    hardSolved: num(j.hardSolved), totalHard: num(j.totalHard), ranking: num(j.ranking),
    currentStreak: currentStreak(cal),
    activeDays: Object.values(cal).filter(c => c > 0).length,
  };
}

export async function githubStats() {
  try {
    const profileP = fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers: { accept: 'application/vnd.github+json' } })
      .then(r => (r.ok ? r.json() : null)).catch(() => null);
    const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`);
    if (!res.ok) return null;
    const j = await res.json();
    const days = j.contributions.map(c => ({ date: new Date(c.date + 'T00:00:00'), count: num(c.count), level: num(c.level) }))
      .sort((a, b) => a.date - b.date);
    const total = (j.total && j.total.lastYear) ?? days.reduce((s, d) => s + d.count, 0);
    const p = await profileP;
    return { publicRepos: num(p && p.public_repos), followers: num(p && p.followers), totalContributions: num(total), days };
  } catch { return null; }
}
