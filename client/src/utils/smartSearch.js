// ============================================
// Smart blog search (pure, tested)
// ============================================
// What a modern search box does, without a server:
//   1. UNDERSTANDS MEANING  "sex" → sexual health, erectile problems,
//      contraception, STIs…  (searchConcepts.js; English, Roman Hindi, Devanagari)
//   2. LOOKS INSIDE ARTICLES  headings + key body words (searchIndex.js)
//   3. FORGIVES TYPOS  "hart attack", "dandruf", "diabetis"
//   4. SEARCHES AS YOU TYPE  "diab" → diabetes
//   5. RANKS BY CLOSENESS  title > headings > description > body words, direct
//      meanings before loose relations, a small boost for well-read articles.
// Falls back to titles + descriptions while the index is still downloading.
import { HI_WORDS, FAMILY_OF, OPTIONAL, STOP } from './blogSearch.js';
import { CONCEPTS, parseTerm, HI_LOAN, ROMAN_STOP, HI_ROMAN } from './searchConcepts.js';
import { stem, tokenize, normalizeDev, HI_STOP } from './searchIndex.js';

const FIELD_W = { title: 6, head: 3, desc: 2.5, key: 2, spec: 1.5 };
const MIN_SCORE = 1.2;
const MAX_PREFIX_TERMS = 14;
const REL_CUTOFF = 0.32; // drop matches far weaker than the best one
const REL_CUTOFF_MULTI = 0.5; // stricter when the reader asked for two or more things
const CONCEPT_BOOST = 1.25;
const OPTIONAL_SHARE = 0.35; // how much "treatment", "causes", "remedy" words count

// ---- trigger lookup (built once) -------------------------------------------------
const TRIGGERS = new Map(); // normalised trigger → concepts[]
const addTrigger = (key, c) => { const a = TRIGGERS.get(key) || []; if (!a.includes(c)) a.push(c); TRIGGERS.set(key, a); };
let MAX_N = 1;
for (const c of CONCEPTS) {
  for (const raw of c.triggers) {
    const toks = tokenize(raw, 1);
    if (!toks.length) continue;
    MAX_N = Math.max(MAX_N, toks.length);
    addTrigger(toks.join(' '), c);
    if (toks.length === 1) addTrigger(stem(toks[0]), c);
  }
}
const CONCEPT_TERMS = new Map(CONCEPTS.map((c) => [c.id, c.terms.map(parseTerm)]));

const DEV = /[\u0900-\u097F]/;
// Colour / quality words ("kala" = dark): they help ranking but never decide what the search is about.
const ADJECTIVES = new Set(['dark', 'blue', 'yellow', 'red', 'white', 'prevention', 'reduce', 'increase', 'report', 'face']);
const LOAN = new Map(Object.entries(HI_LOAN).map(([k, v]) => [normalizeDev(k), v]));

// ---- per-article field preparation (cached per data set) -----------------------
const fieldOf = (text) => {
  const arr = tokenize(text, 1).map(stem);
  return { arr, set: new Set(arr), norm: ` ${arr.join(' ')} ` };
};
const keyField = (text) => { const arr = String(text || '').split(/\s+/).filter(Boolean); return { arr, set: new Set(arr), norm: ` ${arr.join(' ')} ` }; };

const cache = new WeakMap();
function prepare(articles, index, titlesHi) {
  const holder = index || articles;
  const sig = titlesHi || null;
  let c = cache.get(holder);
  if (c && c.articles === articles && c.sig === sig) return c;
  const docs = new Map();
  const vocab = new Map(); // stem → document frequency
  for (const a of articles) {
    const idx = (index && index[a.slug]) || ['', ''];
    const f = {
      title: fieldOf(`${a.title} ${(titlesHi && titlesHi[a.slug]) || ''} ${idx[2] || ''}`),
      desc: fieldOf(a.description),
      spec: fieldOf(a.specialization),
      head: fieldOf(idx[0]),
      key: keyField(idx[1]),
    };
    docs.set(a.slug, f);
    const seen = new Set();
    for (const fld of Object.values(f)) for (const w of fld.arr) if (w.length >= 3 && !seen.has(w)) { seen.add(w); vocab.set(w, (vocab.get(w) || 0) + 1); }
    f.titleLen = tokenize(a.title, 2).length;
  }
  c = { articles, sig, docs, vocab, fuzzyPool: null };
  cache.set(holder, c);
  return c;
}

// ---- helpers ---------------------------------------------------------------------
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2 = []; let prev = []; let cur = [];
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    cur = [i]; let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (prev2[j - 2] ?? 99) + 1);
      cur[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2.length = 0; prev2.push(...prev); prev = cur;
  }
  return prev[b.length];
}

function fuzzyPool(c) {
  if (c.fuzzyPool) return c.fuzzyPool;
  const pool = new Map(c.vocab);
  // Words we know from concepts / families count as very common so they win ties.
  for (const k of TRIGGERS.keys()) if (!k.includes(' ') && (/^[a-z0-9]+$/.test(k) || DEV.test(k))) pool.set(k, Math.max(pool.get(k) || 0, 500));
  for (const w of FAMILY_OF.keys()) if (!w.includes(' ') && /^[a-z0-9]+$/.test(w)) pool.set(w, Math.max(pool.get(w) || 0, 400));
  c.fuzzyPool = pool;
  return pool;
}

function fuzzyFix(word, c) {
  const dev = DEV.test(word);
  if (!dev && (word.length < 4 || !/^[a-z]+$/.test(word))) return null;
  const w = dev ? stem(word) : word;
  if (dev && w.length < 5) return null; // short Hindi words are too easy to confuse
  const max = (dev ? w.length <= 6 : w.length <= 7) ? 1 : 2;
  let best = null;
  for (const [v, df] of fuzzyPool(c)) {
    if (DEV.test(v) !== dev || v.length < 3 || Math.abs(v.length - w.length) > max) continue;
    if (v[0] !== w[0] && (dev || (max === 1 && v[1] !== w[1]))) continue;
    const d = editDistance(w, v, max);
    if (d > max) continue;
    if (df < (dev ? 6 : w.length <= 4 ? 25 : 2)) continue; // only correct towards words that really are common here
    if (!best || d < best.d || (d === best.d && df > best.df)) best = { v, d, df };
  }
  return best ? best.v : null;
}

const isKnown = (tok, c) => TRIGGERS.has(tok) || TRIGGERS.has(stem(tok)) || FAMILY_OF.has(tok) || STOP.has(tok) || OPTIONAL.has(tok) || c.vocab.has(stem(tok)) || c.vocab.has(tok);

function prefixTerms(prefix, c) {
  const out = [];
  for (const [v, df] of c.vocab) if (v.startsWith(prefix) && v.length >= prefix.length) out.push([v, df]);
  return out.sort((a, b) => b[1] - a[1]).slice(0, MAX_PREFIX_TERMS).map((x) => x[0]);
}

// Expand a concept's terms against the vocabulary (prefix terms → real stems).
function conceptTermList(concept, c) {
  const out = new Map(); // key → {phrase:boolean, stems|phrase, w}
  const put = (key, entry) => { const old = out.get(key); if (!old || old.w < entry.w) out.set(key, entry); };
  // The concept's own Hindi words too, so Hindi titles and the Hindi index match.
  for (const trig of concept.triggers) {
    const dt = tokenize(trig, 1);
    if (dt.length === 1 && DEV.test(dt[0])) put(`s:${stem(dt[0])}`, { stem: stem(dt[0]), w: 0.85 });
  }
  for (const { term, w, prefix } of CONCEPT_TERMS.get(concept.id)) {
    const toks = tokenize(term, 1);
    if (!toks.length) continue;
    if (prefix && toks.length === 1) {
      for (const v of prefixTerms(toks[0], c)) put(`s:${v}`, { stem: v, w });
    } else if (toks.length === 1) {
      put(`s:${stem(toks[0])}`, { stem: stem(toks[0]), w });
    } else {
      put(`p:${toks.map(stem).join(' ')}`, { phrase: ` ${toks.map(stem).join(' ')} `, w });
    }
  }
  return out;
}

// ---- query analysis --------------------------------------------------------------
// One "unit" = one thing the reader asked for, with every word that can satisfy it.
function unitFromWord(t, c, { typing = false } = {}) {
  const terms = new Map();
  const fam = FAMILY_OF.get(t);
  if (fam) {
    for (const w of fam) {
      const ts = tokenize(w, 1).map(stem);
      if (ts.length === 1) terms.set(`s:${ts[0]}`, { stem: ts[0], w: w === t ? 1 : 0.9 });
      else terms.set(`p:${ts.join(' ')}`, { phrase: ` ${ts.join(' ')} `, w: 0.9 });
    }
    return { terms, known: true };
  }
  const s = stem(t);
  const known = c.vocab.has(s);
  if (known || DEV.test(t)) terms.set(`s:${s}`, { stem: s, w: 1 });
  if (typing && t.length >= 2) {
    for (const v of prefixTerms(s, c)) {
      if (!terms.has(`s:${v}`)) terms.set(`s:${v}`, { stem: v, w: 0.8 });
      // "dandruf" → also what "dandruff" means (hair, scalp…), a little softer.
      if (t.length >= 4) for (const concept of TRIGGERS.get(v) || []) {
        for (const [key, e] of conceptTermList(concept, c)) if (!terms.has(key)) terms.set(key, { ...e, w: e.w * 0.7 });
      }
    }
  }
  if (!terms.size) terms.set(`s:${s}`, { stem: s, w: 1 });
  return { terms, known: known || terms.size > 1 };
}

export function analyzeQuery(query, c) {
  const raw = String(query || '').trim().toLowerCase();
  if (!raw) return { units: [], corrected: null };
  let toks = tokenize(raw, 1);
  const corrections = [];
  const endsTyping = !/\s$/.test(String(query)) && toks.length > 0;

  // ---- Devanagari: spelling variants are already merged by tokenize(); now work out which
  // words are phrases we know (पेट दर्द, खून की कमी), which are filler (में, कैसे, क्या), and which
  // are loanwords or health words that map to English (टेस्ट → test, पेट → stomach).
  const rawToks = tokenize(raw, 1, { raw: true });
  const consumed = new Array(toks.length).fill(false);
  for (let n = Math.min(MAX_N, toks.length); n >= 1; n -= 1) {
    for (let i = 0; i + n <= toks.length; i += 1) {
      if (consumed.slice(i, i + n).some(Boolean) || !toks.slice(i, i + n).every((x) => DEV.test(x))) continue;
      const gram = toks.slice(i, i + n).join(' ');
      if (TRIGGERS.has(gram) || (n === 1 && TRIGGERS.has(stem(gram)))) for (let k = i; k < i + n; k += 1) consumed[k] = true;
    }
  }
  const mapped = [];
  toks.forEach((t, i) => {
    if (!DEV.test(t) || consumed[i]) { mapped.push(t); return; }
    if (HI_STOP.has(t)) return;
    const loan = LOAN.get(t);
    if (loan) { mapped.push(...loan.split(' ')); return; }
    const hit = HI_WORDS.find(([re]) => re.test(t) || re.test(rawToks[i] || ''));
    mapped.push(hit ? hit[1] : t);
  });
  toks = mapped.length ? mapped : toks;

  // ---- Hinglish filler ("kyu hota hai", "ke", "ka") never carries meaning. Keep a word that is
  // also a real trigger/family word ("me", "to") only when it is one.
  const trimmed = toks.filter((t) => DEV.test(t) || !ROMAN_STOP.has(t) || TRIGGERS.has(t));
  toks = trimmed.length ? trimmed : toks;
  const lastIdx2 = toks.length - 1;

  // Words inside a phrase we know ("eye darkness") are never "corrected".
  const inPhrase = new Array(toks.length).fill(false);
  for (let n = Math.min(MAX_N, toks.length); n >= 1; n -= 1) {
    for (let i = 0; i + n <= toks.length; i += 1) {
      if (TRIGGERS.has(toks.slice(i, i + n).join(' '))) for (let k = i; k < i + n; k += 1) inPhrase[k] = true;
    }
  }
  // ---- Fix obvious typos before looking for meaning (not the word still being typed).
  toks = toks.map((t, i) => {
    if (inPhrase[i] || isKnown(t, c) || HI_ROMAN[t] || LOAN.has(t) || /^\d+$/.test(t)) return t;
    const isLast = i === lastIdx2 && endsTyping;
    if (isLast && t.length >= 2 && prefixTerms(stem(t), c).length) return t; // still typing
    const fix = fuzzyFix(t, c);
    if (fix) { corrections.push([t, fix]); return fix; }
    return t;
  });

  const units = [];
  const used = new Array(toks.length).fill(false);
  // 1. Concept triggers, longest phrase first ("heart attack", "loose motion", "pairo thanda").
  for (let n = Math.min(MAX_N, toks.length); n >= 1; n -= 1) {
    for (let i = 0; i + n <= toks.length; i += 1) {
      if (used.slice(i, i + n).some(Boolean)) continue;
      const gram = toks.slice(i, i + n).join(' ');
      const concepts = TRIGGERS.get(gram) || (n === 1 ? TRIGGERS.get(stem(gram)) : null);
      if (!concepts) continue;
      for (let k = i; k < i + n; k += 1) used[k] = true;
      const terms = new Map();
      for (const concept of concepts) {
        for (const [key, e] of conceptTermList(concept, c)) { const old = terms.get(key); if (!old || old.w < e.w) terms.set(key, e); }
      }
      if (/^[a-z0-9 ]+$/.test(gram)) {
        const ts = tokenize(gram, 1).map(stem);
        if (ts.length === 1) terms.set(`s:${ts[0]}`, { stem: ts[0], w: 1 });
        else terms.set(`p:${ts.join(' ')}`, { phrase: ` ${ts.join(' ')} `, w: 1 });
      } else if (!gram.includes(' ')) terms.set(`s:${stem(gram)}`, { stem: stem(gram), w: 1 });
      units.push({ typed: gram, optional: false, concept: true, terms: [...terms.values()], pos: i });
    }
  }
  // 2. Remaining words: Hinglish words, legacy families, vocabulary words, prefixes.
  toks.forEach((t, i) => {
    if (used[i] || STOP.has(t)) return;
    const typing = i === lastIdx2 && endsTyping;
    // Hinglish word with an English meaning (nakhun → nail, lakshan → symptoms).
    const eng = !FAMILY_OF.has(t) && HI_ROMAN[t];
    const engOptional = eng && ADJECTIVES.has(eng);
    if (eng) {
      for (const w of eng.split(' ')) {
        const optional = OPTIONAL.has(w) || engOptional;
        const u = TRIGGERS.has(w) ? null : unitFromWord(w, c);
        if (TRIGGERS.has(w)) {
          const terms = new Map();
          for (const concept of TRIGGERS.get(w)) for (const [key, e] of conceptTermList(concept, c)) { const old = terms.get(key); if (!old || old.w < e.w) terms.set(key, e); }
          terms.set(`s:${stem(w)}`, { stem: stem(w), w: 1 });
          units.push({ typed: t, optional, terms: [...terms.values()], pos: i });
        } else units.push({ typed: t, optional, terms: [...u.terms.values()], pos: i });
      }
      return;
    }
    const { terms, known } = unitFromWord(t, c, { typing: typing && t.length >= 2 });
    // A word nothing in the blog matches (and that is not being typed) must not block the search.
    const optional = OPTIONAL.has(t) || !known || ADJECTIVES.has(t);
    units.push({ typed: t, optional, terms: [...terms.values()], pos: i });
  });
  units.sort((a, b) => a.pos - b.pos);
  return { units, corrected: corrections.length ? toks.join(' ') : null, corrections };
}

// ---- scoring ---------------------------------------------------------------------
const hasEntry = (f, e) => (e.phrase ? f.norm.includes(e.phrase) : f.set.has(e.stem));

function unitScore(doc, unit) {
  const per = [];
  for (const e of unit.terms) {
    let best = 0;
    for (const field of ['title', 'head', 'desc', 'key', 'spec']) {
      const s = e.w * FIELD_W[field];
      if (s > best && hasEntry(doc[field], e)) best = s;
    }
    if (best > 0) per.push(best);
  }
  if (!per.length) return 0;
  per.sort((a, b) => b - a);
  const s = per[0] + 0.2 * (per[1] || 0) + 0.1 * (per[2] || 0);
  if (unit.optional) return s * OPTIONAL_SHARE; // "treatment", "causes"… only break ties
  return unit.concept ? s * CONCEPT_BOOST : s; // a known topic outweighs a plain word beside it
}

// How much of the TITLE the query accounts for: every asked-for thing in the title, and a title
// that is mostly about it ("Diabetes Diet" beats a long title that merely contains both words).
function titleFit(doc, units) {
  let unitsInTitle = 0; const matched = new Set();
  for (const u of units) {
    if (u.optional) continue;
    let inTitle = false;
    for (const e of u.terms) {
      if (e.w < 0.7) continue;
      if (e.phrase) { if (doc.title.norm.includes(e.phrase)) { inTitle = true; e.phrase.trim().split(' ').forEach((x) => matched.add(x)); } }
      else if (doc.title.set.has(e.stem)) { inTitle = true; matched.add(e.stem); }
    }
    if (inTitle) unitsInTitle += 1;
  }
  const leading = doc.title.arr.slice(0, 2).some((w) => matched.has(w));
  return { unitsInTitle, leading, density: matched.size / Math.max(4, doc.titleLen) };
}

// articles: [{slug,title,description,specialization,publishedDate}]
// opts: { index, titlesHi, views }
export function smartSearch(articles, query, opts = {}) {
  const { index = null, titlesHi = null, views = null } = opts;
  const c = prepare(articles, index, titlesHi);
  const { units, corrected, corrections } = analyzeQuery(query, c);
  if (!units.length) return { results: [], corrected: null, units: [] };
  const required = units.filter((u) => !u.optional);
  const must = required.length ? required : units;
  const need = must.length <= 2 ? must.length : Math.ceil(must.length * 0.6);
  const phrase = tokenize(String(corrected || query), 1).map(stem);
  const rank = (needed) => {
    const out = [];
    for (const a of articles) {
      const doc = c.docs.get(a.slug);
      let total = 0; let hits = 0;
      for (const u of units) {
        const s = unitScore(doc, u);
        total += s;
        if (s > 0 && must.includes(u)) hits += 1;
      }
      if (hits < needed || total < MIN_SCORE) continue;
      const fit = titleFit(doc, units);
      if (must.length >= 2) total += 3 * (fit.unitsInTitle / must.length);
      total += 2.5 * fit.density + (fit.leading ? 2 : 0); // a title that starts with the topic is the most on-topic
      if (phrase.length >= 2 && doc.title.norm.includes(` ${phrase.join(' ')} `)) total += 6;
      if (views) total *= 1 + 0.06 * Math.log10(1 + (views[a.slug] || 0));
      out.push({ a, s: total });
    }
    return out;
  };
  let scored = rank(need);
  // Asked for two or more things and almost nothing has them all? Show the best partial matches
  // instead of an empty page (articles with everything still rank first).
  if (scored.length < 6 && must.length >= 2) scored = rank(Math.max(1, must.length - 1));
  scored.sort((x, y) => y.s - x.s || new Date(y.a.publishedDate) - new Date(x.a.publishedDate));
  const top = scored.length ? scored[0].s : 0;
  const cut = must.length >= 2 ? REL_CUTOFF_MULTI : REL_CUTOFF;
  const kept = top > 4 ? scored.filter((x) => x.s >= top * cut) : scored;
  return { results: kept.map((x) => x.a), corrected, corrections: corrections || [], units };
}
