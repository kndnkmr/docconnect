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

// Hindi filler words (normalised spelling: no nukta, ं instead of ँ). Dropped from queries and from the Hindi index.
export const HI_STOP = new Set(('है हैं था थे थी हो होता होती होते होना हुआ हुई हुए के की का को में मे से पर और या भी ही तो कि जो यह ये वह वो एक इस उस इन उन कर करें करना करने करता करती करते सकते सकता सकती चाहिए चाहिये लिए लिये साथ बहुत जब तब तक कब कैसे क्या क्यों कौन कितना कितनी कहां बारे बताएं बताइए दें दे लें ले जाता जाती जाते जाना जाएं आना आती आता आते लगना लगती लगता न ना नहीं मत अगर यदि वाले वाली वाला बाद पहले अपने आप मैं मेरा मेरी मुझे हम हमें इसे उसे इसके इसका इसकी उनके उनकी जैसे सबसे अधिक ज्यादा कम रहा रही रहे रहती रहता गया गई गए जाए जाएगा कुछ सभी हर लोग लोगों अक्सर कभी फिर तरह ऐसे ऐसा वैसे जरूर सिर्फ केवल क्योंकि लेकिन परंतु मगर इसलिए अथवा तथा द्वारा अंदर बाहर ऊपर नीचे दौरान बजाय होने होगा होगी होंगे जाने करने पाना पाने खराब अच्छा ठीक सही जल्दी तुरंत आसान बेस्ट').split(/\s+/));

// Devanagari spelling variants all collapse to one form so "खाँसी" = "खांसी", "ज़ुकाम" = "जुकाम",
// "डॉक्टर" = "डाक्टर". Used on queries, concept triggers and article text alike.
export function normalizeDev(w) {
  return String(w || '').normalize('NFC')
    .replace(/[\u093C\u200C\u200D]/g, '')
    .replace(/\u0901/g, '\u0902')
    .replace(/\u0949/g, '\u093E').replace(/\u0945/g, '\u0947')
    .replace(/\u0911/g, '\u0906').replace(/\u090D/g, '\u090F');
}
const SUFFIXES_HI = ['ाइयां', 'ियों', 'ियां', 'ाओं', 'ाएं', 'ों', 'ें', 'ां'];
export function hindiStem(w) {
  let x = w;
  for (const suf of SUFFIXES_HI) if (x.endsWith(suf) && x.length - suf.length >= 2) { x = x.slice(0, -suf.length); break; }
  if (/[\u093E\u0940\u0947\u094B]$/.test(x) && x.length > 3) x = x.slice(0, -1); // trailing ा ी े ो
  return x;
}
const DEV = /[\u0900-\u097F]/;

// Light stemmer, applied to both the index and the query so they agree.
export function stem(w) {
  w = String(w || '').toLowerCase();
  if (DEV.test(w)) return hindiStem(normalizeDev(w));
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(ss|x|ch|sh|z)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3);
  return w;
}

export function tokenize(text, minLen = 2, { raw = false } = {}) {
  const t = String(text || '').toLowerCase().replace(/\*\*/g, ' ');
  return (raw ? t : normalizeDev(t)).split(/[^a-z0-9\u0900-\u097F]+/).filter((w) => w.length >= minLen);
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
export function buildSearchIndex(articles, { maxKeywords = 26, maxHeadings = 260, romanTitles = null } = {}) {
  const conceptStems = new Set(allConceptTerms().flatMap((t) => tokenize(t).map(stem)));
  const docs = articles.map((a) => {
    const tf = new Map();
    const heads = [];
    for (const b of a.content || []) {
      if (b.type === 'heading' && b.text) heads.push(b.text);
      for (const s of blockStrings(b)) for (const w of tokenize(s)) {
        if (STOP.has(w) || HI_STOP.has(w) || /^\d+$/.test(w)) continue;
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
    index[a.slug] = romanTitles && romanTitles[a.slug] ? [h, [...keys].join(' '), romanTitles[a.slug]] : [h, [...keys].join(' ')];
  }
  return index;
}

// Combine the English and Hindi indexes: one entry per article holding both languages' words.
export function mergeIndexes(a, b) {
  if (!b) return a;
  const out = { ...a };
  for (const [slug, [h, k]] of Object.entries(b)) {
    const [h0 = '', k0 = '', r0] = out[slug] || [];
    out[slug] = r0 ? [`${h0} | ${h}`, `${k0} ${k}`.trim(), r0] : [`${h0} | ${h}`, `${k0} ${k}`.trim()];
  }
  return out;
}
