// ============================================
// Baby Kick Counter (count-to-10) — shared logic + copy
// ============================================
// MEDICAL BASIS (aligned with the published kick-count article, NHS / RCOG guidance): there is NO safe
// fixed number of movements for every baby; what matters is the baby's own usual pattern, and any
// reduction or change needs a same-day hospital check. The tool times how long 10 movements take so a
// mother can compare with HER OWN earlier counts (history); it never calls a count "reassuring".
// Older "count-to-10" wording kept below for context: From about 28 weeks, once a day pick
// a time when the baby is usually active, lie on the left side, and count
// movements (kicks, rolls, flutters; not hiccups) until you reach 10. Feeling
// 10 movements within 2 hours is the usual reassurance. If 10 movements have not
// come in 2 hours, or movements are clearly fewer than usual for you, call the
// doctor or go to the hospital the same day. Do not wait for the next day.
// The page keeps the count and a short history ONLY on the phone (localStorage).
export const TOOL_PATH = '/tools/kick-counter';
export const TARGET = 10;
export const LIMIT_SEC = 2 * 60 * 60;
export const HISTORY_KEY = 'promedicoz_kick_history';
export const ACTIVE_KEY = 'promedicoz_kick_active';
export const MAX_HISTORY = 10;
// 'counting' | 'done' (10 reached in time) | 'late' (10 reached after 2 hours) | 'short' (2 hours over, under 10)
export function status(count, elapsedSec) {
  if (count >= TARGET) return elapsedSec <= LIMIT_SEC ? 'done' : 'late';
  if (elapsedSec > LIMIT_SEC) return 'short';
  return 'counting';
}
export function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const two = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(r)}` : `${two(m)}:${two(r)}`;
}
export function addHistory(list, entry) {
  return [entry, ...(Array.isArray(list) ? list : [])].slice(0, MAX_HISTORY);
}
export const RELATED_ARTICLES = [
  'baby-movements-in-pregnancy-kick-count-guide',
  'pregnancy-week-by-week-baby-growth-guide',
  'antenatal-care-pregnancy-checkups-what-to-expect-guide',
  'labour-pain-signs-true-vs-false-labour-guide',
  'pregnancy-diet-nutrition-trimester-guide',
  'gestational-diabetes-pregnancy-sugar-guide',
];
export const COPY = {
  en: {
    seoTitle: 'Baby Kick Counter — Count 10 Movements in Pregnancy (Free)',
    seoDesc: 'Free baby kick counter for pregnancy. Tap each movement, see how long it takes to reach 10, and know when to call the doctor. Works on your phone and nothing is sent anywhere.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Baby kick counter',
    subtitle: 'Count 10 movements, from 28 weeks of pregnancy',
    intro: 'Tap the big button each time your baby moves. We time it and tell you what it means.',
    howTo: 'How to count',
    steps: [
      'Pick a time when your baby is usually active, such as after a meal.',
      'Lie on your left side or sit comfortably. Keep your phone beside you.',
      'Tap once for each kick, roll or flutter. Hiccups do not count.',
      'Stop when you reach 10. There is no fixed number that suits every baby: compare with your own baby’s usual time.',
    ],
    start: 'Start counting',
    tap: 'Baby moved',
    tapAria: 'Tap when the baby moves',
    undo: 'Undo last',
    finish: 'Stop and save',
    cancel: 'Cancel',
    counted: (n) => `${n} of 10 movements`,
    time: 'Time so far',
    resDone: (min) => `10 movements in ${min} minute${min === 1 ? '' : 's'}. Compare this with your usual times below. If it took clearly longer than usual, or the movements feel weaker or different, call your hospital today.`,
    resLate: 'It took more than 2 hours to feel 10 movements. Please call your doctor or visit the hospital today. Do not wait for tomorrow.',
    resShort: 'More than 2 hours have passed and you have not reached 10 movements. Please call your doctor or go to the hospital now.',
    resStopped: (n, min) => `Stopped at ${n} movement${n === 1 ? '' : 's'} after ${min} minute${min === 1 ? '' : 's'}.`,
    resStoppedLow: 'You stopped before 10. If the baby is moving less than usual for you, please call your doctor today.',
    goNow: 'Go to the hospital or call your doctor now if you feel no movement at all, or clearly less than usual, even before 2 hours.',
    history: 'Your last counts (kept only on this phone)',
    historyEmpty: 'Your finished counts will appear here.',
    historyRow: (n, min) => `${n} movements, ${min} min`,
    clear: 'Clear history',
    doctor: 'See a gynaecologist',
    doctorNote: 'Book online or in person.',
    safety: 'This is a guide, not a test. If you are worried about your baby’s movements at any time, call your doctor or go to the hospital without waiting. Your doctor may ask you to count in a different way.',
    privacy: 'Your counts are saved only on this phone. They are never sent to ProMedicoz or shared.',
    readMore: 'Read next',
    faqTitle: 'Frequently asked questions',
    howTitle: 'Why count kicks',
    how: 'A baby who is well usually keeps moving in a steady pattern of their own. A clear drop or change in movement can be an early sign that the baby needs help, and acting the same day can protect the baby. From about 28 weeks, this tool lets you time how long your baby takes to make 10 movements at a similar time each day, so you can see your baby’s usual time and notice if it gets longer. There is no fixed number that is safe for every baby: any reduction from your baby’s usual pattern needs a check.',
    faq: [
      { q: 'When should I start counting kicks?', a: 'Most doctors suggest from about 28 weeks. You will feel the first flutters much earlier, around 18 to 22 weeks, but a regular pattern is not set until the third trimester.' },
      { q: 'What counts as a movement?', a: 'Kicks, rolls, stretches, jabs and flutters all count. Hiccups, which feel like small regular jerks, do not.' },
      { q: 'My baby is less active at night or when I am busy. Is that normal?', a: 'Babies have sleep cycles of 20 to 40 minutes, so a quiet spell can be normal. Have something to eat or drink, lie on your left side and count again. If it is still less than usual, call your doctor.' },
      { q: 'Is there a normal number of kicks?', a: 'No single number is safe for every baby. Doctors ask you to learn your own baby’s pattern. Fewer movements than usual, or a change in the pattern, needs a hospital check the same day, even if you have counted some kicks. Do not use cold water, sweets or a home heartbeat device to check.' },
      { q: 'What if I do not reach 10 in 2 hours?', a: 'Please call your doctor or go to the hospital the same day. Do not wait to see if tomorrow is better.' },
      { q: 'Do movements reduce near delivery?', a: 'The kind of movement may change as space gets tight, but the baby should not move clearly less. Always report reduced movement, even in the last weeks.' },
      { q: 'Is this a replacement for check-ups and scans?', a: 'No. It is an extra safety habit alongside your regular antenatal visits.' },
    ],
    shareMsg: (url) => `Pregnant? Free baby kick counter 🤰 Tap each movement and see when to call the doctor. Hindi + English, and the details stay on your phone:\n${url}`,
  },
  hi: {
    seoTitle: 'Baby Kick Counter — Pregnancy Mein 10 Movement Ginein (Free)',
    seoDesc: 'Pregnancy ke liye free baby kick counter. Har movement par tap karein, dekhein 10 movement mein kitna samay laga, aur jaanein doctor ko kab phone karna hai. Phone par chalta hai, kuch bhi kahin bheja nahi jaata.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Baby kick counter',
    subtitle: '28 hafte ke baad 10 movement ginein',
    intro: 'Jab bhi baby hile, bade button par tap karein. Hum samay naapte hain aur batate hain iska kya matlab hai.',
    howTo: 'Kaise ginein',
    steps: [
      'Aisa samay chunein jab baby aam taur par active rehta hai, jaise khaane ke baad.',
      'Baayin karvat letein ya araam se baithein. Phone paas rakhein.',
      'Har kick, palatna ya halki hulchal par ek tap karein. Hichki ginti mein nahi aati.',
      '10 hone par ruk jaayein. Har baby ke liye koi tay number nahi hota: apne baby ke aam samay se milayein.',
    ],
    start: 'Ginna shuru karein',
    tap: 'Baby hila',
    tapAria: 'Baby hile to tap karein',
    undo: 'Aakhri hatayein',
    finish: 'Rokein aur save karein',
    cancel: 'Radd karein',
    counted: (n) => `${n} / 10 movement`,
    time: 'Ab tak ka samay',
    resDone: (min) => `${min} minute mein 10 movement. Ise neeche apne pichhle samay se milayein. Agar aam se saaf zyada samay laga, ya hulchal kamzor ya alag lage, to aaj hi hospital ko phone karein.`,
    resLate: '10 movement mein 2 ghante se zyada lage. Kripya aaj hi doctor ko phone karein ya hospital jaayein. Kal ka intezaar na karein.',
    resShort: '2 ghante se zyada ho gaye aur 10 movement nahi hue. Kripya abhi doctor ko phone karein ya hospital jaayein.',
    resStopped: (n, min) => `${min} minute baad ${n} movement par roka.`,
    resStoppedLow: 'Aapne 10 se pehle roka. Agar baby aapke liye aam se kam hil raha hai, to aaj hi doctor ko phone karein.',
    goNow: 'Agar bilkul hulchal na ho, ya aam se saaf kam ho, to 2 ghante se pehle bhi turant hospital jaayein ya doctor ko phone karein.',
    history: 'Aapki pichhli ginti (sirf is phone par)',
    historyEmpty: 'Poori hui ginti yahan dikhegi.',
    historyRow: (n, min) => `${n} movement, ${min} min`,
    clear: 'History hatayein',
    doctor: 'Gynaecologist se milein',
    doctorNote: 'Online ya saamne book karein.',
    safety: 'Yeh ek guide hai, jaanch nahi. Baby ki hulchal ko lekar kabhi bhi chinta ho to intezaar na karein, doctor ko phone karein ya hospital jaayein. Doctor aapko ginne ka koi aur tareeka bhi bata sakte hain.',
    privacy: 'Aapki ginti sirf is phone par save hoti hai. ProMedicoz ko kabhi nahi bheji jaati.',
    readMore: 'Aage padhein',
    faqTitle: 'Aksar pooche jaane waale sawaal',
    howTitle: 'Kick kyun ginte hain',
    how: 'Swasth baby aam taur par apne ek tay pattern mein hilta hai. Hulchal mein saaf kami ya badlaav is baat ka shuruaati sanket ho sakta hai ki baby ko madad chahiye, aur usi din kadam uthane se baby ko bachaya ja sakta hai. Lagbhag 28 hafte se yeh tool roz ek jaise samay par 10 movement ka samay naapta hai, taaki aap apne baby ka aam samay jaanein aur samay badhne par dhyaan dein. Har baby ke liye koi ek surakshit number nahi hota: baby ke aam pattern se koi bhi kami jaanch maangti hai.',
    faq: [
      { q: 'Kick ginna kab shuru karein?', a: 'Zyadatar doctor lagbhag 28 hafte se kehte hain. Pehli halki hulchal 18 se 22 hafte ke beech hi mehsoos hone lagti hai, par ek niyamit pattern teesri timaahi mein banta hai.' },
      { q: 'Kya cheez movement mani jaati hai?', a: 'Kick, palatna, stretch karna, dhakka aur halki hulchal sab gine jaate hain. Hichki, jo chhote niyamit jhatke jaisi lagti hai, nahi ginte.' },
      { q: 'Baby raat ko ya jab main vyast hoon kam hilta hai. Kya yeh normal hai?', a: 'Bachchon ke neend ke chakra 20 se 40 minute ke hote hain, isliye shaanti ka daur normal ho sakta hai. Kuch kha-pee lein, baayin karvat letein aur phir ginein. Phir bhi aam se kam ho to doctor ko phone karein.' },
      { q: 'Kya kick ka koi normal number hota hai?', a: 'Har baby ke liye koi ek surakshit number nahi hai. Doctor kehte hain apne baby ka pattern pehchaanein. Aam se kam hulchal, ya pattern mein badlaav ho to usi din hospital mein jaanch karayein, chahe kuch kick gine hon. Thanda paani, meetha ya ghar ka heartbeat device se jaanch na karein.' },
      { q: '2 ghante mein 10 na ho to kya karein?', a: 'Usi din doctor ko phone karein ya hospital jaayein. Kal behtar hoga, yeh dekhne ke liye ruke nahi.' },
      { q: 'Delivery ke paas hulchal kam ho jaati hai?', a: 'Jagah kam hone se hulchal ka tareeka badal sakta hai, par baby saaf kam nahi hilna chahiye. Aakhri hafton mein bhi kam hulchal ho to zaroor batayein.' },
      { q: 'Kya yeh check-up aur scan ki jagah le sakta hai?', a: 'Nahi. Yeh niyamit antenatal check-up ke saath ek extra suraksha aadat hai.' },
    ],
    shareMsg: (url) => `Pregnant hain? Free baby kick counter 🤰 Har movement par tap karein aur dekhein doctor ko kab phone karna hai. Hindi + English, aur jaankari aapke phone par hi rehti hai:\n${url}`,
  },
};
