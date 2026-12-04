// "Join our WhatsApp channel" card for the blog list and the end of articles.
// The channel is created inside the WhatsApp app, so its link lives in
// VITE_WHATSAPP_CHANNEL_URL. With no link set, nothing renders: no dead button.
// lang: 'en', 'hi' (Devanagari, blog list) or 'hinglish' (Roman Hindi, articles).
import { trackEvent } from './Analytics';

const URL = import.meta.env.VITE_WHATSAPP_CHANNEL_URL;
const COPY = {
  en: {
    list: { title: 'Get a free health tip every day', text: 'Join our WhatsApp channel. One short tip a day, no spam. Your number stays private.' },
    article: { title: 'Liked this? Get a health tip daily', text: 'Follow our free WhatsApp channel. New tips arrive as a normal WhatsApp notification.' },
    button: 'Join the channel',
    free: 'Free',
  },
  hi: {
    list: { title: 'रोज़ एक मुफ़्त हेल्थ टिप पाएँ', text: 'हमारे WhatsApp चैनल से जुड़ें। रोज़ एक छोटी टिप, कोई स्पैम नहीं। आपका नंबर किसी को नहीं दिखता।' },
    article: { title: 'अच्छा लगा? रोज़ एक हेल्थ टिप पाएँ', text: 'हमारा मुफ़्त WhatsApp चैनल फ़ॉलो करें। नई टिप आम WhatsApp नोटिफ़िकेशन की तरह आएगी।' },
    button: 'चैनल से जुड़ें',
    free: 'मुफ़्त',
  },
  hinglish: {
    list: { title: 'Roz ek free health tip paayein', text: 'Hamare WhatsApp channel se judein. Roz ek chhoti tip, koi spam nahi. Aapka number kisi ko nahi dikhta.' },
    article: { title: 'Achha laga? Roz ek health tip paayein', text: 'Hamara free WhatsApp channel follow karein. Nayi tip aam WhatsApp notification ki tarah aayegi.' },
    button: 'Channel se judein',
    free: 'Free',
  },
};

function WhatsAppChannelCard({ lang = 'en', variant = 'list' }) {
  if (!URL) return null;
  const c = COPY[lang] || COPY.en;
  const body = c[variant] || c.list;
  return (
    <aside aria-label={body.title} className="my-5 flex items-start gap-3 rounded-2xl border-2 border-[#25d366] bg-emerald-50 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white" aria-hidden="true">
        <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0012.04 2zm4.68 13.24c-.26-.13-1.5-.74-1.74-.82-.23-.09-.4-.13-.57.13-.17.26-.65.82-.8.99-.15.17-.29.19-.55.06-.26-.13-1.08-.4-2.06-1.27-.76-.68-1.27-1.52-1.42-1.78-.15-.26-.02-.4.11-.53.12-.12.26-.31.39-.46.13-.15.17-.26.26-.44.09-.17.04-.33-.02-.46-.06-.13-.57-1.38-.78-1.89-.21-.5-.42-.43-.57-.44h-.49c-.17 0-.44.06-.67.33-.23.26-.88.86-.88 2.1s.9 2.43 1.03 2.6c.13.17 1.78 2.72 4.3 3.81.6.26 1.07.42 1.44.54.6.19 1.15.16 1.58.1.48-.07 1.5-.61 1.71-1.2.21-.59.21-1.1.15-1.2-.06-.11-.23-.17-.49-.3z" /></svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-green-900">{body.title}</p>
        <p className="mt-0.5 text-xs text-green-800">{body.text}</p>
        <div className="mt-2 flex items-center gap-3">
          <a
            href={URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('whatsapp_channel_click', { placement: variant === 'article' ? 'article_end' : 'blog_list', language: lang })}
            className="inline-block rounded-full bg-[#25d366] px-4 py-1.5 text-sm font-bold text-white hover:bg-[#1ebe5a] transition-colors"
          >
            {c.button}
          </a>
          <span className="text-xs text-green-800">{c.free}</span>
        </div>
      </div>
    </aside>
  );
}

export default WhatsAppChannelCard;
