// Baby growth, kick counter, check-up calendar, period tracker, BP and sugar (src/pages/tools/*)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as growth from '../src/pages/tools/babyGrowth.js';
import * as kick from '../src/pages/tools/kickCount.js';
import * as cal from '../src/pages/tools/checkupPlan.js';
import * as period from '../src/pages/tools/periodCycle.js';
import * as bp from '../src/pages/tools/bpSugar.js';
import * as food from '../src/pages/tools/foodCalories.js';
import { WHO_LMS } from '../src/pages/tools/whoGrowthData.js';
import { articles } from '../src/pages/blog/blogData.js';
// Slugs from the tracked source. (pages/blog/articles/ is generated during the build, after the tests, so it does not exist on a fresh checkout.)
const SLUGS = new Set(articles.map((a) => a.slug));

const U = (y, m, d) => Date.UTC(y, m - 1, d);
const iso = (t) => new Date(t).toISOString().slice(0, 10);

// ---- baby growth ----
test('WHO data: 61 months for each of the four tables, median matches known values', () => {
  for (const k of ['wm', 'wf', 'lm', 'lf']) assert.equal(WHO_LMS[k].length, 61);
  assert.ok(Math.abs(WHO_LMS.wm[12][1] - 9.65) < 0.05);  // boys 12 months median weight
  assert.ok(Math.abs(WHO_LMS.wf[6][1] - 7.3) < 0.1);     // girls 6 months
  assert.ok(Math.abs(WHO_LMS.lm[12][1] - 75.7) < 0.2);   // boys 12 months length
});
test('median weight is the 50th percentile and WHO -2 SD is about the 2nd', () => {
  const today = U(2026, 12, 1);
  const dob = iso(today - Math.round(12 * 30.4375) * 86400000);
  const r = growth.calculate({ sex: 'm', dob, weight: 9.65, length: '', today });
  assert.ok(Math.abs(r.weight.percentile - 50) < 3, String(r.weight.percentile));
  assert.equal(r.weight.band, 'normal');
  const low = growth.calculate({ sex: 'm', dob, weight: 7.7, length: '', today });
  assert.ok(low.weight.percentile < 4 && low.weight.percentile > 1, String(low.weight.percentile));
  const lower = growth.calculate({ sex: 'm', dob, weight: 6.5, length: '', today });
  assert.equal(lower.weight.band, 'severeLow');
});
test('percentile bands: high weight and short length are flagged', () => {
  const today = U(2026, 12, 1);
  const dob = iso(today - Math.round(12 * 30.4375) * 86400000);
  assert.equal(growth.calculate({ sex: 'f', dob, weight: 13.5, length: '', today }).weight.band, 'veryHigh');
  assert.equal(growth.calculate({ sex: 'f', dob, weight: '', length: 66, today }).length.band, 'severeShort');
});
test('growth input checks', () => {
  const today = U(2026, 12, 1);
  assert.equal(growth.calculate({ sex: '', dob: '2026-01-01', weight: 5, today }).error, 'sex');
  assert.equal(growth.calculate({ sex: 'm', dob: '', weight: 5, today }).error, 'dob');
  assert.equal(growth.calculate({ sex: 'm', dob: '2027-01-01', weight: 5, today }).error, 'future');
  assert.equal(growth.calculate({ sex: 'm', dob: '2018-01-01', weight: 5, today }).error, 'tooOld');
  assert.equal(growth.calculate({ sex: 'm', dob: '2026-06-01', weight: '', length: '', today }).error, 'none');
  assert.equal(growth.calculate({ sex: 'm', dob: '2026-06-01', weight: 0.2, today }).error, 'badWeight');
  assert.equal(growth.calculate({ sex: 'm', dob: '2026-06-01', weight: 5, length: 10, today }).error, 'badLength');
  assert.ok(growth.calculate({ sex: 'm', dob: '2026-11-25', weight: 25, today }).suspect);
});
test('age label', () => {
  assert.equal(growth.ageLabel(7.4), '7 months');
  assert.equal(growth.ageLabel(14, 'en'), '1 year 2 months');
  assert.equal(growth.ageLabel(26, 'hi'), '2 saal 2 mahine');
});

// ---- kick counter ----
test('kick counter status', () => {
  assert.equal(kick.status(4, 600), 'counting');
  assert.equal(kick.status(10, 3600), 'done');
  assert.equal(kick.status(10, 2 * 3600 + 1), 'late');
  assert.equal(kick.status(7, 2 * 3600 + 1), 'short');
  assert.equal(kick.fmtClock(75), '01:15');
  assert.equal(kick.fmtClock(3725), '1:02:05');
  assert.equal(kick.addHistory(Array.from({ length: 10 }, (_, i) => i), 99).length, 10);
});

// ---- check-up calendar ----
test('check-up calendar: weeks, due date and states', () => {
  const today = U(2026, 12, 1);
  const lmp = iso(today - 22 * 7 * 86400000);
  const r = cal.planFrom({ mode: 'lmp', date: lmp, today });
  assert.equal(r.weeks, 22);
  assert.equal(iso(r.due), iso(today - 22 * 7 * 86400000 + 280 * 86400000));
  const by = Object.fromEntries(r.rows.map((x) => [x.id, x.state]));
  assert.equal(by.nt, 'past');
  assert.equal(by.anomaly, 'now');
  assert.equal(by.gdm, 'soon');
  assert.equal(by.weekly, 'later');
  const sorted = r.rows.map((x) => x.start);
  assert.deepEqual(sorted, [...sorted].sort((a, b) => a - b));
});
test('check-up calendar from due date and input checks', () => {
  const today = U(2026, 12, 1);
  const due = iso(today + 140 * 86400000);
  assert.equal(cal.planFrom({ mode: 'due', date: due, today }).weeks, 20);
  assert.equal(cal.planFrom({ mode: 'lmp', date: '2027-01-01', today }).error, 'future');
  assert.equal(cal.planFrom({ mode: 'lmp', date: '2025-01-01', today }).error, 'tooOld');
  assert.equal(cal.planFrom({ mode: 'due', date: '2026-10-01', today }).error, 'dueOld');
  assert.equal(cal.planFrom({ mode: 'due', date: '2028-12-01', today }).error, 'dueFar');
  assert.equal(cal.planFrom({ mode: 'lmp', date: 'x', today }).error, 'invalid');
});

// ---- period tracker ----
test('period tracker: average, next date and fertile window', () => {
  const today = U(2026, 12, 20);
  const a = period.analyse(['2026-09-01', '2026-09-29', '2026-10-27', '2026-11-24'], today);
  assert.equal(a.avg, 28);
  assert.equal(iso(a.next), '2026-12-22');
  assert.equal(a.daysToNext, 2);
  assert.equal(a.irregular, false);
  assert.equal(iso(a.ovulation), '2026-12-08');
  assert.equal(iso(a.window.from), '2026-12-03');
});
test('period tracker: late, irregular and no-period flags', () => {
  const late = period.analyse(['2026-10-01', '2026-10-29', '2026-11-26'], U(2027, 1, 10));
  assert.ok(late.lateWeek && late.lateBy >= 7);
  const irregular = period.analyse(['2026-06-01', '2026-06-25', '2026-08-10', '2026-09-01'], U(2026, 9, 5));
  assert.ok(irregular.irregular);
  assert.equal(irregular.window, null);
  assert.ok(period.analyse(['2026-08-01'], U(2026, 11, 20)).noPeriod90);
  assert.equal(period.analyse([], U(2026, 11, 20)).count, 0);
});
test('period tracker: add rules', () => {
  const today = U(2026, 12, 20);
  assert.equal(period.addDate([], '2027-01-01', today).error, 'future');
  assert.equal(period.addDate([], '2024-01-01', today).error, 'old');
  assert.equal(period.addDate([], 'nope', today).error, 'invalid');
  assert.deepEqual(period.addDate(['2026-11-01'], '2026-11-01', today).list, ['2026-11-01']);
  assert.deepEqual(period.addDate(['2026-11-01'], '2026-10-04', today).list, ['2026-10-04', '2026-11-01']);
});

// ---- BP and sugar ----
test('blood pressure categories', () => {
  const c = (s, d) => bp.bpCategory(s, d).cat;
  assert.equal(c(118, 76), 'normal');
  assert.equal(c(124, 78), 'raised');
  assert.equal(c(134, 78), 'early');
  assert.equal(c(118, 84), 'early');
  assert.equal(c(140, 85), 'high');
  assert.equal(c(128, 92), 'high');
  assert.equal(c(185, 100), 'crisis');
  assert.equal(c(85, 58), 'low');
  assert.equal(bp.bpCategory(80, 90).error, 'order');
  assert.equal(bp.bpCategory(400, 80).error, 'range');
});
test('blood sugar categories (no diabetes)', () => {
  const c = (t, v) => bp.sugarCategory(t, v).cat;
  assert.equal(c('fasting', 92), 'normal');
  assert.equal(c('fasting', 110), 'pre');
  assert.equal(c('fasting', 130), 'diab');
  assert.equal(c('after', 130), 'normal');
  assert.equal(c('after', 170), 'pre');
  assert.equal(c('after', 230), 'diab');
  assert.equal(c('random', 320), 'veryHigh');
  assert.equal(c('fasting', 65), 'low');
  assert.equal(c('fasting', 45), 'severeLow');
  assert.equal(c('hba1c', 5.4), 'normal');
  assert.equal(c('hba1c', 6), 'pre');
  assert.equal(c('hba1c', 7.2), 'diab');
  assert.equal(c('hba1c', 11), 'diabVeryHigh');
});
test('blood sugar targets for people with diabetes', () => {
  const c = (t, v) => bp.sugarCategory(t, v, true).cat;
  assert.equal(c('fasting', 120), 'inTarget');
  assert.equal(c('fasting', 150), 'aboveTarget');
  assert.equal(c('after', 200), 'aboveTarget');
  assert.equal(c('hba1c', 6.8), 'inTarget');
  assert.equal(c('hba1c', 9.5), 'wellAbove');
  assert.equal(c('fasting', 60), 'low');
});

// ---- copy: both languages complete, links valid ----
const modules = { growth, kick, cal, period, bp, food };
const keysOf = (o) => Object.keys(o).sort().join(',');
test('every new tool has matching English and Hindi copy', () => {
  for (const [name, m] of Object.entries(modules)) {
    assert.equal(keysOf(m.COPY.en), keysOf(m.COPY.hi), name);
    assert.equal(m.COPY.en.faq.length, m.COPY.hi.faq.length, name);
    for (const lang of ['en', 'hi']) {
      for (const k of ['seoTitle', 'seoDesc', 'title', 'subtitle', 'intro', 'safety', 'privacy', 'how']) assert.ok(m.COPY[lang][k], `${name} ${lang} ${k}`);
      assert.ok(m.COPY[lang].seoTitle.length <= 95, `${name} ${lang} seoTitle length ${m.COPY[lang].seoTitle.length}`);
      assert.ok(m.COPY[lang].seoDesc.length <= 260, `${name} ${lang} seoDesc length ${m.COPY[lang].seoDesc.length}`);
      assert.ok(!/[\u0900-\u097F]/.test(JSON.stringify(m.COPY[lang]).replace(/\\u/g, '')) , `${name} ${lang} has Devanagari`);
    }
  }
});
test('BP and sugar advice exists for every category', () => {
  for (const lang of ['en', 'hi']) {
    for (const k of ['normal', 'raised', 'early', 'high', 'crisis', 'low']) assert.ok(bp.COPY[lang].advice[`bp_${k}`], `${lang} bp_${k}`);
    for (const k of ['normal', 'pre', 'diab', 'diabVeryHigh', 'veryHigh', 'low', 'severeLow', 'inTarget', 'aboveTarget', 'wellAbove']) assert.ok(bp.COPY[lang].advice[`sg_${k}`], `${lang} sg_${k}`);
    for (const k of Object.keys(bp.COPY[lang].cats)) assert.ok(bp.COPY[lang].cats[k]);
  }
});
test('growth advice exists for every band', () => {
  for (const lang of ['en', 'hi']) for (const b of ['severeLow', 'low', 'normal', 'high', 'veryHigh', 'severeShort', 'short', 'tall', 'veryTall']) {
    assert.ok(growth.COPY[lang].advice[b], b);
    assert.ok(growth.COPY[lang].bands[b], b);
  }
});
test('related articles exist as article files', () => {
  for (const [name, m] of Object.entries(modules)) {
    for (const slug of m.RELATED_ARTICLES || []) {
      assert.ok(SLUGS.has(slug), `${name}: ${slug}`);
    }
  }
  const links = readFileSync(new URL('../src/pages/tools/toolLinks.js', import.meta.url), 'utf8');
  for (const m of links.matchAll(/^\s+'([a-z0-9-]+)',$/gm)) {
    assert.ok(SLUGS.has(m[1]), `toolLinks: ${m[1]}`);
  }
});

// A logic file and a page named the same apart from case (kickCounter.js / KickCounter.jsx) clash on
// case-insensitive disks and make the page import resolve to the wrong file.
test('no two files in pages/tools share a name apart from case and extension', () => {
  const dir = new URL('../src/pages/tools/', import.meta.url);
  const seen = new Map();
  for (const f of readdirSync(dir)) {
    const key = f.replace(/\.(jsx?|mjs)$/, '').toLowerCase();
    assert.ok(!seen.has(key), `${f} clashes with ${seen.get(key)}`);
    seen.set(key, f);
  }
});

// ---- food calories ----
test('food stepper: first tap adds one serving, then half steps, minus from 1 goes to 0', () => {
  assert.equal(food.nextServings(0, 1), 1);
  assert.equal(food.nextServings(1, 1), 1.5);
  assert.equal(food.nextServings(1.5, -1), 1);
  assert.equal(food.nextServings(1, -1), 0);
  assert.equal(food.nextServings(undefined, -1), 0);
});
test('food calories: totals, steps and daily share', () => {
  let plate = {};
  plate = food.setServings(plate, 'roti', 2);
  plate = food.setServings(plate, 'daltadka', 1);
  plate = food.setServings(plate, 'ghee', 1.5);
  const t = food.totals(plate);
  assert.equal(t.kcal, 420);     // 200 + 150 + 67.5 -> nearest 5
  assert.equal(t.items, 3);
  assert.equal(t.protein, 13);   // 6 + 7 + 0
  assert.equal(food.share(1660, 'woman', 'sedentary').pct, 100);
  assert.equal(food.share(1055, 'man', 'sedentary').pct, 50);
  assert.deepEqual(food.setServings({ roti: 1 }, 'roti', 0), {});
  assert.equal(food.setServings({}, 'roti', 99).roti, food.MAX_SERVINGS);
  assert.equal(food.setServings({}, 'roti', 0.7).roti, 0.5);
});
test('food list: unique keys, sane values, both names', () => {
  const keys = new Set();
  for (const f of food.FOODS) {
    assert.ok(!keys.has(f.key), f.key); keys.add(f.key);
    assert.ok(f.kcal > 0 && f.kcal <= 600 && f.kcal % 5 === 0, `${f.key} kcal`);
    assert.ok(f.protein >= 0 && f.protein <= 40, `${f.key} protein`);
    assert.ok(f.en && f.hi && food.GROUPS.en[f.group] && food.GROUPS.hi[f.group], f.key);
  }
  assert.ok(food.FOODS.length >= 45);
});
