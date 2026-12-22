// The English, Hindi and Telugu article pages are separate files. A feature added to the English
// page only (as happened with the sticky "Talk to a doctor" bar) silently never reaches Hindi or
// Telugu readers. This guard compares the reader actions (GA events) each page offers and FAILS
// when the English page has one that another page lacks, unless it is listed below on purpose.
// To fix a failure: add the feature to the other page, or list it here with the reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/pages/blog/${f}`, import.meta.url), 'utf8');
const events = (src) => new Set([...src.matchAll(/trackEvent\('([a-z_]+)'/g)].map((m) => m[1]));
const EN = events(read('BlogArticle.jsx'));
const HI = events(read('BlogArticleHi.jsx'));
const TE = events(read('BlogArticleTe.jsx'));

// Not meant to exist on that page.
const NOT_APPLICABLE = {
  hi: ['language_toggle', 'telugu_button_click'],   // the Hindi page has its own language links
  te: ['language_toggle', 'telugu_button_click'],
};
// Known gaps, to be ported (kept visible here so they are not forgotten).
const KNOWN_GAPS = {
  hi: ['article_jump', 'article_save', 'tool_due_date_entry', 'tool_ovulation_entry', 'tool_protein_water_entry', 'tool_report_entry', 'tool_vaccine_entry', 'tool_weight_check_entry'],
  te: ['article_jump', 'article_listen', 'article_save', 'find_doctor_click', 'tool_due_date_entry', 'tool_ovulation_entry', 'tool_protein_water_entry', 'tool_report_entry', 'tool_vaccine_entry', 'tool_weight_check_entry'],
};

for (const [lang, set] of [['hi', HI], ['te', TE]]) {
  test(`${lang}: every English reader action exists on the page, or is listed on purpose`, () => {
    const missing = [...EN].filter((e) => !set.has(e) && !NOT_APPLICABLE[lang].includes(e));
    const unexpected = missing.filter((e) => !KNOWN_GAPS[lang].includes(e));
    assert.deepEqual(unexpected, [], `English has ${unexpected.join(', ')} but the ${lang} page does not. Port it or list it in KNOWN_GAPS.`);
    const fixed = KNOWN_GAPS[lang].filter((e) => !missing.includes(e));
    assert.deepEqual(fixed, [], `${fixed.join(', ')} now exist on the ${lang} page: remove them from KNOWN_GAPS.`);
  });
}

test('the Hindi page has the doctor bar, the top nudge and the progress bar', () => {
  const src = read('BlogArticleHi.jsx');
  for (const k of ['hindi_sticky', 'hindi_top', 'barRef', 'noteProgress']) assert.ok(src.includes(k), `Hindi page lost ${k}`);
});
