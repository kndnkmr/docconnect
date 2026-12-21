// ============================================
// Admin → Reading: how far readers get in each article
// ============================================
// Anonymous counts from /api/admin/blog-reads (see server/controllers/blogReadController.js).
// "Halfway" and "Finished" are shares of the people who opened the article. Finished = scrolled
// to at least 90% of the article. Reading time counts only while the page is on screen and the
// reader is active. Nothing here identifies a person.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import { articleMeta } from '../blog/blogMeta';

const TITLES = Object.fromEntries(articleMeta.map((a) => [a.slug, a.title]));
const LANG_LABEL = { en: 'English', hi: 'हिंदी', te: 'తెలుగు' };
const SRC_LABEL = { search: 'Google / search', whatsapp: 'WhatsApp', social: 'Facebook / Instagram', youtube: 'YouTube', site: 'From this site', direct: 'Direct', other: 'Other' };
const FIELDS = ['opens', 'r25', 'r50', 'r75', 'fin', 'secs', 'doc'];

const pct = (n, d) => (d ? Math.round((100 * n) / d) : 0);
const fmtTime = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`);
// Facebook and Instagram are shown together.
function groupSources(bySrc) {
  const out = {};
  for (const [k, v] of Object.entries(bySrc || {})) {
    const key = k === 'facebook' || k === 'instagram' ? 'social' : k;
    out[key] = out[key] || {};
    for (const f of FIELDS) out[key][f] = (out[key][f] || 0) + (v[f] || 0);
  }
  return Object.entries(out).map(([k, v]) => ({ key: k, label: SRC_LABEL[k] || k, ...v })).sort((a, b) => b.opens - a.opens);
}
function tagFor(a) {
  if (a.opens < 10) return { text: 'Few reads yet', cls: 'bg-gray-200 text-gray-600' };
  if (a.finishPct >= 35) return { text: 'Holds readers', cls: 'bg-green-100 text-green-700' };
  if (a.halfPct < 25) return { text: 'Loses readers early', cls: 'bg-red-100 text-red-700' };
  return null;
}

export default function ReadingTab() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [shown, setShown] = useState(20);
  useEffect(() => {
    let off = false;
    setData(null); setError('');
    adminAPI.getBlogReads(days).then(({ data: d }) => { if (!off) setData(d); }).catch(() => { if (!off) setError('Could not load reading data.'); });
    return () => { off = true; };
  }, [days]);
  const sources = useMemo(() => groupSources(data && data.bySrc), [data]);
  const t = data && data.total;

  return (
    <div>
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">How far readers get</h3>
            <p className="text-sm text-gray-500 mt-1">Anonymous counts: no names, phone numbers or accounts. Counting started {data && data.firstDay ? `on ${data.firstDay}` : 'recently'}, so give it a week or two before judging.</p>
          </div>
          <div className="flex gap-2">
            {[7, 30, 90].map((d) => (
              <button key={d} type="button" onClick={() => setDays(d)} className={`px-3 py-1.5 rounded-full text-sm ${days === d ? 'bg-gray-900 text-white font-semibold' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{d} days</button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="bg-white rounded-xl shadow-md p-6 text-red-600">{error}</div>}
      {!error && !data && <div className="text-gray-500">Loading…</div>}
      {data && t.opens === 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 text-gray-600">No reading data in the last {days} days yet. Every article opened from now on is counted when the reader leaves the page.</div>
      )}

      {data && t.opens > 0 && (
        <>
          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-4">
            <h4 className="font-semibold text-gray-800 mb-3">All articles together</h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
              {[
                { v: t.opens.toLocaleString(), l: 'opened an article' },
                { v: `${t.halfPct}%`, l: 'reached halfway' },
                { v: `${t.finishPct}%`, l: 'finished it' },
                { v: fmtTime(t.avgSecs), l: 'average reading time' },
                { v: `${t.doctorPct}%`, l: 'tapped “find a doctor”' },
              ].map((k) => (
                <div key={k.l} className="bg-gray-50 rounded-xl px-3 py-2"><div className="text-xl font-bold text-gray-900">{k.v}</div><div className="text-xs text-gray-500">{k.l}</div></div>
              ))}
            </div>
            {[['Opened', t.opens], ['25% read', t.r25], ['50% read', t.r50], ['75% read', t.r75], ['Finished', t.fin]].map(([label, n]) => (
              <div key={label} className="flex items-center gap-3 text-sm my-1.5">
                <span className="w-20 text-gray-600">{label}</span>
                <span className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden"><span className="block h-full bg-primary-600 rounded-full" style={{ width: `${pct(n, t.opens)}%` }} /></span>
                <span className="w-10 text-right font-semibold text-gray-900">{pct(n, t.opens)}%</span>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-4 overflow-x-auto">
            <h4 className="font-semibold text-gray-800 mb-3">Who reads more? By language and by where they came from</h4>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b"><th className="py-2 pr-4" /><th className="py-2 px-2 text-right">Opened</th><th className="py-2 px-2 text-right">Halfway</th><th className="py-2 pl-2 text-right">Finished</th></tr></thead>
              <tbody>
                {Object.entries(data.byLang || {}).sort((a, b) => b[1].opens - a[1].opens).map(([k, v]) => (
                  <tr key={k} className="border-b last:border-0"><td className="py-2 pr-4 font-medium text-gray-800">{LANG_LABEL[k] || k}</td><td className="py-2 px-2 text-right">{v.opens.toLocaleString()}</td><td className="py-2 px-2 text-right">{v.halfPct}%</td><td className="py-2 pl-2 text-right">{v.finishPct}%</td></tr>
                ))}
                <tr><td colSpan={4} className="py-1" /></tr>
                {sources.map((s) => (
                  <tr key={s.key} className="border-b last:border-0"><td className="py-2 pr-4 font-medium text-gray-800">{s.label}</td><td className="py-2 px-2 text-right">{s.opens.toLocaleString()}</td><td className="py-2 px-2 text-right">{pct(s.r50, s.opens)}%</td><td className="py-2 pl-2 text-right">{pct(s.fin, s.opens)}%</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
            <h4 className="font-semibold text-gray-800 mb-1">Articles, most opened first</h4>
            <p className="text-xs text-gray-500 mb-2">Green = 35% or more finished it. Red = fewer than 25% reached halfway. Fewer than 10 opens is too few to judge.</p>
            {data.articles.slice(0, shown).map((a) => {
              const tag = tagFor(a);
              return (
                <div key={a.slug} className="border-t first:border-t-0 py-3">
                  <div className="text-sm font-semibold text-gray-900 leading-snug">
                    <Link to={`/blog/${a.slug}`} className="hover:underline">{TITLES[a.slug] || a.slug}</Link>
                    {tag && <span className={`ml-2 align-middle text-[10.5px] font-bold rounded-full px-2 py-0.5 ${tag.cls}`}>{tag.text}</span>}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {a.opens} opened{a.opens >= 10 ? ` · ${a.halfPct}% halfway · ${a.finishPct}% finished · ${fmtTime(a.avgSecs)} · ${a.doctorPct}% doctor` : ' · too few to judge'}
                  </div>
                  {a.opens >= 10 && (
                    <>
                      <div className="flex gap-1 mt-2 max-w-md">
                        {[a.r25, a.r50, a.r75, a.fin].map((n, i) => (
                          <span key={i} className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden"><span className="block h-full bg-primary-600" style={{ width: `${pct(n, a.opens)}%` }} /></span>
                        ))}
                      </div>
                      <div className="flex gap-1 max-w-md text-[9.5px] text-gray-400 mt-0.5">{['25%', '50%', '75%', 'done'].map((x) => <span key={x} className="flex-1 text-center">{x}</span>)}</div>
                    </>
                  )}
                </div>
              );
            })}
            {data.articles.length > shown && (
              <button type="button" onClick={() => setShown((n) => n + 30)} className="mt-3 text-sm font-semibold text-primary-700 hover:underline">Show more articles ↓</button>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-3">🔒 Anonymous counts only. No names, phone numbers, accounts or device IDs are stored. Data is kept for 180 days. Readers who close the app suddenly may be missed, so treat the numbers as a good estimate.</p>
        </>
      )}
    </div>
  );
}
