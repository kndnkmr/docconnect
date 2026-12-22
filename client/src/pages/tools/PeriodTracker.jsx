// Period tracker. Logic and copy: ./periodCycle.js.
// Route: /tools/period-tracker (+ /hi). Dates stay in localStorage on the phone.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ToolFrame, { fieldCls, labelCls, useToolLang } from '../../components/ToolFrame';
import { trackEvent } from '../../components/Analytics';
import * as tool from './periodCycle';
import { ovulationPath } from './toolLinks';

const { COPY, STORAGE_KEY, DAY, cleanDates, addDate, analyse, fmt, fmtShort, todayUTC, toISO } = tool;
const COLOR = 'purple';
const load = () => { try { return cleanDates(JSON.parse(localStorage.getItem(STORAGE_KEY))); } catch { return []; } };
const save = (list) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch { /* ignore */ } };

function PeriodTracker({ defaultLang }) {
  const [lang, setLang] = useToolLang(defaultLang);
  const t = COPY[lang] || COPY.en;
  const today = todayUTC();
  const [dates, setDates] = useState(load);
  const [input, setInput] = useState('');
  const [err, setErr] = useState('');
  const a = analyse(dates, today);
  const onAdd = (e) => {
    e.preventDefault();
    const r = addDate(dates, input, today);
    if (r.error) { setErr({ invalid: t.errInvalid, future: t.errFuture, old: t.errOld }[r.error]); return; }
    setErr(''); setDates(r.list); save(r.list); setInput('');
    trackEvent('tool_period_add', {}); // the date itself is never sent
  };
  const remove = (iso) => { const l = dates.filter((d) => d !== iso); setDates(l); save(l); };
  const clearAll = () => { setDates([]); save([]); };
  const f = fieldCls(COLOR);
  const flags = a.count ? [
    a.lateWeek && t.flags.lateWeek,
    a.noPeriod90 && t.flags.noPeriod90,
    a.irregular && t.flags.irregular,
  ].filter(Boolean) : [];
  return (
    <ToolFrame tool={tool} copy={COPY} lang={lang} setLang={setLang} color={COLOR} toolId="period_tracker" defaultLang={defaultLang}>
      <form onSubmit={onAdd} className="bg-white rounded-2xl shadow-md p-5 sm:p-6" noValidate>
        <label htmlFor="pt-date" className={labelCls}>{t.addLabel}</label>
        <input id="pt-date" type="date" value={input} max={toISO(today)} min={toISO(today - 400 * DAY)} onChange={(e) => { setInput(e.target.value); setErr(''); }} className={f} />
        {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
        <button type="submit" className="mt-4 w-full py-3.5 rounded-xl bg-purple-700 text-white font-semibold hover:bg-purple-800 active:scale-[0.99] transition">{t.add}</button>
        <p className="mt-3 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
      </form>
      <div aria-live="polite">
        {a.count === 0 ? (
          <p className="mt-4 rounded-xl bg-white border border-gray-100 text-gray-600 text-sm p-4">{t.noDates}</p>
        ) : (
          <div className="mt-4 bg-white rounded-2xl shadow-md p-5 sm:p-6">
            <h2 className="text-base font-bold text-gray-800">{t.nextTitle}</h2>
            <div className="mt-3 rounded-2xl bg-purple-50 border border-purple-100 p-4">
              <p className="text-2xl font-bold text-purple-900">{fmt(a.next)}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs sm:text-sm">
                <span className="px-3 py-1 rounded-full bg-white text-purple-800 border border-purple-100">
                  {a.lateBy > 0 ? t.lateByN(a.lateBy) : t.inDays(a.daysToNext)}
                </span>
                <span className="px-3 py-1 rounded-full bg-white text-purple-800 border border-purple-100">{t.avgCycle(a.avg)}</span>
              </div>
              {a.range && a.range.from !== a.range.to && <p className="mt-2 text-sm text-gray-700">{t.expectedRange(fmt(a.range.from), fmt(a.range.to))}</p>}
              {!a.hasAvg && <p className="mt-2 text-xs text-gray-600">{t.assumed}</p>}
            </div>
            {flags.map((line) => (
              <p key={line} className="mt-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm p-3">{line}</p>
            ))}
            {a.lateBy > 0 && !a.noPeriod90 && <p className="mt-3 text-sm text-gray-700">🧪 {t.test}</p>}
            {a.hasAvg && flags.length === 0 && <p className="mt-3 text-sm text-emerald-800">✅ {t.ok}</p>}
            <div className="mt-4 rounded-xl bg-gray-50 border border-gray-200 p-3 text-sm text-gray-700">
              <p className="font-semibold">🌷 {t.fertile}</p>
              {a.window ? (
                <>
                  <p className="mt-1">{t.fertileText(fmt(a.window.from), fmt(a.window.to))}</p>
                  <p className="mt-1 text-xs text-gray-500">{t.fertileNote}</p>
                </>
              ) : <p className="mt-1 text-xs text-gray-500">{t.irregularNote}</p>}
            </div>
            <Link to={ovulationPath(lang)} onClick={() => trackEvent('tool_ovulation_entry', { source: 'period_tracker' })}
              className="mt-3 block text-center text-sm font-semibold text-violet-700 hover:underline">{t.ovuLink}</Link>
            <div className="mt-5">
              <h3 className="text-sm font-bold text-gray-800">{t.yourDates}</h3>
              <ul className="mt-2 divide-y divide-gray-100 text-sm text-gray-700">
                {[...dates].reverse().map((d) => (
                  <li key={d} className="flex items-center justify-between py-1.5">
                    <span>{fmtShort(Date.parse(d))}</span>
                    <button type="button" onClick={() => remove(d)} className="text-xs text-gray-500 underline">{t.remove}</button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={clearAll} className="mt-2 text-xs text-gray-500 underline">{t.clear}</button>
            </div>
            <div className="mt-5 rounded-2xl bg-red-50 border border-red-200 p-4">
              <p className="text-sm font-bold text-red-900">{t.seeWhen}</p>
              <p className="mt-1 text-sm text-red-900">{t.seeWhenText}</p>
            </div>
            <Link to="/specialization/gynaecologist"
              onClick={() => trackEvent('find_doctor_click', { source: 'tool_period_tracker', specialization: 'Gynaecologist' })}
              className="mt-4 block w-full py-3.5 rounded-xl bg-purple-700 text-white font-semibold text-center hover:bg-purple-800 transition">{t.doctor} →</Link>
          </div>
        )}
      </div>
    </ToolFrame>
  );
}
export default PeriodTracker;
