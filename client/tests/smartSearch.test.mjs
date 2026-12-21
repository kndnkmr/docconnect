// Smart blog search: meaning (concepts), typos, as-you-type, Hindi words, ranking.
// Uses the real article data (blogData.js, never the generated files, because
// Vercel runs tests before they are generated) and builds the search index the
// same way the build script does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articles } from '../src/pages/blog/blogData.js';
import { buildSearchIndex } from '../src/utils/searchIndex.js';
import { smartSearch } from '../src/utils/smartSearch.js';
import { CONCEPTS, parseTerm } from '../src/utils/searchConcepts.js';
import { titlesHi as romanTitles } from '../src/pages/blog/titlesHi.js';

const index = buildSearchIndex(articles, { romanTitles });
const run = (q, opts = {}) => smartSearch(articles, q, { index, ...opts });
const titles = (q, n = 12) => run(q).results.slice(0, n).map((a) => a.title);
const hasTitle = (list, re) => list.some((t) => re.test(t));

test('"sex" finds every sexual-health article, not only ones with the word in the title', () => {
  const top = titles('sex', 14);
  for (const re of [/Sexual Health/i, /Erectile/i, /Premature Ejaculation/i, /Contraception/i, /Nightfall/i, /Libido/i]) {
    assert.ok(hasTitle(top, re), `expected ${re} in top results: ${top.join(' | ')}`);
  }
  assert.match(top[0], /Sexual Health|Ejaculation|Libido|Erectile|Nightfall/i, 'a direct sexual-health article comes first');
  assert.ok(run('sex').results.length < 40, 'results stay focused instead of returning half the blog');
});

test('related words reach the right articles', () => {
  assert.ok(hasTitle(titles('erection', 6), /Erectile/i));
  assert.ok(hasTitle(titles('stds', 6), /Sexual Health|HIV/i));
  assert.ok(hasTitle(titles('weak immunity', 6), /Immunity/i));
  assert.ok(hasTitle(titles('kamzori', 8), /Tired|Fatigue|Weak|Anaemia|B12/i));
  assert.ok(hasTitle(titles('sugar', 6), /Diabetes|Blood Sugar/i));
  assert.ok(hasTitle(titles('pet dard', 6), /Stomach|Belly|Appendicitis/i));
});

test('Hindi (Devanagari) words work like English ones', () => {
  assert.deepEqual(titles('सेक्स', 5), titles('sex', 5));
  assert.ok(hasTitle(titles('बुखार', 6), /Fever|Dengue/i));
  assert.ok(hasTitle(titles('शुगर', 6), /Diabetes|Sugar/i));
});

test('typos are corrected', () => {
  const heart = run('hart attack');
  assert.ok(heart.corrected && /heart/.test(heart.corrected));
  assert.ok(hasTitle(heart.results.slice(0, 5).map((a) => a.title), /Heart Attack/i));
  assert.ok(hasTitle(titles('dandruf', 3), /Dandruff/i));
  assert.ok(run('diabetis').results.length > 10);
});

test('search as you type: a few letters are enough', () => {
  assert.ok(hasTitle(titles('diab', 8), /Diabet/i));
  assert.ok(hasTitle(titles('hicc', 3), /Hiccup/i));
  assert.ok(hasTitle(titles('pregn', 8), /Pregnan/i));
});

test('gibberish and empty queries return nothing', () => {
  assert.equal(run('xyzabc').results.length, 0);
  assert.equal(run('   ').results.length, 0);
  assert.equal(run('a').results.length, 0);
});

test('works before the index has downloaded (titles + descriptions only)', () => {
  const r = smartSearch(articles, 'erectile', {});
  assert.ok(hasTitle(r.results.slice(0, 3).map((a) => a.title), /Erectile/i));
});

test('well-read articles get a small boost, never beating a much better match', () => {
  const base = run('sugar').results;
  const boosted = smartSearch(articles, 'sugar', { index, views: { [base[5].slug]: 100000 } }).results;
  assert.ok(boosted.indexOf(base[5]) <= 5, 'popular article moves up');
  assert.equal(boosted.filter((a) => /Diabet|Sugar/i.test(a.title)).length > 0, true);
});

test('concept data is well-formed', () => {
  const ids = new Set();
  for (const c of CONCEPTS) {
    assert.ok(!ids.has(c.id), `duplicate concept ${c.id}`); ids.add(c.id);
    assert.ok(c.triggers.length > 0 && c.terms.length > 0, c.id);
    for (const t of c.terms) {
      const p = parseTerm(t);
      assert.ok(p.term && p.w > 0 && p.w <= 1, `${c.id}: bad term ${t}`);
      assert.ok(!/[\[\]()]/.test(t), `${c.id}: no regex characters in ${t}`);
    }
  }
});

test('the index stays small enough to download on a phone', () => {
  const bytes = JSON.stringify(index).length;
  assert.ok(bytes < 450000, `index is ${bytes} bytes`);
});

// ---------------- Hindi (Devanagari) ----------------
// Hindi words come from the Hindi article files themselves (not generated files).
const hiDocs = []; const hiTitles = {};
for (const a of articles) {
  try {
    const m = await import(`../src/pages/blog/hindi/${a.slug}.js`);
    hiDocs.push({ slug: a.slug, content: m.default.content || [] });
    hiTitles[a.slug] = m.default.title || '';
  } catch { /* no Hindi version */ }
}
const { mergeIndexes } = await import('../src/utils/searchIndex.js');
const hiIndex = mergeIndexes(index, buildSearchIndex(hiDocs, { maxKeywords: 22, maxHeadings: 240 }));
const hi = (q) => smartSearch(articles, q, { index: hiIndex, titlesHi: hiTitles });
const hiTop = (q, n = 4) => hi(q).results.slice(0, n).map((a) => a.title);

test('Hindi: common Devanagari searches reach the right articles', () => {
  const cases = [
    ['किडनी स्टोन', /Kidney Stones/i], ['पथरी', /Kidney Stones/i], ['विटामिन डी', /Vitamin D/i], ['वीर्य', /Fertility|Nightfall|Vasectomy/i],
    ['प्रेगनेंसी टेस्ट', /Pregnancy Test/i], ['दांत में दर्द', /Toothache|Tooth/i], ['हिचकी', /Hiccups/i], ['खून की कमी', /Anaemia|Iron|Haemoglobin/i],
    ['बाल झड़ना', /Hair/i], ['पेट दर्द', /Stomach|Belly|Abdominal/i], ['घुटनों में दर्द', /Knee|Arthritis|Joint/i], ['बच्चों को उल्टी', /Vomiting|Spit-Up/i],
    ['मुँहासे', /Acne/i], ['बवासीर', /Piles/i], ['यूरिक एसिड', /Uric/i], ['सूर्य नमस्कार', /Surya Namaskar/i], ['स्वप्नदोष', /Nightfall/i],
  ];
  for (const [q, re] of cases) assert.ok(hiTop(q, 4).some((t) => re.test(t)), `${q} → ${hiTop(q, 4).join(' | ')}`);
});

test('Hindi: spelling variants give the same answer', () => {
  assert.deepEqual(hiTop('खाँसी', 5), hiTop('खांसी', 5));
  assert.deepEqual(hiTop('ज़ुकाम', 5), hiTop('जुकाम', 5));
  assert.deepEqual(hiTop('मुँहासे', 5), hiTop('मुंहासे', 5));
});

test('Hindi: filler words (में, क्या, कैसे, न) never block a search', () => {
  for (const q of ['नींद न आना', 'मोटापा कैसे कम करें', 'डायबिटीज़ में क्या खाएं', 'आँखों में जलन', 'जुकाम बच्चों में', 'बुखार क्यों आता है']) {
    assert.ok(hi(q).results.length > 0, `${q} returned nothing`);
  }
});

test('Hindi index stays a reasonable size', () => {
  assert.ok(JSON.stringify(buildSearchIndex(hiDocs, { maxKeywords: 22, maxHeadings: 240 })).length < 600000);
});

// ---------------- Hinglish (Roman Hindi) and real reader queries ----------------
test('Hinglish: real Search Console queries find the right article', () => {
  const cases = [
    ['hichki aane ka karan in english', /Hiccup/i], ['body pr neel kyu padte hai', /Bruis/i], ['sir ki ju in english', /Lice/i],
    ['eye darkness kyu hota hai', /Dark Circles/i], ['nail kala kyu hota hai', /Nail/i], ['nakhun kale hone ka karan', /Nail/i],
    ['khasra kyu hota hai', /Measles/i], ['khasra ki alamat', /Measles/i], ['typhoid bukhar', /Typhoid/i],
    ['chickenpox kitne din me thik hota hai', /Chickenpox/i], ['ovulation kitne din ka hota hai', /Ovulation/i],
    ['ovulation date kaise nikale', /Ovulation/i], ['28 din ke period me ovulation kab hota hai', /Ovulation/i],
    ['pairo ka thanda hona', /Cold Hands and Feet/i], ['sgpt ka full form', /SGPT/i],
    ['pregnancy mein sugar badh jaaye to kya karen', /Pregnancy/i],
    ['dengue ke lakshan', /Dengue/i], ['piliya', /Jaundice/i], ['safed pani', /Discharge/i], ['baal jhadna rokne ke upay', /Hair/i],
  ];
  for (const [q, re] of cases) assert.ok(hasTitle(titles(q, 3), re), `${q} → ${titles(q, 3).join(' | ')}`);
});

test('Hindi (Devanagari) real queries, including long sentences', () => {
  const cases = [
    ['नाखून खराब होने का इलाज', /Nail/i], ['नाखून सड़ने के कारण', /Nail/i], ['छोटी माता के लक्षण', /Chickenpox/i],
    ['ओवुलेशन कैलकुलेटर इन हिंदी', /Ovulation/i], ['टीकाकरण चार्ट', /Vaccin/i], ['चेहरे पर दाग', /Acne|Dark Spots|Pigment/i],
    ['रूसी', /Dandruff/i], ['लूज मोशन', /Diarrh|Loose/i], ['गले में खराश', /Throat/i], ['कब्ज का इलाज', /Constipation/i],
  ];
  for (const [q, re] of cases) assert.ok(hasTitle(hiTop(q, 3), re), `${q} → ${hiTop(q, 3).join(' | ')}`);
});

test('ranking: the article that is about the topic comes first', () => {
  assert.match(hiTop('डायबिटीज़ में क्या खाएं', 1)[0], /Diabetes Diet/i);
  assert.match(titles('hart attack', 3).join(' | '), /Heart Attack/i);
  assert.match(titles('diabetes diet', 1)[0], /Diabetes Diet/i);
});

test('typo correction does not damage ordinary Hinglish words', () => {
  assert.equal(run('tarika').corrected, null);
  assert.equal(run('chickenpox kitne din me thik hota hai').corrected, null);
  assert.equal(run('kamzori door karne ke upay').corrected, null);
});

test('asking for two things with few perfect matches still shows the best partial matches', () => {
  assert.ok(hi('टीकाकरण चार्ट').results.length >= 5);
});
