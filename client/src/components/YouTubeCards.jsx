// YouTube cards for the Hindi article page.
// ShortCard: thumbnail + "▶ वीडियो देखें". The YouTube player loads ONLY after a tap (privacy-friendly
// youtube-nocookie domain), so the article page stays as fast as before.
// SubscribeCard: link to the channel with the subscribe prompt.
import { useState } from 'react';
import { trackEvent } from './Analytics';
import { YOUTUBE_CHANNEL } from '../pages/blog/shortsMap';
export function ShortCard({ slug, video }) {
  const [playing, setPlaying] = useState(false);
  if (!video) return null;
  const play = () => { setPlaying(true); trackEvent('short_play', { article_slug: slug, video_id: video.id }); };
  return (
    <section className="my-8" aria-label="वीडियो">
      <h2 className="text-lg font-bold text-gray-800 mb-3">🎬 इस विषय पर छोटा वीडियो</h2>
      {playing ? (
        <div className="mx-auto w-full max-w-[320px] aspect-[9/16] rounded-2xl overflow-hidden bg-black">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="flex gap-4 items-center rounded-2xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
          <button type="button" onClick={play} aria-label={`वीडियो चलाएँ: ${video.title}`} className="relative shrink-0 w-28 sm:w-32 aspect-[9/16] rounded-xl overflow-hidden bg-gray-900">
            <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="w-12 h-12 rounded-full bg-white/95 flex items-center justify-center shadow">
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-red-600 ml-0.5" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              </span>
            </span>
          </button>
          <div className="min-w-0">
            <p className="font-bold text-gray-800 leading-snug">{video.title}</p>
            <p className="text-sm text-gray-500 mt-1">YouTube Short · ProMedicoz</p>
            <button type="button" onClick={play} className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-600 text-white text-sm font-semibold hover:bg-red-700">▶ वीडियो देखें</button>
          </div>
        </div>
      )}
    </section>
  );
}
export function SubscribeCard({ slug }) {
  return (
    <aside aria-label="YouTube चैनल" className="my-5 flex items-start gap-3 rounded-2xl border-2 border-red-500 bg-red-50 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="w-5 h-5 ml-0.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-red-900">हर हफ़्ते नई सेहत वीडियो</p>
        <p className="mt-0.5 text-xs text-red-800">हमारे YouTube चैनल पर छोटे, आसान हिंदी वीडियो। मुफ़्त।</p>
        <a
          href={`${YOUTUBE_CHANNEL}?sub_confirmation=1`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('youtube_subscribe_click', { article_slug: slug })}
          className="mt-2 inline-block rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
        >YouTube पर सब्सक्राइब करें</a>
      </div>
    </aside>
  );
}
