// ============================================
// Admin → WhatsApp: today's channel post in three taps
// ============================================
// WhatsApp has no official way to post to a channel from code (unofficial
// tools can get the number banned), so the site does everything except the
// final Send: picks the next post (never one already sent), writes it, and
// reminds the admin by phone at 8 AM and 6 PM. Logic: channelPicker.js.
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import { articleMeta } from '../blog/blogMeta';
import { titlesHi } from '../blog/titlesHi';
import { enablePushNotifications, getPushPermission, isPushSupported } from '../../services/push';
import { TIPS } from './whatsappTips';
import {
  pickNext, buildText, hasEnglish, searchArticles, seedItems, asArticleItem, labelOf,
} from './channelPicker';
const CHANNEL_URL = import.meta.env.VITE_WHATSAPP_CHANNEL_URL;
const fmtDay = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}
export default function WhatsAppPosts({ onChanged }) {
  const [data, setData] = useState(null);
  const [lang, setLang] = useState('hinglish');
  const [chosen, setChosen] = useState(null);
  const [q, setQ] = useState('');
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [seedDay, setSeedDay] = useState('');
  const [push, setPush] = useState(() => getPushPermission());
  const load = () => adminAPI.getChannelPosts()
    .then((r) => { setData(r.data); if (onChanged) onChanged(r.data); })
    .catch(() => setData({ error: true }));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const posts = useMemo(() => (data && data.posts) || [], [data]);
  const next = useMemo(() => chosen || pickNext(posts, articleMeta), [chosen, posts]);
  const english = hasEnglish(next, articleMeta);
  const useLang = english ? lang : 'hinglish';
  const text = buildText(next, useLang, articleMeta, titlesHi);
  const results = useMemo(() => (picking ? searchArticles(articleMeta, q, posts) : []), [picking, q, posts]);
  if (!data) return <p className="text-sm text-gray-500">Loading…</p>;
  if (data.error) return <p className="text-sm text-red-600">Could not load. Please refresh the page.</p>;
  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      const r = await fn();
      setData(r.data);
      if (onChanged) onChanged(r.data);
      if (okMsg) toast.success(okMsg);
      return true;
    } catch (e) {
      toast.error(e.response?.data?.message || 'Something went wrong. Please try again.');
      if (e.response?.data?.posts) { setData(e.response.data); if (onChanged) onChanged(e.response.data); }
      return false;
    } finally {
      setBusy(false);
    }
  };
  const onCopy = async () => {
    if (await copyText(text)) toast.success('Copied. Now open the channel and paste.');
    else toast.error('Could not copy. Select the text and copy it by hand.');
  };
  const onPosted = async () => {
    if (!next) return;
    const ok = await run(() => adminAPI.markChannelPosted({ key: next.key, slug: next.slug || '', kind: next.kind, force: !!next.again }), 'Marked as posted. Next post is ready.');
    if (ok) { setChosen(null); setPicking(false); }
  };
  const onSkip = async () => {
    if (!next || !window.confirm('Skip this post? It will not be offered again.')) return;
    const ok = await run(() => adminAPI.skipChannelPost({ key: next.key, slug: next.slug || '' }), 'Skipped.');
    if (ok) setChosen(null);
  };
  const onUndo = () => {
    if (!window.confirm('Undo the last entry? That post will be offered again.')) return;
    setChosen(null);
    run(() => adminAPI.undoChannelPost(), 'Undone.');
  };
  const onSeed = () => {
    const items = seedItems(seedDay);
    if (!items.length) { toast.error('Enter the last day number you posted, from 1 to ' + TIPS.length); return; }
    run(() => adminAPI.seedChannelPosts({ items }), `Marked days 1 to ${items.length} as already posted.`);
  };
  const enableAlerts = async () => {
    const ok = await enablePushNotifications();
    setPush(getPushPermission());
    toast[ok ? 'success' : 'error'](ok ? 'Phone alerts are on for this device.' : 'Could not turn on alerts. Allow notifications in your browser settings.');
  };
  const last = posts.length ? posts[posts.length - 1] : null;
  const recent = [...posts].reverse().slice(0, 10);
  const chip = (on) => `px-3 py-1 rounded-full text-xs font-semibold border ${on ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-gray-700 border-gray-300'}`;
  return (
    <div className="space-y-4 max-w-3xl">
      {/* Status */}
      <div className={`rounded-xl border p-3 text-sm font-semibold ${data.postedToday ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
        {data.postedToday ? '✓ Today\'s post is done. The card below is tomorrow\'s post.' : '📣 Today\'s post is not sent yet.'}
      </div>
      {/* The post */}
      {next ? (
        <div className="rounded-xl border-2 border-[#25d366] bg-emerald-50 p-4">
          <h3 className="font-bold text-green-900 text-sm">
            📣 {data.postedToday ? 'Next post' : 'Today\'s post for the channel'}
            <span className="ml-2 text-xs font-normal text-amber-800">
              {next.kind === 'tip' ? `Tip day ${next.tip.day} of ${TIPS.length}` : 'Blog article'}{chosen ? ' · picked by you' : ''}
            </span>
          </h3>
          {english && (
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setLang('hinglish')} className={chip(useLang === 'hinglish')}>Hinglish</button>
              <button type="button" onClick={() => setLang('en')} className={chip(useLang === 'en')}>English</button>
            </div>
          )}
          <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-white border border-green-200 p-3 text-sm text-gray-900 font-sans">{text}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={onCopy} className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-bold hover:bg-primary-700">1. Copy post</button>
            {CHANNEL_URL && (
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-lg bg-[#25d366] text-white text-sm font-bold hover:bg-[#1ebe5a]">2. Open channel</a>
            )}
            <button type="button" onClick={onPosted} disabled={busy} className="px-4 py-2 rounded-lg bg-white border border-green-600 text-green-700 text-sm font-bold hover:bg-green-50 disabled:opacity-60">3. I posted it</button>
          </div>
          <p className="mt-2 text-xs text-green-800">Paste it in the channel and send. Then tap "I posted it" so tomorrow's post is ready and the reminder stops. If you miss a day, the same post waits.</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="text-primary-700 hover:underline">Send to one person instead</a>
            <button type="button" onClick={onSkip} disabled={busy} className="text-primary-700 hover:underline">Skip this one</button>
            <button type="button" onClick={() => setPicking((v) => !v)} className="text-primary-700 hover:underline">{picking ? 'Hide article search' : 'Pick a different article'}</button>
            {chosen && <button type="button" onClick={() => { setChosen(null); setPicking(false); }} className="text-primary-700 hover:underline">Back to the suggested post</button>}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700">Every tip and every blog article has been sent. New articles will appear here as they are published.</div>
      )}
      {/* Pick any article */}
      {picking && (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h3 className="font-bold text-gray-800 text-sm">Send any blog article</h3>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles (e.g. sugar, yoga)" aria-label="Search articles"
            className="mt-2 w-full px-4 py-2.5 rounded-full border border-gray-300 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
          <ul className="mt-3 divide-y divide-gray-100">
            {results.map(({ article, sent }) => (
              <li key={article.slug} className="py-2 flex items-center gap-3">
                <span className="text-xl" aria-hidden="true">{article.image}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-gray-900 line-clamp-1">{article.title}</span>
                  <span className={`block text-xs ${sent ? 'text-amber-700' : 'text-gray-500'}`}>{sent ? `Already sent ${fmtDay(sent.day)}` : `${article.publishedDate}`}</span>
                </span>
                <button type="button"
                  onClick={() => {
                    if (sent && !window.confirm('This was already sent to the channel. Prepare it again anyway?')) return;
                    setChosen({ ...asArticleItem(article), again: !!sent });
                    setPicking(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${sent ? 'border border-amber-400 text-amber-800 bg-white' : 'bg-primary-600 text-white'}`}>
                  {sent ? 'Send again' : 'Prepare'}
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="py-3 text-sm text-gray-500">No article found.</li>}
          </ul>
        </div>
      )}
      {/* First-time: tell the site what was already posted by hand */}
      {posts.length === 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <p className="font-semibold">Did you already post some tips by hand?</p>
          <p className="mt-1 text-xs">Enter the last day number you posted, so they are never sent twice. Leave empty if you have not posted any.</p>
          <div className="mt-2 flex gap-2">
            <input type="number" min="1" max={TIPS.length} value={seedDay} onChange={(e) => setSeedDay(e.target.value)} placeholder="e.g. 12" aria-label="Last day posted"
              className="w-28 px-3 py-2 rounded-lg border border-blue-300 text-sm" />
            <button type="button" onClick={onSeed} disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold disabled:opacity-60">Save</button>
          </div>
        </div>
      )}
      {/* Phone alerts */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
        <h3 className="font-bold text-gray-800">Phone reminder</h3>
        <p className="mt-1 text-xs text-gray-600">You get an alert at 8:00 AM. If today's post is still not marked as posted, one more at 6:00 PM. Turn it on once on each device you use.</p>
        {isPushSupported() && push !== 'granted' && (
          <button type="button" onClick={enableAlerts} className="mt-2 px-4 py-2 rounded-lg bg-primary-600 text-white text-xs font-bold hover:bg-primary-700">Turn on phone alerts</button>
        )}
        {push === 'granted' && <p className="mt-2 text-xs font-semibold text-green-700">✓ Alerts are on for this device.</p>}
        {push === 'denied' && <p className="mt-2 text-xs text-amber-700">Alerts are blocked in this browser. Allow notifications for this site in the browser settings.</p>}
        {!isPushSupported() && <p className="mt-2 text-xs text-amber-700">This browser cannot show alerts. Open the admin page in Chrome on your phone.</p>}
      </div>
      {/* Sent so far */}
      {recent.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-800 text-sm">Sent so far ({posts.length})</h3>
            {last && <button type="button" onClick={onUndo} disabled={busy} className="text-xs text-red-600 hover:underline">Undo last</button>}
          </div>
          <ul className="mt-2 divide-y divide-gray-100 text-xs">
            {recent.map((p) => (
              <li key={`${p.key}-${p.at}`} className="py-1.5 flex items-center justify-between gap-3">
                <span className="text-gray-800 line-clamp-1">{labelOf(p, articleMeta)}</span>
                <span className="flex-shrink-0 text-gray-500">{p.kind === 'skip' ? 'skipped' : p.seed ? 'posted earlier' : 'sent'} · {fmtDay(p.day)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
