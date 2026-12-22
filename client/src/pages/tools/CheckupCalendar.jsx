// Pregnancy check-up calendar. Logic and copy: ./checkupPlan.js.
// Route: /tools/pregnancy-checkup-calendar (+ /hi). Nothing is stored or sent.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ToolFrame, { Choice, fieldCls, labelCls, useToolLang } from '../../components/ToolFrame';
import { trackEvent } from '../../components/Analytics';
import * as tool from './checkupPlan';
import { dueDatePath, kickPath } from './toolLinks';

const { COPY, ITEMS, KIND_ICON, planFrom, fmtDate, fmtDateY, todayUTC, toISO } = tool;
const COLOR = 'fuchsia';
const DAY = 86400000;
const STATE_CLS = {
  past: 'bg-gray-50 border-gray-200 text-gray-500',
  now: 'bg-fuchsia-50 border-fuchsia-400 text-fuchsia-950',
  soon: 'bg-amber-50 border-amber-300 text-amber-950',
  later: 'bg-white border-gray-200 text-gray-800',
};
const BADGE = {
  past: 'bg-gray-200 text-gray-600',
  now: 'bg-fuchsia-700 text-white',
  soon: 'bg-amber-200 text-amber-900',
  later: 'bg-gray-100 text-gray-600',
};

function CheckupCalendar({ defaultLang }) {
  const [lang, setLang] = useToolLang(defaultLang);
  const t = COPY[lang] || COPY.en;
  const today = todayUTC();
  const [mode, setMode] = useState('lmp');
  const [date, setDate] = useState('');
  const [result, setResult] = useState(null);
  const onSubmit = (e) => {
    e.preventDefault();
    const r = planFrom({ mode, date, today });
    setResult(r);
    if (!r.error) trackEvent('tool_checkup_calendar_view', {}); // the dates are never sent
  };
  const errText = { invalid: t.errInvalid, future: t.errFuture, tooOld: t.errTooOld, dueOld: t.errDueOld, dueFar: t.errDueFar }[result?.error] || '';
  const ok = result && !result.error;
  const f = fieldCls(COLOR);
  const pick = (i) => (i[lang] || i.en);
  return (
    <ToolFrame tool={tool} copy={COPY} lang={lang} setLang={setLang} color={COLOR} toolId="checkup_calendar" defaultLang={defaultLang}>
      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-md p-5 sm:p-6" noValidate>
        <div className="grid gap-2" role="radiogroup">
          <Choice color={COLOR} selected={mode === 'lmp'} onClick={() => { setMode('lmp'); setResult(null); setDate(''); }} className="text-left">{t.modeLmp}</Choice>
          <Choice color={COLOR} selected={mode === 'due'} onClick={() => { setMode('due'); setResult(null); setDate(''); }} className="text-left">{t.modeDue}</Choice>
        </div>
        <label htmlFor="cc-date" className={`${labelCls} mt-4`}>{mode === 'lmp' ? t.lmpLabel : t.dueLabel}</label>
        <input id="cc-date" type="date" value={date}
          max={mode === 'lmp' ? toISO(today) : toISO(today + 290 * DAY)}
          min={mode === 'lmp' ? toISO(today - 44 * 7 * DAY) : toISO(today - 14 * DAY)}
          onChange={(e) => { setDate(e.target.value); setResult(null); }} className={f} />
        <button type="submit" className="mt-5 w-full py-3.5 rounded-xl bg-fuchsia-700 text-white font-semibold hover:bg-fuchsia-800 active:scale-[0.99] transition">{t.calc}</button>
        <p className="mt-3 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
      </form>
      <div aria-live="polite">
        {errText && <div className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-4"><p>{errText}</p></div>}
        {ok && (
          <div className="mt-4 bg-white rounded-2xl shadow-md p-5 sm:p-6">
            <div className="rounded-2xl bg-fuchsia-50 border border-fuchsia-100 p-4">
              <p className="text-lg font-bold text-fuchsia-900">{t.yourWeek(result.weeks, result.days)}</p>
              <p className="mt-1 text-sm text-fuchsia-900">{t.dueIs(fmtDateY(result.due))}</p>
              {result.pastDue && <p className="mt-2 text-sm text-gray-700">ℹ {t.pastDue}</p>}
            </div>
            <ul className="mt-4 space-y-2">
              {result.rows.map((r) => {
                const [title, body] = pick(ITEMS.find((i) => i.id === r.id));
                return (
                  <li key={r.id} className={`rounded-xl border p-3 ${STATE_CLS[r.state]}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold"><span aria-hidden="true">{KIND_ICON[r.kind]}</span> {title}</p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${BADGE[r.state]}`}>{t.states[r.state]}</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold">{t.weeks(r.from, r.to)} · {fmtDate(r.start)} to {fmtDate(r.end)}</p>
                    <p className="mt-1 text-xs leading-relaxed">{body}</p>
                    {r.link === 'kick' && (
                      <Link to={kickPath(lang)} onClick={() => trackEvent('tool_kick_entry', { source: 'checkup_calendar' })} className="mt-1 inline-block text-xs font-semibold text-rose-700 hover:underline">{t.kickLink}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 rounded-xl bg-gray-50 border border-gray-200 p-3">
              <p className="text-sm font-bold text-gray-800">{t.visitsTitle}</p>
              <p className="mt-1 text-sm text-gray-700">{t.visits}</p>
            </div>
            <div className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-4">
              <p className="text-sm font-bold text-red-900">{t.warnTitle}</p>
              <p className="mt-1 text-sm text-red-900">{t.warn}</p>
            </div>
            <Link to="/specialization/gynaecologist"
              onClick={() => trackEvent('find_doctor_click', { source: 'tool_checkup_calendar', specialization: 'Gynaecologist' })}
              className="mt-5 block w-full py-3.5 rounded-xl bg-fuchsia-700 text-white font-semibold text-center hover:bg-fuchsia-800 transition">{t.doctor} →</Link>
            <p className="mt-2 text-xs text-gray-500">{t.doctorNote}</p>
            <Link to={dueDatePath(lang)} onClick={() => trackEvent('tool_due_date_entry', { source: 'checkup_calendar' })}
              className="mt-3 block text-center text-sm font-semibold text-pink-700 hover:underline">{t.dueLink}</Link>
            <button type="button" onClick={() => { setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="mt-3 w-full py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition">{t.again}</button>
          </div>
        )}
      </div>
    </ToolFrame>
  );
}
export default CheckupCalendar;
