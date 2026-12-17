// ============================================
// Protein and Water Check
// ============================================
// A free, private tool: the user picks sex / pregnancy, age band, activity and
// weather, enters weight, ticks a safety box, and sees daily protein (g) and
// water (L). Pregnant / feeding users get water only. A tick-box excludes
// kidney / liver disease, heart failure and doctor-set limits. Adults only.
//
// Routes:
//   /tools/protein-water-check      English by default (or saved language)
//   /tools/protein-water-check/hi   Hindi: its own indexable page
//
// All logic and copy live in ./proteinWater.js (shared with the build-time
// prerender, so crawlers see the same text). Nothing is stored or sent.

import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import LangToggle from '../../components/LangToggle';
import ShareToolButton from '../../components/ShareToolButton';
import { trackEvent } from '../../components/Analytics';
import { articleMeta } from '../blog/blogMeta';
import { hindiTitles as titlesHi } from '../blog/hindiTitles';
import {
  TOOL_PATH, COPY, RELATED_ARTICLES, FOODS, calculate, MIN_WEIGHT, MAX_WEIGHT,
} from './proteinWater';

const SITE = 'https://www.promedicoz.in';

function Choice({ selected, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`py-3 px-3 rounded-xl font-semibold border text-sm transition ${selected ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-gray-700 border-gray-300 hover:border-teal-500'} ${className}`}
    >
      {children}
    </button>
  );
}

function ProteinWaterCheck({ defaultLang }) {
  const [lang, setLang] = useState(() => {
    if (defaultLang) return defaultLang;
    try {
      const saved = localStorage.getItem('promedicoz_lang');
      if (saved === 'en' || saved === 'hi') return saved;
    } catch { /* ignore */ }
    return 'en';
  });
  const t = COPY[lang] || COPY.en;

  const [group, setGroup] = useState('woman');
  const [senior, setSenior] = useState(false);
  const [weight, setWeight] = useState('');
  const [activity, setActivity] = useState('sit');
  const [hot, setHot] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState(null);

  const reset = () => setResult(null);
  const onSubmit = (e) => {
    e.preventDefault();
    const r = calculate({ group, senior, weightKg: weight, activity, hot, confirmed });
    setResult(r);
    if (!r.error) trackEvent('tool_protein_water_calculate', {}); // no health details to analytics
  };
  const onAgain = () => { setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const ok = result && !result.error;
  const errText = { invalid: t.errInvalid, badWeight: t.errWeight, confirm: t.errConfirm }[result?.error] || '';

  // Shares the tool link only, never anyone's numbers.
  const onShare = async () => {
    const url = `${SITE}${lang === 'hi' ? `${TOOL_PATH}/hi` : TOOL_PATH}`;
    const msg = t.shareMsg(url);
    trackEvent('tool_protein_water_share', { method: navigator.share ? 'native' : 'whatsapp' });
    if (navigator.share) {
      try { await navigator.share({ text: msg }); } catch { /* dismissed */ }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  const articleLink = (slug) => (lang === 'hi' ? `/blog/${slug}/hindi` : `/blog/${slug}`);
  const related = useMemo(() => RELATED_ARTICLES
    .map((slug) => articleMeta.find((a) => a.slug === slug))
    .filter(Boolean), []);

  const isHindiRoute = defaultLang === 'hi';
  const fieldCls = 'mt-1.5 w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-400 focus:bg-white outline-none';
  const labelCls = 'block text-sm font-semibold text-gray-700';
  return (
    <div className="flex-grow bg-gray-50">
      <SEO
        title={isHindiRoute ? COPY.hi.seoTitle : COPY.en.seoTitle}
        description={isHindiRoute ? COPY.hi.seoDesc : COPY.en.seoDesc}
        path={isHindiRoute ? `${TOOL_PATH}/hi` : TOOL_PATH}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-teal-900 text-white">
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="relative container mx-auto px-4 pt-8 pb-16 max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <p className="text-teal-100 text-xs font-medium">{t.kicker}</p>
            <LangToggle lang={lang} onChange={setLang} />
          </div>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold">{t.title}</h1>
          <p className="mt-1 text-teal-100 text-sm sm:text-base">{t.subtitle}</p>
          <ShareToolButton path={TOOL_PATH} lang={lang} name={t.title} subtitle={t.subtitle} toolId="protein_water" />
          <p className="mt-1 text-teal-100/90 text-xs">{t.intro}</p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-2xl -mt-10 pb-12 relative">
        {/* Form */}
        <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-md p-5 sm:p-6" noValidate>
          <span className={labelCls}>{t.sexLabel}</span>
          <div className="mt-1.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.sexLabel}>
            {[['woman', t.woman], ['man', t.man], ['pregnant', t.pregnant]].map(([val, label]) => (
              <Choice key={val} selected={group === val} onClick={() => { setGroup(val); reset(); }}>{label}</Choice>
            ))}
          </div>

          <span className={`${labelCls} mt-4`}>{t.ageLabel}</span>
          <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.ageLabel}>
            <Choice selected={!senior} onClick={() => { setSenior(false); reset(); }}>{t.adultAge}</Choice>
            <Choice selected={senior} onClick={() => { setSenior(true); reset(); }}>{t.seniorAge}</Choice>
          </div>

          <div className="mt-4">
            <label htmlFor="pw-weight" className={labelCls}>{t.weightLabel}</label>
            <input id="pw-weight" type="number" inputMode="decimal" min={MIN_WEIGHT} max={MAX_WEIGHT} step="0.1" value={weight}
              onChange={(e) => { setWeight(e.target.value); reset(); }} className={fieldCls} autoComplete="off" />
            <p className="mt-1 text-xs text-gray-500">{t.weightHint}</p>
          </div>

          <span className={`${labelCls} mt-4`}>{t.activityLabel}</span>
          <div className="mt-1.5 grid gap-2" role="radiogroup" aria-label={t.activityLabel}>
            {[['sit', t.sit], ['active', t.active], ['train', t.train]].map(([val, label]) => (
              <Choice key={val} selected={activity === val} onClick={() => { setActivity(val); reset(); }} className="text-left">{label}</Choice>
            ))}
          </div>

          <span className={`${labelCls} mt-4`}>{t.climateLabel}</span>
          <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.climateLabel}>
            <Choice selected={!hot} onClick={() => { setHot(false); reset(); }}>{t.normal}</Choice>
            <Choice selected={hot} onClick={() => { setHot(true); reset(); }}>{t.hot}</Choice>
          </div>

          <label htmlFor="pw-confirm" className="mt-5 flex gap-3 rounded-xl bg-amber-50 border border-amber-300 p-3 cursor-pointer">
            <input id="pw-confirm" type="checkbox" checked={confirmed}
              onChange={(e) => { setConfirmed(e.target.checked); reset(); }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-teal-700" />
            <span className="text-sm text-amber-900">
              {t.confirm}
              <span className="block text-xs mt-1 text-amber-800">{t.confirmNote}</span>
            </span>
          </label>

          <button type="submit" className="mt-5 w-full py-3.5 rounded-xl bg-teal-700 text-white font-semibold hover:bg-teal-800 active:scale-[0.99] transition">
            {t.calc}
          </button>
          <p className="mt-3 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
        </form>

        {/* Result */}
        <div aria-live="polite">
          {errText && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-4"><p>{errText}</p></div>
          )}

          {ok && (
            <div className="mt-4 bg-white rounded-2xl shadow-md p-5 sm:p-6">
              <h2 className="text-base font-bold text-gray-800">{t.yourResult}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-center text-emerald-900">
                  <p className="text-xs font-bold">{t.proteinTitle}</p>
                  {result.protein ? (
                    <>
                      <p className="mt-2 text-2xl sm:text-3xl font-bold leading-tight">{t.proteinValue(result.protein.min, result.protein.max)}</p>
                      <p className="mt-1 text-xs">{t.perDay}{result.protein.min === result.protein.max ? `, ${t.atLeast}` : ''}</p>
                      <p className="mt-1 text-[11px] opacity-80">{t.proteinNote(result.protein.perKgLow, result.protein.perKgHigh)}</p>
                    </>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed">{t.pregnantProtein}</p>
                  )}
                </div>
                <div className="rounded-2xl border border-blue-300 bg-blue-50 p-4 text-center text-blue-900">
                  <p className="text-xs font-bold">{t.waterTitle}</p>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold leading-tight">{t.waterValue(result.water.min, result.water.max)}</p>
                  <p className="mt-1 text-xs">{t.waterNote(result.water.glassesMin, result.water.glassesMax)}</p>
                  <p className="mt-1 text-[11px] opacity-80">{t.waterPlus}</p>
                </div>
              </div>

              {result.protein && <p className="mt-3 text-sm text-gray-700">{t.perMeal(result.protein.perMeal)}</p>}

              {result.protein && (
                <div className="mt-5">
                  <h3 className="text-sm font-bold text-gray-800">{t.foodsTitle}</h3>
                  <ul className="mt-2 rounded-xl bg-gray-50 border border-gray-200 divide-y divide-gray-200 text-sm text-gray-700">
                    {FOODS.map((f) => (
                      <li key={f.key} className="flex justify-between px-3 py-2"><span>{t.foods[f.key]}</span><span className="font-semibold">~{f.g} g</span></li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-gray-500">{t.foodsNote}</p>
                </div>
              )}

              <div className="mt-5">
                <h3 className="text-sm font-bold text-gray-800">{t.tipsTitle}</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
                  {[...t.tips, ...(result.senior ? [t.seniorTip] : [])].map((line) => (
                    <li key={line} className="flex gap-2"><span className="text-teal-700" aria-hidden="true">•</span><span>{line}</span></li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 rounded-2xl bg-red-50 border border-red-200 p-4">
                <p className="text-sm font-bold text-red-900">{t.watchTitle}</p>
                <p className="mt-1 text-sm text-red-900">{t.watch}</p>
              </div>

              <ul className="mt-5 grid gap-2">
                {related.slice(0, 2).map((a) => (
                  <li key={a.slug}>
                    <Link to={articleLink(a.slug)}
                      className="flex items-center gap-3 bg-teal-50 rounded-xl border border-teal-100 p-3 hover:border-teal-300 transition">
                      <span className="text-xl" aria-hidden="true">{a.image}</span>
                      <span className="text-sm font-medium text-teal-900">{lang === 'hi' ? (titlesHi[a.slug] || a.title) : a.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>

              <Link
                to="/specialization/general-physician"
                onClick={() => trackEvent('find_doctor_click', { source: 'tool_protein_water', specialization: 'General Physician' })}
                className="mt-5 block w-full py-3.5 rounded-xl bg-teal-700 text-white font-semibold text-center hover:bg-teal-800 transition"
              >
                {t.doctor} →
              </Link>
              <p className="mt-2 text-xs text-gray-500">{t.doctorNote}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button type="button" onClick={onShare} className="py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition">{t.share}</button>
                <button type="button" onClick={onAgain} className="py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition">{t.again}</button>
              </div>
            </div>
          )}
        </div>

        {/* Safety note, always visible */}
        <p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">⚠️ {t.safety}</p>

        {/* Related reading */}
        {related.length > 0 && (
          <div className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
              <span className="w-1.5 h-5 rounded-full bg-teal-700" aria-hidden="true" />{t.readMore}
            </h2>
            <ul className="mt-3 grid gap-2">
              {related.map((a) => (
                <li key={a.slug}>
                  <Link to={articleLink(a.slug)}
                    className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-3 hover:border-teal-200 hover:shadow-sm transition">
                    <span className="text-2xl" aria-hidden="true">{a.image}</span>
                    <span className="text-sm font-medium text-gray-800">{lang === 'hi' ? (titlesHi[a.slug] || a.title) : a.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* How it works + FAQ */}
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
            <span className="w-1.5 h-5 rounded-full bg-teal-700" aria-hidden="true" />{t.howTitle}
          </h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">{t.how}</p>

          <h2 className="mt-6 flex items-center gap-2 text-lg font-bold text-gray-800">
            <span className="w-1.5 h-5 rounded-full bg-teal-700" aria-hidden="true" />{t.faqTitle}
          </h2>
          <div className="mt-2 divide-y divide-gray-100">
            {t.faq.map((f) => (
              <details key={f.q} className="py-3 group">
                <summary className="cursor-pointer list-none flex justify-between gap-3 text-sm font-semibold text-gray-800">
                  {f.q}<span className="text-teal-700 group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProteinWaterCheck;
