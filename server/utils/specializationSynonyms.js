// ============================================
// Specialization synonyms
// ============================================
// Doctors type their specialization as free text, so equivalent specialties
// get worded differently — most commonly "Internal Medicine" (and "GP",
// "Family Medicine") for what patients search as "General Physician". Because
// doctor search is a plain substring match on the specialization string, an
// "Internal Medicine" doctor would never surface for a "General Physician"
// search even though they treat the same everyday problems (fever, body pain,
// thyroid, arthritis, etc.).
//
// This maps a searched term to the FULL set of equivalent terms, so the
// backend can match any of them. Editing this one list fixes every search
// path at once (home symptom search, the specialization tiles, the doctor-list
// filter, and the /specialization/:slug pages all funnel through the same
// backend specialization filter).
//
// Each inner array is a group of interchangeable terms. Matching is
// case-insensitive and substring-based (same as the existing search), so
// "General Physician" already catches "General Physician / Diabetologist" etc.

const SYNONYM_GROUPS = [
  // General/family medicine — the big one the owner hit.
  ['General Physician', 'Internal Medicine', 'Internal Medicine Specialist',
   'Physician', 'General Medicine', 'Family Medicine', 'Family Physician', 'GP'],

  // Women's health — doctors write this many different ways: the British
  // spelling ("Gynaecologist"), the American spelling ("Gynecologist"), the
  // obstetrics-combined forms ("Obstetrician and Gynaecologist", "OB-GYN"),
  // and even a common letter-swap typo ("Gyanecologist"). They are all the
  // same specialty to a patient searching "Gynaecologist", so group them so
  // the /specialization/gynaecologist page and every search surfaces them all.
  // Matching is case-insensitive substring, so each short root here (e.g.
  // "Gynecologist") also catches the combined forms that contain it.
  ['Gynaecologist', 'Gynecologist', 'Gyanecologist',
   'Obstetrician and Gynaecologist', 'Obstetrician and Gynecologist',
   'OB-GYN', 'OBGYN', 'Obstetrician', 'Fertility specialist'],

  // Lab/infection specialty — doctors write either the person ("Microbiologist")
  // or the field ("Microbiology"); substring search wouldn't otherwise match
  // one against the other. This is a LAB specialty, kept separate from clinical
  // GP care on purpose (a microbiologist is not a substitute general physician).
  ['Microbiologist', 'Microbiology'],
  // The same pattern for the other specialties: doctors write the person
  // ("Ophthalmologist") or the field ("Ophthalmology"), or a British/American
  // spelling, and a plain substring search would not link one to the other.
  // (Found when "Ophthalmology" doctors did not appear on the Ophthalmologist
  // page.) Only whole specialty words are listed. Short abbreviations such as
  // "ENT" are deliberately left out because they sit inside other words
  // ("dENTist").
  ['Ophthalmologist', 'Ophthalmology'],
  ['Anesthesiologist', 'Anaesthesiologist', 'Anesthesiology', 'Anaesthesiology'],
  ['Cardiologist', 'Cardiology'],
  ['Dermatologist', 'Dermatology'],
  ['Neurologist', 'Neurology'],
  ['Psychiatrist', 'Psychiatry'],
  ['Urologist', 'Urology'],
  ['Nephrologist', 'Nephrology'],
  ['Endocrinologist', 'Endocrinology'],
  ['Gastroenterologist', 'Gastroenterology'],
  ['Pulmonologist', 'Pulmonology'],
  ['Rheumatologist', 'Rheumatology'],
  ['Oncologist', 'Oncology'],
  ['Pediatrician', 'Paediatrician', 'Pediatrics', 'Paediatrics'],
  ['Orthopedic', 'Orthopaedic'],
  ['Dentist', 'Dentistry', 'Dental Surgeon'],
  ['Dietitian', 'Dietician'],
];

// Given a searched specialization term, return the list of equivalent terms
// (including the original). If the term isn't part of any synonym group, just
// returns [term] so behaviour is unchanged for everything else.
const getSpecializationSynonyms = (term) => {
  if (!term) return [];
  const norm = String(term).trim().toLowerCase();
  for (const group of SYNONYM_GROUPS) {
    if (group.some((t) => t.toLowerCase() === norm)) {
      return group;
    }
  }
  return [term];
};

module.exports = { getSpecializationSynonyms, SYNONYM_GROUPS };
