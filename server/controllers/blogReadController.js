// ============================================
// Blog reading depth - anonymous counters
// ============================================
// POST /api/blog-reads/:slug   (public; sent once per page view when the reader leaves)
//   body (text/plain JSON so a browser beacon needs no CORS preflight):
//   { depth: 0-100, secs: 0-900, lang: 'en'|'hi'|'te', src: 'search'|..., doc: true|false }
// GET /api/admin/blog-reads?days=30  (admin only) → per-article reading summary
const crypto = require('crypto');
const BlogReadDay = require('../models/BlogReadDay');
const { istDay } = require('../utils/trending');
const { toIncrements, summarize } = require('../utils/readStats');
const SLUG_RE = /^[a-z0-9-]{1,120}$/;
const KEEP_DAYS = 180;

// Soft abuse guard: at most 120 beacons per hour per network address. The address is only
// held in memory as a one-way hash, and forgotten after an hour.
const hourly = new Map();
let hourStamp = 0;
function allowed(req) {
  const hour = Math.floor(Date.now() / 3600000);
  if (hour !== hourStamp) { hourly.clear(); hourStamp = hour; }
  const key = crypto.createHash('sha1').update(String(req.ip)).digest('hex');
  const n = (hourly.get(key) || 0) + 1;
  if (hourly.size > 100000) hourly.clear();
  hourly.set(key, n);
  return n <= 120;
}

const recordRead = async (req, res) => {
  try {
    const { slug } = req.params;
    if (!SLUG_RE.test(slug || '')) return res.status(400).end();
    if (!allowed(req)) return res.status(429).end();
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const t = toIncrements(body);
    if (!t) return res.status(400).end();
    const day = istDay();
    await BlogReadDay.updateOne(
      { slug, day, lang: t.lang, src: t.src },
      { $inc: t.inc, $setOnInsert: { expiresAt: new Date(Date.now() + KEEP_DAYS * 86400000) } },
      { upsert: true }
    );
    return res.status(204).end();
  } catch (error) {
    if (error.code !== 11000) console.error('[blog-reads] record error:', error.message);
    return res.status(204).end(); // never bother the reader
  }
};

// Admin: reading summary for the last N days (default 30, max 180).
const getReadingSummary = async (req, res) => {
  try {
    const days = Math.min(180, Math.max(1, parseInt(req.query.days, 10) || 30));
    const since = istDay(new Date(Date.now() - (days - 1) * 86400000));
    const rows = await BlogReadDay.aggregate([
      { $match: { day: { $gte: since } } },
      { $group: { _id: { slug: '$slug', lang: '$lang', src: '$src' }, opens: { $sum: '$opens' }, r25: { $sum: '$r25' }, r50: { $sum: '$r50' }, r75: { $sum: '$r75' }, fin: { $sum: '$fin' }, secs: { $sum: '$secs' }, doc: { $sum: '$doc' } } },
    ]);
    const flat = rows.map((r) => ({ slug: r._id.slug, lang: r._id.lang, src: r._id.src, opens: r.opens, r25: r.r25, r50: r.r50, r75: r.r75, fin: r.fin, secs: r.secs, doc: r.doc }));
    const first = await BlogReadDay.findOne({}, 'day -_id').sort({ day: 1 }).lean();
    return res.json({ days, since, firstDay: first ? first.day : null, ...summarize(flat) });
  } catch (error) {
    console.error('[blog-reads] summary error:', error.message);
    return res.status(500).json({ message: 'Could not load reading data' });
  }
};
module.exports = { recordRead, getReadingSummary };
