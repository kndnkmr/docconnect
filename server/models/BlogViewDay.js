// ============================================
// BlogViewDay Model - reads per article per day (powers "Trending this week")
// ============================================
// One small document per (article, day), counting UNIQUE readers that day (the
// controller counts a reader once per article per day without storing who they
// are). Old days are removed automatically after 45 days (TTL index) so the
// collection stays tiny. The all-time total still lives in BlogView.
const mongoose = require('mongoose');
const blogViewDaySchema = new mongoose.Schema({
  slug: { type: String, required: true, trim: true },
  // Calendar day in India (IST), "YYYY-MM-DD".
  day: { type: String, required: true },
  count: { type: Number, default: 0, min: 0 },
  // MongoDB deletes the document after this moment (TTL index below).
  expiresAt: { type: Date, required: true }
});
blogViewDaySchema.index({ slug: 1, day: 1 }, { unique: true });
blogViewDaySchema.index({ day: 1 });
blogViewDaySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.model('BlogViewDay', blogViewDaySchema);
