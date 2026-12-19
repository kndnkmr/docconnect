// Blog articles: every article is complete, bilingual and well-formed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articles } from '../src/pages/blog/blogData.js';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const HINDI_DIR = new URL('../src/pages/blog/hindi/', import.meta.url).pathname;
const loadHindi = async (slug) => (existsSync(join(HINDI_DIR, `${slug}.js`)) ? (await import(pathToFileURL(join(HINDI_DIR, `${slug}.js`)).href)).default : null);
import { INTERNAL_LINKS as linkMap } from '../src/pages/blog/linkMap.js';

const TYPES = new Set(['intro', 'heading', 'paragraph', 'list', 'callout', 'table', 'steps']);

test('slugs are unique and URL-safe', () => {
  const seen = new Set();
  for (const a of articles) {
    assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.slug);
    assert.ok(!seen.has(a.slug), `duplicate ${a.slug}`);
    seen.add(a.slug);
  }
});

// Owner's rule (Dec 2026): every NEW article must have a "Myth vs Fact" table (headers Myth | Fact)
// and a 🟢🟡🔴 "When to see a doctor" table, so it gets the coloured cards and the shareable
// promedicoz.in myth cards (components/ArticleVisuals.jsx). Older articles are left as they are.
const RULE_FROM = '2026-12-17';
test(`articles published from ${RULE_FROM} have a Myth vs Fact table and a 🟢🟡🔴 doctor table`, () => {
  const tri = (a) => a.content.some((b) => b.type === 'table' && (b.rows || []).length >= 2 && b.rows.every((r) => r.length >= 3 && /^(🟢|🟡|🔴)/.test(String(r[0]).trim())));
  const myth = (a) => a.content.some((b) => b.type === 'table' && (b.headers || []).length === 2 && /^myth$/i.test(String(b.headers[0]).trim()) && (b.rows || []).length >= 2);
  for (const a of articles.filter((x) => x.publishedDate >= RULE_FROM)) {
    assert.ok(myth(a), `${a.slug}: add a "Myth vs Fact" table with headers ['Myth', 'Fact']`);
    assert.ok(tri(a), `${a.slug}: add a "When to See a Doctor" table whose rows start with 🟢, 🟡 or 🔴`);
  }
});
test('no article is dated in the future (readers would see a date that has not come yet)', () => {
  // Tomorrow in India, so an article written late at night is never flagged by time zones.
  const limit = new Date(Date.now() + (5.5 + 24) * 3600 * 1000).toISOString().slice(0, 10);
  for (const a of articles) assert.ok(a.publishedDate <= limit, `${a.slug} publishedDate ${a.publishedDate} is in the future`);
});
test('every article has its fields, English body and a Hindi (Devanagari) translation', async () => {
  for (const a of articles) {
    for (const f of ['title', 'description', 'specialization', 'publishedDate', 'readTime', 'image']) assert.ok(a[f], `${a.slug} missing ${f}`);
    assert.match(a.publishedDate, /^\d{4}-\d{2}-\d{2}$/, a.slug);
    assert.ok(a.content.length > 3, `${a.slug} content`);
    const hi = await loadHindi(a.slug);
    assert.ok(hi && Array.isArray(hi.content) && hi.content.length > 3, `${a.slug} has no Hindi translation (blog/hindi/${a.slug}.js)`);
    assert.ok(hi.title && /[\u0900-\u097F]/.test(hi.title), `${a.slug} Hindi title`);
  }
});

test('blocks are known types and tables line up', async () => {
  for (const a of articles) {
    const hi = await loadHindi(a.slug);
    for (const b of [...a.content, ...((hi && hi.content) || [])]) {
      assert.ok(TYPES.has(b.type), `${a.slug} unknown block ${b.type}`);
      if (b.type === 'table') for (const r of b.rows) assert.equal(r.length, b.headers.length, `${a.slug} table row`);
      if (b.type === 'list' || b.type === 'steps') assert.ok(b.items.length > 0, `${a.slug} empty ${b.type}`);
    }
  }
});

test('internal links point at real articles', () => {
  const slugs = new Set(articles.map((a) => a.slug));
  for (const [phrase, slug] of Object.entries(linkMap)) assert.ok(slugs.has(slug), `"${phrase}" → missing ${slug}`);
});
