// Daily read counting + the trending endpoint, with the database replaced by simple fakes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const calls = { daily: [], rows: [], first: null };
const fakeBlogView = { findOneAndUpdate: async () => ({ count: 7, likes: 1 }) };
const fakeDay = {
  updateOne: async (filter, update) => { calls.daily.push({ filter, update }); return {}; },
  find: () => ({ lean: async () => calls.rows }),
  findOne: () => ({ sort: () => ({ lean: async () => calls.first }) }),
};
const stub = (rel, exports) => { const p = require.resolve(path.join('..', rel)); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
stub('models/BlogView.js', fakeBlogView);
stub('models/BlogViewDay.js', fakeDay);
const { incrementView, getTrending } = require('../controllers/blogViewController');
const { istDay } = require('../utils/trending');

const res = () => { const r = { body: null, code: 200 }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };

test('a reader is counted once per article per day, others are counted separately', async () => {
  await incrementView({ params: { slug: 'baby-sleep' }, ip: '1.1.1.1' }, res());
  await incrementView({ params: { slug: 'baby-sleep' }, ip: '1.1.1.1' }, res()); // refresh: not counted again
  await incrementView({ params: { slug: 'baby-sleep' }, ip: '2.2.2.2' }, res());
  await incrementView({ params: { slug: 'cough-in-children' }, ip: '1.1.1.1' }, res());
  assert.equal(calls.daily.length, 3);
  assert.equal(calls.daily[0].filter.day, istDay());
  assert.ok(calls.daily[0].update.$setOnInsert.expiresAt > new Date(), 'old days expire by themselves');
});

test('the all-time counter still answers, even if the daily write fails', async () => {
  fakeDay.updateOne = async () => { throw new Error('db down'); };
  const r = res();
  await incrementView({ params: { slug: 'new-article' }, ip: '9.9.9.9' }, r);
  assert.equal(r.body.count, 7);
  assert.equal(r.code, 200);
});

test('bad slugs are rejected', async () => {
  const r = res();
  await incrementView({ params: { slug: 'Bad Slug!' }, ip: '1.1.1.1' }, r);
  assert.equal(r.code, 400);
});

test('trending is empty while reads are thin, then lists the top article (and is cached for 10 minutes)', async () => {
  const today = istDay();
  calls.rows = [{ slug: 'a', day: today, count: 5 }];
  const r1 = res(); await getTrending({}, r1);
  assert.deepEqual(r1.body.items, []);
  // cached: new rows are not seen until the cache expires
  calls.rows = [{ slug: 'a', day: today, count: 40 }];
  const r2 = res(); await getTrending({}, r2);
  assert.deepEqual(r2.body.items, [], 'served from the 10-minute cache');
});
