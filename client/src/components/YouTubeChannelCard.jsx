// "Subscribe on YouTube" card for the end of blog articles. Sits next to the
// WhatsApp channel card and uses the same layout, so the two read as a pair.
// The link opens the channel with YouTube's own "Subscribe?" prompt
// (?sub_confirmation=1). lang: 'en' or 'hinglish' (Roman Hindi, Hindi articles).
import { trackEvent } from './Analytics';
const CHANNEL_URL = 'https://www.youtube.com/channel/UCX-OVaD_meGnnN761r3kLrg?sub_confirmation=1';
const COPY = {
  en: { title: 'Watch short health videos', text: 'Free Hindi Shorts on everyday health. Subscribe to our YouTube channel.', button: 'Subscribe', free: 'Free' },
  hinglish: { title: 'Chhote health videos dekhein', text: 'Roz ki sehat par free Hindi Shorts. Hamara YouTube channel subscribe karein.', button: 'Subscribe karein', free: 'Free' },
};
function YouTubeChannelCard({ lang = 'en' }) {
  const c = COPY[lang] || COPY.en;
  return (
    <aside aria-label={c.title} className="my-5 flex items-start gap-3 rounded-2xl border-2 border-red-600 bg-red-50 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white" aria-hidden="true">
        <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-red-900">{c.title}</p>
        <p className="mt-0.5 text-xs text-red-800">{c.text}</p>
        <div className="mt-2 flex items-center gap-3">
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('youtube_channel_click', { placement: 'article_end', language: lang })}
            className="inline-block rounded-full bg-red-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-red-700 transition-colors"
          >
            {c.button}
          </a>
          <span className="text-xs text-red-800">{c.free}</span>
        </div>
      </div>
    </aside>
  );
}
export default YouTubeChannelCard;
