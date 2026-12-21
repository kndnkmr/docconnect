// Telugu (తెలుగు) version of a blog article: /blog/:slug/te
//
// Kept separate from BlogArticle.jsx on purpose. That page switches dozens of
// texts between English and Hinglish; adding a third language inside it would
// touch a lot of working code. This page is small, shows only the translated
// article, and links back to the English and Hinglish versions.
//
// The block renderer below is a deliberate copy of the one in BlogArticle.jsx
// (same look) WITHOUT the English auto-linking, which does not apply to Telugu
// text. If the block styles change there, mirror them here.
//
// Not shown on Telugu pages yet: Listen (Telugu voices are not tested) and
// Save. Telugu text lives in ./telugu/<slug>.js (see teAvailable.js).
import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import SEO from '../../components/SEO';
import { trackEvent } from '../../components/Analytics';
import { blogReadAPI } from '../../services/api';
import { startReadTracking } from '../../utils/readTracker';
import { articleMeta } from './blogMeta';
import { hasTelugu, loadTelugu } from './teAvailable';

const SITE = 'https://www.promedicoz.in';
const ZOOM_KEY = 'pmz_blog_zoom';
const ZOOMS = [0.9, 1, 1.15, 1.3];

function inline(text) {
  if (!text) return null;
  return String(text).split(/(\*\*[^*]+\*\*)/g).map((part, i) => (
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i} className="font-semibold text-gray-800">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>
  ));
}

const CALLOUT = {
  tip: { box: 'bg-blue-50 border-blue-200', icon: '💡', label: 'text-blue-800' },
  warning: { box: 'bg-red-50 border-red-200', icon: '⚠', label: 'text-red-800' },
  success: { box: 'bg-green-50 border-green-200', icon: '✅', label: 'text-green-800' },
  info: { box: 'bg-primary-50 border-primary-200', icon: 'ℹ', label: 'text-primary-800' },
};

function block(b, idx) {
  switch (b.type) {
    case 'intro':
      return <p key={idx} className="text-gray-700 text-lg leading-relaxed mb-6 border-l-4 border-primary-400 pl-4">{inline(b.text)}</p>;
    case 'heading':
      return <h2 key={idx} className="scroll-mt-24 text-2xl font-bold text-gray-800 mt-10 mb-4 leading-snug">{inline(b.text)}</h2>;
    case 'paragraph':
      return <p key={idx} className="text-gray-700 leading-relaxed mb-5 whitespace-pre-line text-[1.05rem]">{inline(b.text)}</p>;
    case 'list':
      return (
        <ul key={idx} className="mb-6 space-y-2">
          {(b.items || []).map((item, i) => (
            <li key={i} className="flex gap-3 text-gray-700 leading-relaxed">
              <span className="text-primary-500 flex-shrink-0 leading-relaxed select-none" aria-hidden="true">•</span>
              <span className="flex-1">{inline(item)}</span>
            </li>
          ))}
        </ul>
      );
    case 'callout': {
      const s = CALLOUT[b.variant] || CALLOUT.info;
      return (
        <div key={idx} className={`my-6 rounded-xl border p-4 sm:p-5 ${s.box}`}>
          <div className="flex items-start gap-3">
            <span className="text-xl flex-shrink-0">{s.icon}</span>
            <div className="flex-1">
              {b.title && <p className={`font-semibold mb-1 ${s.label}`}>{inline(b.title)}</p>}
              {b.text && <p className="text-gray-700 leading-relaxed whitespace-pre-line">{inline(b.text)}</p>}
              {b.items && (
                <ul className="space-y-1.5 mt-1">
                  {b.items.map((item, i) => (
                    <li key={i} className="flex gap-2 text-gray-700 leading-relaxed">
                      <span className="flex-shrink-0 leading-relaxed select-none" aria-hidden="true">•</span>
                      <span className="flex-1">{inline(item)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      );
    }
    case 'table':
      return (
        <div key={idx} className="my-6 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-primary-50">
                {(b.headers || []).map((h, i) => (
                  <th key={i} className="text-left font-semibold text-gray-800 p-3 border border-gray-200">{inline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(b.rows || []).map((row, r) => (
                <tr key={r} className={r % 2 ? 'bg-gray-50' : 'bg-white'}>
                  {row.map((cell, c) => (
                    <td key={c} className={`p-3 border border-gray-200 text-gray-700 align-top ${c === 0 ? 'font-medium text-gray-800' : ''}`}>{inline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'steps':
      return (
        <ol key={idx} className="my-6 space-y-3">
          {(b.items || []).map((item, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <span className="text-gray-700 leading-relaxed pt-0.5">{inline(item)}</span>
            </li>
          ))}
        </ol>
      );
    default:
      return null;
  }
}

const toolBtn = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm font-medium transition-colors';

export default function BlogArticleTe() {
  const { slug } = useParams();
  const meta = useMemo(() => articleMeta.find((a) => a.slug === slug), [slug]);
  const available = hasTelugu(slug);
  const [te, setTe] = useState(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(() => {
    try { const z = Number(localStorage.getItem(ZOOM_KEY)); return ZOOMS.includes(z) ? z : 1; } catch { return 1; }
  });
  const changeZoom = (dir) => {
    const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.indexOf(zoom) + dir))];
    setZoom(next);
    try { localStorage.setItem(ZOOM_KEY, String(next)); } catch { /* ignore */ }
  };

  useEffect(() => {
    setTe(null); setFailed(false);
    if (!available) return undefined;
    let off = false;
    loadTelugu(slug).then((d) => { if (!off) setTe(d); }).catch(() => { if (!off) setFailed(true); });
    return () => { off = true; };
  }, [slug, available]);

  useEffect(() => { window.scrollTo(0, 0); }, [slug]);
  // Counts Telugu reads so the pilot shows whether Telugu readers exist.
  useEffect(() => { if (te) trackEvent('telugu_article_view', { article_slug: slug }); }, [te, slug]);
  // Anonymous reading depth (how far readers get): see utils/readTracker.js
  const teReady = !!te;
  useEffect(() => (teReady ? startReadTracking({ slug, lang: 'te', send: blogReadAPI.send }) : undefined), [slug, teReady]);

  // No such article, or no Telugu version yet: go to the page that exists.
  if (!meta) return <Navigate to="/blog" replace />;
  if (!available) return <Navigate to={`/blog/${slug}`} replace />;

  const en = `${SITE}/blog/${slug}`;
  const readTime = String(meta.readTime || '').replace(/(\d+)\s*min.*/i, (m, n) => `${n} నిమిషాల పఠనం`);

  if (failed) {
    return (
      <div className="container mx-auto px-4 max-w-3xl py-16 text-center text-gray-600">
        <p className="mb-4">ఈ వ్యాసాన్ని లోడ్ చేయలేకపోయాం. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.</p>
        <Link to={`/blog/${slug}`} className="text-primary-600 underline">English లో చదవండి</Link>
      </div>
    );
  }
  if (!te) return <div className="container mx-auto px-4 max-w-3xl py-16 text-center text-gray-500" lang="te">లోడ్ అవుతోంది…</div>;

  // Sharing: the link is the Telugu page, so whoever opens it lands on Telugu.
  const teUrl = `${en}/te`;
  const shareText = `${te.title} — ProMedicoz\n${teUrl}`;
  const track = (method) => trackEvent('share_article', { article_slug: slug, method, language: 'te' });
  const copyLink = async () => {
    track('copy_link');
    try { await navigator.clipboard.writeText(teUrl); toast.success('లింక్ కాపీ అయింది!'); }
    catch { window.prompt('ఈ లింక్ కాపీ చేయండి:', teUrl); }
  };
  const nativeShare = async () => {
    track('native_share');
    if (navigator.share) {
      try { await navigator.share({ title: te.title, text: shareText, url: teUrl }); return; } catch { /* cancelled */ }
    }
    copyLink();
  };
  const shareInstagram = async () => {
    track('instagram');
    if (navigator.share) {
      try { await navigator.share({ title: te.title, text: shareText, url: teUrl }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(teUrl); } catch { window.prompt('ఈ లింక్ కాపీ చేయండి:', teUrl); }
    toast('లింక్ కాపీ అయింది. Instagram తెరిచి మీ Story లేదా bio లో పేస్ట్ చేయండి 📸', { icon: '📸' });
  };
  return (
    <div lang="te" className="container mx-auto px-4 py-8">
      <SEO title={te.title} description={te.description} path={`/blog/${slug}/te`} type="article" />
      <Helmet htmlAttributes={{ lang: 'te' }}>
        <link rel="alternate" hrefLang="en" href={en} />
        <link rel="alternate" hrefLang="hi" href={`${en}/hindi`} />
        <link rel="alternate" hrefLang="te" href={`${en}/te`} />
        <link rel="alternate" hrefLang="x-default" href={en} />
      </Helmet>
      <div className="max-w-3xl mx-auto">
        <Link to="/blog" className="text-primary-600 hover:underline text-sm mb-6 inline-block">← అన్ని వ్యాసాలు</Link>
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">{meta.specialization}</span>
            {readTime && <span className="text-xs text-gray-400">{readTime}</span>}
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-4 break-words leading-snug">{te.title}</h1>
          <p className="text-lg text-gray-600 leading-relaxed">{te.description}</p>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2" role="toolbar" aria-label="చదవడానికి సాధనాలు">
          <div className="inline-flex rounded-full border border-gray-300 bg-white overflow-hidden" role="group" aria-label="అక్షరాల పరిమాణం">
            <button type="button" onClick={() => changeZoom(-1)} disabled={zoom === ZOOMS[0]} className="h-9 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40" aria-label="అక్షరాలు చిన్నవి చేయండి">A−</button>
            <button type="button" onClick={() => changeZoom(1)} disabled={zoom === ZOOMS[ZOOMS.length - 1]} className="h-9 px-3 text-base font-bold text-gray-700 hover:bg-gray-50 border-l border-gray-300 disabled:opacity-40" aria-label="అక్షరాలు పెద్దవి చేయండి">A+</button>
          </div>
          <Link to={`/blog/${slug}`} lang="en" className={`${toolBtn} bg-primary-50 border-primary-200 text-primary-700 hover:bg-primary-100`}>English</Link>
          <Link to={`/blog/${slug}/hindi`} lang="hi" className={`${toolBtn} bg-primary-50 border-primary-200 text-primary-700 hover:bg-primary-100`}>हिंदी</Link>
          <button type="button" onClick={nativeShare} className={`${toolBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-50`}>📤 షేర్</button>
        </div>
        <p className="mb-6 text-xs text-gray-500">ఇది ఇంగ్లీష్ వ్యాసానికి తెలుగు అనువాదం. ఏదైనా తేడా ఉంటే ఇంగ్లీష్ వ్యాసమే ప్రామాణికం.</p>
        <div data-read-body className="max-w-none" style={zoom !== 1 ? { zoom } : undefined}>
          {te.content.map((b, i) => block(b, i))}
        </div>
        <div className="mt-10 mb-6 rounded-2xl border border-primary-200 bg-primary-50 p-5 text-center">
          <p className="text-lg font-bold text-gray-800 mb-1">డాక్టర్‌తో మాట్లాడాలనుకుంటున్నారా?</p>
          <p className="text-gray-600 mb-4 text-sm">ProMedicozలో వెరిఫై చేసిన డాక్టర్లతో వీడియో, ఫోన్ లేదా క్లినిక్ కన్సల్టేషన్ బుక్ చేసుకోండి.</p>
          <Link to="/doctors" className="btn btn-primary">డాక్టర్‌ను కనుగొనండి</Link>
        </div>
        <div className="mt-8 p-5 bg-primary-50 border border-primary-100 rounded-xl">
          <p className="text-base font-semibold text-gray-800">ఈ వ్యాసం ఉపయోగపడిందా? ❤</p>
          <p className="mt-1 text-sm text-gray-600">మంచి ఆరోగ్య సమాచారం ఇతరులకూ చేరాలి. ఇది మీకు ఉపయోగపడితే, మీ కుటుంబం, స్నేహితులతో షేర్ చేయండి. మీకు తెలిసినవారికి ఈరోజే ఇది అవసరం కావచ్చు.</p>
        </div>
        <div className="mt-4 mb-8 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-gray-700">ఈ వ్యాసాన్ని షేర్ చేయండి:</span>
          <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} onClick={() => track('whatsapp')} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600">💬 WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(teUrl)}`} onClick={() => track('facebook')} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-[#1877F2] text-white rounded-lg text-sm font-medium hover:bg-[#0d65d9]">📘 Facebook</a>
          <button type="button" onClick={shareInstagram} className="px-4 py-2 text-white rounded-lg text-sm font-medium bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] hover:opacity-90">📸 Instagram</button>
          <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${te.title} — ProMedicoz`)}&url=${encodeURIComponent(teUrl)}`} onClick={() => track('twitter')} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-800">𝕏 Twitter</a>
          <button type="button" onClick={nativeShare} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">📤 షేర్</button>
          <button type="button" onClick={copyLink} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">🔗 లింక్ కాపీ</button>
        </div>
        <p className="text-xs text-gray-500 mb-10">ఇది సాధారణ సమాచారం మాత్రమే, డాక్టర్ సలహాకు ప్రత్యామ్నాయం కాదు. అత్యవసర పరిస్థితిలో 112 లేదా 108 కు కాల్ చేయండి.</p>
      </div>
    </div>
  );
}
