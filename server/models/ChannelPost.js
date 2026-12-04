// ============================================
// ChannelPost: what has been posted to the WhatsApp channel
// ============================================
// ONE document (_id 'state'). The post text itself is built in the Admin page
// from the blog data; the server only remembers WHAT was sent, so the same
// article is never offered twice, and WHEN, so the phone reminder stops once
// today's post is done. See utils/channelPosts.js.
const mongoose = require('mongoose');
const entrySchema = new mongoose.Schema({
  key: { type: String, required: true }, // 'tip:12' | 'article:<slug>' | 'tip:12@<ms>' (sent again on purpose)
  slug: { type: String, default: '' }, // blog article behind the post, if any
  kind: { type: String, enum: ['tip', 'article', 'skip'], required: true },
  day: { type: String, default: '' }, // IST date (YYYY-MM-DD)
  at: { type: Date, default: Date.now },
  seed: { type: Boolean, default: false }, // "already posted before this feature existed"
}, { _id: false });
const schema = new mongoose.Schema({
  _id: { type: String, default: 'state' },
  posts: { type: [entrySchema], default: [] },
  lastPostedDay: { type: String, default: '' }, // IST date of the last REAL post
  reminders: { morning: { type: String, default: '' }, evening: { type: String, default: '' } },
}, { versionKey: false });
module.exports = mongoose.model('ChannelPost', schema);
