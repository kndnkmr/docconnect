// ============================================
// WhatsApp channel posts: no repeats + reminder timing
// ============================================
// No database: the ChannelPost model is stubbed.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';
const ChannelPost = require('../models/ChannelPost');
const cp = require('../utils/channelPosts');
// IST = UTC + 5:30. 10 Dec 2026: 07:00 IST = 01:30Z, 09:00 IST = 03:30Z, 19:00 IST = 13:30Z.
const EARLY = new Date('2026-12-10T01:30:00Z');
const MORNING = new Date('2026-12-10T03:30:00Z');
const EVENING = new Date('2026-12-10T13:30:00Z');
const DAY = '2026-12-10';
test('istDay uses India time (late evening UTC is already tomorrow in IST)', () => {
  assert.equal(cp.istDay(new Date('2026-12-10T19:00:00Z')), '2026-12-11');
  assert.equal(cp.istDay(MORNING), DAY);
});
test('reminder: nothing before 8 AM, "morning" from 8, "evening" from 6 PM', () => {
  assert.equal(cp.reminderDue(EARLY, null), null);
  assert.equal(cp.reminderDue(MORNING, null), 'morning');
  assert.equal(cp.reminderDue(EVENING, null), 'evening');
});
test('reminder: stops once today is posted, and never repeats a slot', () => {
  assert.equal(cp.reminderDue(MORNING, { lastPostedDay: DAY }), null);
  assert.equal(cp.reminderDue(EVENING, { lastPostedDay: DAY }), null);
  assert.equal(cp.reminderDue(MORNING, { reminders: { morning: DAY } }), null);
  assert.equal(cp.reminderDue(EVENING, { reminders: { morning: DAY } }), 'evening');
  assert.equal(cp.reminderDue(EVENING, { reminders: { morning: DAY, evening: DAY } }), null);
  // yesterday's post does not count for today
  assert.equal(cp.reminderDue(MORNING, { lastPostedDay: '2026-12-09' }), 'morning');
});
test('a skipped day (nothing posted yesterday) does not block today', () => {
  assert.equal(cp.reminderDue(MORNING, { lastPostedDay: '2026-12-01', reminders: { morning: '2026-12-09', evening: '2026-12-09' } }), 'morning');
});
test('findRepeat: same key, same article, or the same post sent again on purpose', () => {
  const posts = [{ key: 'tip:3', slug: 'yoga-guide' }, { key: 'article:sleep-guide', slug: 'sleep-guide' }, { key: 'tip:9@1760000000000', slug: '' }];
  assert.ok(cp.findRepeat(posts, { key: 'tip:3', slug: '' }));
  assert.ok(cp.findRepeat(posts, { key: 'article:yoga-guide', slug: 'yoga-guide' }), 'a tip that linked the article counts');
  assert.ok(cp.findRepeat(posts, { key: 'tip:9', slug: '' }), 'a forced resend still counts as sent');
  assert.equal(cp.findRepeat(posts, { key: 'tip:4', slug: 'other' }), null);
  assert.equal(cp.findRepeat([], { key: 'tip:1' }), null);
});
test('badEntry rejects odd keys and slugs', () => {
  assert.equal(cp.badEntry({ key: 'tip:12', slug: '' }), '');
  assert.equal(cp.badEntry({ key: 'article:good-slug-1', slug: 'good-slug-1' }), '');
  assert.ok(cp.badEntry({ key: 'tip:' }));
  assert.ok(cp.badEntry({ key: 'article:Bad Slug' }));
  assert.ok(cp.badEntry({ key: 'tip:1', slug: '../x' }));
  assert.ok(cp.badEntry({ key: '$where' }));
});
let calls;
beforeEach(() => { calls = []; });
test('record: a first post is saved and today is marked posted', async () => {
  ChannelPost.findOneAndUpdate = (filter, update, opts) => { calls.push({ filter, update, opts }); return { lean: async () => ({ posts: [{ key: 'tip:1', kind: 'tip', day: DAY }], lastPostedDay: DAY }) }; };
  const r = await cp.record({ key: 'tip:1', kind: 'tip', now: MORNING });
  assert.equal(r.status, 200);
  assert.equal(r.postedToday, true);
  assert.equal(calls[0].update.$set.lastPostedDay, DAY);
  assert.ok(calls[0].filter.posts.$not, 'the repeat guard is part of the database filter');
});
test('record: a repeat (database says duplicate) gives 409 and changes nothing', async () => {
  ChannelPost.findOneAndUpdate = () => ({ lean: async () => { const e = new Error('dup'); e.code = 11000; throw e; } });
  ChannelPost.findById = () => ({ lean: async () => ({ posts: [{ key: 'tip:1', kind: 'tip', day: DAY }], lastPostedDay: DAY }) });
  const r = await cp.record({ key: 'tip:1', kind: 'tip', now: MORNING });
  assert.equal(r.status, 409);
  assert.match(r.message, /already sent/);
});
test('record: sending again on purpose (force) skips the guard and gets a new key', async () => {
  ChannelPost.findOneAndUpdate = (filter, update) => { calls.push({ filter, update }); return { lean: async () => ({ posts: [], lastPostedDay: DAY }) }; };
  await cp.record({ key: 'article:a-b', slug: 'a-b', kind: 'article', force: true, now: MORNING });
  assert.equal(calls[0].filter.posts, undefined);
  assert.match(calls[0].update.$push.posts.key, /^article:a-b@\d+$/);
});
test('record: a skip never marks today as posted', async () => {
  ChannelPost.findOneAndUpdate = (filter, update) => { calls.push({ update }); return { lean: async () => ({ posts: [], lastPostedDay: '' }) }; };
  await cp.record({ key: 'tip:2', kind: 'skip', now: MORNING });
  assert.equal(calls[0].update.$set, undefined);
});
test('record: invalid input is a 400 and touches no database', async () => {
  ChannelPost.findOneAndUpdate = () => { throw new Error('should not be called'); };
  assert.equal((await cp.record({ key: 'nope', kind: 'tip' })).status, 400);
  assert.equal((await cp.record({ key: 'tip:1', kind: 'hack' })).status, 400);
});
test('seed: adds only what is not already recorded', async () => {
  let pushed = null;
  ChannelPost.findById = () => ({ lean: async () => ({ posts: [{ key: 'tip:1', slug: '' }] }) });
  ChannelPost.updateOne = async (f, u) => { pushed = u.$push.posts.$each; return {}; };
  const r = await cp.seed([{ key: 'tip:1' }, { key: 'tip:2' }, { key: 'tip:3', slug: 'x' }, { key: 'tip:4', slug: 'x' }], MORNING);
  assert.equal(r.added, 2);
  assert.deepEqual(pushed.map((p) => p.key), ['tip:2', 'tip:3']);
  assert.ok(pushed.every((p) => p.seed === true));
});
test('undo: removes the last entry and rewinds "posted today" to the last real post', async () => {
  let set = null;
  ChannelPost.findById = () => ({ lean: async () => ({ posts: [
    { key: 'tip:1', kind: 'tip', day: '2026-12-09' }, { key: 'tip:2', kind: 'tip', day: DAY },
  ], lastPostedDay: DAY }) });
  ChannelPost.findOneAndUpdate = (f, u) => { set = u.$set; return { lean: async () => ({ posts: u.$set.posts, lastPostedDay: u.$set.lastPostedDay }) }; };
  const r = await cp.undo();
  assert.equal(set.posts.length, 1);
  assert.equal(set.lastPostedDay, '2026-12-09');
  assert.equal(r.postedToday, false);
});
