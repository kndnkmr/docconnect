// ============================================
// Search index builder (pure; used by the build script and by tests)
// ============================================
// The blog list only has titles and descriptions. A reader searching "erection"
// or "weak immunity" needs us to look INSIDE the articles too, but shipping
// every article body to the phone would be megabytes. So at build time we make
// a compact index per article:
//   h = its headings (what each section is about)
//   k = its most telling body words (TF-IDF) + any "concept" words it mentions
// About 100 KB gzipped for ~650 articles, loaded only when someone searches.
import { parseTerm, allConceptTerms } from './searchConcepts.js';

const STOP = new Set(('a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours '
  + 'may might also one two three four five six seven eight nine ten per often usually common commonly many much like even ever every get gets got make makes made need needs take takes taken use used using way ways say says see seen well still try tries lot lots people person doctor doctors patient patients talk online consultation consult book advice ask asking note notes tip tips').split(/\s+/));

// Light stemmer, applied to both the index and the query so they agree.
export function stem(w) {
  w = String(w || '').toLowerCase();
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(ss|x|ch|sh|z)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3);
  return w;
}

export function tokenize(text, minLen = 2) {
  return String(text || '').toLowerCase().replace(/\*\*/g, ' ').split(/[^a-z0-9\u0900-\u097F]+/).filter((w) => w.length >= minLen);
}

function blockStrings(b) {
  const out = [];
  if (b.text) out.push(b.text);
  if (b.title) out.push(b.title);
  if (Array.isArray(b.items)) out.push(...b.items.map(String));
  if (Array.isArray(b.headers)) out.push(...b.headers.map(String));
  if (Array.isArray(b.rows)) for (const r of b.rows) out.push(...r.map(String));
  return out;
}

// articles: [{ slug, title, description, content: [...] }] -> { [slug]: [h, k] }
export function buildSearchIndex(articles, { maxKeywords = 26, maxHeadings = 260 } = {}) {
  const conceptStems = new Set(allConceptTerms().flatMap((t) => tokenize(t).map(stem)));
  const docs = articles.map((a) => {
    const tf = new Map();
    const heads = [];
    for (const b of a.content || []) {
      if (b.type === 'heading' && b.text) heads.push(b.text);
      for (const s of blockStrings(b)) for (const w of tokenize(s)) {
        if (STOP.has(w) || /^\d+$/.test(w)) continue;
        const st = stem(w);
        tf.set(st, (tf.get(st) || 0) + 1);
      }
    }
    return { a, tf, heads };
  });
  const df = new Map();
  for (const d of docs) for (const w of d.tf.keys()) df.set(w, (df.get(w) || 0) + 1);
  const N = docs.length || 1;
  const index = {};
  for (const { a, tf, heads } of docs) {
    const scored = [...tf.entries()]
      .filter(([w, n]) => n >= 2 && w.length >= 3)
      .map(([w, n]) => [w, n * Math.log(1 + N / (df.get(w) || 1))])
      .sort((x, y) => y[1] - x[1]);
    const keys = new Set(scored.slice(0, maxKeywords).map((x) => x[0]));
    // Words that matter to a concept stay in even if the article only mentions them twice.
    for (const [w, n] of tf) if (n >= 2 && conceptStems.has(w)) keys.add(w);
    let h = heads.join(' | ').toLowerCase();
    if (h.length > maxHeadings) h = `${h.slice(0, maxHeadings)}`;
    index[a.slug] = [h, [...keys].join(' ')];
  }
  return index;
}
