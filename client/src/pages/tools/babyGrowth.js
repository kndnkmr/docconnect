// ============================================
// Baby Growth Check (weight + length/height, 0-5 years) — shared logic + copy
// ============================================
// Plain JS on purpose: imported by the page (BabyGrowthCheck.jsx) and by the
// build-time prerender, so crawlers read the same text users see.
//
// MEDICAL BASIS: WHO Child Growth Standards (2006) weight-for-age and
// length/height-for-age, the standard India's government and the Indian
// Academy of Pediatrics use for children under 5. A child's z-score comes from
// the WHO "LMS" method: z = ((x/M)^L - 1) / (L*S). Between completed months the
// L, M and S values are interpolated. The page shows a percentile and a plain
// band (z between -2 and +2 is the usual healthy range). One reading never
// diagnoses anything; the trend over several visits matters more. Nothing is
// stored or sent anywhere.
import { WHO_LMS } from './whoGrowthData.js';
export const TOOL_PATH = '/tools/baby-growth-check';
export const MAX_MONTHS = 60;
const DAY = 86400000;
export const MIN_WEIGHT = 1;
export const MAX_WEIGHT = 30;
export const MIN_LENGTH = 40;
export const MAX_LENGTH = 125;
export function parseISODate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).getUTCMonth() === +m[2] - 1 ? t : null;
}
export function todayUTC(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}
export function toISO(t) { return new Date(t).toISOString().slice(0, 10); }
// Age in months (fractional), calendar-based.
export function ageInMonths(dobStr, today = todayUTC()) {
  const dob = parseISODate(dobStr);
  if (dob == null) return { error: 'dob' };
  if (dob > today) return { error: 'future' };
  const months = (today - dob) / DAY / 30.4375;
  if (months > MAX_MONTHS) return { error: 'tooOld' };
  return { months };
}
function lms(kind, sex, months) {
  const rows = WHO_LMS[`${kind}${sex === 'f' ? 'f' : 'm'}`];
  const m = Math.min(MAX_MONTHS, Math.max(0, months));
  const i = Math.min(MAX_MONTHS - 1, Math.floor(m));
  const f = m - i;
  const a = rows[i];
  const b = rows[i + 1];
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f);
}
export function zScore(x, [L, M, S]) {
  if (Math.abs(L) < 1e-9) return Math.log(x / M) / S;
  return (Math.pow(x / M, L) - 1) / (L * S);
}
// Standard normal CDF (Abramowitz-Stegun 7.1.26 on erf).
export function normalCdf(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}
export function percentileOf(z) {
  return Math.min(99.9, Math.max(0.1, normalCdf(z) * 100));
}
// Weight kg at a given z for this age/sex (used for the "usual range" line).
export function valueAtZ(kind, sex, months, z) {
  const [L, M, S] = lms(kind, sex, months);
  if (Math.abs(L) < 1e-9) return M * Math.exp(S * z);
  return M * Math.pow(1 + L * S * z, 1 / L);
}
export function band(z, kind) {
  if (z < -3) return kind === 'w' ? 'severeLow' : 'severeShort';
  if (z < -2) return kind === 'w' ? 'low' : 'short';
  if (z > 3) return kind === 'w' ? 'veryHigh' : 'veryTall';
  if (z > 2) return kind === 'w' ? 'high' : 'tall';
  return 'normal';
}
export function checkOne(kind, sex, months, value) {
  const z = zScore(value, lms(kind, sex, months));
  const lo = valueAtZ(kind, sex, months, -2);
  const hi = valueAtZ(kind, sex, months, 2);
  const mid = valueAtZ(kind, sex, months, 0);
  return { z, percentile: percentileOf(z), band: band(z, kind), lo, hi, mid };
}
export function calculate({ sex, dob, weight, length, today = todayUTC() }) {
  if (sex !== 'm' && sex !== 'f') return { error: 'sex' };
  const age = ageInMonths(dob, today);
  if (age.error) return { error: age.error };
  const w = weight === '' || weight == null ? null : Number(weight);
  const l = length === '' || length == null ? null : Number(length);
  if (w == null && l == null) return { error: 'none' };
  if (w != null && !(w >= MIN_WEIGHT && w <= MAX_WEIGHT)) return { error: 'badWeight' };
  if (l != null && !(l >= MIN_LENGTH && l <= MAX_LENGTH)) return { error: 'badLength' };
  const out = { months: age.months, sex };
  if (w != null) out.weight = { value: w, ...checkOne('w', sex, age.months, w) };
  if (l != null) out.length = { value: l, ...checkOne('l', sex, age.months, l) };
  // Real-world check: a result this far off the chart is more often a typing slip than a baby.
  out.suspect = (out.weight && Math.abs(out.weight.z) > 5) || (out.length && Math.abs(out.length.z) > 5);
  return out;
}
export function ageLabel(months, lang = 'en') {
  const total = Math.floor(months);
  const y = Math.floor(total / 12);
  const m = total % 12;
  if (lang === 'hi') {
    if (y === 0) return `${m} mahine`;
    return `${y} saal${m ? ` ${m} mahine` : ''}`;
  }
  if (y === 0) return `${m} month${m === 1 ? '' : 's'}`;
  return `${y} year${y === 1 ? '' : 's'}${m ? ` ${m} month${m === 1 ? '' : 's'}` : ''}`;
}
const ord = (n) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
export const RELATED_ARTICLES = [
  'baby-weight-height-chart-by-month-guide',
  'starting-solid-foods-baby-6-months-first-foods-guide',
  'speech-delay-late-talking-child-guide',
  'worms-in-children-deworming-signs-prevention-guide',
  'baby-sleep-how-much-safe-sleep-routine-guide',
  'childhood-vaccines-schedule-why-they-matter-guide',
];
export const COPY = {
  en: {
    seoTitle: 'Baby Weight and Height Chart — Is My Baby’s Growth Normal? Free WHO Check',
    seoDesc: 'Free baby growth check for 0 to 5 years. Enter date of birth, weight and length to see the WHO percentile and whether the weight is in the usual range. Private: nothing you enter leaves your phone.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Is my baby’s weight normal?',
    subtitle: 'Baby growth check (WHO charts, 0 to 5 years)',
    intro: 'Enter your child’s date of birth, weight and length or height. We compare them with the WHO growth standard that Indian paediatricians use.',
    sexLabel: 'Child is a',
    boy: 'Boy',
    girl: 'Girl',
    dobLabel: 'Date of birth',
    measuredLabel: 'Measured today. Leave blank to skip a measurement.',
    weightLabel: 'Weight (kg)',
    weightHint: 'Example: 8.4. Weigh without a heavy diaper or clothes.',
    lengthLabel: 'Length or height (cm)',
    lengthHint: 'Lying down before 2 years, standing after. Example: 72.5',
    calc: 'Check growth →',
    errSex: 'Please choose boy or girl.',
    errDob: 'Please choose the date of birth.',
    errFuture: 'This date of birth is in the future.',
    errTooOld: 'This tool covers children up to 5 years (60 months).',
    errNone: 'Please enter at least the weight or the length.',
    errWeight: 'Weight should be between 1 and 30 kg.',
    errLength: 'Length or height should be between 40 and 125 cm.',
    yourResult: 'Your child’s growth',
    ageIs: (a) => `Age: ${a}`,
    weightTitle: 'Weight for age',
    lengthTitle: 'Length or height for age',
    percentile: (p) => `About the ${p}${ord(p)} percentile`,
    percentileHelp: (p) => `Out of 100 children of the same age and sex, about ${p} weigh or measure less.`,
    usual: (lo, hi, unit) => `Usual range at this age: ${lo} to ${hi} ${unit}`,
    bands: {
      severeLow: 'Much lower than usual',
      low: 'Lower than usual',
      normal: 'In the usual range',
      high: 'Higher than usual',
      veryHigh: 'Much higher than usual',
      severeShort: 'Much shorter than usual',
      short: 'Shorter than usual',
      tall: 'Taller than usual',
      veryTall: 'Much taller than usual',
    },
    advice: {
      normal: 'This is in the healthy range. What matters most is that your child keeps growing along their own curve at each check-up.',
      low: 'Please show this to your child’s doctor in the next few days. Many small children are lean and healthy, but a doctor should check feeding, infections and the growth trend.',
      severeLow: 'Please see a doctor soon, ideally within a day or two. Very low weight needs a proper check of feeding, infections and nutrition.',
      high: 'Check the trend with your doctor. Do not put a baby on any diet. Only the doctor should advise changes in feeding.',
      veryHigh: 'Please show this to your child’s doctor. Do not restrict milk or food on your own.',
      short: 'Please show this to your child’s doctor, along with the parents’ heights. Some children are naturally short, but the doctor should check.',
      severeShort: 'Please see a doctor soon. Very short length for age needs a check of nutrition, thyroid and other causes.',
      tall: 'Usually fine, especially if the parents are tall. Mention it at the next check-up.',
      veryTall: 'Please mention this to your child’s doctor at the next visit.',
    },
    suspect: 'This is far from the chart, which is more often a typing slip than a real measurement. Please check the weight, length and date of birth.',
    preterm: 'Born before 37 weeks? Premature babies are usually compared on a “corrected age”. Ask your paediatrician which age to use.',
    trendTitle: 'Why one reading is not enough',
    trend: 'A single weight tells less than the trend. A baby who stays near the same percentile over months is growing well, even at a low or high one. A baby whose percentile drops steeply needs a check.',
    watchTitle: 'See a doctor soon if',
    watch: 'Your baby is not feeding well, has fewer wet nappies than usual, is very sleepy or irritable, has repeated vomiting or loose motions, has a weight that stopped rising or fell, or you are worried for any reason.',
    doctor: 'See a paediatrician',
    doctorNote: 'Book a child specialist online or in person.',
    again: 'Check again',
    safety: 'This tool compares growth with WHO charts. It does not diagnose. Your doctor decides after looking at your child, feeding and the growth over time.',
    privacy: 'Nothing you enter is sent to ProMedicoz, saved or shared. It is worked out right here on your phone.',
    readMore: 'Read next',
    faqTitle: 'Frequently asked questions',
    howTitle: 'How this check works',
    how: 'We use the WHO Child Growth Standards (2006), which India’s government and the Indian Academy of Pediatrics recommend for children under 5. Your child’s weight and length are compared with the typical value for the same age and sex and shown as a percentile. A child between the 3rd and 97th percentile (about -2 to +2 on the WHO scale) is in the usual range. We use the exact age in months between the date of birth and today.',
    faq: [
      { q: 'What is a percentile?', a: 'If your child is on the 40th percentile, then out of 100 children of the same age and sex, about 40 weigh less and 60 weigh more. There is no best percentile. Healthy children are found all along the chart.' },
      { q: 'My baby is on a low percentile. Is that bad?', a: 'Not necessarily. A baby who has stayed on the same low curve, feeds well, is active and meets milestones is usually just small. A fall from a higher percentile, or a very low one, needs a doctor.' },
      { q: 'Should I compare with the Indian growth chart or the WHO chart?', a: 'For children under 5 the WHO charts are the standard used by India’s government and the Indian Academy of Pediatrics, because well-fed children from different countries, including India, grow very similarly in the first five years.' },
      { q: 'How do I weigh a baby at home?', a: 'Use a digital baby scale if you can. Otherwise, weigh yourself, then weigh yourself holding the baby, and subtract. Weigh at the same time of day, with the same light clothing. A clinic weight is more accurate.' },
      { q: 'Does breastfed baby growth look different?', a: 'The WHO charts are based on breastfed babies. Breastfed babies often gain quickly in the first 2 months and then more slowly, which is normal.' },
      { q: 'My baby was born early. Which age do I use?', a: 'Premature babies are usually plotted on a corrected age until about 2 years. Ask your paediatrician. This tool uses the actual age from the date of birth.' },
    ],
    shareMsg: (url) => `Is my baby's weight normal? 👶 Free WHO growth check for 0 to 5 years. Hindi + English, and the details stay on your phone:\n${url}`,
  },
  hi: {
    seoTitle: 'Baby Ka Wazan Aur Lambai Chart — Kya Mere Bachche Ka Growth Normal Hai? Free WHO Check',
    seoDesc: 'Free baby growth check, 0 se 5 saal tak. Janm tithi, wazan aur lambai daalein aur dekhein WHO percentile aur kya wazan usual range mein hai. Private: jo aap daalte hain woh phone se bahar nahi jaata.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Kya mere baby ka wazan normal hai?',
    subtitle: 'Baby growth check (WHO chart, 0 se 5 saal)',
    intro: 'Bachche ki janm tithi, wazan aur lambai daalein. Hum use WHO growth standard se milate hain jo Bharat ke bachchon ke doctor use karte hain.',
    sexLabel: 'Bachcha hai',
    boy: 'Ladka',
    girl: 'Ladki',
    dobLabel: 'Janm tithi',
    measuredLabel: 'Aaj naapa hua. Jo naap nahi hai use khaali chhod dein.',
    weightLabel: 'Wazan (kg)',
    weightHint: 'Jaise: 8.4. Bhaari diaper ya kapde ke bina taulein.',
    lengthLabel: 'Lambai (cm)',
    lengthHint: '2 saal tak leta kar, uske baad khada kar. Jaise: 72.5',
    calc: 'Growth check karein →',
    errSex: 'Kripya ladka ya ladki chunein.',
    errDob: 'Kripya janm tithi chunein.',
    errFuture: 'Yeh janm tithi aage ki hai.',
    errTooOld: 'Yeh tool 5 saal (60 mahine) tak ke bachchon ke liye hai.',
    errNone: 'Kam se kam wazan ya lambai daalein.',
    errWeight: 'Wazan 1 se 30 kg ke beech hona chahiye.',
    errLength: 'Lambai 40 se 125 cm ke beech honi chahiye.',
    yourResult: 'Aapke bachche ka growth',
    ageIs: (a) => `Umar: ${a}`,
    weightTitle: 'Umar ke hisaab se wazan',
    lengthTitle: 'Umar ke hisaab se lambai',
    percentile: (p) => `Lagbhag ${p} percentile`,
    percentileHelp: (p) => `Usi umar aur sex ke 100 bachchon mein se lagbhag ${p} ka wazan ya lambai isse kam hota hai.`,
    usual: (lo, hi, unit) => `Is umar mein usual range: ${lo} se ${hi} ${unit}`,
    bands: {
      severeLow: 'Usual se bahut kam',
      low: 'Usual se kam',
      normal: 'Usual range mein',
      high: 'Usual se zyada',
      veryHigh: 'Usual se bahut zyada',
      severeShort: 'Usual se bahut chhota',
      short: 'Usual se chhota',
      tall: 'Usual se lamba',
      veryTall: 'Usual se bahut lamba',
    },
    advice: {
      normal: 'Yeh healthy range mein hai. Sabse zaroori hai ki har check-up par bachcha apne curve par badhta rahe.',
      low: 'Kripya agle kuch dino mein bachche ke doctor ko dikhayein. Kai chhote bachche patle aur healthy hote hain, par doctor ko feeding, infection aur growth trend dekhna chahiye.',
      severeLow: 'Kripya jaldi doctor ko dikhayein, ek-do din ke andar. Bahut kam wazan mein feeding, infection aur poshan ki poori jaanch zaroori hai.',
      high: 'Doctor ke saath trend dekhein. Baby ko kisi diet par na daalein. Feeding mein badlaav sirf doctor ki salah se karein.',
      veryHigh: 'Kripya bachche ke doctor ko dikhayein. Apne se doodh ya khana kam na karein.',
      short: 'Kripya doctor ko dikhayein aur mata-pita ki lambai bhi batayein. Kuch bachche natural taur par chhote hote hain, par doctor ko dekhna chahiye.',
      severeShort: 'Kripya jaldi doctor ko dikhayein. Umar ke hisaab se bahut kam lambai mein poshan, thyroid aur dusre kaaranon ki jaanch zaroori hai.',
      tall: 'Aam taur par theek hai, khaaskar agar mata-pita lambe hon. Agle check-up par bata dein.',
      veryTall: 'Agli visit par doctor ko zaroor bata dein.',
    },
    suspect: 'Yeh chart se bahut door hai, aur aksar yeh type karne ki galti hoti hai. Kripya wazan, lambai aur janm tithi dobara dekhein.',
    preterm: 'Kya bachcha 37 hafte se pehle paida hua? Samay se pehle jaye bachchon ko “corrected age” par naapte hain. Kaunsi umar lagani hai, yeh bachchon ke doctor se poochein.',
    trendTitle: 'Ek reading kaafi kyun nahi',
    trend: 'Ek baar ka wazan kam batata hai, trend zyada batata hai. Jo bachcha mahino tak usi percentile ke paas rehta hai woh theek badh raha hai, chahe percentile kam ya zyada ho. Jis bachche ka percentile tezi se girta hai use doctor ko dikhana chahiye.',
    watchTitle: 'Jaldi doctor ko dikhayein agar',
    watch: 'Bachcha theek se doodh nahi pee raha, gile nappy kam hain, bahut sust ya chidchida hai, baar-baar ulti ya patle dast hain, wazan badhna ruk gaya ya ghat gaya, ya aapko kisi bhi kaaran se chinta hai.',
    doctor: 'Bachchon ke doctor se milein',
    doctorNote: 'Child specialist ko online ya saamne book karein.',
    again: 'Dobara check karein',
    safety: 'Yeh tool growth ko WHO chart se milata hai. Yeh bimari ka nidaan nahi karta. Doctor bachche, feeding aur samay ke saath growth dekhkar faisla karte hain.',
    privacy: 'Jo aap daalte hain woh ProMedicoz ko nahi bheja jaata, save nahi hota, kisi ke saath share nahi hota. Sab kuch yahin aapke phone par hota hai.',
    readMore: 'Aage padhein',
    faqTitle: 'Aksar pooche jaane waale sawaal',
    howTitle: 'Yeh check kaise kaam karta hai',
    how: 'Hum WHO Child Growth Standards (2006) use karte hain, jo Bharat sarkar aur Indian Academy of Pediatrics 5 saal se chhote bachchon ke liye maante hain. Bachche ka wazan aur lambai usi umar aur sex ke typical value se milaye jaate hain aur percentile mein dikhaye jaate hain. 3rd se 97th percentile ke beech (WHO scale par lagbhag -2 se +2) bachcha usual range mein hota hai. Hum janm tithi se aaj tak ki sahi umar mahino mein lagate hain.',
    faq: [
      { q: 'Percentile kya hota hai?', a: 'Agar bachcha 40th percentile par hai, to usi umar aur sex ke 100 bachchon mein lagbhag 40 ka wazan kam aur 60 ka zyada hota hai. Koi sabse achha percentile nahi hota. Healthy bachche poore chart par milte hain.' },
      { q: 'Mere baby ka percentile kam hai. Kya yeh bura hai?', a: 'Zaroori nahi. Jo bachcha usi kam curve par raha hai, achhe se doodh peeta hai, active hai aur milestones pure kar raha hai woh aam taur par bas chhota hai. Zyada percentile se gir jaana ya bahut kam percentile hone par doctor ko dikhayein.' },
      { q: 'Indian chart dekhein ya WHO chart?', a: '5 saal se chhote bachchon ke liye WHO chart hi Bharat sarkar aur Indian Academy of Pediatrics ka standard hai, kyunki achhe poshan waale bachche alag-alag deshon mein, Bharat sahit, pehle 5 saal mein ek jaise badhte hain.' },
      { q: 'Ghar par baby ko kaise taulein?', a: 'Ho sake to digital baby scale use karein. Nahi to pehle khud taulein, phir baby ko godi mein lekar taulein aur ghata dein. Roz ek hi samay aur halke kapdon mein taulein. Clinic ka wazan zyada sahi hota hai.' },
      { q: 'Kya maa ka doodh peene waale bachche ka growth alag dikhta hai?', a: 'WHO chart maa ka doodh peene waale bachchon par bana hai. Aise bachche pehle 2 mahine mein tezi se badhte hain aur phir dheere, jo normal hai.' },
      { q: 'Mera baby samay se pehle paida hua. Kaunsi umar lagayein?', a: 'Samay se pehle jaye bachchon ko lagbhag 2 saal tak corrected age par naapte hain. Apne bachchon ke doctor se poochein. Yeh tool janm tithi se asli umar leta hai.' },
    ],
    shareMsg: (url) => `Kya mere baby ka wazan normal hai? 👶 0 se 5 saal ke liye free WHO growth check. Hindi + English, aur jaankari aapke phone par hi rehti hai:\n${url}`,
  },
};
