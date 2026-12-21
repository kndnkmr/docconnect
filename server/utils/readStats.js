// ============================================
// Reading-depth helpers (pure, tested in tests/readStats.test.js)
// ============================================
const SOURCES = ['search', 'whatsapp', 'facebook', 'instagram', 'youtube', 'site', 'direct', 'other'];
const LANGS = ['en', 'hi', 'te'];

// Turn a beacon payload { depth, secs, lang, src, doc } into safe counter increments, or null
// when the payload is not usable. Everything is clamped, so a forged request cannot add more
// than one reader's worth.
function toIncrements(p) {
  if (!p || typeof p !== 'object') return null;
  const lang = LANGS.includes(p.lang) ? p.lang : null;
  if (!lang) return null;
  const src = SOURCES.includes(p.src) ? p.src : 'other';
  const depth = Math.min(100, Math.max(0, Math.round(Number(p.depth) || 0)));
  const secs = Math.min(900, Math.max(0, Math.round(Number(p.secs) || 0)));
  return {
    lang, src,
    inc: {
      opens: 1,
      r25: depth >= 25 ? 1 : 0,
      r50: depth >= 50 ? 1 : 0,
      r75: depth >= 75 ? 1 : 0,
      fin: depth >= 90 ? 1 : 0,
      secs,
      doc: p.doc === true ? 1 : 0,
    },
  };
}

// rows: [{ slug, lang, src, opens, r25, r50, r75, fin, secs, doc }] (already summed over days)
// → per-article summary sorted by opens, plus totals by language and by source.
function summarize(rows, { minOpens = 1 } = {}) {
  const by = new Map();
  const langs = {}; const srcs = {};
  const add = (o, r) => { for (const k of ['opens', 'r25', 'r50', 'r75', 'fin', 'secs', 'doc']) o[k] = (o[k] || 0) + (r[k] || 0); };
  for (const r of rows) {
    if (!by.has(r.slug)) by.set(r.slug, { slug: r.slug });
    add(by.get(r.slug), r);
    add(langs[r.lang] = langs[r.lang] || {}, r);
    add(srcs[r.src] = srcs[r.src] || {}, r);
  }
  const fin = (o) => ({
    ...o,
    halfPct: o.opens ? Math.round((100 * o.r50) / o.opens) : 0,
    finishPct: o.opens ? Math.round((100 * o.fin) / o.opens) : 0,
    avgSecs: o.opens ? Math.round(o.secs / o.opens) : 0,
    doctorPct: o.opens ? Math.round((1000 * o.doc) / o.opens) / 10 : 0,
  });
  const articles = [...by.values()].filter((a) => a.opens >= minOpens).map(fin).sort((a, b) => b.opens - a.opens);
  const decorate = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, fin(v)]));
  const all = fin(rows.reduce((acc, r) => { add(acc, r); return acc; }, {}));
  return { articles, byLang: decorate(langs), bySrc: decorate(srcs), total: all };
}
module.exports = { SOURCES, LANGS, toIncrements, summarize };
