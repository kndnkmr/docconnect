// ============================================
// Period Tracker — shared logic + copy
// ============================================
// The user logs the first day of each period. From the last few dates we work out
// the average cycle length, how much it varies, the next expected period, and
// whether the pattern needs a doctor. Dates are kept ONLY in the phone's
// localStorage; nothing is sent anywhere.
//
// MEDICAL BASIS: a normal cycle is 21 to 35 days (adults), counted from the first
// day of one period to the first day of the next. Cycles that vary by 7 or more
// days from month to month, cycles under 21 or over 35 days, or no period for
// 90 days (when not pregnant) deserve a doctor's check. A period more than a
// week late in someone who could be pregnant: take a home pregnancy test. The
// fertile window is estimated as ovulation (about 14 days before the next period)
// minus 5 days up to plus 1 day, valid only for fairly regular cycles.
import { parseISODate, toISO, todayUTC } from './dueDate.js';
export { toISO, todayUTC };
export const TOOL_PATH = '/tools/period-tracker';
export const STORAGE_KEY = 'promedicoz_period_dates';
export const DAY = 86400000;
export const MAX_KEEP = 18;
export function cleanDates(list, today = todayUTC()) {
  const set = new Set();
  for (const s of Array.isArray(list) ? list : []) {
    const t = parseISODate(s);
    if (t != null && t <= today) set.add(toISO(t));
  }
  return [...set].sort().slice(-MAX_KEEP);
}
export function addDate(list, iso, today = todayUTC()) {
  const t = parseISODate(iso);
  if (t == null) return { error: 'invalid', list };
  if (t > today) return { error: 'future', list };
  if (t < today - 400 * DAY) return { error: 'old', list };
  const next = cleanDates([...list, iso], today);
  return { list: next };
}
export function analyse(list, today = todayUTC()) {
  const dates = cleanDates(list, today).map(parseISODate);
  if (dates.length === 0) return { count: 0 };
  const last = dates[dates.length - 1];
  const cycles = [];
  for (let i = 1; i < dates.length; i++) {
    const len = Math.round((dates[i] - dates[i - 1]) / DAY);
    if (len >= 10 && len <= 120) cycles.push(len);
  }
  const recent = cycles.slice(-6);
  const hasAvg = recent.length >= 2;
  const avg = hasAvg ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : 28;
  const spread = recent.length >= 2 ? Math.max(...recent) - Math.min(...recent) : 0;
  const short = recent.some((c) => c < 21);
  const long = recent.some((c) => c > 35);
  const irregular = spread >= 8 || short || long;
  const next = last + avg * DAY;
  const daysSince = Math.round((today - last) / DAY);
  const daysToNext = Math.round((next - today) / DAY);
  const lateBy = daysToNext < 0 ? -daysToNext : 0;
  const ovulation = next - 14 * DAY;
  return {
    count: dates.length,
    last, avg, hasAvg, spread, irregular, short, long, cycles: recent,
    next, daysSince, daysToNext, lateBy,
    window: irregular ? null : { from: ovulation - 5 * DAY, to: ovulation + 1 * DAY },
    ovulation: irregular ? null : ovulation,
    noPeriod90: daysSince >= 90,
    lateWeek: lateBy >= 7 && daysSince < 90,
    range: hasAvg ? { from: next - Math.min(3, Math.ceil(spread / 2)) * DAY, to: next + Math.min(3, Math.ceil(spread / 2)) * DAY } : null,
  };
}
export const fmt = (t) => new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fmtShort = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const RELATED_ARTICLES = [
  'period-late-not-pregnant-reasons-guide',
  'ovulation-fertile-days-when-can-you-get-pregnant-guide',
  'pcos-diet-indian-food-plan-what-to-eat-guide',
  'iron-deficiency-anaemia-women-guide',
  'thyroid-explained-hypo-hyper-guide',
  'early-pregnancy-signs-first-trimester-care-guide',
];
export const COPY = {
  en: {
    seoTitle: 'Period Tracker — Next Period Date, Late Period and Cycle Check (Free, Private)',
    seoDesc: 'Free period tracker. Save the first day of each period to see your average cycle, your next period date, fertile days and when a late or irregular cycle needs a doctor. Dates stay only on your phone.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Period tracker',
    subtitle: 'Next period date, cycle length and when to see a doctor',
    intro: 'Add the first day of each period. The more dates you add, the better the prediction.',
    addLabel: 'First day of a period',
    add: 'Add this date',
    errInvalid: 'Please choose a valid date.',
    errFuture: 'This date is in the future.',
    errOld: 'This date is more than a year ago. Add a more recent period.',
    yourDates: 'Your saved dates',
    remove: 'Remove',
    clear: 'Clear all',
    noDates: 'No dates yet. Add the first day of your last period to start.',
    nextTitle: 'Your next period',
    expected: (d) => `Expected around ${d}`,
    expectedRange: (a, b) => `Likely between ${a} and ${b}`,
    inDays: (n) => (n === 0 ? 'Expected today' : `In ${n} day${n === 1 ? '' : 's'}`),
    lateByN: (n) => `${n} day${n === 1 ? '' : 's'} late`,
    avgCycle: (n) => `Average cycle: ${n} days`,
    assumed: 'With only one date we assume a 28-day cycle. Add 2 or 3 more periods for a better guess.',
    fertile: 'Fertile days (estimate)',
    fertileText: (a, b) => `${a} to ${b}`,
    fertileNote: 'This is a guess based on a regular cycle. It is not a safe method of contraception.',
    irregularNote: 'Your cycles vary a lot, so fertile days cannot be predicted reliably.',
    flags: {
      lateWeek: 'Your period is a week or more late. If you could be pregnant, take a home pregnancy test now. If it is negative and the period still does not come, see a doctor.',
      noPeriod90: 'It has been 90 days or more since your last logged period. If you are not pregnant, please see a gynaecologist.',
      irregular: 'Your cycles are irregular (under 21 days, over 35 days, or varying by more than a week). Please show these dates to a gynaecologist. Common reasons include PCOS, thyroid problems, stress, big weight change and anaemia.',
      short: 'At least one cycle was shorter than 21 days.',
      long: 'At least one cycle was longer than 35 days.',
    },
    ok: 'Your cycles look regular.',
    seeWhen: 'See a gynaecologist if',
    seeWhenText: 'Periods stop for 3 months or more, come more often than every 21 days or less often than every 35 days, are very heavy (soaking a pad every 1 to 2 hours), last more than 7 days, or come with severe pain, or if you bleed between periods or after sex.',
    doctor: 'See a gynaecologist',
    ovuLink: 'Open the ovulation calculator →',
    test: 'Pregnancy test: most reliable from the day your period is due.',
    safety: 'This tracker gives estimates from the dates you add. Cycles vary, so use the dates only as a guide. It cannot diagnose a condition or prevent pregnancy.',
    privacy: 'Your dates stay only on this phone. They are never sent to ProMedicoz, never shared. Clearing your browser data removes them.',
    readMore: 'Read next',
    faqTitle: 'Frequently asked questions',
    howTitle: 'How the prediction works',
    how: 'We count the days between the first day of one period and the first day of the next. The average of your last few cycles is added to your last period date to estimate the next one. The fertile window is estimated from ovulation, which usually happens about 14 days before the next period, and it is shown only when your cycles are fairly regular.',
    faq: [
      { q: 'What is a normal cycle length?', a: 'Between 21 and 35 days, counted from the first day of one period to the first day of the next. Many people have 28 days, but 24 or 32 is also normal if it is steady.' },
      { q: 'My period is late. Am I pregnant?', a: 'It may be, if you had unprotected sex. Take a home pregnancy test from the day the period was due. Stress, travel, illness, thyroid problems, PCOS and weight change can also delay a period.' },
      { q: 'How many days of delay is a concern?', a: 'More than a week late when you are normally regular, or no period for 3 months, deserves a check by a doctor.' },
      { q: 'Are my dates safe?', a: 'They are saved only in your phone’s browser storage. ProMedicoz never receives them. If you clear browser data or change phones, they are gone, so note them down if you want to keep them.' },
      { q: 'Can I use this to avoid pregnancy?', a: 'No. The fertile days are an estimate and ovulation can shift. For contraception, talk to a doctor.' },
      { q: 'Why is my cycle irregular after having a baby or in my teens?', a: 'Cycles can take months to settle after a first period, after childbirth and during breastfeeding, and near menopause. If it worries you, ask a gynaecologist.' },
    ],
    shareMsg: (url) => `Free period tracker 🌸 Next period date, cycle length and when to see a doctor. Hindi + English, and your dates stay on your phone:\n${url}`,
  },
  hi: {
    seoTitle: 'Period Tracker — Agla Period Kab, Late Period Aur Cycle Check (Free, Private)',
    seoDesc: 'Free period tracker. Har period ka pehla din save karein aur dekhein average cycle, agle period ki date, fertile days aur kab late ya irregular cycle mein doctor ko dikhana hai. Dates sirf aapke phone par rehti hain.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Period tracker',
    subtitle: 'Agla period kab, cycle kitna lamba aur doctor ko kab dikhayein',
    intro: 'Har period ka pehla din daalein. Jitni zyada dates, utna behtar andaza.',
    addLabel: 'Period ka pehla din',
    add: 'Yeh date jodein',
    errInvalid: 'Kripya sahi date chunein.',
    errFuture: 'Yeh date aage ki hai.',
    errOld: 'Yeh date ek saal se purani hai. Koi haal ka period jodein.',
    yourDates: 'Aapki save ki hui dates',
    remove: 'Hatayein',
    clear: 'Sab hatayein',
    noDates: 'Abhi koi date nahi. Shuru karne ke liye pichhle period ka pehla din jodein.',
    nextTitle: 'Aapka agla period',
    expected: (d) => `Lagbhag ${d} ko expected`,
    expectedRange: (a, b) => `${a} se ${b} ke beech hone ki sambhavna`,
    inDays: (n) => (n === 0 ? 'Aaj expected' : `${n} din mein`),
    lateByN: (n) => `${n} din late`,
    avgCycle: (n) => `Average cycle: ${n} din`,
    assumed: 'Sirf ek date se hum 28 din ka cycle maan lete hain. Behtar andaze ke liye 2-3 aur period jodein.',
    fertile: 'Fertile days (andaza)',
    fertileText: (a, b) => `${a} se ${b}`,
    fertileNote: 'Yeh ek niyamit cycle ke hisaab se andaza hai. Yeh garbh rokne ka surakshit tareeka nahi hai.',
    irregularNote: 'Aapke cycle bahut badalte hain, isliye fertile days ka bharose ka andaza nahi ho sakta.',
    flags: {
      lateWeek: 'Aapka period ek hafte ya zyada late hai. Agar pregnancy ho sakti hai to abhi home pregnancy test karein. Negative aaye aur period phir bhi na aaye to doctor ko dikhayein.',
      noPeriod90: 'Aakhri darj period ko 90 din ya zyada ho gaye. Agar aap pregnant nahi hain to kripya gynaecologist ko dikhayein.',
      irregular: 'Aapke cycle irregular hain (21 din se chhote, 35 din se bade, ya ek hafte se zyada badalte hue). Kripya yeh dates gynaecologist ko dikhayein. Aam kaaran: PCOS, thyroid ki dikkat, tanaav, wazan mein bada badlaav aur anaemia.',
      short: 'Kam se kam ek cycle 21 din se chhota tha.',
      long: 'Kam se kam ek cycle 35 din se bada tha.',
    },
    ok: 'Aapke cycle niyamit lag rahe hain.',
    seeWhen: 'Gynaecologist ko dikhayein agar',
    seeWhenText: 'Period 3 mahine ya zyada ruk jaye, 21 din se jaldi ya 35 din se der se aaye, bahut zyada ho (har 1-2 ghante mein pad bheeg jaye), 7 din se zyada chale, tez dard ke saath aaye, ya period ke beech ya sex ke baad khoon aaye.',
    doctor: 'Gynaecologist se milein',
    ovuLink: 'Ovulation calculator kholein →',
    test: 'Pregnancy test period ki due date ke din se sabse bharose ka hota hai.',
    safety: 'Yeh tracker aapki daali dates se andaza deta hai. Cycle badalte rehte hain, isliye dates ko sirf guide maanein. Yeh kisi bimari ka nidaan ya garbh se bachaav nahi kar sakta.',
    privacy: 'Aapki dates sirf is phone par rehti hain. ProMedicoz ko kabhi nahi bheji jaati, share nahi hoti. Browser data hatane par yeh bhi hat jaati hain.',
    readMore: 'Aage padhein',
    faqTitle: 'Aksar pooche jaane waale sawaal',
    howTitle: 'Andaza kaise lagta hai',
    how: 'Hum ek period ke pehle din se agle period ke pehle din tak ke din ginte hain. Pichhle kuch cycle ka average aapke aakhri period ki date mein jodkar agla period ka andaza lagate hain. Fertile window ovulation se nikalta hai, jo aam taur par agle period se lagbhag 14 din pehle hota hai, aur yeh tabhi dikhta hai jab cycle kaafi niyamit hon.',
    faq: [
      { q: 'Normal cycle kitna lamba hota hai?', a: 'Ek period ke pehle din se agle ke pehle din tak 21 se 35 din. Kai logon ka 28 din ka hota hai, par 24 ya 32 bhi normal hai agar woh tay rahe.' },
      { q: 'Mera period late hai. Kya main pregnant hoon?', a: 'Ho sakti hain, agar bina suraksha ke sambandh hua ho. Period ki due date ke din se home pregnancy test karein. Tanaav, safar, bimari, thyroid, PCOS aur wazan ka badlaav bhi period late kar sakte hain.' },
      { q: 'Kitne din ki der chinta ki baat hai?', a: 'Agar aap aam taur par niyamit hain aur ek hafte se zyada late ho, ya 3 mahine tak period na aaye, to doctor ko dikhayein.' },
      { q: 'Kya meri dates surakshit hain?', a: 'Woh sirf aapke phone ke browser storage mein save hoti hain. ProMedicoz ko kabhi nahi milti. Browser data hatane ya phone badalne par woh chali jaati hain, isliye rakhna chahein to kahin likh lein.' },
      { q: 'Kya main isse garbh rokne ke liye use kar sakti hoon?', a: 'Nahi. Fertile days andaza hain aur ovulation khisak sakta hai. Garbhnirodh ke liye doctor se baat karein.' },
      { q: 'Pehle period ke baad, delivery ke baad ya menopause ke paas cycle irregular kyun hota hai?', a: 'Pehle period ke baad, delivery ke baad, stanpaan ke dauran aur menopause ke paas cycle ko sthir hone mein mahine lag sakte hain. Chinta ho to gynaecologist se poochein.' },
    ],
    shareMsg: (url) => `Free period tracker 🌸 Agla period kab, cycle kitna lamba aur doctor ko kab dikhayein. Hindi + English, aur dates aapke phone par hi rehti hain:\n${url}`,
  },
};
