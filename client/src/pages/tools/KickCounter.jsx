// Baby kick counter (count-to-10). Logic and copy: ./kickCount.js.
// Route: /tools/kick-counter (+ /hi). The active count and a short history stay in localStorage on the phone.
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ToolFrame, { useToolLang } from '../../components/ToolFrame';
import { trackEvent } from '../../components/Analytics';
import * as tool from './kickCount';

const { COPY, TARGET, status, fmtClock, addHistory, HISTORY_KEY, ACTIVE_KEY } = tool;
const COLOR = 'rose';
const read = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

function KickCounter({ defaultLang }) {
  const [lang, setLang] = useToolLang(defaultLang);
  const t = COPY[lang] || COPY.en;
  // active = { start: ms, taps: [ms,...] } or null
  const [active, setActive] = useState(() => {
    const a = read(ACTIVE_KEY, null);
    return a && typeof a.start === 'number' && Array.isArray(a.taps) && Date.now() - a.start < 6 * 3600 * 1000 ? a : null;
  });
  const [history, setHistory] = useState(() => read(HISTORY_KEY, []));
  const [outcome, setOutcome] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  const count = active ? active.taps.length : 0;
  const elapsed = active ? (now - active.start) / 1000 : 0;
  const st = active ? status(count, elapsed) : 'idle';
  const persist = (a) => {
    setActive(a);
    if (a) write(ACTIVE_KEY, a);
    else { try { localStorage.removeItem(ACTIVE_KEY); } catch { /* ignore */ } }
  };
  const finish = (a, cancel) => {
    if (!cancel && a.taps.length > 0) {
      const secs = Math.round((a.taps[a.taps.length - 1] - a.start) / 1000);
      const stat = status(a.taps.length, secs);
      const mins = Math.max(1, Math.round(secs / 60));
      const h = addHistory(history, { at: Date.now(), n: a.taps.length, min: mins });
      setHistory(h);
      write(HISTORY_KEY, h);
      setOutcome({ n: a.taps.length, min: mins, stat });
      trackEvent('tool_kick_finish', { reached_10: a.taps.length >= TARGET, within_2h: stat === 'done' });
    } else setOutcome(null);
    persist(null);
  };
  const begin = () => { setOutcome(null); persist({ start: Date.now(), taps: [] }); trackEvent('tool_kick_start', {}); };
  const tap = () => {
    if (!active) return;
    const next = { ...active, taps: [...active.taps, Date.now()] };
    if (navigator.vibrate) { try { navigator.vibrate(20); } catch { /* ignore */ } }
    // The 10th movement ends the count, so the time shown is the time to the 10th movement.
    if (next.taps.length >= TARGET) finish(next, false);
    else persist(next);
  };
  const undo = () => active && persist({ ...active, taps: active.taps.slice(0, -1) });
  const clearHistory = () => { setHistory([]); write(HISTORY_KEY, []); };
  const outcomeText = outcome && (
    outcome.n >= TARGET
      ? (outcome.stat === 'done' ? t.resDone(outcome.min) : t.resLate)
      : `${t.resStopped(outcome.n, outcome.min)} ${t.resStoppedLow}`
  );
  const good = outcome && outcome.n >= TARGET && outcome.stat === 'done';
  return (
    <ToolFrame tool={tool} copy={COPY} lang={lang} setLang={setLang} color={COLOR} toolId="kick_counter" defaultLang={defaultLang}>
      <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6">
        {!active && (
          <>
            <h2 className="text-base font-bold text-gray-800">{t.howTo}</h2>
            <ol className="mt-2 space-y-1.5 text-sm text-gray-700 list-decimal pl-5">
              {t.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <button type="button" onClick={begin} className="mt-5 w-full py-3.5 rounded-xl bg-rose-700 text-white font-semibold hover:bg-rose-800 active:scale-[0.99] transition">{t.start}</button>
          </>
        )}
        {active && (
          <div className="text-center" aria-live="polite">
            <p className="text-sm text-gray-600">{t.time}: <span className="font-bold text-gray-900 tabular-nums">{fmtClock(elapsed)}</span></p>
            <p className="mt-1 text-lg font-bold text-rose-800">{t.counted(count)}</p>
            <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
              {Array.from({ length: TARGET }, (_, i) => (
                <span key={i} className={`h-3 w-3 rounded-full ${i < count ? 'bg-rose-600' : 'bg-gray-200'}`} />
              ))}
            </div>
            <button type="button" onClick={tap} aria-label={t.tapAria}
              className="mt-5 mx-auto flex h-44 w-44 items-center justify-center rounded-full bg-rose-600 text-white text-xl font-bold shadow-lg hover:bg-rose-700 active:scale-95 transition select-none">
              {t.tap}
            </button>
            {st === 'short' && <p className="mt-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm p-3 font-semibold">{t.resShort}</p>}
            <div className="mt-5 grid grid-cols-3 gap-2 text-sm">
              <button type="button" onClick={undo} disabled={!count} className="py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold disabled:opacity-40">{t.undo}</button>
              <button type="button" onClick={() => finish(active, false)} disabled={!count} className="py-2.5 rounded-xl bg-gray-800 text-white font-semibold disabled:opacity-40">{t.finish}</button>
              <button type="button" onClick={() => finish(active, true)} className="py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold">{t.cancel}</button>
            </div>
          </div>
        )}
        <p className="mt-4 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
      </div>
      {outcome && (
        <div aria-live="polite" className={`mt-4 rounded-xl border p-4 text-sm font-semibold ${good ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'}`}>{outcomeText}</div>
      )}
      <p className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm p-4">{t.goNow}</p>
      <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-bold text-gray-800">{t.history}</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-gray-500">{t.historyEmpty}</p> : (
          <>
            <ul className="mt-2 divide-y divide-gray-100 text-sm text-gray-700">
              {history.map((h) => (
                <li key={h.at} className="flex justify-between py-1.5">
                  <span>{new Date(h.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
                  <span className="font-semibold">{t.historyRow(h.n, h.min)}</span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={clearHistory} className="mt-2 text-xs text-gray-500 underline">{t.clear}</button>
          </>
        )}
      </div>
      <Link to="/specialization/gynaecologist" onClick={() => trackEvent('find_doctor_click', { source: 'tool_kick_counter', specialization: 'Gynaecologist' })}
        className="mt-4 block w-full py-3.5 rounded-xl bg-rose-700 text-white font-semibold text-center hover:bg-rose-800 transition">{t.doctor} →</Link>
      <p className="mt-2 text-xs text-gray-500">{t.doctorNote}</p>
    </ToolFrame>
  );
}
export default KickCounter;
