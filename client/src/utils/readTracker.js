// ============================================
// Anonymous reading depth for blog articles
// ============================================
// Records HOW FAR a reader got (25 / 50 / 75 / finished), how long they actively read, which
// language page it was, where they came from, and whether they tapped "find a doctor".
// Sent ONCE per page view, when the reader leaves, as a tiny anonymous counter. No name, no
// phone, no account, no device id. Safe by design: any failure is silently ignored.
// Tested in tests/readTracker.test.mjs.

// Where did this reader come from? A bucket, never a URL.
export function classifySource(referrer = '', search = '', host = '') {
  const utm = (/[?&]utm_source=([^&#]+)/i.exec(search || '') || [])[1];
  const norm = (s) => String(s || '').toLowerCase();
  const u = norm(decodeURIComponent(utm || ''));
  const byName = (s) => {
    if (/whatsapp|^wa$/.test(s)) return 'whatsapp';
    if (/instagram|^ig$/.test(s)) return 'instagram';
    if (/facebook|^fb$|meta/.test(s)) return 'facebook';
    if (/youtube|^yt$/.test(s)) return 'youtube';
    if (/google|bing|duckduckgo|yahoo|search/.test(s)) return 'search';
    return '';
  };
  if (u) return byName(u) || 'other';
  let ref = '';
  try { ref = norm(new URL(referrer).hostname); } catch { ref = ''; }
  if (!ref) return 'direct';
  if (host && ref.endsWith(norm(host).replace(/^www\./, ''))) return 'site';
  if (/(^|\.)wa\.me$|whatsapp/.test(ref)) return 'whatsapp';
  if (/instagram/.test(ref)) return 'instagram';
  if (/facebook|fb\.com|fb\.me|l\.facebook/.test(ref)) return 'facebook';
  if (/youtube|youtu\.be/.test(ref)) return 'youtube';
  if (/google\.|bing\.|duckduckgo|yahoo\.|ecosia|search\.brave/.test(ref)) return 'search';
  return 'other';
}

// 0-100: how far through the article body the reader has scrolled (same measure as the
// reading-progress bar: the body's top edge against the screen, ignoring the last 60% of a screen).
export function depthPercent(rectTop, rectHeight, viewportHeight) {
  const total = Math.max(1, rectHeight - viewportHeight * 0.6);
  return Math.round(100 * Math.min(1, Math.max(0, -rectTop / total)));
}

let doctorTapped = false;
// Called by trackEvent when the reader taps a "find a doctor" button on an article.
export function markDoctorClick() { doctorTapped = true; }

export function startReadTracking({ slug, lang, send }) {
  if (typeof window === 'undefined' || !slug) return () => {};
  doctorTapped = false;
  let maxPct = 0; let secs = 0; let sent = false; let raf = 0;
  let lastActive = Date.now();
  const measure = () => {
    raf = 0;
    const el = document.querySelector('[data-read-body]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    maxPct = Math.max(maxPct, depthPercent(r.top, r.height, window.innerHeight));
  };
  const onScroll = () => { lastActive = Date.now(); if (!raf) raf = requestAnimationFrame(measure); };
  const onActive = () => { lastActive = Date.now(); };
  const tick = setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - lastActive < 30000 && secs < 900) secs += 1;
  }, 1000);
  const flush = () => {
    if (sent) return;
    sent = true;
    measure();
    try { send(slug, { depth: maxPct, secs, lang, src: classifySource(document.referrer, window.location.search, window.location.hostname), doc: doctorTapped }); } catch { /* never bother the reader */ }
  };
  const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  ['touchstart', 'keydown', 'pointerdown'].forEach((e) => window.addEventListener(e, onActive, { passive: true }));
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', flush);
  measure();
  return () => {
    clearInterval(tick);
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('scroll', onScroll);
    ['touchstart', 'keydown', 'pointerdown'].forEach((e) => window.removeEventListener(e, onActive));
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', flush);
    flush(); // leaving to another article in the app
  };
}
