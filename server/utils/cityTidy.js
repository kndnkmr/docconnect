// ============================================
// City tidy-up for the "cities with doctors" list
// ============================================
// Doctors type their city as free text, so the same city shows up as
// "Rishikesh" and "Rishikesh " (a stray space), "Delhi" and "New delhi", or
// "simga ,Raipur" (a locality typed before the city). Each variant would get
// its own city page and its own link, which splits the doctors and creates
// near-duplicate pages. This merges them for the LIST ONLY. What a doctor
// typed on their own profile is never changed.
//
// Rules, in order:
//   1. Collapse spaces and trim.
//   2. A value with a comma ("locality, city") becomes the part that is itself
//      a city elsewhere in the data (so "simga ,Raipur" becomes "Raipur"
//      because "Raipur" is also a city on its own). If no part matches a known
//      city, the value is left as typed (so "Raipur, Chhattisgarh" is never
//      turned into "Chhattisgarh").
//   3. A small alias list maps well-known alternate names ("New Delhi" to "Delhi").
//   4. All-lowercase or all-uppercase values are shown in Title Case.
// Guarded by tests/specialtyAndCity.test.js.

const ALIASES = { 'new delhi': 'Delhi', 'bengaluru': 'Bangalore', 'bombay': 'Mumbai', 'calcutta': 'Kolkata', 'madras': 'Chennai' };

const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, sep, c) => sep + c.toUpperCase());
const needsCase = (s) => s === s.toLowerCase() || s === s.toUpperCase();

// rows: [{ city, count }] -> merged, sorted { city, count }[]
function mergeCities(rows) {
  const list = (Array.isArray(rows) ? rows : []).map((r) => ({ city: squash(r.city), count: Number(r.count) || 0 })).filter((r) => r.city);
  // Cities that appear on their own (no comma): the ones a comma value may point to.
  const known = new Set(list.filter((r) => !r.city.includes(',')).map((r) => r.city.toLowerCase()));
  const merged = new Map(); // key -> { best: {label,count}, count }
  for (const r of list) {
    let label = r.city;
    if (label.includes(',')) {
      const parts = label.split(',').map(squash).filter(Boolean);
      const hit = [...parts].reverse().find((p) => known.has(p.toLowerCase()));
      if (hit) label = hit;
    }
    const alias = ALIASES[label.toLowerCase()];
    if (alias) label = alias;
    else if (needsCase(label)) label = titleCase(label);
    const key = label.toLowerCase();
    const cur = merged.get(key);
    if (!cur) merged.set(key, { city: label, count: r.count, bestCount: r.count });
    else {
      cur.count += r.count;
      if (r.count > cur.bestCount) { cur.bestCount = r.count; cur.city = label; }
    }
  }
  return [...merged.values()].map(({ city, count }) => ({ city, count })).sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}

module.exports = { mergeCities };
