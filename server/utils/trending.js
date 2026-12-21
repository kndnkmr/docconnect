// ============================================
// Trending helpers (pure functions, tested in tests/trending.test.js)
// ============================================
const IST_OFFSET_MS = 5.5 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

// Calendar day in India as "YYYY-MM-DD".
function istDay(date = new Date()) {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}
// The last n days ending today (newest first), e.g. lastDays(7) = today ... 6 days ago.
function lastDays(n, now = new Date()) {
  return Array.from({ length: n }, (_, i) => istDay(new Date(now.getTime() - i * DAY_MS)));
}

// rows: [{ slug, day, count }] covering the last 14 days (more is ignored).
// Returns { items: [{ slug, week, prev, rising }], hasHistory }.
//  - items: top `limit` articles by reads in the last 7 days, ONLY when the best one has at
//    least `min` reads (otherwise [] so the page shows nothing rather than a thin list);
//  - rising: clearly more reads than the 7 days before (needs a full earlier week of data,
//    so nothing is called "rising" in the first two weeks after launch).
function buildTrending(rows, { now = new Date(), min = 20, limit = 6, firstDay = null } = {}) {
  const thisWeek = new Set(lastDays(7, now));
  const prevWeek = new Set(lastDays(14, now).slice(7));
  const week = new Map(); const prev = new Map();
  for (const r of rows) {
    if (thisWeek.has(r.day)) week.set(r.slug, (week.get(r.slug) || 0) + (r.count || 0));
    else if (prevWeek.has(r.day)) prev.set(r.slug, (prev.get(r.slug) || 0) + (r.count || 0));
  }
  const hasHistory = !!firstDay && firstDay <= lastDays(14, now)[13];
  const ranked = [...week.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] < min) return { items: [], hasHistory };
  const items = ranked.slice(0, limit).map(([slug, w]) => {
    const p = prev.get(slug) || 0;
    return { slug, week: w, prev: p, rising: hasHistory && w >= 8 && w >= p * 1.5 && w - p >= 5 };
  });
  return { items, hasHistory };
}
module.exports = { istDay, lastDays, buildTrending };
