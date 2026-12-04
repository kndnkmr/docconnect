// ============================================
// WhatsApp channel posts: no repeats + a phone reminder
// ============================================
// WhatsApp has no official way to post to a channel from code, so the admin
// taps Send. This file keeps the memory that makes that safe and easy:
//   - which posts / blog articles were already sent (never offered twice);
//   - a push reminder to the admin(s) at 8 AM IST, and again at 6 PM IST if
//     today's post is still not marked as posted.
// The post text is built in the browser (client/src/pages/admin/whatsappPosts.js).
const ChannelPost = require('../models/ChannelPost');
const KEY_RE = /^(tip:\d{1,3}|article:[a-z0-9-]{1,200})(@\d{10,14})?$/;
const SLUG_RE = /^[a-z0-9-]{1,200}$/;
const istDay = (now = new Date()) => new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10);
const istHour = (now = new Date()) => new Date(now.getTime() + 330 * 60000).getUTCHours();
// Which reminder is due right now? 'morning' (from 8 AM), 'evening' (from
// 6 PM, replaces a missed morning one), or null. Pure.
function reminderDue(now, state) {
  const day = istDay(now);
  const h = istHour(now);
  const s = state || {};
  if (s.lastPostedDay === day) return null;
  const sent = s.reminders || {};
  if (h >= 18) return sent.evening === day ? null : 'evening';
  if (h >= 8) return sent.morning === day || sent.evening === day ? null : 'morning';
  return null;
}
// Find an earlier entry for the same key or the same blog article. Pure.
function findRepeat(posts, { key, slug }) {
  const base = (k) => String(k || '').split('@')[0];
  return (posts || []).find((p) => base(p.key) === base(key) || (slug && p.slug === slug)) || null;
}
// Validate one { key, slug } pair from the browser. Returns an error or ''.
function badEntry({ key, slug }) {
  if (!KEY_RE.test(String(key || ''))) return 'Invalid post key';
  if (slug && !SLUG_RE.test(String(slug))) return 'Invalid article';
  return '';
}
const view = (doc, now = new Date()) => {
  const d = doc || {};
  const day = istDay(now);
  return {
    posts: (d.posts || []).map((p) => ({ key: p.key, slug: p.slug, kind: p.kind, day: p.day, at: p.at, seed: !!p.seed })),
    lastPostedDay: d.lastPostedDay || '',
    postedToday: d.lastPostedDay === day,
    today: day,
  };
};
async function getState() {
  return ChannelPost.findById('state').lean();
}
// Record a post (or a skip). Refuses a repeat unless force is true.
async function record({ key, slug = '', kind, force = false, now = new Date() }) {
  const err = badEntry({ key, slug });
  if (err) return { status: 400, message: err };
  if (!['tip', 'article', 'skip'].includes(kind)) return { status: 400, message: 'Invalid kind' };
  const day = istDay(now);
  const entry = { key, slug: slug || '', kind, day, at: now };
  const filter = { _id: 'state' };
  if (!force) {
    const base = key.split('@')[0];
    filter.posts = { $not: { $elemMatch: { $or: [{ key: base }, ...(slug ? [{ slug }] : [])] } } };
  } else {
    entry.key = `${key.split('@')[0]}@${now.getTime()}`;
  }
  const update = { $push: { posts: entry } };
  if (kind !== 'skip') update.$set = { lastPostedDay: day };
  try {
    const doc = await ChannelPost.findOneAndUpdate(filter, update, { new: true, upsert: true, setDefaultsOnInsert: true }).lean();
    return { status: 200, ...view(doc, now) };
  } catch (e) {
    if (e && e.code === 11000) {
      const doc = await getState();
      return { status: 409, message: 'This one was already sent. Pick another.', ...view(doc, now) };
    }
    throw e;
  }
}
// Mark earlier tips / articles as "already sent" (one-off, so nothing repeats).
async function seed(items, now = new Date()) {
  const list = (Array.isArray(items) ? items : []).slice(0, 300);
  for (const it of list) { const err = badEntry(it || {}); if (err) return { status: 400, message: err }; }
  const doc = (await getState()) || { posts: [] };
  const fresh = [];
  for (const it of list) {
    if (findRepeat([...doc.posts, ...fresh], it)) continue;
    fresh.push({ key: it.key, slug: it.slug || '', kind: it.key.startsWith('tip:') ? 'tip' : 'article', day: istDay(now), at: now, seed: true });
  }
  if (fresh.length) await ChannelPost.updateOne({ _id: 'state' }, { $push: { posts: { $each: fresh } } }, { upsert: true });
  return { status: 200, added: fresh.length, ...view(await getState()) };
}
// Undo the most recent entry (a mis-tap).
async function undo() {
  const doc = await getState();
  if (!doc || !doc.posts.length) return { status: 200, ...view(doc) };
  const posts = doc.posts.slice(0, -1);
  const real = [...posts].reverse().find((p) => p.kind !== 'skip' && !p.seed);
  const lastPostedDay = real ? real.day : '';
  const next = await ChannelPost.findOneAndUpdate({ _id: 'state' }, { $set: { posts, lastPostedDay } }, { new: true }).lean();
  return { status: 200, ...view(next) };
}
// Runs every ~10 minutes (server.js). Pushes the reminder at most once per slot per day.
async function runChannelReminder(now = new Date()) {
  const state = await getState();
  const due = reminderDue(now, state);
  if (!due) return { skipped: true };
  const day = istDay(now);
  // Claim the slot first so two server instances can't both notify.
  const claim = await ChannelPost.updateOne(
    { _id: 'state', [`reminders.${due}`]: { $ne: day } },
    { $set: { [`reminders.${due}`]: day } },
    { upsert: false }
  );
  let claimed = claim.modifiedCount === 1;
  if (!state) {
    try { await ChannelPost.create({ _id: 'state', reminders: { [due]: day } }); claimed = true; } catch { claimed = false; }
  }
  if (!claimed) return { skipped: true };
  const User = require('../models/User');
  const { sendPushToUser } = require('./push');
  const admins = await User.find({ role: 'admin' }).select('_id').lean();
  const body = due === 'evening' ? "You haven't posted today's tip yet. Tap to send it." : "Today's WhatsApp post is ready. Tap to send it.";
  let delivered = 0;
  for (const a of admins) {
    delivered += await sendPushToUser(a._id, { title: '📣 WhatsApp channel post', body, url: '/admin?tab=whatsapp', tag: 'channel-post' }, { urgency: 'normal', TTL: 6 * 3600 });
  }
  return { sent: due, delivered };
}
module.exports = { istDay, istHour, reminderDue, findRepeat, badEntry, view, getState, record, seed, undo, runChannelReminder };
