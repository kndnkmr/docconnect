// ============================================
// BlogReadDay Model - how far readers get in each article (anonymous, per day)
// ============================================
// One document per (article, day, language, traffic source) holding COUNTS only: how many
// readers opened it, how many reached 25 / 50 / 75 percent and finished it, how many seconds
// they actively spent, and how many tapped "find a doctor". No name, phone, account, device
// id or IP is stored. Old days are removed automatically (TTL).
const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  slug: { type: String, required: true, trim: true },
  day: { type: String, required: true },            // IST calendar day, "YYYY-MM-DD"
  lang: { type: String, enum: ['en', 'hi', 'te'], required: true },
  src: { type: String, required: true },            // search / whatsapp / facebook / instagram / youtube / site / direct / other
  opens: { type: Number, default: 0 },
  r25: { type: Number, default: 0 },
  r50: { type: Number, default: 0 },
  r75: { type: Number, default: 0 },
  fin: { type: Number, default: 0 },                // reached 90% or more
  secs: { type: Number, default: 0 },               // active reading seconds (capped per reader)
  doc: { type: Number, default: 0 },                // tapped "find a doctor" from the article
  expiresAt: { type: Date, required: true },
});
schema.index({ slug: 1, day: 1, lang: 1, src: 1 }, { unique: true });
schema.index({ day: 1 });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.model('BlogReadDay', schema);
