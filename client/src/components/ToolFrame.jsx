// Shared page frame for the newer free tools (hero, share button, related reading,
// "how it works" and FAQ). Each tool page supplies its own form and result.
// The look matches the older tools (due date, protein and water, ...).
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SEO from './SEO';
import LangToggle from './LangToggle';
import ShareToolButton from './ShareToolButton';
import { articleMeta } from '../pages/blog/blogMeta';
import { hindiTitles as titlesHi } from '../pages/blog/hindiTitles';

// Full literal class names so Tailwind keeps them.
export const PALETTE = {
  sky: { hero: 'from-sky-600 via-sky-700 to-sky-900', kicker: 'text-sky-100', sub: 'text-sky-100', soft: 'text-sky-100/90', bar: 'bg-sky-700', btn: 'bg-sky-700 hover:bg-sky-800', ring: 'focus:ring-sky-500 focus:border-sky-400', choiceOn: 'bg-sky-700 text-white border-sky-700', choiceOff: 'hover:border-sky-500', linkBox: 'bg-sky-50 border-sky-100 hover:border-sky-300 text-sky-900', plus: 'text-sky-700', border: 'hover:border-sky-200', accent: 'accent-sky-700' },
  fuchsia: { hero: 'from-fuchsia-600 via-fuchsia-700 to-fuchsia-900', kicker: 'text-fuchsia-100', sub: 'text-fuchsia-100', soft: 'text-fuchsia-100/90', bar: 'bg-fuchsia-700', btn: 'bg-fuchsia-700 hover:bg-fuchsia-800', ring: 'focus:ring-fuchsia-500 focus:border-fuchsia-400', choiceOn: 'bg-fuchsia-700 text-white border-fuchsia-700', choiceOff: 'hover:border-fuchsia-500', linkBox: 'bg-fuchsia-50 border-fuchsia-100 hover:border-fuchsia-300 text-fuchsia-900', plus: 'text-fuchsia-700', border: 'hover:border-fuchsia-200', accent: 'accent-fuchsia-700' },
  rose: { hero: 'from-rose-600 via-rose-700 to-rose-900', kicker: 'text-rose-100', sub: 'text-rose-100', soft: 'text-rose-100/90', bar: 'bg-rose-700', btn: 'bg-rose-700 hover:bg-rose-800', ring: 'focus:ring-rose-500 focus:border-rose-400', choiceOn: 'bg-rose-700 text-white border-rose-700', choiceOff: 'hover:border-rose-500', linkBox: 'bg-rose-50 border-rose-100 hover:border-rose-300 text-rose-900', plus: 'text-rose-700', border: 'hover:border-rose-200', accent: 'accent-rose-700' },
  purple: { hero: 'from-purple-600 via-purple-700 to-purple-900', kicker: 'text-purple-100', sub: 'text-purple-100', soft: 'text-purple-100/90', bar: 'bg-purple-700', btn: 'bg-purple-700 hover:bg-purple-800', ring: 'focus:ring-purple-500 focus:border-purple-400', choiceOn: 'bg-purple-700 text-white border-purple-700', choiceOff: 'hover:border-purple-500', linkBox: 'bg-purple-50 border-purple-100 hover:border-purple-300 text-purple-900', plus: 'text-purple-700', border: 'hover:border-purple-200', accent: 'accent-purple-700' },
  cyan: { hero: 'from-cyan-600 via-cyan-700 to-cyan-900', kicker: 'text-cyan-100', sub: 'text-cyan-100', soft: 'text-cyan-100/90', bar: 'bg-cyan-700', btn: 'bg-cyan-700 hover:bg-cyan-800', ring: 'focus:ring-cyan-500 focus:border-cyan-400', choiceOn: 'bg-cyan-700 text-white border-cyan-700', choiceOff: 'hover:border-cyan-500', linkBox: 'bg-cyan-50 border-cyan-100 hover:border-cyan-300 text-cyan-900', plus: 'text-cyan-700', border: 'hover:border-cyan-200', accent: 'accent-cyan-700' },
  lime: { hero: 'from-lime-600 via-lime-700 to-lime-900', kicker: 'text-lime-100', sub: 'text-lime-100', soft: 'text-lime-100/90', bar: 'bg-lime-700', btn: 'bg-lime-700 hover:bg-lime-800', ring: 'focus:ring-lime-500 focus:border-lime-400', choiceOn: 'bg-lime-700 text-white border-lime-700', choiceOff: 'hover:border-lime-500', linkBox: 'bg-lime-50 border-lime-100 hover:border-lime-300 text-lime-900', plus: 'text-lime-700', border: 'hover:border-lime-200', accent: 'accent-lime-700' },
};

// Language for a tool page: the route decides (/hi), else the saved choice, else English.
export function useToolLang(defaultLang) {
  return useState(() => {
    if (defaultLang) return defaultLang;
    try {
      const saved = localStorage.getItem('promedicoz_lang');
      if (saved === 'en' || saved === 'hi') return saved;
    } catch { /* ignore */ }
    return 'en';
  });
}

export function Choice({ selected, onClick, children, color = 'sky', className = '' }) {
  const p = PALETTE[color];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`py-3 px-3 rounded-xl font-semibold border text-sm transition ${selected ? p.choiceOn : `bg-white text-gray-700 border-gray-300 ${p.choiceOff}`} ${className}`}
    >
      {children}
    </button>
  );
}

export const fieldCls = (color) => `mt-1.5 w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:ring-2 ${PALETTE[color].ring} focus:bg-white outline-none`;
export const labelCls = 'block text-sm font-semibold text-gray-700';

export default function ToolFrame({ tool, copy, lang, setLang, color, toolId, defaultLang, children, belowForm = null }) {
  const t = copy[lang] || copy.en;
  const p = PALETTE[color];
  const isHindiRoute = defaultLang === 'hi';
  const related = useMemo(() => tool.RELATED_ARTICLES
    .map((slug) => articleMeta.find((a) => a.slug === slug))
    .filter(Boolean), [tool]);
  const articleLink = (slug) => (lang === 'hi' ? `/blog/${slug}/hi` : `/blog/${slug}`);
  return (
    <div className="flex-grow bg-gray-50">
      <SEO
        title={isHindiRoute ? copy.hi.seoTitle : copy.en.seoTitle}
        description={isHindiRoute ? copy.hi.seoDesc : copy.en.seoDesc}
        path={isHindiRoute ? `${tool.TOOL_PATH}/hi` : tool.TOOL_PATH}
      />
      <section className={`relative overflow-hidden bg-gradient-to-br ${p.hero} text-white`}>
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="relative container mx-auto px-4 pt-8 pb-16 max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <p className={`${p.kicker} text-xs font-medium`}>{t.kicker}</p>
            <LangToggle lang={lang} onChange={setLang} />
          </div>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold">{t.title}</h1>
          <p className={`mt-1 ${p.sub} text-sm sm:text-base`}>{t.subtitle}</p>
          <ShareToolButton path={tool.TOOL_PATH} lang={lang} name={t.title} subtitle={t.subtitle} toolId={toolId} />
          <p className={`mt-1 ${p.soft} text-xs`}>{t.intro}</p>
        </div>
      </section>
      <div className="container mx-auto px-4 max-w-2xl -mt-10 pb-12 relative">
        {children}
        <p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">⚠ {t.safety}</p>
        {belowForm}
        {related.length > 0 && (
          <div className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
              <span className={`w-1.5 h-5 rounded-full ${p.bar}`} aria-hidden="true" />{t.readMore}
            </h2>
            <ul className="mt-3 grid gap-2">
              {related.map((a) => (
                <li key={a.slug}>
                  <Link to={articleLink(a.slug)} className={`flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-3 hover:shadow-sm transition ${p.border}`}>
                    <span className="text-2xl" aria-hidden="true">{a.image}</span>
                    <span className="text-sm font-medium text-gray-800">{lang === 'hi' ? (titlesHi[a.slug] || a.title) : a.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
            <span className={`w-1.5 h-5 rounded-full ${p.bar}`} aria-hidden="true" />{t.howTitle}
          </h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">{t.how}</p>
          <h2 className="mt-6 flex items-center gap-2 text-lg font-bold text-gray-800">
            <span className={`w-1.5 h-5 rounded-full ${p.bar}`} aria-hidden="true" />{t.faqTitle}
          </h2>
          <div className="mt-2 divide-y divide-gray-100">
            {t.faq.map((f) => (
              <details key={f.q} className="py-3 group">
                <summary className="cursor-pointer list-none flex justify-between gap-3 text-sm font-semibold text-gray-800">
                  {f.q}<span className={`${p.plus} group-open:rotate-45 transition-transform`} aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
