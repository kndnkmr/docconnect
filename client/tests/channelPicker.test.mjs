// Admin → WhatsApp: next post, never a repeat (src/pages/admin/channelPicker.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickNext, buildText, usedOf, searchArticles, seedItems, hasEnglish, newestFirst, tipKey, articleKey, asArticleItem } from '../src/pages/admin/channelPicker.js';
import { TIPS } from '../src/pages/admin/whatsappTips.js';
import { articles as articleMeta } from '../src/pages/blog/blogData.js';
const tips = [
  { day: 1, text: 'Tip one', path: '/blog/a', slug: 'a' },
  { day: 2, text: 'Tip two (tool)', path: '/tools/x', slug: '' },
  { day: 3, text: 'Tip three', path: '/blog/c', slug: 'c' },
];
const meta = [
  { slug: 'a', title: 'A', description: 'About A', image: '🅰', publishedDate: '2026-01-01' },
  { slug: 'c', title: 'C', description: 'About C', image: '©', publishedDate: '2026-01-03' },
  { slug: 'old', title: 'Old', description: 'Old one', image: 'o', publishedDate: '2026-01-02' },
  { slug: 'new1', title: 'New 1', description: 'd', image: 'n', publishedDate: '2026-02-01' },
  { slug: 'new2', title: 'New 2', description: 'd', image: 'n', publishedDate: '2026-02-01' },
];
const post = (item) => ({ key: item.key, slug: item.slug, kind: item.kind });
test('tips come first, in order, then newest articles', () => {
  const posts = [];
  const order = [];
  for (let i = 0; i < 20; i += 1) {
    const n = pickNext(posts, meta, tips);
    if (!n) break;
    order.push(n.key);
    posts.push(post(n));
  }
  assert.deepEqual(order, ['tip:1', 'tip:2', 'tip:3', 'article:new2', 'article:new1', 'article:old']);
});
test('an article that a tip already linked is never offered again as an article', () => {
  const posts = [{ key: 'tip:1', slug: 'a' }, { key: 'tip:2', slug: '' }, { key: 'tip:3', slug: 'c' }];
  const seen = [];
  let n;
  while ((n = pickNext(posts, meta, tips))) { seen.push(n.slug); posts.push(post(n)); }
  assert.ok(!seen.includes('a') && !seen.includes('c'));
});
test('an article posted on its own removes the tip that links to it', () => {
  const posts = [{ key: 'article:a', slug: 'a' }];
  assert.equal(pickNext(posts, meta, tips).key, 'tip:2');
});
test('skipped items are not offered again; undo (removal) offers them again', () => {
  const posts = [{ key: 'tip:1', slug: 'a', kind: 'skip' }];
  assert.equal(pickNext(posts, meta, tips).key, 'tip:2');
  assert.equal(pickNext([], meta, tips).key, 'tip:1');
});
test('a post sent again on purpose (key with @) still counts as sent', () => {
  const posts = [{ key: 'tip:1@1760000000000', slug: 'a' }];
  assert.equal(pickNext(posts, meta, tips).key, 'tip:2');
});
test('returns null when everything has been used', () => {
  const posts = [...tips.map((t) => ({ key: tipKey(t.day), slug: t.slug })), ...meta.map((m) => ({ key: articleKey(m.slug), slug: m.slug }))];
  assert.equal(pickNext(posts, meta, tips), null);
});
test('newest first: later dates first, and later list entries win a tie', () => {
  assert.deepEqual(newestFirst(meta).slice(0, 3).map((a) => a.slug), ['new2', 'new1', 'c']);
});
test('the real data: no tip slug is missing from the blog, tip days are 1..N, and the first pick is Day 1', () => {
  assert.deepEqual(TIPS.map((t) => t.day), TIPS.map((_, i) => i + 1));
  for (const t of TIPS.filter((x) => x.slug)) assert.ok(articleMeta.some((a) => a.slug === t.slug), `tip ${t.day} links to a real article`);
  assert.equal(pickNext([], articleMeta).key, 'tip:1');
});
test('the real data: after every tip is posted, the next post is a different, unsent article', () => {
  const posts = TIPS.map((t) => ({ key: tipKey(t.day), slug: t.slug }));
  const n = pickNext(posts, articleMeta);
  assert.equal(n.kind, 'article');
  assert.ok(!TIPS.some((t) => t.slug === n.slug));
});
test('the real data: offering articles one by one never repeats a slug (300 in a row)', () => {
  const posts = [];
  const seen = new Set();
  for (let i = 0; i < 300; i += 1) {
    const n = pickNext(posts, articleMeta);
    if (n.slug) { assert.ok(!seen.has(n.slug), `repeat of ${n.slug}`); seen.add(n.slug); }
    posts.push(post(n));
  }
});
test('Hinglish and English text carry the link with the WhatsApp tag, once', () => {
  const art = asArticleItem(meta[3]);
  const hi = buildText(art, 'hinglish', meta, { new1: 'Naya 1' });
  assert.match(hi, /Naya 1/);
  assert.match(hi, /\/blog\/new1\/hi\?utm_source=whatsapp&utm_medium=channel$/);
  const en = buildText(art, 'en', meta);
  assert.match(en, /New 1\nd\n/);
  assert.match(en, /\/blog\/new1\?utm_source=whatsapp/);
  assert.equal((en.match(/https:/g) || []).length, 1);
});
test('a tip is its own text; English uses the article, a tool tip stays Hinglish', () => {
  const t1 = pickNext([], meta, tips);
  assert.match(buildText(t1, 'hinglish', meta), /^Tip one\nhttps:\/\/www\.promedicoz\.in\/blog\/a\?utm_source=whatsapp/);
  assert.match(buildText(t1, 'en', meta), /^🅰 A\nAbout A/);
  const tool = pickNext([{ key: 'tip:1', slug: 'a' }], meta, tips);
  assert.equal(hasEnglish(tool, meta), false);
  assert.match(buildText(tool, 'en', meta), /^Tip two \(tool\)/);
});
test('search says which articles were already sent', () => {
  const posts = [{ key: 'tip:3', slug: 'c' }];
  const r = searchArticles(meta, 'about c', posts);
  assert.equal(r[0].article.slug, 'c');
  assert.ok(r[0].sent);
  assert.equal(searchArticles(meta, '', posts, 2).length, 2);
  assert.equal(searchArticles(meta, 'zzz', posts).length, 0);
});
test('"already posted up to day N" covers days 1..N and nothing more', () => {
  const s = seedItems(2, tips);
  assert.deepEqual(s.map((x) => x.key), ['tip:1', 'tip:2']);
  assert.equal(seedItems(0, tips).length, 0);
  assert.equal(seedItems(99, tips).length, 3);
  assert.equal(pickNext(s, meta, tips).key, 'tip:3');
  assert.equal(usedOf(s).slugs.has('a'), true);
});
