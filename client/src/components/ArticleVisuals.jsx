// Visuals inside blog articles (owner request after reader feedback, Dec 2026; mock approved step by step).
// 1. TriageCards: the "When to see a doctor" table (rows starting 🟢 🟡 🔴) shown as coloured cards.
// 2. MythCards: the "Myth vs Fact" table shown as cards, each one shareable as a square picture
//    with promedicoz.in on it (WhatsApp forwards spread the name).
// 3. Figure: hand-drawn-by-code pictures (thali plate, bar chart, timeline) placed in chosen articles
//    via pages/blog/visuals.js. Pictures repeat what the text says; they never replace it.
// Everything is plain SVG/HTML, so Hindi text stays sharp, files stay tiny, and nothing depends on stock photos.
import { useState } from 'react';
import toast from 'react-hot-toast';
import { trackEvent } from './Analytics';

const strip = (t) => String(t || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const LIGHT = { '🟢': 'g', '🟡': 'y', '🔴': 'r' };
const TONE = {
  g: 'bg-emerald-50 border-emerald-500',
  y: 'bg-amber-50 border-amber-500',
  r: 'bg-red-50 border-red-500',
};

export function isTriageTable(b) {
  const rows = (b && b.rows) || [];
  return b && b.type === 'table' && rows.length >= 2 && rows.every((r) => Array.isArray(r) && r.length >= 3 && LIGHT[String(r[0]).trim().slice(0, 2)]);
}

export function TriageCards({ b, inline }) {
  const [, h1, h2] = b.headers || [];
  return (
    <div className="my-6 space-y-3" role="list">
      {b.rows.map((row, i) => {
        const tone = LIGHT[String(row[0]).trim().slice(0, 2)];
        return (
          <div key={i} role="listitem" className={`rounded-xl border-l-[6px] p-4 ${TONE[tone]}`}>
            <p className="text-base font-bold text-gray-800">{inline(row[0])}</p>
            <p className="mt-1 text-sm text-gray-700"><span className="font-semibold text-gray-500">{inline(h1)}: </span>{inline(row[1])}</p>
            <p className="mt-1.5 text-sm font-semibold text-gray-900">➜ {inline(row[2])}</p>
          </div>
        );
      })}
    </div>
  );
}

export function isMythTable(b) {
  const h = ((b && b.headers) || []).map((x) => strip(x).toLowerCase());
  return b && b.type === 'table' && h.length === 2 && (h[0] === 'myth' || h[0] === 'मिथक') && (b.rows || []).length >= 2;
}

// Wraps text for the canvas picture (works for Hindi: breaks on spaces only).
function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// Draws one myth card as a 1080x1080 PNG and returns a Blob.
async function drawCard({ myth, fact, lang }) {
  const S = 1080;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  if (!ctx.roundRect) ctx.roundRect = function rr(x, y, w, h) { this.rect(x, y, w, h); }; // older phones
  const font = lang === 'hi' ? '"Noto Sans Devanagari", "Kohinoor Devanagari", "Hind", sans-serif' : 'system-ui, "Segoe UI", Roboto, sans-serif';
  try { await document.fonts.ready; } catch { /* ignore */ }
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#1d4ed8'); g.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const pad = 70;
  // Measure first so the card content sits in the middle of the picture.
  ctx.font = `500 46px ${font}`;
  const mPre = wrap(ctx, myth, S - pad * 2 - 40).slice(0, 4);
  ctx.font = `700 50px ${font}`;
  const fPre = wrap(ctx, fact, S - pad * 2 - 40).slice(0, 6);
  const total = 40 + (mPre.length * 64 + 50) + 80 + 40 + (fPre.length * 70 + 50);
  let y = Math.max(120, Math.round((S - 160 - total) / 2) + 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 44px ${font}`;
  ctx.fillText(lang === 'hi' ? '❌ मिथक' : '❌ Myth', pad, y);
  y += 40;
  ctx.font = `500 46px ${font}`;
  const mLines = wrap(ctx, myth, S - pad * 2 - 40).slice(0, 4);
  const mH = mLines.length * 64 + 50;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(pad, y, S - pad * 2, mH, 28); ctx.fill();
  ctx.fillStyle = '#ffffff';
  mLines.forEach((l, i) => {
    const ly = y + 70 + i * 64;
    ctx.fillText(l, pad + 24, ly);
    ctx.fillRect(pad + 24, ly - 16, ctx.measureText(l).width, 4); // strike-through
  });
  y += mH + 80;
  ctx.font = `800 44px ${font}`;
  ctx.fillText(lang === 'hi' ? '✅ सच' : '✅ Fact', pad, y);
  y += 40;
  ctx.font = `700 50px ${font}`;
  const fLines = wrap(ctx, fact, S - pad * 2 - 40).slice(0, 6);
  const fH = fLines.length * 70 + 50;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(pad, y, S - pad * 2, fH, 28); ctx.fill();
  ctx.fillStyle = '#065f46';
  fLines.forEach((l, i) => ctx.fillText(l, pad + 24, y + 76 + i * 70));
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 58px system-ui, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText('promedicoz.in', pad, S - 80);
  ctx.font = `600 34px ${font}`;
  const tag = lang === 'hi' ? 'डॉक्टर से बात करें' : 'Talk to a doctor';
  ctx.fillText(tag, S - pad - ctx.measureText(tag).width, S - 86);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

export function MythCards({ b, inline, lang = 'en', slug, pageUrl }) {
  const [busy, setBusy] = useState(-1);
  const hi = lang === 'hi';
  const share = async (i, row) => {
    setBusy(i);
    try {
      const blob = await drawCard({ myth: strip(row[0]).replace(/^"|"$/g, ''), fact: strip(row[1]), lang });
      const file = new File([blob], `promedicoz-myth-${i + 1}.png`, { type: 'image/png' });
      const text = `${hi ? 'मिथक बनाम सच' : 'Myth vs fact'} — ${pageUrl}`;
      trackEvent('myth_card_share', { article_slug: slug, language: lang, card: i + 1 });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast.success(hi ? 'फ़ोटो सेव हो गई। अब WhatsApp पर भेजें।' : 'Picture saved. Now send it on WhatsApp.');
      }
    } catch { /* share cancelled */ }
    setBusy(-1);
  };
  return (
    <div className="my-6 space-y-3">
      {b.rows.map((row, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="bg-red-50 px-4 py-3 text-sm text-gray-700"><span className="mr-1 font-bold text-red-600">❌ {inline(b.headers[0])}:</span><span className="text-gray-600">{inline(row[0])}</span></div>
          <div className="px-4 py-3 text-[15px] text-gray-800"><span className="mr-1 font-bold text-emerald-700">✅ {inline(b.headers[1])}:</span>{inline(row[1])}</div>
          <div className="flex justify-end border-t border-gray-100 px-3 py-2">
            <button type="button" onClick={() => share(i, row)} disabled={busy === i} className="inline-flex items-center gap-1.5 rounded-full bg-green-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-600 disabled:opacity-60">
              💬 {busy === i ? (hi ? 'बन रहा है…' : 'Making…') : (hi ? 'फ़ोटो बनाकर शेयर करें' : 'Share as picture')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---- Pictures for chosen articles (data in pages/blog/visuals.js) ----
function Plate({ d }) {
  return (
    <svg viewBox="0 0 340 230" width="100%" role="img" aria-label={d.alt}>
      <circle cx="115" cy="115" r="104" fill="#e5e7eb" /><circle cx="115" cy="115" r="96" fill="#fff" />
      <path d="M115 115 L115 19 A96 96 0 0 0 115 211 Z" fill="#86efac" />
      <path d="M115 115 L115 19 A96 96 0 0 1 211 115 Z" fill="#fcd34d" />
      <path d="M115 115 L211 115 A96 96 0 0 1 115 211 Z" fill="#fdba74" />
      <text x="62" y="112" fontSize="16" textAnchor="middle">🥗</text>
      <text x="62" y="134" fontSize="12.5" textAnchor="middle">{d.veg}</text>
      <text x="62" y="152" fontSize="13" textAnchor="middle" fontWeight="700">½</text>
      <text x="152" y="70" fontSize="16" textAnchor="middle">🫘</text>
      <text x="152" y="90" fontSize="11.5" textAnchor="middle">{d.protein}</text>
      <text x="152" y="106" fontSize="13" textAnchor="middle" fontWeight="700">¼</text>
      <text x="152" y="146" fontSize="16" textAnchor="middle">🍚</text>
      <text x="152" y="166" fontSize="11.5" textAnchor="middle">{d.grain}</text>
      <text x="152" y="182" fontSize="13" textAnchor="middle" fontWeight="700">¼</text>
      <g fontSize="12.5">
        <rect x="232" y="36" width="12" height="12" rx="3" fill="#86efac" /><text x="250" y="47">{d.l1}</text>
        <rect x="232" y="66" width="12" height="12" rx="3" fill="#fcd34d" /><text x="250" y="77">{d.l2}</text>
        <rect x="232" y="96" width="12" height="12" rx="3" fill="#fdba74" /><text x="250" y="107">{d.l3}</text>
        {(d.extra || []).map((t, i) => <text key={i} x="232" y={140 + i * 18} fill="#6b7280">{t}</text>)}
      </g>
    </svg>
  );
}
function Bars({ d }) {
  const colors = ['#fca5a5', '#fdba74', '#93c5fd', '#60a5fa', '#a5b4fc', '#86efac'];
  const rowH = 48;
  return (
    <svg viewBox={`0 0 340 ${d.items.length * rowH + 8}`} width="100%" role="img" aria-label={d.alt}>
      {d.items.map((it, i) => {
        const y = i * rowH;
        const w = Math.max(24, Math.round(270 * it.w));
        return (
          <g key={i} fontSize="13">
            <text x="0" y={y + 18}>{it.label}</text>
            <rect x="0" y={y + 26} width={w} height="16" rx="8" fill={colors[i % colors.length]} />
            <text x={w + 8} y={y + 39} fontWeight="700">{it.value}</text>
          </g>
        );
      })}
    </svg>
  );
}
function Timeline({ d }) {
  const colors = ['#10b981', '#0ea5e9', '#6366f1', '#a855f7', '#f59e0b'];
  return (
    <ol className="m-0 list-none p-0" aria-label={d.alt}>
      {d.steps.map((s, i) => (
        <li key={i} className="flex items-stretch gap-3">
          <div className="flex w-[4.5rem] flex-none flex-col items-center">
            <span className="flex h-11 min-w-[2.75rem] max-w-full items-center justify-center whitespace-nowrap rounded-full px-2 text-[11.5px] font-bold leading-none text-white" style={{ background: colors[i % colors.length] }}>{s.badge}</span>
            {i < d.steps.length - 1 && <span className="w-[3px] flex-1 bg-gray-200" />}
          </div>
          <div className="pb-4 pt-1 text-sm leading-relaxed text-gray-700">
            <strong className="block text-[15px] text-gray-800">{s.title}</strong>{s.text}
          </div>
        </li>
      ))}
    </ol>
  );
}
// Colour bands for test ranges (sugar, BP, Hb, cholesterol, waist). tone: g = normal, y = borderline,
// o = high, r = very high / urgent.
const BAND = { g: 'bg-emerald-100 text-emerald-900', y: 'bg-amber-100 text-amber-900', o: 'bg-orange-200 text-orange-900', r: 'bg-red-200 text-red-900' };
function Zones({ d }) {
  return (
    <div className="space-y-3" aria-label={d.alt} role="img">
      {d.measures.map((m, i) => (
        <div key={i}>
          <p className="mb-1 text-[13px] font-bold text-gray-800">{m.name}{m.unit ? <span className="font-normal text-gray-500"> ({m.unit})</span> : null}</p>
          <div className="flex overflow-hidden rounded-lg">
            {m.zones.map((z, k) => (
              <div key={k} className={`min-w-0 flex-1 px-1.5 py-1.5 text-center ${BAND[z.tone]}`} style={z.grow ? { flexGrow: z.grow } : undefined}>
                <span className="block text-[12px] font-bold leading-tight">{z.range}</span>
                <span className="block text-[11px] leading-tight">{z.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
// Colour swatches (baby poop colours).
function Swatches({ d }) {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2" aria-label={d.alt}>
      {d.items.map((s, i) => (
        <li key={i} className="flex items-center gap-3 rounded-lg border border-gray-100 p-2">
          <span className="h-9 w-9 flex-none rounded-full border border-black/10" style={{ background: s.color }} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[13px] leading-snug text-gray-800">{s.label}</span>
          <span className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-bold ${s.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{s.ok ? d.okLabel : d.badLabel}</span>
        </li>
      ))}
    </ul>
  );
}
// A cycle strip of day boxes (ovulation, fertile days).
function Cycle({ d }) {
  const days = Array.from({ length: d.days }, (_, i) => i + 1);
  const inR = (n, r) => r && n >= r[0] && n <= r[1];
  return (
    <div aria-label={d.alt} role="img">
      <div className="grid grid-cols-7 gap-1">
        {days.map((n) => {
          const cls = n === d.ovulation ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
            : inR(n, d.best) ? 'bg-emerald-400 text-white'
              : inR(n, d.fertile) ? 'bg-emerald-200 text-emerald-900'
                : inR(n, d.period) ? 'bg-rose-300 text-rose-900' : 'bg-gray-100 text-gray-500';
          return <span key={n} className={`flex h-9 items-center justify-center rounded-md text-[12px] font-semibold ${cls}`}>{n === d.ovulation ? '⭐' : n}</span>;
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-gray-700">
        <span><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-rose-300 align-middle" />{d.l.period}</span>
        <span><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-emerald-200 align-middle" />{d.l.fertile}</span>
        <span><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-emerald-400 align-middle" />{d.l.best}</span>
        <span>⭐ {d.l.ovulation}</span>
      </div>
    </div>
  );
}
const KINDS = { plate: Plate, bars: Bars, timeline: Timeline, zones: Zones, swatches: Swatches, cycle: Cycle };

export function Figure({ v, lang = 'en' }) {
  const Kind = KINDS[v.kind];
  const d = (lang === 'hi' ? v.hi : v.en) || v.en;
  if (!Kind || !d) return null;
  return (
    <figure className="my-6 rounded-2xl border border-gray-200 bg-white p-3 sm:p-4" data-visual={v.kind}>
      {d.title && <p className="mb-2 text-sm font-bold text-gray-800">{d.title}</p>}
      <Kind d={d} />
      {d.caption && <figcaption className="mt-2 text-xs text-gray-500">{d.caption}</figcaption>}
    </figure>
  );
}
