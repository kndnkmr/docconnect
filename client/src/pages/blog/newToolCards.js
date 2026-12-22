// "Free tool" cards shown in articles for the newer tools. Shared by the English/Hinglish
// page and the Devanagari Hindi page so both always show the same set.
// Full literal Tailwind class strings (the build only keeps classes it can see).
import {
  GROWTH_ARTICLE_SLUGS, growthPath, KICK_ARTICLE_SLUGS, kickPath, CHECKUP_ARTICLE_SLUGS, checkupPath,
  PERIOD_ARTICLE_SLUGS, periodPath, BPSUGAR_ARTICLE_SLUGS, bpSugarPath, FOODCAL_ARTICLE_SLUGS, foodCalPath,
} from '../tools/toolLinks';

export const NEW_TOOL_CARDS = [
  { set: GROWTH_ARTICLE_SLUGS, path: growthPath, event: 'tool_baby_growth_entry', emoji: '👶',
    box: 'border-sky-200 bg-sky-50 hover:bg-sky-100', t1: 'text-sky-800', t2: 'text-sky-700',
    en: { title: 'Is your baby’s weight normal?', sub: 'Free WHO growth check · 0 to 5 years · stays on your phone' },
    hi: { title: 'Baby ka wazan normal hai?', sub: 'Free WHO growth check · 0 se 5 saal · jaankari phone par hi rehti hai' },
    hiDev: { title: 'क्या आपके बच्चे का वज़न सामान्य है?', sub: 'मुफ़्त WHO ग्रोथ चेक · 0 से 5 साल · जानकारी आपके फ़ोन में ही रहती है' } },
  { set: KICK_ARTICLE_SLUGS, path: kickPath, event: 'tool_kick_entry', emoji: '👣',
    box: 'border-rose-200 bg-rose-50 hover:bg-rose-100', t1: 'text-rose-800', t2: 'text-rose-700',
    en: { title: 'Count your baby’s kicks', sub: 'Free kick counter · know when to call the doctor' },
    hi: { title: 'Baby ke kick ginein', sub: 'Free kick counter · jaanein doctor ko kab phone karein' },
    hiDev: { title: 'बच्चे की हलचल गिनें', sub: 'मुफ़्त किक काउंटर · जानें डॉक्टर को कब फ़ोन करना है' } },
  { set: CHECKUP_ARTICLE_SLUGS, path: checkupPath, event: 'tool_checkup_calendar_entry', emoji: '🗓',
    box: 'border-fuchsia-200 bg-fuchsia-50 hover:bg-fuchsia-100', t1: 'text-fuchsia-800', t2: 'text-fuchsia-700',
    en: { title: 'Which scan or test is due this week?', sub: 'Free pregnancy check-up calendar with dates' },
    hi: { title: 'Is hafte kaun sa scan ya test hai?', sub: 'Free pregnancy check-up calendar, tareekh ke saath' },
    hiDev: { title: 'इस हफ़्ते कौन-सा स्कैन या टेस्ट है?', sub: 'मुफ़्त प्रेगनेंसी चेक-अप कैलेंडर, तारीख़ों के साथ' } },
  { set: PERIOD_ARTICLE_SLUGS, path: periodPath, event: 'tool_period_tracker_entry', emoji: '🌸',
    box: 'border-purple-200 bg-purple-50 hover:bg-purple-100', t1: 'text-purple-800', t2: 'text-purple-700',
    en: { title: 'Track your period and cycle', sub: 'Free period tracker · dates stay on your phone' },
    hi: { title: 'Apna period aur cycle track karein', sub: 'Free period tracker · dates phone par hi rehti hain' },
    hiDev: { title: 'अपना पीरियड और साइकिल ट्रैक करें', sub: 'मुफ़्त पीरियड ट्रैकर · तारीख़ें आपके फ़ोन में ही रहती हैं' } },
  { set: BPSUGAR_ARTICLE_SLUGS, path: bpSugarPath, event: 'tool_bp_sugar_entry', emoji: '🩺',
    box: 'border-cyan-200 bg-cyan-50 hover:bg-cyan-100', t1: 'text-cyan-800', t2: 'text-cyan-700',
    en: { title: 'Is your BP or sugar normal?', sub: 'Free check · ranges and what to do next · stays on your phone' },
    hi: { title: 'Aapka BP ya sugar normal hai?', sub: 'Free check · range aur aage kya karein · jaankari phone par hi rehti hai' },
    hiDev: { title: 'क्या आपका BP या शुगर सामान्य है?', sub: 'मुफ़्त जाँच · रेंज और आगे क्या करें · जानकारी आपके फ़ोन में ही रहती है' } },
  { set: FOODCAL_ARTICLE_SLUGS, path: foodCalPath, event: 'tool_food_calories_entry', emoji: '🍛',
    box: 'border-lime-200 bg-lime-50 hover:bg-lime-100', t1: 'text-lime-800', t2: 'text-lime-700',
    en: { title: 'How many calories in your meal?', sub: 'Free Indian food calorie calculator · stays on your phone' },
    hi: { title: 'Aapke khane mein kitni calorie?', sub: 'Free Indian food calorie calculator · jaankari phone par hi rehti hai' },
    hiDev: { title: 'आपके खाने में कितनी कैलोरी?', sub: 'मुफ़्त इंडियन फ़ूड कैलोरी कैलकुलेटर · जानकारी आपके फ़ोन में ही रहती है' } },
];
