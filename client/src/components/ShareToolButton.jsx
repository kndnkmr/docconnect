// A share button that is visible from the start (not only after a result).
// variant 'pill' = under a tool's title, 'icon' = small button on a hub card,
// 'wide' = full-width button at the top of the hub.
import { trackEvent } from './Analytics';
import { toolShareMessage, hubShareMessage, SHARE_LABELS } from '../pages/tools/shareTool';

async function send(text, meta) {
  trackEvent('tool_share_click', { ...meta, method: navigator.share ? 'native' : 'whatsapp' });
  if (navigator.share) {
    try { await navigator.share({ text }); } catch { /* dismissed */ }
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

export default function ShareToolButton({ path, lang = 'en', name, subtitle, toolId, placement = 'hero', variant = 'pill', hub = false }) {
  const L = SHARE_LABELS[lang] || SHARE_LABELS.en;
  const text = hub ? hubShareMessage(lang) : toolShareMessage({ name, subtitle, path, lang });
  const onClick = (e) => { e.preventDefault(); e.stopPropagation(); send(text, { tool: toolId || 'hub', placement }); };
  if (variant === 'icon') {
    return (
      <button type="button" onClick={onClick} aria-label={`${L.short}: ${name}`}
        className="shrink-0 rounded-full bg-[#25d366] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1ebe5a] transition-colors">
        {L.short}
      </button>
    );
  }
  if (variant === 'wide') {
    return (
      <button type="button" onClick={onClick}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] px-4 py-3 text-sm font-bold text-white shadow-md hover:bg-[#1ebe5a] transition-colors">
        <span aria-hidden="true">↗</span>{L.all}
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick}
      className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#25d366] px-4 py-2 text-sm font-bold text-white shadow-md hover:bg-[#1ebe5a] transition-colors">
      <span aria-hidden="true">↗</span>{L.full}
    </button>
  );
}
