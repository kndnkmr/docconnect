// Hindi (हिंदी, Devanagari) version of a blog article: /blog/:slug/hindi
//
// Same idea as BlogArticleTe.jsx: a small separate page that shows only the
// translated article, so BlogArticle.jsx (English + Hinglish, dozens of
// language switches) is not touched. Hinglish (Roman letters) stays at
// /blog/:slug/hi; this page is real Hindi in Devanagari, for readers who
// read Hindi script. The block renderer below is a deliberate copy of the one
// in BlogArticle.jsx (same look) without the English auto-linking. If the
// block styles change there, mirror them here.
//
// Hindi text lives in ./hindi/<slug>.js (see hindiAvailable.js).
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import SEO from '../../components/SEO';
import { shortenTitle } from '../../utils/seoText';
import { trackEvent } from '../../components/Analytics';
import { articleMeta } from './blogMeta';
import { useLang } from '../../context/LangContext';
import { hasHindiDev, loadHindi } from './hindiAvailable';
import { blogViewAPI, blogReadAPI } from '../../services/api';
import { startReadTracking } from '../../utils/readTracker';
import { hasTelugu } from './teAvailable';
import WhatsAppChannelCard from '../../components/WhatsAppChannelCard';
import { ShortCard, SubscribeCard } from '../../components/YouTubeCards';
import ArticleDoctorBox, { LABEL_HI } from '../../components/ArticleDoctorBox';
import useSpecialtyCounts from '../../utils/useSpecialtyCounts';
import { fallbackFor } from '../../utils/specialtyAvailability';
import { depthPercent } from '../../utils/readTracker';
import { noteProgress, isSaved, toggleSaved } from '../../utils/blogReading';
import { PREGNANCY_ARTICLE_SLUGS, dueDatePath, CYCLE_ARTICLE_SLUGS, ovulationPath, BABY_ARTICLE_SLUGS, vaccinePath, REPORT_ARTICLE_SLUGS, reportPath, WEIGHT_ARTICLE_SLUGS, weightPath, PROTEIN_WATER_ARTICLE_SLUGS, proteinWaterPath } from '../tools/toolLinks';
import { NEW_TOOL_CARDS } from './newToolCards';
import { withBrandNote, hindiSpeakable } from './brandNote';
import { isTriageTable, TriageCards, isMythTable, MythCards, Figure } from '../../components/ArticleVisuals';
import { VISUALS } from './visuals';
import { SHORTS } from './shortsMap';
// Each article's generated body file also carries its 3 related articles (with Devanagari titles).
const bodyFiles = import.meta.glob('./articles/*.js');

const SITE = 'https://www.promedicoz.in';
const ZOOM_KEY = 'pmz_blog_zoom';
const ZOOMS = [0.9, 1, 1.15, 1.3];

// Plain sentences for "सुनें": strip **bold**, split at the Hindi danda / full
// stops into chunks of ~200 characters (some phone voices stop on long text).
function speechChunks(blocks) {
  const out = [];
  const add = (t) => {
    const clean = String(t || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    let buf = '';
    for (const s of clean.split(/(?<=[.!?।])\s+/)) {
      if ((buf + ' ' + s).length > 200 && buf) { out.push(buf); buf = s; } else buf = buf ? `${buf} ${s}` : s;
    }
    if (buf) out.push(buf);
  };
  for (const b of blocks || []) {
    if (b.type === 'table') continue;
    add(b.title); add(b.text);
    (b.items || []).forEach(add);
  }
  return out;
}

function formatCount(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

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
      return <h2 key={idx} id={`sec-${idx}`} className="scroll-mt-24 text-2xl font-bold text-gray-800 mt-10 mb-4 leading-snug">{inline(b.text)}</h2>;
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
        <div key={idx} id={`box-${idx}`} className={`scroll-mt-24 my-6 rounded-xl border p-4 sm:p-5 ${s.box}`}>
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

// Free tool cards (same set and events as the English page, wording in Devanagari).
const TOOL_CARDS = [
  { set: PREGNANCY_ARTICLE_SLUGS, path: dueDatePath, event: 'tool_due_date_entry', emoji: '🤰', title: 'गर्भवती हैं? अपनी due date जानें', sub: 'कितने हफ़्ते · कौन-सी तिमाही · मुफ़्त',
    box: 'border-pink-200 bg-pink-50 hover:bg-pink-100', t1: 'text-pink-800', t2: 'text-pink-700' },
  { set: CYCLE_ARTICLE_SLUGS, path: ovulationPath, event: 'tool_ovulation_entry', emoji: '🌷', title: 'अगला पीरियड और fertile days जानें', sub: 'मुफ़्त ओव्यूलेशन कैलकुलेटर · तारीख़ें आपके फ़ोन में ही रहती हैं',
    box: 'border-violet-200 bg-violet-50 hover:bg-violet-100', t1: 'text-violet-800', t2: 'text-violet-700' },
  { set: WEIGHT_ARTICLE_SLUGS, path: weightPath, event: 'tool_weight_check_entry', emoji: '⚖', title: 'अपना BMI और कमर की जाँच करें', sub: 'मुफ़्त टूल · भारतीयों के लिए पैमाने · जानकारी आपके फ़ोन में ही रहती है',
    box: 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100', t1: 'text-emerald-800', t2: 'text-emerald-700' },
  { set: PROTEIN_WATER_ARTICLE_SLUGS, path: proteinWaterPath, event: 'tool_protein_water_entry', emoji: '🥛', title: 'अपना रोज़ का प्रोटीन और पानी जानें', sub: 'मुफ़्त टूल · ICMR-NIN की सलाह · जानकारी आपके फ़ोन में ही रहती है',
    box: 'border-teal-200 bg-teal-50 hover:bg-teal-100', t1: 'text-teal-800', t2: 'text-teal-700' },
  { set: REPORT_ARTICLE_SLUGS, path: reportPath, event: 'tool_report_entry', emoji: '🧪', title: 'अपनी ब्लड रिपोर्ट समझें', sub: 'फ़ोटो लें या वैल्यू लिखें · रिपोर्ट आपके फ़ोन से बाहर नहीं जाती',
    box: 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100', t1: 'text-indigo-800', t2: 'text-indigo-700' },
  { set: BABY_ARTICLE_SLUGS, path: vaccinePath, event: 'tool_vaccine_entry', emoji: '💉', title: 'बच्चे को टीका कब लगेगा?', sub: 'जन्म तारीख़ डालें · सरकारी शेड्यूल · मुफ़्त',
    box: 'border-teal-200 bg-teal-50 hover:bg-teal-100', t1: 'text-teal-800', t2: 'text-teal-700' },
];

const toolBtn = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm font-medium transition-colors';
export default function BlogArticleHi() {
  const { slug } = useParams();
  const app = useLang();
  const meta = useMemo(() => articleMeta.find((a) => a.slug === slug), [slug]);
  const available = hasHindiDev(slug);
  const [hi, setHi] = useState(null);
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
    setHi(null); setFailed(false);
    if (!available) return undefined;
    let off = false;
    loadHindi(slug).then((d) => { if (!off) setHi(d); }).catch(() => { if (!off) setFailed(true); });
    return () => { off = true; };
  }, [slug, available]);
  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  // ---- 🔊 सुनें: the phone reads the article aloud (free, uses the device's Hindi voice) ----
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  const [speech, setSpeech] = useState('idle'); // idle | playing | paused
  const speakAt = useRef(0);
  const speakToken = useRef(0);
  // Article blocks + the ProMedicoz note at the end (brandNote.js), shown and read aloud.
  const content = useMemo(() => withBrandNote(hi ? hi.content : [], 'hi'), [hi]);
  const chunks = useMemo(() => speechChunks(content).map(hindiSpeakable), [content]);
  const stopSpeech = (reset = true) => {
    speakToken.current += 1;
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    if (reset) { speakAt.current = 0; setSpeech('idle'); }
  };
  const playFrom = (start) => {
    const synth = window.speechSynthesis;
    const token = ++speakToken.current;
    synth.cancel();
    const voices = synth.getVoices();
    const voice = voices.find((v) => /^hi[-_]IN/i.test(v.lang)) || voices.find((v) => /^hi/i.test(v.lang)) || null;
    if (!voice && voices.length > 0) {
      toast('इस फ़ोन में हिंदी आवाज़ नहीं मिली। फ़ोन की सेटिंग में Text-to-speech में हिंदी आवाज़ डाउनलोड करें।', { icon: '🔊', duration: 6000 });
    }
    const say = (i) => {
      if (token !== speakToken.current) return;
      if (i >= chunks.length) { speakAt.current = 0; setSpeech('idle'); return; }
      speakAt.current = i;
      const u = new window.SpeechSynthesisUtterance(chunks[i]);
      u.lang = 'hi-IN';
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.onend = () => say(i + 1);
      u.onerror = () => { if (token === speakToken.current) setSpeech('idle'); };
      synth.speak(u);
    };
    setSpeech('playing');
    say(start);
  };
  const onListen = () => {
    if (speech === 'playing') { stopSpeech(false); setSpeech('paused'); return; }
    if (speech === 'idle') trackEvent('article_listen', { article_slug: slug, lang: 'hindi' });
    playFrom(speech === 'paused' ? speakAt.current : 0);
  };
  useEffect(() => () => { if (canSpeak) stopSpeech(); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- ❤ पसंद: same counter and same browser flag as the English/Hinglish page, so likes add up per article ----
  const likedKey = `blog_liked_${slug}`;
  const [liked, setLiked] = useState(() => {
    try { return localStorage.getItem(likedKey) === '1'; } catch { return false; }
  });
  const [likeCount, setLikeCount] = useState(null);
  // 👁 Reads: one shared counter per article (English + Hindi add up to the same number).
  // Hindi has its own 4-hour-per-browser throttle key, so a person who reads in English and
  // then switches to हिंदी counts as 2 reads (owner's choice); a refresh still counts once.
  const [views, setViews] = useState(null);
  useEffect(() => {
    try { setLiked(localStorage.getItem(`blog_liked_${slug}`) === '1'); } catch { /* ignore */ }
    let off = false;
    const throttleKey = `blog_viewed_${slug}_hi`;
    let count = true;
    try { const last = Number(localStorage.getItem(throttleKey) || 0); count = !last || Date.now() - last > 4 * 60 * 60 * 1000; } catch { /* ignore */ }
    (count ? blogViewAPI.increment(slug) : blogViewAPI.get(slug)).then(({ data }) => {
      if (count) { try { localStorage.setItem(throttleKey, String(Date.now())); } catch { /* ignore */ } }
      if (off || !data) return;
      if (typeof data.count === 'number') setViews(data.count);
      if (typeof data.likes === 'number') setLikeCount(data.likes);
    }).catch(() => {});
    return () => { off = true; };
  }, [slug]);
  // Anonymous reading depth (how far readers get): see utils/readTracker.js
  useEffect(() => startReadTracking({ slug, lang: 'hi', send: blogReadAPI.send }), [slug]);
  // ---- "इस लेख में" jump chips and ⭐ Save (same behaviour as the English page) ----
  const sections = useMemo(() => content
    .map((b, idx) => (b.type === 'heading' ? { id: `sec-${idx}`, text: String(b.text || '').replace(/\*\*/g, '') } : null))
    .filter(Boolean), [content]);
  const warnId = useMemo(() => {
    const i = content.findIndex((b) => b.type === 'callout' && b.variant === 'warning');
    return i >= 0 ? `box-${i}` : null;
  }, [content]);
  const jumpTo = (id, what) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    trackEvent('article_jump', { article_slug: slug, to: what });
  };
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(isSaved(slug)); }, [slug]);
  const onSave = () => {
    const on = toggleSaved({ slug, title: meta?.titleHi || meta?.title || slug, image: meta?.image });
    setSaved(on);
    toast.success(on ? 'सेव हो गया, ब्लॉग पेज पर "सेव किए हुए" में मिलेगा' : 'सेव से हटा दिया');
    trackEvent('article_save', { article_slug: slug, on });
  };
  // ---- Reading progress bar, sticky "डॉक्टर से बात करें" bar, Continue reading ----
  // Same as the English page (it had these; the Hindi copy of the page had been left without them).
  const specCounts = useSpecialtyCounts();
  const barRef = useRef(null);
  const endCtaRef = useRef(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    if (!hi || !meta) return undefined;
    let raf = 0; let lastNote = 0;
    const measure = () => {
      raf = 0;
      const el = document.querySelector('[data-read-body]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const pct = depthPercent(r.top, r.height, window.innerHeight) / 100;
      if (barRef.current) barRef.current.style.transform = `scaleX(${pct})`;
      // Hide once the doctor box at the end is on screen.
      const endCard = endCtaRef.current?.getBoundingClientRect();
      const endVisible = endCard ? endCard.top < window.innerHeight : false;
      setShowSticky(pct > 0.12 && !endVisible);
      const now = Date.now();
      if (now - lastNote > 2000 || pct >= 0.9) {
        lastNote = now;
        noteProgress({ slug, title: hi.title, image: meta.image, hi: true }, pct);
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    measure();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hi, meta, slug]);
  // Top-bar English / हिंदी switch: this page is Hindi, so the switch shows हिंदी here,
  // and tapping English opens the English article.
  const navigate = useNavigate();
  const prevLang = useRef(null);
  useEffect(() => {
    if (app.lang !== 'hi') app.setLang('hi');
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Only a switch from हिंदी to English (a tap) leaves the page, not the first render.
    if (prevLang.current === 'hi' && app.lang === 'en') navigate(`/blog/${slug}`);
    prevLang.current = app.lang;
  }, [app.lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => Math.max(0, (c ?? 0) + (next ? 1 : -1)));
    try { localStorage.setItem(likedKey, next ? '1' : '0'); } catch { /* ignore */ }
    try {
      const { data } = await blogViewAPI.setLike(slug, next);
      if (data && typeof data.likes === 'number') setLikeCount(data.likes);
      if (next) trackEvent('like_article', { article_slug: slug, language: 'hi' });
    } catch {
      setLiked(!next);
      setLikeCount((c) => Math.max(0, (c ?? 0) + (next ? -1 : 1)));
      toast.error('आपकी पसंद सेव नहीं हो सकी। दोबारा कोशिश करें।');
    }
  };
  // "और पढ़ें": related articles, so a reader is not left at a dead end after one article.
  const [related, setRelated] = useState([]);
  // Roman-script Hindi title (e.g. "Hichki Kyon Aati Hai?"), shown small under the Hindi heading so
  // readers and Google can match searches typed in English letters. Same body file as `related`.
  const [titleRoman, setTitleRoman] = useState('');
  useEffect(() => {
    let cancelled = false;
    setRelated([]); setTitleRoman('');
    const load = bodyFiles[`./articles/${slug}.js`];
    if (load) {
      load().then((m) => {
        if (cancelled) return;
        if (Array.isArray(m.default?.related)) setRelated(m.default.related);
        if (typeof m.default?.titleRoman === 'string') setTitleRoman(m.default.titleRoman);
      }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [slug]);
  // Counts Hindi (Devanagari) reads so we can see whether this helps readers.
  useEffect(() => { if (hi) trackEvent('hindi_article_view', { article_slug: slug }); }, [hi, slug]);
  // No such article, or no Hindi version yet: go to the page that exists.
  if (!meta) return <Navigate to="/blog" replace />;
  if (!available) return <Navigate to={`/blog/${slug}`} replace />;
  const en = `${SITE}/blog/${slug}`;
  const readTime = String(meta.readTime || '').replace(/(\d+)\s*min.*/i, (m, n) => `${n} मिनट में पढ़ें`);
  if (failed) {
    return (
      <div className="container mx-auto px-4 max-w-3xl py-16 text-center text-gray-600">
        <p className="mb-4">यह लेख लोड नहीं हो सका। इंटरनेट जाँचकर दोबारा कोशिश करें।</p>
        <Link to={`/blog/${slug}`} className="text-primary-600 underline">English में पढ़ें</Link>
      </div>
    );
  }
  if (!hi) return <div className="container mx-auto px-4 max-w-3xl py-16 text-center text-gray-500" lang="hi">लोड हो रहा है…</div>;
  // Sharing: the link is the Hindi page, so whoever opens it lands on Hindi.
  const hiUrl = `${en}/hindi`;
  // The specialty the doctor buttons offer: the article's own, or the nearest one that has doctors.
  const ctaSpec = fallbackFor(meta.specialization, specCounts) || meta.specialization;
  const ctaSwapped = ctaSpec !== meta.specialization;
  const ctaLabel = LABEL_HI[ctaSpec] || ctaSpec;
  const doctorsLink = `/doctors?specialization=${encodeURIComponent(ctaSpec)}`;
  const shareText = `${hi.title} — ProMedicoz\n${hiUrl}`;
  const track = (method) => trackEvent('share_article', { article_slug: slug, method, language: 'hi' });
  const copyLink = async () => {
    track('copy_link');
    try { await navigator.clipboard.writeText(hiUrl); toast.success('लिंक कॉपी हो गया!'); }
    catch { window.prompt('यह लिंक कॉपी करें:', hiUrl); }
  };
  const nativeShare = async () => {
    track('native_share');
    if (navigator.share) {
      try { await navigator.share({ title: hi.title, text: shareText, url: hiUrl }); return; } catch { /* cancelled */ }
    }
    copyLink();
  };
  const shareInstagram = async () => {
    track('instagram');
    if (navigator.share) {
      try { await navigator.share({ title: hi.title, text: shareText, url: hiUrl }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(hiUrl); } catch { window.prompt('यह लिंक कॉपी करें:', hiUrl); }
    toast('लिंक कॉपी हो गया। Instagram खोलकर अपनी Story या bio में पेस्ट करें 📸', { icon: '📸' });
  };
  return (
    <div lang="hi" className="container mx-auto px-4 py-8">
      <SEO title={hi.title} searchTitle={shortenTitle(hi.title)} description={hi.description} path={`/blog/${slug}/hindi`} type="article" />
      <Helmet htmlAttributes={{ lang: 'hi' }}>
        <link rel="alternate" hrefLang="en" href={en} />
        <link rel="alternate" hrefLang="hi" href={`${en}/hindi`} />
        {hasTelugu(slug) && <link rel="alternate" hrefLang="te" href={`${en}/te`} />}
        <link rel="alternate" hrefLang="x-default" href={en} />
      </Helmet>
      {/* Reading progress: a thin bar at the very top of the screen. */}
      <div className="fixed top-0 left-0 right-0 h-1 z-[60] pointer-events-none" aria-hidden="true">
        <div ref={barRef} className="h-full bg-primary-600 origin-left" style={{ transform: 'scaleX(0)' }} />
      </div>
      <div className="max-w-3xl mx-auto">
        <Link to="/blog" className="text-primary-600 hover:underline text-sm mb-6 inline-block">← सभी लेख</Link>
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">{meta.specialization}</span>
            {readTime && <span className="text-xs text-gray-400">{readTime}</span>}
            {meta.publishedDate && (
              <>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-gray-400">{new Date(meta.publishedDate).toLocaleDateString('hi-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </>
            )}
            {views != null && (
              <>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-gray-400">👁 {formatCount(views)} बार पढ़ा गया</span>
              </>
            )}
          </div>
          <h1 className={`text-3xl font-bold text-gray-800 break-words leading-snug ${titleRoman ? 'mb-2' : 'mb-4'}`}>{hi.title}</h1>
          {titleRoman && <p lang="hi-Latn" className="mb-4 text-sm text-gray-500 break-words">{titleRoman}</p>}
          <p className="text-lg text-gray-600 leading-relaxed">{hi.description}</p>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2" role="toolbar" aria-label="पढ़ने के औज़ार">
          {canSpeak && chunks.length > 0 && (
            <>
              <button
                type="button"
                onClick={onListen}
                aria-pressed={speech === 'playing'}
                className={`${toolBtn} ${speech === 'playing' ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-primary-200 text-primary-700 hover:bg-primary-50'}`}
              >
                <span aria-hidden="true">{speech === 'playing' ? '⏸' : '🔊'}</span>
                {speech === 'playing' ? 'रोकें' : speech === 'paused' ? 'आगे सुनें' : 'सुनें'}
              </button>
              {speech !== 'idle' && (
                <button type="button" onClick={() => stopSpeech()} className={`${toolBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-50`} aria-label="सुनना बंद करें">
                  <span aria-hidden="true">⏹</span>बंद
                </button>
              )}
            </>
          )}
          <div className="inline-flex rounded-full border border-gray-300 bg-white overflow-hidden" role="group" aria-label="अक्षरों का आकार">
            <button type="button" onClick={() => changeZoom(-1)} disabled={zoom === ZOOMS[0]} className="h-9 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40" aria-label="अक्षर छोटे करें">A−</button>
            <button type="button" onClick={() => changeZoom(1)} disabled={zoom === ZOOMS[ZOOMS.length - 1]} className="h-9 px-3 text-base font-bold text-gray-700 hover:bg-gray-50 border-l border-gray-300 disabled:opacity-40" aria-label="अक्षर बड़े करें">A+</button>
          </div>
          {/* The header switch is on हिंदी, so go back to English by switching it too; otherwise the English page would send the reader straight back here. */}
          <Link to={`/blog/${slug}`} lang="en" onClick={() => app.setLang('en')} className={`${toolBtn} bg-primary-50 border-primary-200 text-primary-700 hover:bg-primary-100`}>English</Link>
          <button type="button" onClick={nativeShare} className={`${toolBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-50`}>📤 शेयर</button>
          <button type="button" onClick={onSave} aria-pressed={saved} className={`${toolBtn} ${saved ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}>{saved ? '⭐ सेव हुआ' : '☆ बाद में पढ़ें'}</button>
        </div>
        <p className="mb-6 text-xs text-gray-500">यह अंग्रेज़ी लेख का हिंदी अनुवाद है। कुछ चिकित्सा शब्द (जैसे ORS, BP) अंग्रेज़ी में ही रखे गए हैं। कोई अंतर हो तो अंग्रेज़ी लेख ही मान्य है।</p>
        {(warnId || sections.length >= 3) && (
          <nav className="mb-6" aria-label="इस लेख में">
            <p className="text-xs font-semibold tracking-wide text-gray-500 mb-2">इस लेख में</p>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x" style={{ scrollbarWidth: 'none' }}>
              {warnId && (
                <button type="button" onClick={() => jumpTo(warnId, 'warning')} className="snap-start flex-shrink-0 h-9 px-3 rounded-full bg-red-50 border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-100">⚠ खतरे के संकेत</button>
              )}
              {sections.length >= 3 && sections.map((x) => (
                <button key={x.id} type="button" onClick={() => jumpTo(x.id, 'section')} className="snap-start flex-shrink-0 whitespace-nowrap h-9 px-3 rounded-full bg-gray-50 border border-gray-200 text-gray-700 text-sm hover:bg-primary-50 hover:border-primary-200">{x.text}</button>
              ))}
            </div>
          </nav>
        )}
        {NEW_TOOL_CARDS.filter((c) => c.set.has(slug)).map((c) => (
          <Link key={c.event} to={c.path('hi')} onClick={() => trackEvent(c.event, { source: 'article_card', article_slug: slug })}
            className={`mb-6 flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${c.box}`}>
            <span className="text-2xl" aria-hidden="true">{c.emoji}</span>
            <span className="flex-1">
              <span className={`block text-sm font-semibold ${c.t1}`}>{c.hiDev.title}</span>
              <span className={`block text-xs ${c.t2}`}>{c.hiDev.sub}</span>
            </span>
            <span className={c.t1} aria-hidden="true">→</span>
          </Link>
        ))}
        {TOOL_CARDS.filter((c) => c.set.has(slug)).map((c) => (
          <Link key={c.event} to={c.path('hi')} onClick={() => trackEvent(c.event, { source: 'article_card', article_slug: slug })}
            className={`mb-6 flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${c.box}`}>
            <span className="text-2xl" aria-hidden="true">{c.emoji}</span>
            <span className="flex-1">
              <span className={`block text-sm font-semibold ${c.t1}`}>{c.title}</span>
              <span className={`block text-xs ${c.t2}`}>{c.sub}</span>
            </span>
            <span className={c.t1} aria-hidden="true">→</span>
          </Link>
        ))}
        {/* Top nudge for readers who are ready to act now; the fuller doctor box stays at the end. */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
          <span className="text-sm text-gray-700">
            {ctaSwapped
              ? `इस बारे में डॉक्टर से बात करनी है? ProMedicoz पर एक वेरिफ़ाइड ${ctaLabel} अभी मदद कर सकते हैं, ऑनलाइन या सामने।`
              : `${ctaLabel} से बात करनी है? ProMedicoz पर ऑनलाइन या सामने परामर्श लें।`}
          </span>
          <Link
            to={doctorsLink}
            onClick={() => trackEvent('find_doctor_click', { article_slug: slug, specialization: ctaSpec, cta_position: 'hindi_top' })}
            className="btn btn-primary flex-shrink-0 px-4"
          >
            {ctaLabel} खोजें
          </Link>
        </div>
        <div data-read-body className="max-w-none" style={zoom !== 1 ? { zoom } : undefined}>
          {content.map((b, i) => (
            <Fragment key={i}>
              {isTriageTable(b) ? <TriageCards b={b} inline={inline} />
                : isMythTable(b) ? <MythCards b={b} inline={inline} lang="hi" slug={slug} pageUrl={hiUrl} />
                : block(b, i)}
              {(VISUALS[slug] || []).filter((v) => v.after === i).map((v, k) => <Figure key={k} v={v} lang="hi" />)}
            </Fragment>
          ))}
        </div>
        <ShortCard slug={slug} video={SHORTS[slug]} />
        <div ref={endCtaRef}>
          <ArticleDoctorBox slug={slug} specialization={meta.specialization} />
        </div>
        <div className="mt-8 p-5 bg-primary-50 border border-primary-100 rounded-xl">
          <p className="text-base font-semibold text-gray-800">यह लेख काम का लगा? ❤</p>
          <p className="mt-1 text-sm text-gray-600">अच्छी स्वास्थ्य जानकारी आगे पहुँचनी चाहिए। अगर इससे आपको मदद मिली, तो इसे अपने परिवार और दोस्तों के साथ शेयर करें। हो सकता है आज उन्हें इसी की ज़रूरत हो।</p>
        </div>
        <div className="mt-4 mb-8 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-gray-700">इस लेख को शेयर करें:</span>
          <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} onClick={() => track('whatsapp')} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600">💬 WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(hiUrl)}`} onClick={() => track('facebook')} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-[#1877F2] text-white rounded-lg text-sm font-medium hover:bg-[#0d65d9]">📘 Facebook</a>
          <button type="button" onClick={shareInstagram} className="px-4 py-2 text-white rounded-lg text-sm font-medium bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] hover:opacity-90">📸 Instagram</button>
          <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${hi.title} — ProMedicoz`)}&url=${encodeURIComponent(hiUrl)}`} onClick={() => track('twitter')} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-800">𝕏 Twitter</a>
          <button type="button" onClick={nativeShare} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">📤 शेयर</button>
          <button type="button" onClick={copyLink} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">🔗 लिंक कॉपी</button>
        </div>
        <div className="mb-8 p-4 bg-gray-50 border border-gray-200 rounded-lg flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">{liked ? 'आपको पसंद आया, धन्यवाद!' : 'यह लेख पसंद आया?'}</span>
          <button
            type="button"
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label={liked ? 'पसंद हटाएँ' : 'इस लेख को पसंद करें'}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              liked
                ? 'bg-red-50 border-red-200 text-red-600'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-red-50 hover:border-red-200 hover:text-red-600'
            }`}
          >
            <span className={`text-lg leading-none ${liked ? '' : 'grayscale'}`}>{liked ? '❤' : '🤍'}</span>
            <span>{liked ? 'पसंद किया' : 'पसंद करें'}</span>
            {likeCount != null && likeCount > 0 && (
              <span className={`ml-1 ${liked ? 'text-red-600' : 'text-gray-500'}`}>{formatCount(likeCount)}</span>
            )}
          </button>
        </div>
        <SubscribeCard slug={slug} />
        <WhatsAppChannelCard lang="hi" variant="article" />
        {related.length > 0 && (
          <div className="mt-10 mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">और पढ़ें</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((a) => (
                <Link key={a.slug} to={`/blog/${a.slug}/hindi`} className="p-4 bg-white border border-gray-100 rounded-lg hover:shadow-md transition-shadow block">
                  <span className="text-2xl">{a.image}</span>
                  <h4 className="font-medium text-gray-800 mt-1 text-sm leading-snug">{a.titleHi || a.title}</h4>
                  <span className="text-primary-600 text-xs mt-2 inline-block">पढ़ें →</span>
                </Link>
              ))}
            </div>
            <div className="mt-5 text-center">
              <Link to="/blog" className="text-primary-600 hover:underline text-sm font-medium">सभी स्वास्थ्य लेख देखें →</Link>
            </div>
          </div>
        )}
        <p className="text-xs text-gray-500 mb-10">यह सिर्फ़ सामान्य जानकारी है, डॉक्टर की सलाह की जगह नहीं। आपातकाल में 112 या 108 पर कॉल करें।</p>
      </div>
      {/* Sticky "डॉक्टर से बात करें" bar: appears once the reader is into the article, sits above the
          mobile bottom tabs, leaves room on the right for the WhatsApp button, and hides near the end
          where the doctor box already is. Same as the English page. */}
      <div
        className={`fixed z-40 left-3 right-[4.5rem] md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[36rem] bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 transition-all duration-300 ${showSticky ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'}`}
        aria-hidden={!showSticky}
      >
        <div className="flex items-center gap-2 rounded-2xl bg-white border border-primary-200 shadow-lg pl-3 pr-1.5 py-1.5">
          <span className="text-xl" aria-hidden="true">🩺</span>
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[11px] text-gray-500">ऑनलाइन बात करें</span>
            <span className="block text-sm font-semibold text-gray-800 leading-tight break-words">{ctaLabel}</span>
          </span>
          <Link
            to={doctorsLink}
            tabIndex={showSticky ? 0 : -1}
            onClick={() => trackEvent('find_doctor_click', { article_slug: slug, specialization: ctaSpec, cta_position: 'hindi_sticky' })}
            className="flex-shrink-0 rounded-xl bg-primary-600 text-white text-sm font-semibold px-3 py-2 hover:bg-primary-700"
          >
            डॉक्टर देखें
          </Link>
        </div>
      </div>
    </div>
  );
}
