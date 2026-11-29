// Cloudflare Worker: CORS proxy for leetcode.com/graphql
//
// Why: browsers block direct calls to leetcode.com/graphql (no CORS header).
// This Worker calls LeetCode server-side and re-serves the JSON with
// "Access-Control-Allow-Origin: *" so the portfolio web build can read it.
// Edge-cached 30 min so repeat visitors do not re-hit LeetCode.
//
// Deploy (dashboard, no CLI):
//   1. dash.cloudflare.com -> Workers and Pages -> Create -> Create Worker
//   2. Name it "leetcode-proxy", Deploy, then click "Edit code"
//   3. Select all, delete, paste this whole file, Deploy
//   4. Copy the URL: https://leetcode-proxy.<your-subdomain>.workers.dev
//   5. In lib/Services/dev_stats_api.dart set:
//        const String _kLeetcodeProxy = 'https://leetcode-proxy.<your-subdomain>.workers.dev';
//      Nothing else changes; the "/userProfile/<user>" path still works.

const LEETCODE = 'https://leetcode.com/graphql';

const QUERY =
  'query userStats($username: String!) {' +
  '  allQuestionsCount { difficulty count }' +
  '  matchedUser(username: $username) {' +
  '    profile { ranking }' +
  '    submitStatsGlobal { acSubmissionNum { difficulty count } }' +
  '    userCalendar { submissionCalendar streak totalActiveDays }' +
  '  }' +
  '}';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json' }, CORS, extra || {}),
  });
}

addEventListener('fetch', function (event) {
  event.respondWith(handle(event.request));
});

async function handle(request) {
  if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

  const url = new URL(request.url);
  // accepts /<user>, /userProfile/<user>, or /?user=<user>
  const username =
    url.searchParams.get('user') || url.pathname.split('/').filter(Boolean).pop();
  if (!username) return json({ error: 'missing username' }, 400);

  const cache = caches.default;
  const cacheKey = new Request('https://cache.local/leetcode/' + username);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const res = await fetch(LEETCODE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Referer': 'https://leetcode.com',
      'User-Agent': 'Mozilla/5.0 (leetcode-proxy)',
    },
    body: JSON.stringify({ query: QUERY, variables: { username: username } }),
  });
  if (!res.ok) return json({ error: 'leetcode ' + res.status }, 502);

  const payload = await res.json();
  const data = payload && payload.data;
  const m = data && data.matchedUser;
  if (!m) return json({ error: 'user not found' }, 404);

  const ac = {};
  m.submitStatsGlobal.acSubmissionNum.forEach(function (x) { ac[x.difficulty] = x.count; });
  const all = {};
  data.allQuestionsCount.forEach(function (x) { all[x.difficulty] = x.count; });

  const out = json({
    totalSolved: ac.All || 0,
    easySolved: ac.Easy || 0,
    totalEasy: all.Easy || 0,
    mediumSolved: ac.Medium || 0,
    totalMedium: all.Medium || 0,
    hardSolved: ac.Hard || 0,
    totalHard: all.Hard || 0,
    ranking: (m.profile && m.profile.ranking) || 0,
    submissionCalendar: JSON.parse((m.userCalendar && m.userCalendar.submissionCalendar) || '{}'),
    streak: (m.userCalendar && m.userCalendar.streak) || 0,
    totalActiveDays: (m.userCalendar && m.userCalendar.totalActiveDays) || 0,
  }, 200, { 'Cache-Control': 'public, max-age=1800' });

  await cache.put(cacheKey, out.clone());
  return out;
}
