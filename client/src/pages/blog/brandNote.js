// "Talk to a doctor on ProMedicoz" note at the end of EVERY article (English and Hindi).
// Owner's request (Dec 2026): put the web address promedicoz.in in each article so readers and
// listeners (the 🔊 Listen button reads it too) remember where to go, instead of only "online consultation".
//
// Added at display time, not stored in blogData.js / hindi/*.js, so all articles and future
// ones get the same wording from one place. If an article already ends with a
// "Talk to a doctor from home" tip, that tip is merged into this note (its own first line is
// kept), so the reader never sees two similar boxes.
const NOTE = {
  en: {
    title: 'Talk to a doctor on promedicoz.in',
    text: 'Open **promedicoz.in** on your phone and talk to a verified doctor from home by video or phone, or book a clinic visit. Remember the name: **promedicoz.in**',
    endTip: /^Talk to an? .+ from home$/i,
  },
  hi: {
    title: 'promedicoz.in पर डॉक्टर से बात करें',
    text: 'अपने फ़ोन में **promedicoz.in** खोलें और घर बैठे वेरिफाइड डॉक्टर से वीडियो या फ़ोन पर बात करें, या क्लिनिक विज़िट बुक करें। नाम याद रखें: **promedicoz.in**',
    endTip: /^घर (बैठे|से) .+ बात करें$/,
  },
};

export function withBrandNote(content, lang = 'en') {
  const n = NOTE[lang === 'hi' ? 'hi' : 'en'];
  const list = Array.isArray(content) ? content : [];
  if (!list.length) return list;
  const last = list[list.length - 1];
  const isEndTip = last && last.type === 'callout' && last.variant === 'tip' && typeof last.text === 'string'
    && (!last.title || n.endTip.test(String(last.title).trim()));
  const note = { type: 'callout', variant: 'tip', title: n.title, text: isEndTip ? `${last.text.trim()} ${n.text}` : n.text, brandNote: true };
  return isEndTip ? [...list.slice(0, -1), note] : [...list, note];
}

// For the English voice: "Pro Medicoz dot in", so the phone does not read it as one odd word.
export function englishSpeakable(text) {
  return String(text || '')
    .replace(/promedicoz\.in/gi, 'Pro Medicoz dot in')
    .replace(/ProMedicoz/g, 'Pro Medicoz');
}

// For the Hindi voice: say the name in Devanagari so a Hindi text-to-speech voice pronounces it
// clearly ("प्रोमेडिकोज़"), and read the web address naturally.
export function hindiSpeakable(text) {
  return String(text || '')
    .replace(/promedicoz\.in/gi, 'प्रोमेडिकोज़ डॉट इन')
    .replace(/ProMedicoz/g, 'प्रोमेडिकोज़');
}
