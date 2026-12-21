// Reading depth: safe counters from a beacon, and the admin summary maths.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { toIncrements, summarize } = require('../utils/readStats');

test('a beacon becomes safe counters; bad input is refused', () => {
  const t = toIncrements({ depth: 62, secs: 95, lang: 'hi', src: 'search', doc: true });
  assert.deepEqual(t.inc, { opens: 1, r25: 1, r50: 1, r75: 0, fin: 0, secs: 95, doc: 1 });
  assert.equal(toIncrements({ depth: 100, secs: 5, lang: 'en', src: 'direct' }).inc.fin, 1);
  assert.equal(toIncrements({ depth: 89, lang: 'en' }).inc.fin, 0, '90 percent counts as finished');
  assert.equal(toIncrements({ depth: 10, lang: 'fr' }), null, 'unknown language');
  assert.equal(toIncrements(null), null);
  assert.equal(toIncrements('x'), null);
});

test('forged numbers are clamped to one reader\'s worth', () => {
  const t = toIncrements({ depth: 99999, secs: 999999, lang: 'en', src: 'made-up', doc: 'yes' });
  assert.equal(t.src, 'other');
  assert.equal(t.inc.secs, 900);
  assert.equal(t.inc.opens, 1);
  assert.equal(t.inc.doc, 0);
  assert.equal(toIncrements({ depth: -5, secs: -9, lang: 'en' }).inc.r25, 0);
});

test('summary: per article, language and source, with percentages', () => {
  const rows = [
    { slug: 'a', lang: 'en', src: 'search', opens: 10, r25: 8, r50: 5, r75: 3, fin: 2, secs: 600, doc: 1 },
    { slug: 'a', lang: 'hi', src: 'whatsapp', opens: 10, r25: 9, r50: 7, r75: 5, fin: 4, secs: 1200, doc: 0 },
    { slug: 'b', lang: 'en', src: 'direct', opens: 4, r25: 1, r50: 0, r75: 0, fin: 0, secs: 40, doc: 0 },
  ];
  const s = summarize(rows);
  assert.deepEqual(s.articles.map((x) => x.slug), ['a', 'b']);
  assert.equal(s.articles[0].opens, 20);
  assert.equal(s.articles[0].finishPct, 30);
  assert.equal(s.articles[0].halfPct, 60);
  assert.equal(s.articles[0].avgSecs, 90);
  assert.equal(s.articles[0].doctorPct, 5);
  assert.equal(s.byLang.hi.finishPct, 40);
  assert.equal(s.bySrc.search.opens, 10);
  assert.equal(s.total.opens, 24);
});

// ---- the endpoint, with the database replaced by a fake ----
const updates = [];
const p = require.resolve(path.join('..', 'models/BlogReadDay.js'));
require.cache[p] = { id: p, filename: p, loaded: true, exports: { updateOne: async (f, u) => { updates.push({ f, u }); return {}; } } };
const { recordRead } = require('../controllers/blogReadController');
const res = () => { const r = { code: 0 }; r.status = (c) => { r.code = c; return r; }; r.end = () => r; return r; };

test('the endpoint stores one counter update per valid beacon and refuses bad ones', async () => {
  const ok = res();
  await recordRead({ params: { slug: 'baby-sleep' }, ip: '5.5.5.5', body: JSON.stringify({ depth: 80, secs: 40, lang: 'en', src: 'direct', doc: false }) }, ok);
  assert.equal(ok.code, 204);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].f.slug, 'baby-sleep');
  assert.equal(updates[0].u.$inc.r75, 1);
  const bad = res();
  await recordRead({ params: { slug: 'Bad Slug' }, ip: '5.5.5.5', body: '{}' }, bad);
  assert.equal(bad.code, 400);
  const junk = res();
  await recordRead({ params: { slug: 'baby-sleep' }, ip: '5.5.5.5', body: 'not json' }, junk);
  assert.equal(junk.code, 400);
  assert.equal(updates.length, 1);
});

test('one address is limited to 120 beacons an hour', async () => {
  let last;
  for (let i = 0; i < 125; i += 1) { last = res(); await recordRead({ params: { slug: 'x' }, ip: '7.7.7.7', body: JSON.stringify({ depth: 1, lang: 'en' }) }, last); }
  assert.equal(last.code, 429);
});
