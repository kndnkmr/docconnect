// ============================================
// Admin → WhatsApp: choose and write the next channel post (pure logic)
// ============================================
// The server only remembers WHAT was sent (posts: [{ key, slug, kind }]).
// This file decides what to offer next and writes the message, so a post is
// never offered twice:
//   1. the ready-made tips (whatsappTips.js), in order;
//   2. then the newest blog articles not sent yet.
// An article counts as sent if it was posted on its own OR a tip linked to it.
// Skipped items are never offered again either. Plain JS: unit-tested.
import { TIPS } from './whatsappTips.js';

export const SITE = 'https://www.promedicoz.in';
export const UTM = 'utm_source=whatsapp&utm_medium=channel';
export const tipKey = (day) => `tip:${day}`;
export const articleKey = (slug) => `article:${slug}`;
const baseKey = (k) => String(k || '').split('@')[0];

// Everything already used (sent OR skipped): keys and blog slugs.
export function usedOf(posts) {
  const keys = new Set();
  const slugs = new Set();
  for (const p of posts || []) {
    keys.add(baseKey(p.key));
    if (p.slug) slugs.add(p.slug);
  }
  return { keys, slugs };
}

// The earlier entry for this article, if any (so the list can say "Sent 3 Dec").
export function sentEntry(posts, slug) {
  const mine = (posts || []).filter((p) => p.slug === slug || baseKey(p.key) === articleKey(slug));
  return mine.length ? mine[mine.length - 1] : null;
}

// Newest first; later entries in the list are newer when dates tie.
export function newestFirst(meta) {
  return meta
    .map((a, i) => ({ a, i }))
    .sort((x, y) => String(y.a.publishedDate).localeCompare(String(x.a.publishedDate)) || y.i - x.i)
    .map((x) => x.a);
}

// The next item to offer, or null when everything has been used.
// Returns { kind: 'tip', key, slug, tip } or { kind: 'article', key, slug, article }.
export function pickNext(posts, meta, tips = TIPS) {
  const { keys, slugs } = usedOf(posts);
  for (const tip of tips) {
    if (keys.has(tipKey(tip.day))) continue;
    if (tip.slug && slugs.has(tip.slug)) continue;
    return { kind: 'tip', key: tipKey(tip.day), slug: tip.slug, tip };
  }
  for (const article of newestFirst(meta)) {
    if (slugs.has(article.slug) || keys.has(articleKey(article.slug))) continue;
    return { kind: 'article', key: articleKey(article.slug), slug: article.slug, article };
  }
  return null;
}

export const asArticleItem = (article) => ({ kind: 'article', key: articleKey(article.slug), slug: article.slug, article });

const link = (slug, hinglish) => `${SITE}/blog/${slug}${hinglish ? '/hi' : ''}?${UTM}`;

// The message text. lang: 'hinglish' | 'en'. titlesHi: slug -> Hinglish title.
// A tool-page tip has no article, so it is always the Hinglish text.
export function buildText(item, lang, meta, titlesHi = {}) {
  if (!item) return '';
  const hinglish = lang !== 'en';
  const article = item.kind === 'article' ? item.article : (item.slug ? meta.find((a) => a.slug === item.slug) : null);
  if (item.kind === 'tip' && (hinglish || !article)) return `${item.tip.text}\n${SITE}${item.tip.path}?${UTM}`;
  if (!article) return '';
  const emoji = article.image ? `${article.image} ` : '';
  if (hinglish) {
    const title = titlesHi[article.slug] || article.title;
    return `${emoji}${title}\nPoori guide padhein:\n${link(article.slug, true)}`;
  }
  return `${emoji}${article.title}\n${article.description}\n${link(article.slug, false)}`;
}

// Can this item be shown in English? (a tool-page tip cannot)
export const hasEnglish = (item, meta) => !!item && (item.kind === 'article' || !!(item.slug && meta.some((a) => a.slug === item.slug)));

// Search the blog for "Send any article". Each result says whether it was sent.
export function searchArticles(meta, q, posts, limit = 8) {
  const needle = String(q || '').trim().toLowerCase();
  const list = needle
    ? meta.filter((a) => `${a.title} ${a.description || ''} ${a.slug}`.toLowerCase().includes(needle))
    : newestFirst(meta);
  return list.slice(0, limit).map((a) => ({ article: a, sent: sentEntry(posts, a.slug) }));
}

// "I already posted Day 1 to N before": the entries to record so they never repeat.
export function seedItems(upToDay, tips = TIPS) {
  const n = Math.max(0, Math.min(Math.floor(Number(upToDay) || 0), tips.length));
  return tips.filter((t) => t.day <= n).map((t) => ({ key: tipKey(t.day), slug: t.slug }));
}

export const labelOf = (entry, meta) => {
  const b = baseKey(entry.key);
  if (b.startsWith('tip:')) return `Tip, day ${b.slice(4)}`;
  const slug = entry.slug || b.slice(8);
  const a = meta.find((x) => x.slug === slug);
  return a ? a.title : slug;
};
