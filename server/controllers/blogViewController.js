// ============================================
// Blog View Controller - view counter for blog articles
// ============================================
// Two public endpoints power the "reads" counter shown on each article:
//   GET  /api/blog-views/:slug   -> read the current count (no increment)
//   POST /api/blog-views/:slug   -> record one view, return the new count
//   GET  /api/blog-views         -> counts for ALL articles (for a future
//                                   "most read" list); optional.
//
// The atomic upsert + $inc means concurrent readers can't clobber each other's
// increments, and the counter document is created on first view (no seeding).
//
// Note on abuse: this is a public counter, so it can technically be inflated by
// scripted POSTs. That's acceptable for a soft "social proof" number on a blog.
// The frontend also throttles per browser (once per article per few hours) so a
// simple refresh doesn't pump the count. We deliberately keep this lightweight
// rather than building heavy bot protection for a vanity metric.

const crypto = require('crypto');
const BlogView = require('../models/BlogView');
const BlogViewDay = require('../models/BlogViewDay');
const { istDay, lastDays, buildTrending } = require('../utils/trending');

// ---- Daily reads (for "Trending this week") ----
// A reader counts ONCE per article per day: we remember a one-way hash of (IP + article + day)
// in memory only (never stored, never logged). A restart just forgets it, which at worst lets a
// reader be counted once more that day.
const seenToday = new Map(); // hash -> day
let seenDay = '';
function firstReadToday(req, slug, day) {
  if (seenDay !== day) { seenToday.clear(); seenDay = day; }
  const h = crypto.createHash('sha1').update(`${req.ip}|${slug}|${day}`).digest('hex');
  if (seenToday.has(h)) return false;
  if (seenToday.size > 200000) seenToday.clear(); // safety valve
  seenToday.set(h, day);
  return true;
}
const KEEP_DAYS = 45;

// Basic slug sanity check — matches the slug style used in blogData.js
// (lowercase letters, numbers, hyphens). Rejects anything else so the counter
// collection can't be spammed with arbitrary keys.
const SLUG_RE = /^[a-z0-9-]{1,120}$/;

// ============================================
// INCREMENT - record one view for an article
// Endpoint: POST /api/blog-views/:slug
// ============================================
const incrementView = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug || !SLUG_RE.test(slug)) {
      return res.status(400).json({ message: 'Invalid article slug' });
    }

    // Atomic upsert: create the counter if it's the article's first ever view,
    // otherwise bump it by one. Returns the updated document.
    const doc = await BlogView.findOneAndUpdate(
      { slug },
      { $inc: { count: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // Trending counts each reader once a day; a failure here never affects the reader.
    try {
      const day = istDay();
      if (firstReadToday(req, slug, day)) {
        await BlogViewDay.updateOne(
          { slug, day },
          { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + KEEP_DAYS * 86400000) } },
          { upsert: true }
        );
      }
    } catch (e) {
      if (e.code !== 11000) console.error('[blog-views] daily count error:', e.message);
    }
    return res.json({ slug, count: doc.count, likes: doc.likes || 0 });
  } catch (error) {
    // A duplicate-key race on first insert is harmless — treat as success-ish
    // by returning the current count if we can read it.
    console.error('[blog-views] increment error:', error.message);
    return res.status(500).json({ message: 'Could not record view' });
  }
};

// ============================================
// GET ONE - current count for an article (no increment)
// Endpoint: GET /api/blog-views/:slug
// ============================================
const getView = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug || !SLUG_RE.test(slug)) {
      return res.status(400).json({ message: 'Invalid article slug' });
    }

    const doc = await BlogView.findOne({ slug }).lean();
    return res.json({ slug, count: doc ? doc.count : 0, likes: doc ? (doc.likes || 0) : 0 });
  } catch (error) {
    console.error('[blog-views] get error:', error.message);
    return res.status(500).json({ message: 'Could not fetch view count' });
  }
};

// ============================================
// LIKE / UNLIKE - adjust the like count for an article
// Endpoint: POST /api/blog-views/:slug/like   body: { liked: true|false }
// ============================================
// The client remembers whether THIS browser has liked the article (so a person
// can toggle their own like on/off). We simply move the aggregate by +1 / -1
// accordingly, clamped at zero. This is a soft engagement counter, not a
// per-user record — matching the lightweight, privacy-friendly view counter.
const setLike = async (req, res) => {
  try {
    const { slug } = req.params;
    const liked = req.body && req.body.liked === true;

    if (!slug || !SLUG_RE.test(slug)) {
      return res.status(400).json({ message: 'Invalid article slug' });
    }

    if (liked) {
      // Add a like (create the doc if needed).
      const doc = await BlogView.findOneAndUpdate(
        { slug },
        { $inc: { likes: 1 } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
      return res.json({ slug, likes: doc.likes });
    }

    // Remove a like, but never below zero. Only decrement if there's a doc with
    // likes > 0; otherwise just report 0.
    const doc = await BlogView.findOneAndUpdate(
      { slug, likes: { $gt: 0 } },
      { $inc: { likes: -1 } },
      { new: true }
    );
    const likes = doc ? doc.likes : 0;
    return res.json({ slug, likes });
  } catch (error) {
    console.error('[blog-views] like error:', error.message);
    return res.status(500).json({ message: 'Could not update like' });
  }
};

// ============================================
// GET ALL - counts for every article (for a "most read" list)
// Endpoint: GET /api/blog-views
// ============================================
const getAllViews = async (req, res) => {
  try {
    const docs = await BlogView.find({}, 'slug count likes -_id').lean();
    // Return two { slug: n } maps — views and likes — easy for the client to
    // look up for the per-card badges and the "Most Read"/"Most Loved" lists.
    const counts = {};
    const likes = {};
    for (const d of docs) {
      counts[d.slug] = d.count || 0;
      likes[d.slug] = d.likes || 0;
    }
    return res.json({ counts, likes });
  } catch (error) {
    console.error('[blog-views] getAll error:', error.message);
    return res.status(500).json({ message: 'Could not fetch view counts' });
  }
};

// ============================================
// TRENDING - top articles by unique readers in the last 7 days
// Endpoint: GET /api/blog-views/trending   (public, cached 10 minutes)
// ============================================
// Returns { items: [{ slug, week, rising }] }. items is EMPTY until the best article has at
// least TRENDING_MIN reads in the week, so the page shows no thin or empty list.
const TRENDING_MIN = 20;
let trendingCache = { at: 0, data: { items: [] } };
const getTrending = async (req, res) => {
  try {
    if (Date.now() - trendingCache.at < 10 * 60 * 1000) return res.json(trendingCache.data);
    const days = lastDays(14);
    const [rows, first] = await Promise.all([
      BlogViewDay.find({ day: { $in: days } }, 'slug day count -_id').lean(),
      BlogViewDay.findOne({}, 'day -_id').sort({ day: 1 }).lean(),
    ]);
    const { items } = buildTrending(rows, { min: TRENDING_MIN, limit: 6, firstDay: first ? first.day : null });
    const data = { items: items.map(({ slug, week, rising }) => ({ slug, week, rising })) };
    trendingCache = { at: Date.now(), data };
    return res.json(data);
  } catch (error) {
    console.error('[blog-views] trending error:', error.message);
    return res.json({ items: [] }); // the page just hides the row
  }
};
module.exports = { incrementView, getView, getAllViews, setLike, getTrending };
