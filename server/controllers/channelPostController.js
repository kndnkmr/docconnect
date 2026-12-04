// Admin → WhatsApp tab: what has been posted to the channel (see utils/channelPosts.js).
const cp = require('../utils/channelPosts');
const send = (res, r) => { const { status, ...body } = r; res.status(status).json(body); };
const fail = (res, e, what) => { console.error(`[channel-posts] ${what}:`, e.message); res.status(500).json({ message: 'Something went wrong. Please try again.' }); };
const getChannelPosts = async (req, res) => {
  try { res.json(cp.view(await cp.getState())); } catch (e) { fail(res, e, 'get'); }
};
// body: { key, slug?, kind: 'tip'|'article', force? }
const markChannelPosted = async (req, res) => {
  try {
    const { key, slug, kind, force } = req.body || {};
    if (kind === 'skip') return res.status(400).json({ message: 'Use the skip button' });
    send(res, await cp.record({ key, slug, kind, force: force === true }));
  } catch (e) { fail(res, e, 'post'); }
};
// body: { key, slug? }: never offered again, today is NOT counted as posted
const skipChannelPost = async (req, res) => {
  try { send(res, await cp.record({ key: (req.body || {}).key, slug: (req.body || {}).slug, kind: 'skip' })); } catch (e) { fail(res, e, 'skip'); }
};
const undoChannelPost = async (req, res) => {
  try { send(res, await cp.undo()); } catch (e) { fail(res, e, 'undo'); }
};
// body: { items: [{ key, slug? }] }: "I already posted these before"
const seedChannelPosts = async (req, res) => {
  try { send(res, await cp.seed((req.body || {}).items)); } catch (e) { fail(res, e, 'seed'); }
};
module.exports = { getChannelPosts, markChannelPosted, skipChannelPost, undoChannelPost, seedChannelPosts };
