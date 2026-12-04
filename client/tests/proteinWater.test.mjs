// Protein and Water Check (src/pages/tools/proteinWater.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, COPY, RELATED_ARTICLES, FOODS } from '../src/pages/tools/proteinWater.js';
const base = { group: 'woman', senior: false, weightKg: 58, activity: 'sit', hot: false, confirmed: true };

test('woman 58 kg, sitting, normal weather: 48 g protein, 1.6 L (8 glasses)', () => {
  const r = calculate(base);
  assert.equal(r.protein.min, 48);
  assert.equal(r.protein.max, 48);
  assert.equal(r.water.min, 1.6);
  assert.equal(r.water.glassesMin, 8);
});
test('man gets 2.0 L of drinks (10 glasses) at the same settings', () => {
  const r = calculate({ ...base, group: 'man', weightKg: 65 });
  assert.equal(r.protein.min, 54);
  assert.equal(r.water.min, 2.0);
  assert.equal(r.water.glassesMin, 10);
});
test('hot weather adds 0.5 L, hard training adds 0.5 L more', () => {
  assert.equal(calculate({ ...base, hot: true }).water.min, 2.1);
  assert.equal(calculate({ ...base, activity: 'train' }).water.min, 2.1);
  assert.equal(calculate({ ...base, activity: 'train', hot: true }).water.min, 2.6);
});
test('activity raises the protein range: active 0.83 to 1.0, training 1.0 to 1.2 g per kg', () => {
  const a = calculate({ ...base, weightKg: 60, activity: 'active' }).protein;
  assert.deepEqual([a.min, a.max], [50, 60]);
  const t = calculate({ ...base, weightKg: 60, activity: 'train' }).protein;
  assert.deepEqual([t.min, t.max], [60, 72]);
});
test('60 and over: 1.0 to 1.2 g per kg whatever the activity', () => {
  for (const activity of ['sit', 'active', 'train']) {
    const p = calculate({ ...base, weightKg: 60, senior: true, activity }).protein;
    assert.deepEqual([p.min, p.max], [60, 72]);
  }
});
test('pregnant or feeding: water range, no protein number', () => {
  const r = calculate({ ...base, group: 'pregnant', senior: true });
  assert.equal(r.protein, null);
  assert.equal(r.senior, false);
  assert.deepEqual([r.water.min, r.water.max], [1.9, 2.2]);
});
test('without the safety tick no result is given', () => {
  assert.equal(calculate({ ...base, confirmed: false }).error, 'confirm');
  assert.equal(calculate({ ...base, confirmed: undefined }).error, 'confirm');
  assert.equal(calculate({ ...base, confirmed: 'true' }).error, 'confirm');
});
test('errors: missing choices, bad or impossible weight', () => {
  assert.equal(calculate({ ...base, group: '' }).error, 'invalid');
  assert.equal(calculate({ ...base, activity: '' }).error, 'invalid');
  assert.equal(calculate({ ...base, weightKg: '' }).error, 'invalid');
  assert.equal(calculate({ ...base, weightKg: 'abc' }).error, 'invalid');
  assert.equal(calculate({ ...base, weightKg: 10 }).error, 'badWeight');
  assert.equal(calculate({ ...base, weightKg: 300 }).error, 'badWeight');
});
test('accepts a weight typed as text with a decimal comma', () => {
  assert.equal(calculate({ ...base, weightKg: '58,5' }).protein.min, 49);
});
test('protein per meal is a third of the middle of the range', () => {
  assert.equal(calculate(base).protein.perMeal, 16);
});
test('English and Hindi copy have the same fields and list sizes', () => {
  const keys = (o) => Object.keys(o).sort();
  assert.deepEqual(keys(COPY.en), keys(COPY.hi));
  assert.deepEqual(keys(COPY.en.foods), keys(COPY.hi.foods));
  assert.equal(COPY.en.tips.length, COPY.hi.tips.length);
  assert.equal(COPY.en.faq.length, COPY.hi.faq.length);
  for (const f of FOODS) assert.ok(COPY.en.foods[f.key] && COPY.hi.foods[f.key]);
  for (const lang of ['en', 'hi']) {
    assert.ok(COPY[lang].seoDesc.length <= 165, `${lang} description is short enough`);
    assert.ok(COPY[lang].proteinValue(48, 48).includes('48'));
    assert.ok(COPY[lang].proteinValue(50, 60).includes('60'));
    assert.ok(COPY[lang].waterValue(1.6, 1.6).includes('1.6'));
    assert.ok(COPY[lang].perMeal(16).includes('16'));
    assert.ok(!/[\u0900-\u097F]|—/.test(JSON.stringify(COPY[lang])), `${lang} copy has no Devanagari or em-dash`);
  }
});
test('related articles are unique', () => {
  assert.equal(new Set(RELATED_ARTICLES).size, RELATED_ARTICLES.length);
});
