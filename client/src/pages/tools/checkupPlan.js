// ============================================
// Pregnancy Check-up Calendar — shared logic + copy
// ============================================
// From the first day of the last period (or the due date), this lists which
// antenatal visits, scans, tests and vaccines usually fall in which weeks, with
// calendar dates, and marks what is done, due now or coming up. Nothing is stored
// or sent.
//
// MEDICAL BASIS: standard antenatal schedules used in India (MoHFW antenatal
// care guidance, FOGSI) and by WHO. Timings are the usual windows; a doctor may
// change them for any pregnancy. The page says so on every result.
import { parseISODate, toISO, todayUTC } from './dueDate.js';
export { toISO, todayUTC };
export const TOOL_PATH = '/tools/pregnancy-checkup-calendar';
const DAY = 86400000;
// from/to are completed weeks (inclusive). `kind`: visit | scan | test | vaccine | other
export const ITEMS = [
  { id: 'register', kind: 'visit', from: 4, to: 12, en: ['Register the pregnancy and book the first antenatal visit', 'Ask for the Mother and Child Protection (MCP) card and register with the ANM or ASHA. Tests at the first visit usually include haemoglobin, blood group and Rh, urine, blood sugar, HIV, syphilis and hepatitis B, and often thyroid (TSH).'], hi: ['Pregnancy register karayein aur pehla antenatal check-up book karein', 'MCP card (Mother and Child Protection) lein aur ANM ya ASHA ke paas registration karayein. Pehli visit par aam taur par haemoglobin, blood group aur Rh, urine, blood sugar, HIV, syphilis aur hepatitis B ki jaanch hoti hai, aur aksar thyroid (TSH) bhi.'] },
  { id: 'folic', kind: 'other', from: 4, to: 12, en: ['Folic acid every day', 'Folic acid is taken from before pregnancy until about week 12 to protect the baby’s brain and spine. Take the dose your doctor writes.'], hi: ['Roz folic acid', 'Folic acid pregnancy se pehle se lagbhag 12th hafte tak liya jaata hai taaki baby ka dimaag aur reedh ki haddi surakshit rahe. Doctor ki likhi matra hi lein.'] },
  { id: 'td1', kind: 'vaccine', from: 4, to: 16, en: ['Tetanus vaccine (Td), first dose', 'Given at the first contact. If you took a tetanus shot in the last 3 years, a single booster may be enough. A second dose follows 4 weeks later when needed. Your doctor or ANM will tell you.'], hi: ['Tetanus (Td) ka teeka, pehli dose', 'Pehli mulaqat mein diya jaata hai. Pichhle 3 saal mein tetanus ka teeka laga ho to ek booster kaafi ho sakta hai. Zaroorat ho to doosri dose 4 hafte baad. Doctor ya ANM batayenge.'] },
  { id: 'nt', kind: 'scan', from: 11, to: 13, en: ['NT scan and double marker test', 'An ultrasound between 11 weeks and 13 weeks 6 days with a blood test. It checks the baby’s growth and screens for some chromosome conditions.'], hi: ['NT scan aur double marker test', '11 hafte se 13 hafte 6 din ke beech ultrasound aur khoon ki jaanch. Isse baby ka growth dekha jaata hai aur kuch chromosome ki dikkaton ki screening hoti hai.'] },
  { id: 'ifa', kind: 'other', from: 14, to: 36, en: ['Iron and calcium tablets', 'Government guidance is one iron-folic acid tablet daily from the second trimester, and calcium as advised. Take them after food, not with tea.'], hi: ['Iron aur calcium ki goliyan', 'Sarkari salah hai doosri timaahi se roz ek iron-folic acid goli aur calcium doctor ki salah se. Khaane ke baad lein, chai ke saath nahi.'] },
  { id: 'anomaly', kind: 'scan', from: 18, to: 22, en: ['Anomaly scan (level 2 ultrasound)', 'The detailed scan that checks the baby’s organs, spine, heart and growth, and the placenta. It is best done between 18 and 22 weeks.'], hi: ['Anomaly scan (level 2 ultrasound)', 'Yeh vistrit scan baby ke ang, reedh, dil, growth aur placenta jaanchta hai. 18 se 22 hafte ke beech karana sabse achha hai.'] },
  { id: 'gdm', kind: 'test', from: 24, to: 28, en: ['Gestational diabetes sugar test', 'A glucose test (OGTT) screens for pregnancy diabetes. Many doctors also test at the first visit if there is a risk.'], hi: ['Pregnancy diabetes ki sugar jaanch', 'Glucose test (OGTT) se pregnancy ke diabetes ki screening hoti hai. Risk ho to kai doctor pehli visit par bhi karate hain.'] },
  { id: 'kicks', kind: 'other', from: 28, to: 40, en: ['Start counting baby movements', 'Count 10 movements once a day from about 28 weeks. Report fewer movements the same day.'], hi: ['Baby ki hulchal ginna shuru karein', 'Lagbhag 28 hafte se din mein ek baar 10 movement ginein. Hulchal kam ho to usi din batayein.'], link: 'kick' },
  { id: 'hb2', kind: 'test', from: 28, to: 32, en: ['Repeat haemoglobin and blood tests', 'Checks for anaemia again before the last stretch. Your doctor may repeat the sugar test or other tests if needed.'], hi: ['Haemoglobin aur khoon ki jaanch dobara', 'Aakhri daur se pehle anaemia ki jaanch dobara hoti hai. Zaroorat par doctor sugar ya dusri jaanchein bhi doharate hain.'] },
  { id: 'tdap', kind: 'vaccine', from: 27, to: 36, en: ['Tdap vaccine (if your doctor advises)', 'Recommended in every pregnancy between 27 and 36 weeks to protect the newborn from whooping cough. Ask your doctor.'], hi: ['Tdap ka teeka (doctor ki salah par)', 'Har pregnancy mein 27 se 36 hafte ke beech nawjaat ko kali khansi se bachane ke liye salah di jaati hai. Doctor se poochein.'] },
  { id: 'growth', kind: 'scan', from: 32, to: 36, en: ['Growth and position scan (if advised)', 'Checks the baby’s size, position and water around the baby. Often advised, not needed in every pregnancy.'], hi: ['Growth aur position scan (agar doctor kahein)', 'Baby ka size, position aur paani ki matra dekhta hai. Aksar salah di jaati hai, har pregnancy mein zaroori nahi.'] },
  { id: 'plan', kind: 'other', from: 32, to: 36, en: ['Plan the delivery', 'Choose the hospital, note the route and a contact person, keep the MCP card and reports ready, pack the hospital bag, and ask the ANM about benefits such as PMMVY and JSY.'], hi: ['Delivery ki taiyari', 'Hospital tay karein, raasta aur sampark vyakti likh lein, MCP card aur reports taiyar rakhein, hospital ka bag paek karein, aur ANM se PMMVY aur JSY jaise laabh ke baare mein poochein.'] },
  { id: 'weekly', kind: 'visit', from: 36, to: 40, en: ['Weekly check-ups', 'Visits are usually every week from 36 weeks. Learn the signs of labour. If you pass 40 weeks, stay in touch with your doctor.'], hi: ['Har hafte check-up', '36 hafte se aam taur par har hafte jaanch hoti hai. Prasav ke lakshan jaan lein. 40 hafte paar ho jaye to doctor ke sampark mein rahein.'] },
];
export const KIND_ICON = { visit: '🩺', scan: '🖥', test: '🧪', vaccine: '💉', other: '💊' };
export function planFrom({ mode, date, today = todayUTC() }) {
  const t = parseISODate(date);
  if (t == null) return { error: 'invalid' };
  const lmp = mode === 'due' ? t - 280 * DAY : t;
  if (mode === 'due') {
    if (t < today - 14 * DAY) return { error: 'dueOld' };
    if (t > today + 290 * DAY) return { error: 'dueFar' };
  } else {
    if (t > today) return { error: 'future' };
    if (t < today - 44 * 7 * DAY) return { error: 'tooOld' };
  }
  const gaDays = Math.floor((today - lmp) / DAY);
  const weeks = Math.floor(gaDays / 7);
  const rows = ITEMS.map((it) => {
    const start = lmp + it.from * 7 * DAY;
    const end = lmp + (it.to + 1) * 7 * DAY - DAY;
    let state = 'later';
    if (end < today) state = 'past';
    else if (start <= today) state = 'now';
    else if (start - today <= 21 * DAY) state = 'soon';
    return { ...it, start, end, state };
  }).sort((a, b) => a.start - b.start);
  return { lmp, due: lmp + 280 * DAY, weeks: Math.max(0, weeks), days: Math.max(0, gaDays % 7), rows, pastDue: gaDays > 280 };
}
export const fmtDate = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fmtDateY = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const RELATED_ARTICLES = [
  'antenatal-care-pregnancy-checkups-what-to-expect-guide',
  'pregnancy-scans-ultrasound-what-to-expect-guide',
  'vaccines-in-pregnancy-what-is-recommended-guide',
  'gestational-diabetes-pregnancy-sugar-guide',
  'folic-acid-before-pregnancy-when-how-much-guide',
  'anaemia-in-pregnancy-low-haemoglobin-guide',
];
export const COPY = {
  en: {
    seoTitle: 'Pregnancy Check-up Calendar — Scans, Tests and Vaccines by Week (Free)',
    seoDesc: 'Free pregnancy check-up calendar for India. Enter your last period or due date to see which scans, blood tests, vaccines and visits fall on which dates: NT scan, anomaly scan, sugar test, Tdap and more.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Pregnancy check-up calendar',
    subtitle: 'Which scan, test and vaccine is due, and when',
    intro: 'Enter the first day of your last period, or your due date. We list the usual check-ups for each week with dates.',
    modeLmp: 'I know my last period date',
    modeDue: 'I know my due date',
    lmpLabel: 'First day of your last period (LMP)',
    dueLabel: 'Your estimated due date',
    calc: 'Show my calendar →',
    errInvalid: 'Please choose a valid date.',
    errFuture: 'This date is in the future. Please choose the first day of your LAST period.',
    errTooOld: 'This date is more than 44 weeks ago, so it cannot be a current pregnancy.',
    errDueOld: 'This due date has already passed by more than 2 weeks.',
    errDueFar: 'This due date is too far away. Please check it.',
    yourWeek: (w, d) => `You are ${w} week${w === 1 ? '' : 's'}${d ? ` ${d} day${d === 1 ? '' : 's'}` : ''} pregnant`,
    dueIs: (d) => `Estimated due date: ${d}`,
    pastDue: 'Your due date has passed. Please stay in close contact with your doctor.',
    states: { past: 'Done window', now: 'Due now', soon: 'Coming soon', later: 'Later' },
    weeks: (a, b) => (a === b ? `Week ${a}` : `Weeks ${a} to ${b}`),
    kickLink: 'Open the kick counter →',
    visitsTitle: 'How often to visit',
    visits: 'About once a month until 28 weeks, every 2 weeks from 28 to 36 weeks, then every week. Government centres offer a free check-up on the 9th of every month (Pradhan Mantri Surakshit Matritva Abhiyan).',
    warnTitle: 'Go to the hospital at once if you have',
    warn: 'Any bleeding, leaking water, severe or constant tummy pain, severe headache or blurred vision, swelling of the face or hands, fits, fever with shivering, vomiting you cannot control, or the baby moving much less.',
    doctor: 'See a gynaecologist',
    doctorNote: 'Book online or in person.',
    dueLink: 'Find your exact due date →',
    again: 'Change the date',
    safety: 'These are the usual timings. Your doctor may change them for your pregnancy, for example after a scan or for twins or a high-risk pregnancy. Always follow your doctor’s plan.',
    privacy: 'Your dates are worked out on your phone and are never sent to ProMedicoz, saved or shared.',
    readMore: 'Read next',
    faqTitle: 'Frequently asked questions',
    howTitle: 'How this calendar is made',
    how: 'We count weeks from the first day of your last period (or 280 days back from your due date) and place each usual check-up in its normal window of weeks. The windows follow standard antenatal care schedules used in India and by WHO. Your own doctor’s plan always comes first.',
    faq: [
      { q: 'How many check-ups do I need in pregnancy?', a: 'At least 4 visits are the minimum in India, but most doctors advise a visit about every month until 28 weeks, every 2 weeks until 36 weeks and every week after that.' },
      { q: 'Which scans are must-do?', a: 'Most doctors advise an early scan to confirm the pregnancy and dating, the NT scan at 11 to 13 weeks 6 days, the anomaly scan at 18 to 22 weeks, and a growth scan in the third trimester if needed.' },
      { q: 'When is the sugar test done?', a: 'Usually between 24 and 28 weeks. If you have risk factors, such as family diabetes, high weight, PCOS or earlier gestational diabetes, your doctor may test earlier.' },
      { q: 'Which vaccines are given in pregnancy?', a: 'Tetanus (Td or Tdap) is the main one. Tdap between 27 and 36 weeks and the flu vaccine in flu season are commonly advised. Ask your doctor.' },
      { q: 'I missed a check-up. What now?', a: 'Do not worry. Book the next available visit. If you are in a scan window, such as the anomaly scan, call your doctor soon, as some scans are best done in their time.' },
      { q: 'Does it work for twins?', a: 'Twin pregnancies need more frequent visits and scans. Please follow your doctor’s plan.' },
    ],
    shareMsg: (url) => `Pregnant? Free pregnancy check-up calendar 🤰 Which scan, test and vaccine is due, and when. Hindi + English, and your dates stay on your phone:\n${url}`,
  },
  hi: {
    seoTitle: 'Pregnancy Check-up Calendar — Hafte Ke Hisaab Se Scan, Test Aur Teeke (Free)',
    seoDesc: 'Bharat ke liye free pregnancy check-up calendar. Aakhri period ya due date daalein aur dekhein kaun sa scan, blood test, teeka aur check-up kis tareekh par hai: NT scan, anomaly scan, sugar test, Tdap aur bahut kuch.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Pregnancy check-up calendar',
    subtitle: 'Kaun sa scan, test aur teeka kab hona hai',
    intro: 'Aakhri period ka pehla din ya due date daalein. Hum har hafte ke aam check-up tareekh ke saath dikhate hain.',
    modeLmp: 'Mujhe aakhri period ki date pata hai',
    modeDue: 'Mujhe due date pata hai',
    lmpLabel: 'Aakhri period ka pehla din (LMP)',
    dueLabel: 'Aapki anumaanit due date',
    calc: 'Mera calendar dikhayein →',
    errInvalid: 'Kripya sahi date chunein.',
    errFuture: 'Yeh date aage ki hai. Kripya PICHHLE period ka pehla din chunein.',
    errTooOld: 'Yeh date 44 hafte se zyada purani hai, isliye abhi ki pregnancy nahi ho sakti.',
    errDueOld: 'Yeh due date ko 2 hafte se zyada beet chuke hain.',
    errDueFar: 'Yeh due date bahut door hai. Kripya dobara dekhein.',
    yourWeek: (w, d) => `Aap ${w} hafte${d ? ` ${d} din` : ''} ki pregnant hain`,
    dueIs: (d) => `Anumaanit due date: ${d}`,
    pastDue: 'Aapki due date nikal chuki hai. Kripya doctor ke kareeb sampark mein rahein.',
    states: { past: 'Samay beet gaya', now: 'Abhi karna hai', soon: 'Jaldi aane waala', later: 'Baad mein' },
    weeks: (a, b) => (a === b ? `Hafta ${a}` : `Hafta ${a} se ${b}`),
    kickLink: 'Kick counter kholein →',
    visitsTitle: 'Kitni baar check-up karayein',
    visits: '28 hafte tak lagbhag mahine mein ek baar, 28 se 36 hafte tak har 2 hafte mein, phir har hafte. Sarkari kendron par har mahine ki 9 tareekh ko muft check-up hota hai (Pradhan Mantri Surakshit Matritva Abhiyan).',
    warnTitle: 'Turant hospital jaayein agar',
    warn: 'Koi bhi khoon aaye, paani leak ho, pet mein tez ya lagataar dard ho, tez sir dard ya dhundhla dikhe, chehre ya haathon mein sujan ho, daure padein, kaampne ke saath bukhar ho, ulti ruk na rahi ho, ya baby bahut kam hil raha ho.',
    doctor: 'Gynaecologist se milein',
    doctorNote: 'Online ya saamne book karein.',
    dueLink: 'Apni sahi due date jaanein →',
    again: 'Date badlein',
    safety: 'Yeh aam samay hain. Aapke doctor scan ke baad, judwa ya high-risk pregnancy mein ise badal sakte hain. Hamesha doctor ki yojana maanein.',
    privacy: 'Aapki dates phone par hi nikalti hain, ProMedicoz ko nahi bheji jaati, save ya share nahi hoti.',
    readMore: 'Aage padhein',
    faqTitle: 'Aksar pooche jaane waale sawaal',
    howTitle: 'Yeh calendar kaise bana hai',
    how: 'Hum aakhri period ke pehle din se (ya due date se 280 din peeche se) hafte ginte hain aur har aam check-up ko uske aam hafton ke daayre mein rakhte hain. Yeh daayre Bharat aur WHO ke antenatal care ke standard schedule ke hisaab se hain. Aapke apne doctor ki yojana hamesha pehle aati hai.',
    faq: [
      { q: 'Pregnancy mein kitne check-up zaroori hain?', a: 'Bharat mein kam se kam 4 visit ka niyam hai, par zyadatar doctor 28 hafte tak mahine mein ek, 36 hafte tak har 2 hafte mein aur uske baad har hafte aane ko kehte hain.' },
      { q: 'Kaun se scan zaroor karane chahiye?', a: 'Zyadatar doctor pregnancy aur dating ki pushti ke liye shuruaati scan, 11 se 13 hafte 6 din ke beech NT scan, 18 se 22 hafte mein anomaly scan, aur zaroorat ho to teesri timaahi mein growth scan ki salah dete hain.' },
      { q: 'Sugar test kab hota hai?', a: 'Aam taur par 24 se 28 hafte ke beech. Risk ho, jaise parivaar mein diabetes, zyada wazan, PCOS ya pehle pregnancy diabetes, to doctor pehle bhi jaanch kara sakte hain.' },
      { q: 'Pregnancy mein kaun se teeke lagte hain?', a: 'Mukhya teeka tetanus (Td ya Tdap) hai. 27 se 36 hafte ke beech Tdap aur flu ke mausam mein flu ka teeka aksar salah mein hota hai. Doctor se poochein.' },
      { q: 'Meri ek check-up chhoot gayi. Ab kya karein?', a: 'Ghabrayein nahi. Agli uplabdh visit book karein. Agar aap kisi scan ke daayre mein hain, jaise anomaly scan, to jaldi doctor ko phone karein, kyunki kuch scan apne samay par hi behtar hote hain.' },
      { q: 'Kya judwa bachchon ke liye bhi kaam karta hai?', a: 'Judwa pregnancy mein zyada baar check-up aur scan chahiye. Kripya doctor ki yojana maanein.' },
    ],
    shareMsg: (url) => `Pregnant hain? Free pregnancy check-up calendar 🤰 Kaun sa scan, test aur teeka kab hona hai. Hindi + English, aur dates aapke phone par hi rehti hain:\n${url}`,
  },
};
