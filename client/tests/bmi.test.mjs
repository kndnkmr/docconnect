// Healthy Weight Check — BMI + waist with Indian cut-offs (src/pages/tools/bmi.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, categoryOf, markerPct, COPY, BAR, RELATED_ARTICLES } from '../src/pages/tools/bmi.js';

const base = { sex: 'man', age: 35, heightCm: 170, weightKg: 72 };

test('170 cm / 72 kg is 24.9: the overweight band for Indians, healthy range 54 to 66 kg', () => {
  const r = calculate(base);
  assert.equal(r.bmi, 24.9);
  assert.equal(r.category, 'over');
  assert.equal(r.healthyMin, 54);
  assert.equal(r.healthyMax, 66);
  assert.equal(r.urgent, '');
});

test('Indian cut-offs: 18.5 / 23 / 25 / 30 are exact boundaries', () => {
  assert.equal(categoryOf(18.4), 'under');
  assert.equal(categoryOf(18.5), 'healthy');
  assert.equal(categoryOf(22.9), 'healthy');
  assert.equal(categoryOf(23), 'over');
  assert.equal(categoryOf(24.9), 'over');
  assert.equal(categoryOf(25), 'obese1');
  assert.equal(categoryOf(29.9), 'obese1');
  assert.equal(categoryOf(30), 'obese2');
});

test('boundaries from real inputs (200 cm tall makes BMI = kg / 4)', () => {
  const cat = (kg) => calculate({ ...base, heightCm: 200, weightKg: kg }).category;
  assert.equal(cat(73.6), 'under'); // 18.4
  assert.equal(cat(74), 'healthy'); // 18.5
  assert.equal(cat(91.6), 'healthy'); // 22.9
  assert.equal(cat(92), 'over'); // 23.0
  assert.equal(cat(100), 'obese1'); // 25.0
  assert.equal(cat(120), 'obese2'); // 30.0
});

test('very low and very high BMI ask for a doctor instead of ordinary advice', () => {
  assert.equal(calculate({ ...base, heightCm: 150, weightKg: 35 }).urgent, 'low'); // 15.6
  assert.equal(calculate({ ...base, heightCm: 150, weightKg: 40 }).urgent, ''); // 17.8
  assert.equal(calculate({ ...base, heightCm: 165, weightKg: 100 }).urgent, 'high'); // 36.7
  assert.equal(calculate({ ...base, heightCm: 165, weightKg: 90 }).urgent, ''); // 33.1
});

test('waist limits: 90 cm for men, 80 cm for women (at or above counts)', () => {
  assert.equal(calculate({ ...base, waistCm: 90 }).waist.above, true);
  assert.equal(calculate({ ...base, waistCm: 89 }).waist.above, false);
  assert.equal(calculate({ ...base, sex: 'woman', waistCm: 80 }).waist.above, true);
  assert.equal(calculate({ ...base, sex: 'woman', waistCm: 79 }).waist.above, false);
  assert.equal(calculate({ ...base, waistCm: 92 }).waist.limit, 90);
});

test('waist is optional: empty or missing gives no waist card', () => {
  assert.equal(calculate(base).waist, null);
  assert.equal(calculate({ ...base, waistCm: '' }).waist, null);
  assert.equal(calculate({ ...base, waistCm: '  ' }).waist, null);
});

test('accepts numbers typed as text, including a decimal comma', () => {
  const r = calculate({ sex: 'woman', age: '30', heightCm: '160', weightKg: '55,5' });
  assert.equal(r.bmi, 21.7);
  assert.equal(r.category, 'healthy');
});

test('errors: missing sex or numbers, children, impossible values', () => {
  assert.equal(calculate({ ...base, sex: '' }).error, 'invalid');
  assert.equal(calculate({ ...base, age: '' }).error, 'invalid');
  assert.equal(calculate({ ...base, weightKg: 'abc' }).error, 'invalid');
  assert.equal(calculate({ ...base, age: 17 }).error, 'child');
  assert.equal(calculate({ ...base, age: 0 }).error, 'invalid');
  assert.equal(calculate({ ...base, age: 101 }).error, 'invalid');
  assert.equal(calculate({ ...base, heightCm: 100 }).error, 'badHeight');
  assert.equal(calculate({ ...base, heightCm: 250 }).error, 'badHeight');
  assert.equal(calculate({ ...base, weightKg: 10 }).error, 'badWeight');
  assert.equal(calculate({ ...base, weightKg: 300 }).error, 'badWeight');
  assert.equal(calculate({ ...base, waistCm: 20 }).error, 'badWaist');
  assert.equal(calculate({ ...base, waistCm: 'x' }).error, 'badWaist');
});

test('the "You" marker moves right as BMI rises and stays on the bar', () => {
  let prev = -1;
  for (const b of [10, 15, 17, 18.5, 20, 22.9, 23, 24.9, 25, 28, 30, 35, 50]) {
    const p = markerPct(b);
    assert.ok(p >= 0 && p <= 100, `marker for ${b} is on the bar`);
    assert.ok(p >= prev, `marker for ${b} does not move left`);
    prev = p;
  }
  assert.equal(markerPct(18.5), BAR[0].pct);
  assert.equal(Math.round(BAR.reduce((s, b) => s + b.pct, 0)), 100);
});

test('English and Hindi copy have the same fields and the same list sizes', () => {
  const keys = (o) => Object.keys(o).sort();
  assert.deepEqual(keys(COPY.en), keys(COPY.hi));
  assert.deepEqual(keys(COPY.en.cat), keys(COPY.hi.cat));
  assert.deepEqual(keys(COPY.en.advice), keys(COPY.hi.advice));
  for (const k of Object.keys(COPY.en.advice)) assert.equal(COPY.en.advice[k].length, COPY.hi.advice[k].length);
  assert.equal(COPY.en.faq.length, COPY.hi.faq.length);
  for (const lang of ['en', 'hi']) {
    assert.ok(COPY[lang].seoDesc.length <= 165, `${lang} description is short enough`);
    assert.ok(COPY[lang].healthyRange(54, 66).includes('54'));
    assert.ok(COPY[lang].waistTitleAbove(92, 90, 'x').includes('92'));
  }
});

test('related articles are unique', () => {
  assert.equal(new Set(RELATED_ARTICLES).size, RELATED_ARTICLES.length);
});
