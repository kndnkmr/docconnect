// Baby Growth Check (WHO charts, 0-5 years). Logic and copy: ./babyGrowth.js.
// Route: /tools/baby-growth-check (+ /hi). Nothing is stored or sent.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ToolFrame, { Choice, fieldCls, labelCls, useToolLang } from '../../components/ToolFrame';
import { trackEvent } from '../../components/Analytics';
import * as tool from './babyGrowth';
import { vaccinePath } from './toolLinks';

const { COPY, calculate, ageLabel, todayUTC, toISO, MIN_WEIGHT, MAX_WEIGHT, MIN_LENGTH, MAX_LENGTH } = tool;
const COLOR = 'sky';
const DAY = 86400000;
const TONE = {
  normal: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  low: 'border-amber-300 bg-amber-50 text-amber-900',
  short: 'border-amber-300 bg-amber-50 text-amber-900',
  high: 'border-amber-300 bg-amber-50 text-amber-900',
  tall: 'border-sky-300 bg-sky-50 text-sky-900',
  severeLow: 'border-red-300 bg-red-50 text-red-900',
  severeShort: 'border-red-300 bg-red-50 text-red-900',
  veryHigh: 'border-red-300 bg-red-50 text-red-900',
  veryTall: 'border-amber-300 bg-amber-50 text-amber-900',
};

function Measure({ t, title, unit, r }) {
  const pct = Math.round(r.percentile);
  const left = Math.min(98, Math.max(2, r.percentile));
  return (
    <div className={`rounded-2xl border p-4 ${TONE[r.band]}`}>
      <p className="text-xs font-bold">{title}</p>
      <p className="mt-1 text-2xl font-bold leading-tight">{r.value} {unit}</p>
      <p className="mt-1 text-sm font-semibold">{t.bands[r.band]}</p>
      <div className="mt-3 relative h-2 rounded-full bg-white/80 border border-black/10" aria-hidden="true">
        <div className="absolute top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-gray-800 border-2 border-white" style={{ left: `calc(${left}% - 8px)` }} />
      </div>
      <p className="mt-2 text-xs font-semibold">{t.percentile(pct)}</p>
      <p className="text-[11px] opacity-80">{t.percentileHelp(pct)}</p>
      <p className="mt-1 text-[11px] opacity-80">{t.usual(r.lo.toFixed(1), r.hi.toFixed(1), unit)}</p>
      <p className="mt-2 text-sm">{t.advice[r.band]}</p>
    </div>
  );
}

function BabyGrowthCheck({ defaultLang }) {
  const [lang, setLang] = useToolLang(defaultLang);
  const t = COPY[lang] || COPY.en;
  const today = todayUTC();
  const [sex, setSex] = useState('');
  const [dob, setDob] = useState('');
  const [weight, setWeight] = useState('');
  const [length, setLength] = useState('');
  const [result, setResult] = useState(null);
  const reset = () => setResult(null);
  const onSubmit = (e) => {
    e.preventDefault();
    const r = calculate({ sex, dob, weight, length });
    setResult(r);
    if (!r.error) trackEvent('tool_baby_growth_calculate', {}); // nothing about the child goes to analytics
  };
  const errText = {
    sex: t.errSex, dob: t.errDob, future: t.errFuture, tooOld: t.errTooOld,
    none: t.errNone, badWeight: t.errWeight, badLength: t.errLength,
  }[result?.error] || '';
  const ok = result && !result.error;
  const f = fieldCls(COLOR);
  return (
    <ToolFrame tool={tool} copy={COPY} lang={lang} setLang={setLang} color={COLOR} toolId="baby_growth" defaultLang={defaultLang}>
      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-md p-5 sm:p-6" noValidate>
        <span className={labelCls}>{t.sexLabel}</span>
        <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.sexLabel}>
          <Choice color={COLOR} selected={sex === 'm'} onClick={() => { setSex('m'); reset(); }}>{t.boy}</Choice>
          <Choice color={COLOR} selected={sex === 'f'} onClick={() => { setSex('f'); reset(); }}>{t.girl}</Choice>
        </div>
        <div className="mt-4">
          <label htmlFor="bg-dob" className={labelCls}>{t.dobLabel}</label>
          <input id="bg-dob" type="date" value={dob} max={toISO(today)} min={toISO(today - 60 * 31 * DAY)}
            onChange={(e) => { setDob(e.target.value); reset(); }} className={f} />
        </div>
        <p className="mt-4 text-xs text-gray-500">{t.measuredLabel}</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="bg-w" className={labelCls}>{t.weightLabel}</label>
            <input id="bg-w" type="number" inputMode="decimal" min={MIN_WEIGHT} max={MAX_WEIGHT} step="0.01" value={weight}
              onChange={(e) => { setWeight(e.target.value); reset(); }} className={f} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="bg-l" className={labelCls}>{t.lengthLabel}</label>
            <input id="bg-l" type="number" inputMode="decimal" min={MIN_LENGTH} max={MAX_LENGTH} step="0.1" value={length}
              onChange={(e) => { setLength(e.target.value); reset(); }} className={f} autoComplete="off" />
          </div>
        </div>
        <p className="mt-1 text-xs text-gray-500">{t.weightHint} {t.lengthHint}</p>
        <button type="submit" className="mt-5 w-full py-3.5 rounded-xl bg-sky-700 text-white font-semibold hover:bg-sky-800 active:scale-[0.99] transition">{t.calc}</button>
        <p className="mt-3 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
      </form>
      <div aria-live="polite">
        {errText && <div className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-4"><p>{errText}</p></div>}
        {ok && (
          <div className="mt-4 bg-white rounded-2xl shadow-md p-5 sm:p-6">
            <h2 className="text-base font-bold text-gray-800">{t.yourResult}</h2>
            <p className="mt-1 text-sm text-gray-600">{t.ageIs(ageLabel(result.months, lang))}</p>
            {result.suspect && <p className="mt-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-3">{t.suspect}</p>}
            <div className="mt-3 grid gap-3">
              {result.weight && <Measure t={t} title={t.weightTitle} unit="kg" r={result.weight} />}
              {result.length && <Measure t={t} title={t.lengthTitle} unit="cm" r={result.length} />}
            </div>
            <p className="mt-4 text-xs text-gray-600">{t.preterm}</p>
            <div className="mt-4 rounded-2xl bg-sky-50 border border-sky-100 p-4">
              <p className="text-sm font-bold text-sky-900">{t.trendTitle}</p>
              <p className="mt-1 text-sm text-sky-900">{t.trend}</p>
            </div>
            <div className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-4">
              <p className="text-sm font-bold text-red-900">{t.watchTitle}</p>
              <p className="mt-1 text-sm text-red-900">{t.watch}</p>
            </div>
            <Link
              to="/specialization/pediatrician"
              onClick={() => trackEvent('find_doctor_click', { source: 'tool_baby_growth', specialization: 'Pediatrician' })}
              className="mt-5 block w-full py-3.5 rounded-xl bg-sky-700 text-white font-semibold text-center hover:bg-sky-800 transition"
            >
              {t.doctor} →
            </Link>
            <p className="mt-2 text-xs text-gray-500">{t.doctorNote}</p>
            <Link to={vaccinePath(lang)} onClick={() => trackEvent('tool_vaccine_entry', { source: 'baby_growth_result' })}
              className="mt-3 block text-center text-sm font-semibold text-teal-700 hover:underline">
              💉 {lang === 'hi' ? 'Baby ke teekon ki dates dekhein →' : 'See the vaccine dates →'}
            </Link>
            <button type="button" onClick={() => { setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="mt-3 w-full py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition">{t.again}</button>
          </div>
        )}
      </div>
    </ToolFrame>
  );
}
export default BabyGrowthCheck;
