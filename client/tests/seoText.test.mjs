// Search title / description rules (src/utils/seoText.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seoTitle, seoDescription, DEFAULT_TITLE } from '../src/utils/seoText.js';

test('brand is added only when the title still fits in Google (~60)', () => {
  assert.equal(seoTitle('Health Blog'), 'Health Blog | ProMedicoz');
  assert.equal(seoTitle('Dr. Harinder Singh – Microbiology in Nabha'), 'Dr. Harinder Singh – Microbiology in Nabha | ProMedicoz');
  const long = 'Acidity and Heartburn: Causes, Quick Relief and When to Worry';
  assert.equal(seoTitle(long), long, 'long title: no brand, nothing cut');
  assert.ok(seoTitle('x'.repeat(47)).endsWith('| ProMedicoz') && seoTitle('x'.repeat(47)).length === 60);
  assert.equal(seoTitle('x'.repeat(48)), 'x'.repeat(48));
  assert.equal(seoTitle(''), DEFAULT_TITLE);
  assert.equal(seoTitle('  Two   spaces  '), 'Two spaces | ProMedicoz');
});

test('descriptions: short ones untouched, long ones end cleanly at a word', () => {
  assert.equal(seoDescription('Book a gynaecologist in Bhilai.'), 'Book a gynaecologist in Bhilai.');
  const long = 'Acidity and heartburn are common, but frequent symptoms can point to reflux or an ulcer. Learn the triggers, simple fixes that work, safe medicines, and the warning signs that need a doctor today.';
  const d = seoDescription(long);
  assert.ok(d.length <= 155, `length ${d.length}`);
  assert.ok(d.endsWith('…'));
  assert.ok(long.startsWith(d.slice(0, -1)), 'a clean prefix of the original');
  assert.ok(!/\s…$|[,;—-]…$/.test(d), 'no dangling space or comma before …');
  assert.equal(seoDescription(''), '');
});

// shortenTitle: long "headline: subtitle" titles are cut to the headline for the search title only.
import { shortenTitle } from '../src/utils/seoText.js';
test('shortenTitle keeps short titles and cuts long ones at ":" or "?"', () => {
  assert.equal(shortenTitle('Short title'), 'Short title');
  assert.equal(shortenTitle('कौन सी चाय सेहत के लिए सबसे अच्छी है? चाय, ग्रीन टी, ब्लैक टी और हर्बल चाय की तुलना'), 'कौन सी चाय सेहत के लिए सबसे अच्छी है?');
  const knee = shortenTitle('घुटने का दर्द: क्या वजह है और अपने घुटनों की रक्षा कैसे करें और क्या बचें हमेशा');
  assert.ok(knee.startsWith('घुटने का दर्द: क्या वजह है') && knee.length <= 58, knee);
  const noBreak = 'यह एक बहुत लंबा शीर्षक है जिसमें कोई विराम चिह्न नहीं है और यह साठ अक्षरों से ज़्यादा है ही';
  assert.equal(shortenTitle(noBreak), noBreak);
});
