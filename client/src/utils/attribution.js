// ============================================
// Marketing attribution — "where did this patient come from?"
// ============================================
// On a visitor's FIRST page load we record the campaign tags in the URL
// (utm_source / utm_medium / utm_campaign / utm_term / utm_content), the
// referrer (which site sent them), and the page they landed on. This is saved
// once in localStorage and NEVER overwritten (first-touch wins): if someone
// clicks a Google ad today and signs up next week, the ad still gets the
// credit.
//
// At registration we send this along, and the server stores it on the new
// user (see Register.jsx + authController.register). That is how we can later
// answer the question that actually matters — of the patients who came from a
// given ad, how many booked, paid and completed — rather than just counting
// clicks.
//
// Privacy: this holds marketing source tags only (no health data, no message
// content). It is kept small and best-effort; if localStorage is blocked, the
// app works exactly as before.

const KEY = 'pm_attribution';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Record first-touch attribution. Safe to call on every load — it only writes
// the FIRST time (so the original source is never lost), and never throws.
export function captureAttribution() {
  try {
    if (typeof window === 'undefined') return;
    if (read()) return; // first-touch already saved — leave it alone

    const params = new URLSearchParams(window.location.search || '');
    const utm = {};
    for (const k of UTM_KEYS) {
      const v = params.get(k);
      if (v) utm[k] = String(v).slice(0, 120); // cap length defensively
    }

    // gclid / fbclid: the click IDs Google/Meta add to ad links. Their mere
    // presence tells us the visit came from a paid click even when utm tags
    // are missing.
    const gclid = params.get('gclid');
    const fbclid = params.get('fbclid');

    let referrerHost = '';
    try {
      // Only the referring SITE, not the full URL (keeps it small, avoids
      // storing a long external URL).
      if (document.referrer) referrerHost = new URL(document.referrer).hostname;
    } catch {
      referrerHost = '';
    }

    const data = {
      ...utm,
      ...(gclid ? { gclid: String(gclid).slice(0, 200) } : {}),
      ...(fbclid ? { fbclid: String(fbclid).slice(0, 200) } : {}),
      referrer: referrerHost,
      landingPath: (window.location.pathname || '').slice(0, 200),
      firstSeen: new Date().toISOString(),
    };

    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Never let attribution break a page load.
  }
}

// The stored attribution, or null. Used at registration.
export function getAttribution() {
  return read();
}

// A short, human-friendly source label for analytics event params.
// e.g. "google / cpc", "facebook / paid", "promedicoz.in" (internal), or
// "direct". Never throws.
export function attributionSource(a = read()) {
  try {
    if (!a) return 'direct';
    if (a.utm_source) return [a.utm_source, a.utm_medium].filter(Boolean).join(' / ');
    if (a.gclid) return 'google / cpc';
    if (a.fbclid) return 'facebook / paid';
    if (a.referrer) return a.referrer;
    return 'direct';
  } catch {
    return 'direct';
  }
}
