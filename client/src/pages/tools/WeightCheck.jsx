// ============================================
// Healthy Weight Check ("BMI + waist" for Indians)
// ============================================
// A free, private tool: the user enters sex, age, height, weight and
// (optionally) waist, and sees their BMI against Indian cut-offs (overweight
// from 23, not 25), the healthy weight range for their height, a colour bar,
// the waist limit check, and a next step. Very low / very high results show a
// "please see a doctor" card instead of ordinary tips. Adults only.
//
// Routes:
//   /tools/healthy-weight-check      English by default (or saved language)
//   /tools/healthy-weight-check/hi   Hindi — its own indexable page
//
// All logic and copy live in ./bmi.js (shared with the build-time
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
  TOOL_PATH, COPY, RELATED_ARTICLES, CHILD_ARTICLE, UNDERWEIGHT_ARTICLE, BAR, calculate,
  MIN_AGE, MAX_AGE, MIN_HEIGHT, MAX_HEIGHT, MIN_WEIGHT, MAX_WEIGHT, MIN_WAIST, MAX_WAIST,
} from './bmi';

const SITE = 'https://www.promedicoz.in';
// Colour per BMI band: bar segments and the result card.
const BAND_BAR = { under: 'bg-sky-400', healthy: 'bg-emerald-400', over: 'bg-amber-400', obese: 'bg-red-400' };
const CARD = {
  under: 'bg-sky-50 border-sky-200 text-sky-900',
  healthy: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  over: 'bg-amber-50 border-amber-200 text-amber-900',
  obese1: 'bg-orange-50 border-orange-200 text-orange-900',
  obese2: 'bg-red-50 border-red-200 text-red-900',
};

function WeightCheck({ defaultLang }) {
  const [lang, setLang] = useState(() => {
    if (defaultLang) return defaultLang;
    try {
      const saved = localStorage.getItem('promedicoz_lang');
      if (saved === 'en' || saved === 'hi') return saved;
    } catch { /* ignore */ }
    return 'en';
  });
  const t = COPY[lang] || COPY.en;

  const [sex, setSex] = useState('man');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [result, setResult] = useState(null);

  const reset = () => setResult(null);
  const onSubmit = (e) => {
    e.preventDefault();
    const r = calculate({ sex, age, heightCm: height, weightKg: weight, waistCm: waist });
    setResult(r);
    if (!r.error) trackEvent('tool_weight_check_calculate', {}); // no health details to analytics
  };
  const onAgain = () => { setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const ok = result && !result.error;
  const errText = {
    invalid: t.errInvalid, child: t.errChild, badHeight: t.errHeight, badWeight: t.errWeight, badWaist: t.errWaist,
  }[result?.error] || '';

  // Shares the tool link only — never anyone's numbers.
  const onShare = async () => {
    const url = `${SITE}${lang === 'hi' ? `${TOOL_PATH}/hi` : TOOL_PATH}`;
    const msg = t.shareMsg(url);
    trackEvent('tool_weight_check_share', { method: navigator.share ? 'native' : 'whatsapp' });
    if (navigator.share) {
      try { await navigator.share({ text: msg }); } catch { /* dismissed */ }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  const articleLink = (slug) => (lang === 'hi' ? `/blog/${slug}/hi` : `/blog/${slug}`);
  const related = useMemo(() => RELATED_ARTICLES
    .map((slug) => articleMeta.find((a) => a.slug === slug))
    .filter(Boolean), []);
  const childArticle = useMemo(() => articleMeta.find((a) => a.slug === CHILD_ARTICLE), []);
  const underweightArticle = useMemo(() => articleMeta.find((a) => a.slug === UNDERWEIGHT_ARTICLE), []);

  const isHindiRoute = defaultLang === 'hi';
  const fieldCls = 'mt-1.5 w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-400 focus:bg-white outline-none';
  const cat = ok ? t.cat[result.category] : null;
  const who = ok && result.waist ? (result.sex === 'woman' ? t.whoWoman : t.whoMan) : '';
  return (
    <div className="flex-grow bg-gray-50">
      <SEO
        title={isHindiRoute ? COPY.hi.seoTitle : COPY.en.seoTitle}
        description={isHindiRoute ? COPY.hi.seoDesc : COPY.en.seoDesc}
        path={isHindiRoute ? `${TOOL_PATH}/hi` : TOOL_PATH}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-800 text-white">
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="relative container mx-auto px-4 pt-8 pb-16 max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <p className="text-emerald-100 text-xs font-medium">{t.kicker}</p>
            <LangToggle lang={lang} onChange={setLang} />
          </div>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold">{t.title}</h1>
          <p className="mt-1 text-emerald-100 text-sm sm:text-base">{t.subtitle}</p>
          <ShareToolButton path={TOOL_PATH} lang={lang} name={t.title} subtitle={t.subtitle} toolId="weight_check" />
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-2xl -mt-10 pb-12 relative">
        {/* Form */}
        <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-md p-5 sm:p-6" noValidate>
          <span className="block text-sm font-semibold text-gray-700">{t.sexLabel}</span>
          <div className="mt-1.5 grid grid-cols-2 gap-3" role="radiogroup" aria-label={t.sexLabel}>
            {[['man', t.man], ['woman', t.woman]].map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="radio"
                aria-checked={sex === val}
                onClick={() => { setSex(val); reset(); }}
                className={`py-3 rounded-xl font-semibold border transition ${sex === val ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-700 border-gray-300 hover:border-emerald-400'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="wc-age" className="block text-sm font-semibold text-gray-700">{t.ageLabel}</label>
              <input id="wc-age" type="number" inputMode="numeric" min={MIN_AGE} max={MAX_AGE} value={age}
                onChange={(e) => { setAge(e.target.value); reset(); }} className={fieldCls} autoComplete="off" />
            </div>
            <div>
              <label htmlFor="wc-height" className="block text-sm font-semibold text-gray-700">{t.heightLabel}</label>
              <input id="wc-height" type="number" inputMode="decimal" min={MIN_HEIGHT} max={MAX_HEIGHT} step="0.1" value={height}
                onChange={(e) => { setHeight(e.target.value); reset(); }} className={fieldCls} autoComplete="off" />
            </div>
            <div>
              <label htmlFor="wc-weight" className="block text-sm font-semibold text-gray-700">{t.weightLabel}</label>
              <input id="wc-weight" type="number" inputMode="decimal" min={MIN_WEIGHT} max={MAX_WEIGHT} step="0.1" value={weight}
                onChange={(e) => { setWeight(e.target.value); reset(); }} className={fieldCls} autoComplete="off" />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="wc-waist" className="block text-sm font-semibold text-gray-700">{t.waistLabel}</label>
            <input id="wc-waist" type="number" inputMode="decimal" min={MIN_WAIST} max={MAX_WAIST} step="0.1" value={waist}
              onChange={(e) => { setWaist(e.target.value); reset(); }} className={fieldCls} autoComplete="off" />
            <p className="mt-1 text-xs text-gray-500">{t.waistHint}</p>
          </div>

          <button type="submit" className="mt-5 w-full py-3.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 active:scale-[0.99] transition">
            {t.calc}
          </button>
          <p className="mt-3 text-xs text-gray-500 text-center">{t.adultNote}</p>
          <p className="mt-2 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
        </form>

        {/* Result */}
        <div aria-live="polite">
          {errText && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-4">
              <p>{errText}</p>
              {result?.error === 'child' && childArticle && (
                <Link to={articleLink(childArticle.slug)} className="mt-2 inline-block font-semibold text-red-800 underline">
                  {t.errChildLink} →
                </Link>
              )}
            </div>
          )}

          {ok && (
            <div className="mt-4 bg-white rounded-2xl shadow-md p-5 sm:p-6">
              {/* BMI card */}
              <div className={`rounded-2xl border p-5 ${CARD[result.category]}`}>
                <p className="text-sm opacity-80">{t.yourBmi}</p>
                <div className="mt-1 flex items-end gap-4">
                  <p className="text-5xl font-bold leading-none">{result.bmi.toFixed(1)}</p>
                  <div className="pb-0.5">
                    <p className="text-base font-bold leading-tight">{cat.label}</p>
                    <p className="text-xs opacity-80 mt-0.5">{cat.sub}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm">{t.healthyRange(result.healthyMin, result.healthyMax)}</p>
              </div>

              {/* Colour bar with the "You" marker */}
              <p className="mt-5 text-sm font-bold text-gray-800">{t.barTitle}</p>
              <div className="relative mt-6" role="img" aria-label={`${t.yourBmi} ${result.bmi.toFixed(1)}: ${cat.label}`}>
                <div className="absolute -top-5 -translate-x-1/2 flex flex-col items-center" style={{ left: `${result.marker}%` }} aria-hidden="true">
                  <span className="text-[10px] font-bold text-gray-900 leading-none">{t.you}</span>
                  <span className="mt-0.5 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[7px] border-l-transparent border-r-transparent border-t-gray-900" />
                </div>
                <div className="flex h-4 rounded overflow-hidden">
                  {BAR.map((b) => <div key={b.key} className={BAND_BAR[b.key]} style={{ width: `${b.pct}%` }} />)}
                </div>
                <div className="mt-1 flex text-[10px] text-gray-500 leading-tight">
                  <span style={{ width: `${BAR[0].pct}%` }}>{t.barUnder}</span>
                  <span style={{ width: `${BAR[1].pct}%` }} className="text-center">{t.barHealthy}</span>
                  <span style={{ width: `${BAR[2].pct}%` }} className="text-center">{t.barOver}</span>
                  <span style={{ width: `${BAR[3].pct}%` }} className="text-right">{t.barObese}</span>
                </div>
              </div>

              {/* Waist */}
              {result.waist && (
                <div className={`mt-5 rounded-2xl border p-4 ${result.waist.above ? 'bg-red-50 border-red-200 text-red-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                  <p className="text-sm font-bold">
                    {result.waist.above
                      ? t.waistTitleAbove(result.waist.cm, result.waist.limit, who)
                      : t.waistTitleOk(result.waist.cm, result.waist.limit, who)}
                  </p>
                  <p className="mt-1 text-sm">{result.waist.above ? t.waistAboveText : t.waistOkText}</p>
                </div>
              )}

              {/* Very low / very high: see a doctor, instead of ordinary tips */}
              {result.urgent ? (
                <div className="mt-5 rounded-2xl bg-amber-50 border-2 border-amber-300 p-4">
                  <p className="text-base font-bold text-amber-900">⚠️ {t.urgentTitle}</p>
                  <p className="mt-1 text-sm text-amber-900">{result.urgent === 'low' ? t.urgentLow : t.urgentHigh}</p>
                </div>
              ) : (
                <div className="mt-5">
                  <h2 className="text-sm font-bold text-gray-800">{t.adviceTitle}</h2>
                  <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
                    {t.advice[result.category].map((line) => (
                      <li key={line} className="flex gap-2"><span className="text-emerald-600" aria-hidden="true">•</span><span>{line}</span></li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Read next (an underweight result gets the weight-gain guide instead of the belly-fat / obesity links) */}
              <ul className="mt-5 grid gap-2">
                {(result.category === 'under' ? [underweightArticle].filter(Boolean) : related.slice(0, 2)).map((a) => (
                  <li key={a.slug}>
                    <Link
                      to={articleLink(a.slug)}
                      className="flex items-center gap-3 bg-emerald-50 rounded-xl border border-emerald-100 p-3 hover:border-emerald-300 transition"
                    >
                      <span className="text-xl" aria-hidden="true">{a.image}</span>
                      <span className="text-sm font-medium text-emerald-900">{lang === 'hi' ? (titlesHi[a.slug] || a.title) : a.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Next steps */}
              <Link
                to="/specialization/general-physician"
                onClick={() => trackEvent('find_doctor_click', { source: 'tool_weight_check', specialization: 'General Physician', urgent: result.urgent ? 'yes' : 'no' })}
                className="mt-5 block w-full py-3.5 rounded-xl bg-emerald-600 text-white font-semibold text-center hover:bg-emerald-700 transition"
              >
                {t.doctor} →
              </Link>
              <p className="mt-2 text-xs text-gray-500">{t.doctorNote}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button type="button" onClick={onShare} className="py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition">
                  {t.share}
                </button>
                <button type="button" onClick={onAgain} className="py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition">
                  {t.again}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Safety note — always visible */}
        <p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">⚠️ {t.safety}</p>

        {/* Related reading */}
        {related.length > 0 && (
          <div className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
              <span className="w-1.5 h-5 rounded-full bg-emerald-600" aria-hidden="true" />{t.readMore}
            </h2>
            <ul className="mt-3 grid gap-2">
              {related.map((a) => (
                <li key={a.slug}>
                  <Link
                    to={articleLink(a.slug)}
                    className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-3 hover:border-emerald-200 hover:shadow-sm transition"
                  >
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
            <span className="w-1.5 h-5 rounded-full bg-emerald-600" aria-hidden="true" />{t.howTitle}
          </h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">{t.how}</p>

          <h2 className="mt-6 flex items-center gap-2 text-lg font-bold text-gray-800">
            <span className="w-1.5 h-5 rounded-full bg-emerald-600" aria-hidden="true" />{t.faqTitle}
          </h2>
          <div className="mt-2 divide-y divide-gray-100">
            {t.faq.map((f) => (
              <details key={f.q} className="py-3 group">
                <summary className="cursor-pointer list-none flex justify-between gap-3 text-sm font-semibold text-gray-800">
                  {f.q}<span className="text-emerald-600 group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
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

export default WeightCheck;
