// The free tools, for the /tools hub page and its prerender. Plain JS so the
// build script can import it. Add new tools here.

export const TOOLS = [
  {
    id: 'sehat_kundli', path: '/tools/sehat-kundli', emoji: '🪔',
    cls: 'bg-orange-50 border-orange-200 text-orange-900',
    name: { en: 'Sehat Kundli (family health chart)', hi: 'Sehat Kundli' },
    desc: { en: 'Family history → which check-ups you need, from what age', hi: 'Parivaar ki history se: kaunse test, kis umar se' },
  },
  {
    id: 'due_date', path: '/tools/due-date-calculator', emoji: '🤰',
    cls: 'bg-pink-50 border-pink-200 text-pink-900',
    name: { en: 'Pregnancy due date', hi: 'Meri due date kab hai?' },
    desc: { en: 'Due date, pregnancy weeks and trimester', hi: 'Due date, kitne hafte aur kaun si timaahi' },
  },
  {
    id: 'ovulation', path: '/tools/ovulation-calculator', emoji: '🌷',
    cls: 'bg-violet-50 border-violet-200 text-violet-900',
    name: { en: 'Ovulation & period', hi: 'Ovulation kab hai?' },
    desc: { en: 'Fertile days and next period date', hi: 'Fertile days aur agla period' },
  },
  {
    id: 'report', path: '/tools/blood-report', emoji: '🧪',
    cls: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    name: { en: 'Report Samjhao', hi: 'Report Samjhao' },
    desc: { en: 'Understand your blood report (CBC, thyroid, sugar, vitamins)', hi: 'Blood report aasaan shabdon mein (CBC, thyroid, sugar)' },
  },
  {
    id: 'vaccines', path: '/tools/vaccination-schedule', emoji: '💉',
    cls: 'bg-teal-50 border-teal-200 text-teal-900',
    name: { en: 'Baby vaccination schedule', hi: 'Baby ko teeka kab lagega?' },
    desc: { en: 'Every vaccine with its exact date', hi: 'Har vaccine ki sahi date' },
  },
  {
    id: 'weight_check', path: '/tools/healthy-weight-check', emoji: '⚖️',
    cls: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    name: { en: 'Healthy Weight Check (BMI + waist)', hi: 'Healthy Weight Check (BMI + waist)' },
    desc: { en: 'BMI and waist with Indian cut-offs, plus your healthy weight range', hi: 'Indian cut-offs ke saath BMI aur waist, aur healthy wazan' },
  },
  {
    id: 'protein_water', path: '/tools/protein-water-check', emoji: '🥛',
    cls: 'bg-teal-50 border-teal-200 text-teal-900',
    name: { en: 'Protein and Water Check', hi: 'Protein aur Water Check' },
    desc: { en: 'How many grams of protein and litres of water you need each day', hi: 'Roz kitne gram protein aur kitne litre paani chahiye' },
  },
  {
    id: 'baby_growth', path: '/tools/baby-growth-check', emoji: '👶',
    cls: 'bg-sky-50 border-sky-200 text-sky-900',
    name: { en: 'Baby Growth Check (WHO charts)', hi: 'Baby Growth Check (WHO chart)' },
    desc: { en: 'Is my baby’s weight and height normal? Percentile for 0 to 5 years', hi: 'Baby ka wazan aur lambai normal hai? 0 se 5 saal ka percentile' },
  },
  {
    id: 'checkup_calendar', path: '/tools/pregnancy-checkup-calendar', emoji: '🗓',
    cls: 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-900',
    name: { en: 'Pregnancy Check-up Calendar', hi: 'Pregnancy Check-up Calendar' },
    desc: { en: 'Which scan, test and vaccine is due, with dates', hi: 'Kaun sa scan, test aur teeka kab, tareekh ke saath' },
  },
  {
    id: 'kick_counter', path: '/tools/kick-counter', emoji: '👣',
    cls: 'bg-rose-50 border-rose-200 text-rose-900',
    name: { en: 'Baby Kick Counter', hi: 'Baby Kick Counter' },
    desc: { en: 'Count 10 movements and know when to call the doctor', hi: '10 movement ginein aur jaanein doctor ko kab phone karein' },
  },
  {
    id: 'period_tracker', path: '/tools/period-tracker', emoji: '🌸',
    cls: 'bg-purple-50 border-purple-200 text-purple-900',
    name: { en: 'Period Tracker', hi: 'Period Tracker' },
    desc: { en: 'Next period date, cycle length, late or irregular cycle check', hi: 'Agla period kab, cycle, late ya irregular period ki jaanch' },
  },
  {
    id: 'bp_sugar', path: '/tools/bp-sugar-check', emoji: '🩺',
    cls: 'bg-cyan-50 border-cyan-200 text-cyan-900',
    name: { en: 'BP and Sugar Check', hi: 'BP aur Sugar Check' },
    desc: { en: 'Is my BP or blood sugar normal? Ranges and what to do next', hi: 'Mera BP ya sugar normal hai? Range aur aage kya karein' },
  },
  {
    id: 'food_calories', path: '/tools/indian-food-calories', emoji: '🍛',
    cls: 'bg-lime-50 border-lime-200 text-lime-900',
    name: { en: 'Indian Food Calorie Calculator', hi: 'Indian Food Calorie Calculator' },
    desc: { en: 'Calories and protein in roti, dal, rice, idli and more', hi: 'Roti, dal, chawal, idli aur bahut kuch mein calorie aur protein' },
  },
];

export const HUB_COPY = {
  en: {
    seoTitle: 'Free Health Tools — BMI, Blood Report, Due Date, Ovulation, Baby Vaccines & More',
    seoDesc: 'Free, private health tools from ProMedicoz in English and Hindi: Sehat Kundli (family health chart), Report Samjhao (blood report explained), pregnancy due date calculator, ovulation & period calculator, baby vaccination schedule, a healthy weight (BMI) check, and a protein and water calculator. Everything you enter stays on your phone.',
    title: 'Free health tools',
    subtitle: 'Free · Hindi + English · Your details stay on your phone',
    privacy: 'All tools work right here on your phone. What you type or photograph is never sent to ProMedicoz and never shared with anyone.',
  },
  hi: {
    title: 'Free health tools',
    subtitle: 'Free · Hindi + English · Jaankari aapke phone par hi rehti hai',
    privacy: 'Saare tools yahin aapke phone par chalte hain. Aap jo type karte hain ya photo lete hain, woh ProMedicoz ko nahi bheja jaata aur kisi ke saath share nahi hota.',
  },
};
