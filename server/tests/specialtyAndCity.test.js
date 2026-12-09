// Tests for the specialty synonym groups and the city tidy-up.
// Run: node --test tests/specialtyAndCity.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { getSpecializationSynonyms, SYNONYM_GROUPS } = require('../utils/specializationSynonyms');
const { mergeCities } = require('../utils/cityTidy');

// A doctor's text matches a searched specialty when ANY term of its synonym
// group is a case-insensitive substring of it (same rule as the doctor list).
const matches = (searched, doctorText) =>
  getSpecializationSynonyms(searched).some((t) => String(doctorText).toLowerCase().includes(String(t).toLowerCase()));

test('field and person forms find each other (the Ophthalmology bug)', () => {
  assert.ok(matches('Ophthalmologist', 'Ophthalmology '));
  assert.ok(matches('Ophthalmology', 'Ophthalmologist'));
  assert.ok(matches('Anesthesiologist', 'Anesthesiology and physician'));
  assert.ok(matches('Cardiologist', 'Cardiology'));
  assert.ok(matches('Pediatrician', 'Paediatrics'));
  assert.ok(matches('Orthopedic', 'Orthopaedic surgeon'));
});

test('the existing groups still work', () => {
  assert.ok(matches('General Physician', 'INTERNAL MEDICINE'));
  assert.ok(matches('Gynaecologist', 'Gyanecologist'));
  assert.ok(matches('Gynaecologist', 'Obstetrician and Gynaecologist, Fertility specialist'));
  assert.ok(matches('Microbiologist', 'Microbiology'));
});

test('unrelated specialties are not mixed up', () => {
  assert.ok(!matches('Dermatologist', 'Neurology'));
  assert.ok(!matches('Cardiologist', 'Dentist'));
  assert.ok(!matches('Urologist', 'Nephrology'));
  assert.ok(!matches('Dentist', 'Ophthalmology'));
  // Terms with no group are returned unchanged.
  assert.deepEqual(getSpecializationSynonyms('ENT Specialist'), ['ENT Specialist']);
});

test('no short synonym can match inside an unrelated word (like ENT inside dentist)', () => {
  const allowedShort = new Set(['gp', 'ob-gyn', 'obgyn']);
  for (const group of SYNONYM_GROUPS) {
    for (const t of group) {
      if (t.length < 6) assert.ok(allowedShort.has(t.toLowerCase()), `short term "${t}" is risky as a substring`);
    }
  }
});

test('cities: stray spaces and case variants become one city', () => {
  const out = mergeCities([{ city: 'Rishikesh', count: 2 }, { city: 'Rishikesh ', count: 1 }, { city: 'durg', count: 1 }, { city: 'Durg', count: 1 }]);
  assert.deepEqual(out, [{ city: 'Rishikesh', count: 3 }, { city: 'Durg', count: 2 }]);
});

test('cities: "New delhi" joins Delhi', () => {
  const out = mergeCities([{ city: 'Delhi', count: 2 }, { city: 'New delhi', count: 1 }]);
  assert.deepEqual(out, [{ city: 'Delhi', count: 3 }]);
});

test('cities: "simga ,Raipur" joins Raipur because Raipur is a city in the data', () => {
  const out = mergeCities([{ city: 'Raipur', count: 3 }, { city: 'simga ,Raipur', count: 1 }, { city: 'Bhilai', count: 2 }]);
  assert.deepEqual(out, [{ city: 'Raipur', count: 4 }, { city: 'Bhilai', count: 2 }]);
});

test('cities: a comma value is never cut down to a state or a guess', () => {
  // No part is a known city, so it is left exactly as typed.
  assert.deepEqual(mergeCities([{ city: 'Raipur, Chhattisgarh', count: 1 }]), [{ city: 'Raipur, Chhattisgarh', count: 1 }]);
  // The known city wins, not the state.
  const out = mergeCities([{ city: 'Raipur', count: 1 }, { city: 'Raipur, Chhattisgarh', count: 1 }]);
  assert.deepEqual(out, [{ city: 'Raipur', count: 2 }]);
});

test('cities: empty and odd input is safe', () => {
  assert.deepEqual(mergeCities([]), []);
  assert.deepEqual(mergeCities(null), []);
  assert.deepEqual(mergeCities([{ city: '   ', count: 1 }, { city: '', count: 2 }]), []);
});

test('cities: the real list from the live API collapses correctly', () => {
  const live = [['Raipur', 3], ['Bhilai', 2], ['Rishikesh', 2], ['Baloda Bazaar', 1], ['Banda', 1], ['Champa', 1], ['Dehradun', 1], ['Delhi', 1], ['Delhi', 1], ['Durg', 1], ['Hyderabad', 1], ['Hyderabad', 1], ['Kochi', 1], ['Nabha', 1], ['New delhi', 1], ['Rishikesh', 1], ['simga ,Raipur', 1]]
    .map(([city, count]) => ({ city, count }));
  const out = mergeCities(live);
  const names = out.map((r) => r.city);
  assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length, 'no duplicate cities');
  assert.equal(out.find((r) => r.city === 'Raipur').count, 4);
  assert.equal(out.find((r) => r.city === 'Delhi').count, 3);
  assert.equal(out.find((r) => r.city === 'Rishikesh').count, 3);
  assert.equal(out.find((r) => r.city === 'Hyderabad').count, 2);
  assert.ok(!names.includes('New delhi') && !names.includes('simga ,Raipur'));
  assert.equal(out.reduce((n, r) => n + r.count, 0), 21, 'no doctor lost or double counted');
});

test('speciality counts on the real doctor data (the same text the live site has)', () => {
  const { countBySpecialty } = require('../utils/specialtyCounts');
  const rows = [['Neurologist', 2], ['Obstetrician and gynaecologist', 1], ['Gyanecologist', 1], ['Gynecologist and Obstetrician', 1], ['Gynaecologist', 2], ['INTERNAL MEDICINE', 1],
    ['Obstetrician and Gynaecologist, Fertility specialist', 1], ['Obstetrician and Gynaecologist', 1], ['Surgical oncologist', 1], ['Obstetrician and gynecologist', 1],
    ['Anesthesiology and physician', 1], ['General Physician', 1], ['General physician', 2], ['Microbiology', 1], ['MD Medicine Resident', 1], ['Pediatrician neonatologist', 1],
    ['Pediatrician', 1], ['Ophthalmology ', 1], ['Dentist 🦷', 1]].map(([specialization, count]) => ({ specialization, count }));
  const c = countBySpecialty(rows);
  assert.equal(c.Ophthalmologist, 1, 'the Ophthalmology doctor now appears');
  assert.equal(c.Anesthesiologist, 1);
  assert.equal(c.Gynaecologist, 8);
  assert.equal(c.Pediatrician, 2);
  assert.equal(c.Neurologist, 2);
  assert.equal(c.Dentist, 1);
  assert.equal(c.Oncologist, 1);
  assert.equal(c.Microbiologist, 1);
  assert.equal(c.Dermatologist, 0);
  assert.equal(c.Cardiologist, 0);
});
