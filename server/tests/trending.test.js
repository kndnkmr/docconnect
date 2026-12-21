// "Trending this week": day maths in India time, ranking, the minimum, and "rising".
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { istDay, lastDays, buildTrending } = require('../utils/trending');

const NOW = new Date('2026-12-21T10:00:00Z'); // 15:30 IST on 21 Dec

test('days are counted in India time (a read at 20:00 UTC is already tomorrow in IST)', () => {
  assert.equal(istDay(new Date('2026-12-21T20:00:00Z')), '2026-12-22');
  assert.equal(istDay(new Date('2026-12-21T10:00:00Z')), '2026-12-21');
  assert.deepEqual(lastDays(3, NOW), ['2026-12-21', '2026-12-20', '2026-12-19']);
});

const row = (slug, day, count) => ({ slug, day, count });

test('ranks by reads in the last 7 days and ignores older days', () => {
  const rows = [row('a', '2026-12-21', 15), row('a', '2026-12-18', 10), row('b', '2026-12-20', 30), row('c', '2026-12-10', 500)];
  const r = buildTrending(rows, { now: NOW, min: 20 });
  assert.deepEqual(r.items.map((x) => x.slug), ['b', 'a']);
  assert.equal(r.items[1].week, 25);
});

test('stays hidden until the best article has enough reads', () => {
  assert.deepEqual(buildTrending([row('a', '2026-12-21', 19)], { now: NOW, min: 20 }).items, []);
  assert.equal(buildTrending([row('a', '2026-12-21', 20)], { now: NOW, min: 20 }).items.length, 1);
  assert.deepEqual(buildTrending([], { now: NOW }).items, []);
});

test('shows at most 6 articles', () => {
  const rows = Array.from({ length: 10 }, (_, i) => row(`s${i}`, '2026-12-20', 30 - i));
  assert.equal(buildTrending(rows, { now: NOW }).items.length, 6);
});

test('"rising" needs a full earlier week of history and a clear jump', () => {
  const rows = [row('a', '2026-12-20', 40), row('a', '2026-12-10', 10), row('b', '2026-12-20', 30), row('b', '2026-12-10', 28)];
  const noHistory = buildTrending(rows, { now: NOW, min: 20, firstDay: '2026-12-19' });
  assert.equal(noHistory.items.some((x) => x.rising), false, 'nothing is "rising" right after launch');
  const withHistory = buildTrending(rows, { now: NOW, min: 20, firstDay: '2026-12-01' });
  assert.equal(withHistory.items.find((x) => x.slug === 'a').rising, true);
  assert.equal(withHistory.items.find((x) => x.slug === 'b').rising, false);
});
