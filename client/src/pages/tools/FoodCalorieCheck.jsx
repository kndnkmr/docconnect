// Indian food calorie calculator. Logic, data and copy: ./foodCalories.js.
// Route: /tools/indian-food-calories (+ /hi). Nothing is stored or sent.
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import ToolFrame, { Choice, fieldCls, labelCls, useToolLang } from '../../components/ToolFrame';
import { trackEvent } from '../../components/Analytics';
import * as tool from './foodCalories';

const { COPY, FOODS, GROUPS, nextServings, setServings, totals, share, matches } = tool;
const COLOR = 'lime';

function FoodCalorieCheck({ defaultLang }) {
  const [lang, setLang] = useToolLang(defaultLang);
  const t = COPY[lang] || COPY.en;
  const [plate, setPlate] = useState({});
  const [query, setQuery] = useState('');
  const [who, setWho] = useState('woman');
  const [act, setAct] = useState('sedentary');
  const [used, setUsed] = useState(false);
  const sum = totals(plate);
  const s = share(sum.kcal, who, act);
  const change = (key, dir) => {
    setPlate((p) => setServings(p, key, nextServings(p[key], dir)));
    if (!used) { setUsed(true); trackEvent('tool_food_calories_use', {}); } // what was eaten is never sent
  };
  const groups = useMemo(() => {
    const out = [];
    for (const g of Object.keys(GROUPS.en)) {
      const items = FOODS.filter((f) => f.group === g && matches(f, query, lang));
      if (items.length) out.push([g, items]);
    }
    return out;
  }, [query, lang]);
  const f = fieldCls(COLOR);
  const name = (food) => food[lang] || food.en;
  return (
    <ToolFrame tool={tool} copy={COPY} lang={lang} setLang={setLang} color={COLOR} toolId="food_calories" defaultLang={defaultLang}>
      <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6">
        <h2 className="text-base font-bold text-gray-800">{t.yourPlate}</h2>
        {sum.items === 0 ? (
          <p className="mt-2 text-sm text-gray-500">{t.empty}</p>
        ) : (
          <div aria-live="polite">
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-lime-300 bg-lime-50 p-4 text-center text-lime-900">
                <p className="text-xs font-bold">{t.total}</p>
                <p className="mt-1 text-3xl font-bold leading-tight">{sum.kcal}</p>
                <p className="text-xs">{t.kcal}</p>
              </div>
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-center text-emerald-900">
                <p className="text-xs font-bold">{t.total}</p>
                <p className="mt-1 text-3xl font-bold leading-tight">{sum.protein}</p>
                <p className="text-xs">{t.gram} {t.protein}</p>
              </div>
            </div>
            <ul className="mt-3 divide-y divide-gray-100 text-sm text-gray-700">
              {FOODS.filter((x) => plate[x.key]).map((x) => (
                <li key={x.key} className="flex items-center justify-between gap-2 py-1.5">
                  <span>{name(x)}</span>
                  <span className="shrink-0 font-semibold">{t.servings(plate[x.key])}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <span className={labelCls}>{t.who}</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.who}>
                <Choice color={COLOR} selected={who === 'woman'} onClick={() => setWho('woman')}>{t.woman}</Choice>
                <Choice color={COLOR} selected={who === 'man'} onClick={() => setWho('man')}>{t.man}</Choice>
              </div>
              <span className={`${labelCls} mt-3`}>{t.actLabel}</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.actLabel}>
                <Choice color={COLOR} selected={act === 'sedentary'} onClick={() => setAct('sedentary')}>{t.sedentary}</Choice>
                <Choice color={COLOR} selected={act === 'moderate'} onClick={() => setAct('moderate')}>{t.moderate}</Choice>
              </div>
            </div>
            <p className="mt-3 text-xs font-semibold text-gray-600">{t.needTitle}</p>
            <div className="mt-1 h-2.5 rounded-full bg-gray-100 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, s.pct)}>
              <div className={`h-full rounded-full ${s.pct > 100 ? 'bg-red-500' : 'bg-lime-600'}`} style={{ width: `${Math.min(100, s.pct)}%` }} />
            </div>
            <p className="mt-1 text-sm text-gray-700">{t.needLine(s.pct, s.need)}</p>
            {s.pct > 100 && <p className="mt-1 text-sm text-red-700">{t.over}</p>}
            <button type="button" onClick={() => setPlate({})} className="mt-3 text-xs text-gray-500 underline">{t.clear}</button>
          </div>
        )}
        <p className="mt-3 text-xs text-gray-600">{t.approx}</p>
        <p className="mt-1 text-xs text-gray-600">{t.adults}</p>
        <p className="mt-3 text-xs text-gray-600 text-center leading-relaxed">🔒 {t.privacy}</p>
      </div>
      <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <label htmlFor="fc-search" className="sr-only">{t.search}</label>
        <input id="fc-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className={f} autoComplete="off" />
        {groups.length === 0 && <p className="mt-3 text-sm text-gray-500">{t.none}</p>}
        {groups.map(([g, items]) => (
          <div key={g} className="mt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">{GROUPS[lang][g]}</h3>
            <ul className="mt-1 divide-y divide-gray-100">
              {items.map((food) => (
                <li key={food.key} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-sm text-gray-800">
                    {name(food)}
                    <span className="block text-xs text-gray-500">~{food.kcal} {t.kcal}</span>
                  </span>
                  <span className="shrink-0 flex items-center gap-1.5">
                    <button type="button" onClick={() => change(food.key, -1)} disabled={!plate[food.key]} aria-label={`− ${name(food)}`}
                      className="h-9 w-9 rounded-full border border-gray-300 text-lg font-bold text-gray-700 disabled:opacity-30">−</button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums">{plate[food.key] || 0}</span>
                    <button type="button" onClick={() => change(food.key, 1)} aria-label={`+ ${name(food)}`}
                      className="h-9 w-9 rounded-full bg-lime-700 text-lg font-bold text-white hover:bg-lime-800">+</button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-bold text-gray-800">{t.tipsTitle}</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
          {t.tips.map((line) => <li key={line} className="flex gap-2"><span className="text-lime-700" aria-hidden="true">•</span><span>{line}</span></li>)}
        </ul>
      </div>
      <Link to="/specialization/general-physician" onClick={() => trackEvent('find_doctor_click', { source: 'tool_food_calories', specialization: 'General Physician' })}
        className="mt-4 block w-full py-3.5 rounded-xl bg-lime-700 text-white font-semibold text-center hover:bg-lime-800 transition">{t.doctor} →</Link>
      <p className="mt-2 text-xs text-gray-500">{t.doctorNote}</p>
    </ToolFrame>
  );
}
export default FoodCalorieCheck;
