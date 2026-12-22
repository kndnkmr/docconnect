// BP and Sugar Check (adults). Logic and copy: ./bpSugar.js.
// Route: /tools/bp-sugar-check (+ /hi). Nothing is stored or sent.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ToolFrame, { Choice, fieldCls, labelCls, useToolLang } from '../../components/ToolFrame';
import { trackEvent } from '../../components/Analytics';
import * as tool from './bpSugar';

const { COPY, TIPS, SUGAR_TYPES, bpCategory, sugarCategory, num } = tool;
const COLOR = 'cyan';
const TONE = {
  normal: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  inTarget: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  raised: 'border-amber-300 bg-amber-50 text-amber-900',
  early: 'border-amber-300 bg-amber-50 text-amber-900',
  pre: 'border-amber-300 bg-amber-50 text-amber-900',
  aboveTarget: 'border-amber-300 bg-amber-50 text-amber-900',
  low: 'border-sky-300 bg-sky-50 text-sky-900',
  high: 'border-orange-300 bg-orange-50 text-orange-900',
  diab: 'border-orange-300 bg-orange-50 text-orange-900',
  wellAbove: 'border-orange-300 bg-orange-50 text-orange-900',
  crisis: 'border-red-300 bg-red-50 text-red-900',
  veryHigh: 'border-red-300 bg-red-50 text-red-900',
  diabVeryHigh: 'border-red-300 bg-red-50 text-red-900',
  severeLow: 'border-red-300 bg-red-50 text-red-900',
};

function BpSugarCheck({ defaultLang }) {
  const [lang, setLang] = useToolLang(defaultLang);
  const t = COPY[lang] || COPY.en;
  const [tab, setTab] = useState('bp');
  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [type, setType] = useState('fasting');
  const [value, setValue] = useState('');
  const [hasDiabetes, setHasDiabetes] = useState(false);
  const [result, setResult] = useState(null);
  const reset = () => setResult(null);
  const onSubmit = (e) => {
    e.preventDefault();
    let r;
    if (tab === 'bp') {
      const s = num(sys); const d = num(dia);
      r = Number.isNaN(s) || Number.isNaN(d) ? { error: 'empty' } : { ...bpCategory(s, d), kind: 'bp' };
    } else {
      const v = num(value);
      r = Number.isNaN(v) ? { error: 'empty' } : { ...sugarCategory(type, v, hasDiabetes), kind: 'sg' };
    }
    setResult(r);
    if (!r.error) trackEvent('tool_bp_sugar_check', { kind: tab }); // the reading itself is never sent
  };
  const errText = { range: t.errRange, order: t.errOrder, empty: t.errEmpty }[result?.error] || '';
  const ok = result && !result.error;
  const f = fieldCls(COLOR);
  const showEmergency = ok && ['crisis', 'veryHigh', 'severeLow', 'diabVeryHigh'].includes(result.cat);
  return (
    <ToolFrame tool={tool} copy={COPY} lang={lang} setLang={setLang} color={COLOR} toolId="bp_sugar" defaultLang={defaultLang}>
      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-md p-5 sm:p-6" noValidate>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Check type">
          <Choice color={COLOR} selected={tab === 'bp'} onClick={() => { setTab('bp'); reset(); }}>🩸 {t.tabBp}</Choice>
          <Choice color={COLOR} selected={tab === 'sugar'} onClick={() => { setTab('sugar'); reset(); }}>🍬 {t.tabSugar}</Choice>
        </div>
        {tab === 'bp' ? (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bp-sys" className={labelCls}>{t.sys}</label>
                <input id="bp-sys" type="number" inputMode="numeric" value={sys} onChange={(e) => { setSys(e.target.value); reset(); }} className={f} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="bp-dia" className={labelCls}>{t.dia}</label>
                <input id="bp-dia" type="number" inputMode="numeric" value={dia} onChange={(e) => { setDia(e.target.value); reset(); }} className={f} autoComplete="off" />
              </div>
            </div>
            <p className="mt-1 text-xs text-gray-500">{t.bpHint}</p>
          </>
        ) : (
          <>
            <span className={`${labelCls} mt-4`}>{t.sugarType}</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.sugarType}>
              {SUGAR_TYPES.map((k) => (
                <Choice key={k} color={COLOR} selected={type === k} onClick={() => { setType(k); reset(); }} className="text-left">{t.types[k]}</Choice>
              ))}
            </div>
            <div className="mt-4">
              <label htmlFor="sg-v" className={labelCls}>{t.sugarValue} ({type === 'hba1c' ? t.unitPct : t.unitMg})</label>
              <input id="sg-v" type="number" inputMode="decimal" step={type === 'hba1c' ? '0.1' : '1'} value={value} onChange={(e) => { setValue(e.target.value); reset(); }} className={f} autoComplete="off" />
            </div>
            <label htmlFor="sg-diab" className="mt-4 flex gap-3 rounded-xl bg-gray-50 border border-gray-200 p-3 cursor-pointer">
              <input id="sg-diab" type="checkbox" checked={hasDiabetes} onChange={(e) => { setHasDiabetes(e.target.checked); reset(); }} className="mt-0.5 h-5 w-5 shrink-0 accent-cyan-700" />
              <span className="text-sm text-gray-700">{t.hasDiabetes}</span>
            </label>
          </>
        )}
        <p className="mt-4 text-xs text-gray-600">{t.adultOnly}</p>
        <button type="submit" className="mt-4 w-full py-3.5 rounded-xl bg-cyan-700 text-white font-semibold hover:bg-cyan-800 active:scale-[0.99] transition">{t.calc}</button>
        <p className="mt-3 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
      </form>
      <div aria-live="polite">
        {errText && <div className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-4"><p>{errText}</p></div>}
        {ok && (
          <div className="mt-4 bg-white rounded-2xl shadow-md p-5 sm:p-6">
            <h2 className="text-base font-bold text-gray-800">{t.yourResult}</h2>
            <div className={`mt-3 rounded-2xl border p-4 ${TONE[result.cat]}`}>
              <p className="text-2xl font-bold">
                {result.kind === 'bp' ? `${num(sys)}/${num(dia)}` : `${num(value)} ${type === 'hba1c' ? '%' : 'mg/dL'}`}
              </p>
              <p className="mt-1 text-base font-semibold">{t.cats[result.cat]}</p>
              <p className="mt-2 text-sm">{t.advice[`${result.kind}_${result.cat}`]}</p>
            </div>
            {showEmergency && <p className="mt-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm p-3 font-semibold">🚑 {t.emergency}</p>}
            {result.kind === 'bp' && (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-gray-800">{t.tipsTitle}</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
                  {TIPS[lang].map((line) => <li key={line} className="flex gap-2"><span className="text-cyan-700" aria-hidden="true">•</span><span>{line}</span></li>)}
                </ul>
              </div>
            )}
            <Link to="/specialization/general-physician"
              onClick={() => trackEvent('find_doctor_click', { source: 'tool_bp_sugar', specialization: 'General Physician' })}
              className="mt-5 block w-full py-3.5 rounded-xl bg-cyan-700 text-white font-semibold text-center hover:bg-cyan-800 transition">{t.seeDoc} →</Link>
            <p className="mt-2 text-xs text-gray-500">{t.seeDocNote}</p>
            <button type="button" onClick={() => { setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="mt-3 w-full py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition">{t.again}</button>
          </div>
        )}
      </div>
    </ToolFrame>
  );
}
export default BpSugarCheck;
