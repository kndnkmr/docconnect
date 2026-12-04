// ============================================
// Healthy Weight Check (BMI + waist) — shared logic + copy
// ============================================
// Plain JS (no JSX) on purpose: imported by BOTH the page component
// (WeightCheck.jsx) and the build-time prerender script, so the text crawlers
// read is exactly the text users see. Edit copy here only.
//
// MEDICAL BASIS: Indians carry more body fat, and more belly fat, at the same
// BMI as Europeans, so diabetes and heart risk start at a LOWER BMI. This tool
// uses the Asian Indian consensus cut-offs (not the standard WHO 25 / 30):
//   BMI < 18.5          below healthy weight
//   BMI 18.5 – 22.9     healthy
//   BMI 23   – 24.9     overweight
//   BMI 25   – 29.9     obesity (class I)
//   BMI >= 30           obesity (class II)
// Abdominal obesity: waist >= 90 cm (men) or >= 80 cm (women).
// Sources: Misra et al., Asian Indian consensus statement (2009, reviewed in
// PubMed 20644557 and 23863826); WHO expert consultation for Asian populations.
// It is a SCREENING number, not a diagnosis. Adults 18+ only (children need
// growth charts). Not for pregnancy. Nothing is stored or sent: all
// calculation runs in the browser.
export const TOOL_PATH = '/tools/healthy-weight-check';
export const MIN_AGE = 18;
export const MAX_AGE = 100;
export const MIN_HEIGHT = 120; // cm
export const MAX_HEIGHT = 230;
export const MIN_WEIGHT = 25; // kg
export const MAX_WEIGHT = 250;
export const MIN_WAIST = 40; // cm
export const MAX_WAIST = 200;
export const CUT = { under: 18.5, over: 23, obese: 25, obese2: 30 };
export const URGENT_LOW = 17; // below this: please see a doctor
export const URGENT_HIGH = 35; // at or above this: please see a doctor
export const WAIST_LIMIT = { man: 90, woman: 80 };
// Share of the colour bar each band takes (percent, sums to 100) — used by the
// page to draw the bar, and by markerPct() to place the "You" marker.
export const BAR = [
  { key: 'under', pct: 18.3 },
  { key: 'healthy', pct: 31.4 },
  { key: 'over', pct: 17.2 },
  { key: 'obese', pct: 33.1 },
];
// Anchor points: [BMI, position on the bar in percent].
const ANCHORS = [[15, 0], [18.5, 18.3], [23, 49.7], [25, 66.9], [35, 100]];

const toNum = (v) => {
  if (v === null || v === undefined) return NaN;
  const s = String(v).trim().replace(',', '.');
  if (s === '') return NaN;
  return Number(s);
};
const round1 = (n) => Math.round(n * 10) / 10;

// Where the "You" marker sits on the bar, 0..100.
export function markerPct(bmi) {
  if (!Number.isFinite(bmi)) return 0;
  if (bmi <= ANCHORS[0][0]) return 0;
  if (bmi >= ANCHORS[ANCHORS.length - 1][0]) return 100;
  for (let i = 1; i < ANCHORS.length; i++) {
    const [b0, p0] = ANCHORS[i - 1];
    const [b1, p1] = ANCHORS[i];
    if (bmi <= b1) return p0 + ((bmi - b0) / (b1 - b0)) * (p1 - p0);
  }
  return 100;
}

export function categoryOf(bmi) {
  if (bmi < CUT.under) return 'under';
  if (bmi < CUT.over) return 'healthy';
  if (bmi < CUT.obese) return 'over';
  if (bmi < CUT.obese2) return 'obese1';
  return 'obese2';
}

// input: { sex: 'man'|'woman', age, heightCm, weightKg, waistCm? (optional) }
// Returns { error } or the full result. Errors: invalid, child, badHeight,
// badWeight, badWaist.
export function calculate(input = {}) {
  const sex = input.sex === 'woman' ? 'woman' : input.sex === 'man' ? 'man' : '';
  const age = toNum(input.age);
  const h = toNum(input.heightCm);
  const w = toNum(input.weightKg);
  if (!sex || ![age, h, w].every(Number.isFinite) || age < 1 || age > MAX_AGE) return { error: 'invalid' };
  if (age < MIN_AGE) return { error: 'child' };
  if (h < MIN_HEIGHT || h > MAX_HEIGHT) return { error: 'badHeight' };
  if (w < MIN_WEIGHT || w > MAX_WEIGHT) return { error: 'badWeight' };
  const hasWaist = input.waistCm !== undefined && input.waistCm !== null && String(input.waistCm).trim() !== '';
  let waist = null;
  if (hasWaist) {
    const cm = toNum(input.waistCm);
    if (!Number.isFinite(cm) || cm < MIN_WAIST || cm > MAX_WAIST) return { error: 'badWaist' };
    const limit = WAIST_LIMIT[sex];
    waist = { cm, limit, above: cm >= limit };
  }
  const m = h / 100;
  const bmi = round1(w / (m * m));
  const category = categoryOf(bmi);
  return {
    sex,
    bmi,
    category,
    urgent: bmi < URGENT_LOW ? 'low' : bmi >= URGENT_HIGH ? 'high' : '',
    healthyMin: Math.ceil(CUT.under * m * m),
    healthyMax: Math.floor((CUT.over - 0.1) * m * m),
    marker: markerPct(bmi),
    waist,
  };
}

// Articles suggested under the result (slugs from blogData.js).
export const RELATED_ARTICLES = [
  'belly-fat-metabolic-health-india',
  'understanding-obesity-bmi-health-guide',
  'walking-for-health-simplest-exercise-guide',
  'exercise-for-beginners-how-much-getting-started-guide',
  'healthy-weight-loss-without-crash-diets-guide',
  'simple-home-workouts-no-gym-equipment-guide',
  'strength-training-for-beginners-muscle-health-at-home-guide',
  'poor-sleep-and-weight-gain-why-short-sleep-makes-you-hungrier-guide',
];
// Shown to an underweight result instead of the belly-fat / obesity links.
export const UNDERWEIGHT_ARTICLE = 'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide';
// Shown when someone under 18 uses the tool.
export const CHILD_ARTICLE = 'childhood-obesity-healthy-weight-kids-guide';

// All visible copy, English + Hinglish (Roman script, same style as the
// blog's Hindi versions).
export const COPY = {
  en: {
    seoTitle: 'BMI & Waist Calculator for Indians — Healthy Weight Check (Free)',
    seoDesc: 'Free BMI and waist calculator with Indian cut-offs (overweight from BMI 23). See your healthy weight for your height. Hindi + English. Stays on your phone.',
    kicker: 'ProMedicoz · Free · Private',
    title: 'Healthy Weight Check',
    subtitle: 'BMI + waist, with cut-offs made for Indians',
    sexLabel: 'I am',
    man: 'Man',
    woman: 'Woman',
    ageLabel: 'Age (years)',
    heightLabel: 'Height (cm)',
    weightLabel: 'Weight (kg)',
    waistLabel: 'Waist (cm), optional',
    waistHint: 'Measure around your belly at the navel, standing, after breathing out.',
    adultNote: 'For adults 18 and over. Not for children or during pregnancy.',
    calc: 'Check my weight →',
    errInvalid: 'Please fill in every box with a valid number.',
    errChild: 'This tool is for adults (18 and over). Children need a growth chart instead, which looks at age and gender too.',
    errChildLink: 'Read about healthy weight in children',
    errHeight: 'Please enter a height between 120 and 230 cm.',
    errWeight: 'Please enter a weight between 25 and 250 kg.',
    errWaist: 'Please enter a waist between 40 and 200 cm, or leave it empty.',
    yourBmi: 'Your BMI',
    cat: {
      under: { label: 'Below healthy weight', sub: '(BMI under 18.5)' },
      healthy: { label: 'Healthy weight', sub: '(BMI 18.5 to 22.9)' },
      over: { label: 'Slightly above healthy', sub: '(overweight range for Indians, BMI 23 to 24.9)' },
      obese1: { label: 'Above healthy weight', sub: '(obesity range for Indians, BMI 25 to 29.9)' },
      obese2: { label: 'Well above healthy weight', sub: '(BMI 30 or more)' },
    },
    healthyRange: (a, b) => `Healthy range for your height: about ${a} to ${b} kg`,
    barTitle: 'Where you are (Indian cut-offs)',
    barUnder: 'Under',
    barHealthy: 'Healthy 18.5-22.9',
    barOver: '23-24.9',
    barObese: '25 and above',
    you: 'You',
    waistTitleAbove: (cm, limit, who) => `Waist ${cm} cm: at or above the ${limit} cm limit for ${who}`,
    waistTitleOk: (cm, limit, who) => `Waist ${cm} cm: within the ${limit} cm limit for ${who}`,
    whoMan: 'men',
    whoWoman: 'women',
    waistAboveText: 'Extra fat around the belly raises the risk of sugar, BP and heart problems, even when your weight looks normal.',
    waistOkText: 'Good. Keep it that way with regular walking and a balanced plate.',
    adviceTitle: 'What can help',
    advice: {
      under: [
        'Eat regular meals with dal, eggs, paneer, milk or sprouts for protein',
        'Add a handful of nuts or a banana between meals',
        'Ask your doctor to check haemoglobin and thyroid if you feel tired',
      ],
      healthy: [
        'Keep walking: 30 minutes, 5 days a week',
        'Fill half your plate with vegetables',
        'Check sugar, BP and cholesterol once a year',
      ],
      over: [
        'Walk 30 minutes on 5 days a week',
        'Cut down on sugar, fried food and sweet drinks',
        'Check sugar, BP and cholesterol once a year',
      ],
      obese1: [
        'Walk 30 minutes on most days, and build up slowly',
        'Cut down on sugar, fried food and sweet drinks',
        'Get your sugar, BP and cholesterol checked this year',
      ],
      obese2: [
        'Start with a short daily walk and build up slowly',
        'Cut down on sugar, fried food and sweet drinks',
        'Please get your sugar, BP and cholesterol checked soon',
      ],
    },
    urgentTitle: 'Please see a doctor soon',
    urgentLow: 'A very low weight can be a sign of illness or poor nutrition. A doctor can find the cause and help you gain weight safely.',
    urgentHigh: 'A weight this high raises the risk of diabetes, high BP, heart and joint problems. A doctor can plan safe steps with you and check your sugar and BP.',
    readMore: 'Read next',
    doctor: '🩺 Talk to a General Physician',
    doctorNote: 'A doctor can look at your whole picture: weight, sugar, BP, thyroid and family history.',
    share: '💬 Share this free tool',
    shareMsg: (url) => `I found a free Healthy Weight Check 🩺 BMI + waist with Indian cut-offs, Hindi + English, and your details stay on your phone:\n${url}`,
    again: 'Check again',
    safety: 'This is a screening number, not a diagnosis. BMI does not measure body fat directly. It is for adults only, and not for pregnancy or breastfeeding. If you feel unwell or are worried, please see a doctor.',
    privacy: 'What you type stays on your phone. It is worked out right here and is never sent to ProMedicoz, never saved and never shared with anyone.',
    howTitle: 'How this is worked out',
    how: 'BMI is your weight in kg divided by your height in metres, squared. Indians tend to carry more body fat, especially around the belly, at the same BMI as people in Europe. So the risk of diabetes and heart disease starts at a lower BMI. Indian consensus guidelines call a BMI of 23 to 24.9 overweight and 25 or more obesity, instead of 25 and 30. For waist size, 90 cm or more in men and 80 cm or more in women counts as abdominal obesity.',
    faqTitle: 'Frequently asked questions',
    faq: [
      { q: 'Why are the limits different for Indians?', a: 'At the same BMI, Indians usually have more body fat and more belly fat than Europeans, and diabetes and heart problems start earlier. So Indian guidelines use 23 for overweight and 25 for obesity, instead of 25 and 30.' },
      { q: 'Is BMI accurate for everyone?', a: 'No. It is a quick screening number and does not measure fat directly. A very muscular person can have a high BMI with little fat, and an older person can have a normal BMI but low muscle and a lot of belly fat. That is why waist size is a useful second number.' },
      { q: 'Can children or pregnant women use it?', a: 'No. Children need a growth chart that looks at age and gender, and weight gain is expected in pregnancy. Please ask your paediatrician or gynaecologist.' },
      { q: 'How do I measure my waist?', a: 'Stand straight and breathe out normally. Put a tape around your belly at the level of the navel, snug but not tight, over bare skin or thin clothes. Do not pull your stomach in.' },
      { q: 'When should I see a doctor?', a: 'If your BMI is under 17 or 35 or more, if your weight has changed without a reason, if your waist is above the limit and you feel very tired or thirsty, or if diabetes or heart disease runs in your family.' },
    ],
  },
  hi: {
    seoTitle: 'BMI Calculator Hindi: Indians ke liye Healthy Weight Check (Free)',
    seoDesc: 'Free BMI aur waist calculator Hindi mein, Indian cut-offs ke saath (BMI 23 se overweight). Apni height ka healthy wazan jaanein. Jaankari phone par hi rehti hai.',
    kicker: 'ProMedicoz · Free · Private',
    title: 'Healthy Weight Check',
    subtitle: 'BMI + waist, Indians ke liye bane cut-offs ke saath',
    sexLabel: 'Main hoon',
    man: 'Purush',
    woman: 'Mahila',
    ageLabel: 'Umar (saal)',
    heightLabel: 'Height (cm)',
    weightLabel: 'Wazan (kg)',
    waistLabel: 'Kamar / waist (cm), zaroori nahi',
    waistHint: 'Naabhi ke upar se pet ke chaaron taraf naapein, khade hokar, saans bahar chhodne ke baad.',
    adultNote: '18 saal ya usse zyada umar ke liye. Bachchon ke liye ya pregnancy mein nahi.',
    calc: 'Mera wazan check karein →',
    errInvalid: 'Kripya har dabbe mein sahi number daalein.',
    errChild: 'Yeh tool 18 saal se bade logon ke liye hai. Bachchon ke liye growth chart chahiye, jo umar aur ladka/ladki dono dekhta hai.',
    errChildLink: 'Bachchon ke healthy weight ke bare mein padhein',
    errHeight: 'Kripya 120 se 230 cm ke beech height daalein.',
    errWeight: 'Kripya 25 se 250 kg ke beech wazan daalein.',
    errWaist: 'Kripya 40 se 200 cm ke beech waist daalein, ya khaali chhod dein.',
    yourBmi: 'Aapka BMI',
    cat: {
      under: { label: 'Healthy wazan se kam', sub: '(BMI 18.5 se neeche)' },
      healthy: { label: 'Healthy wazan', sub: '(BMI 18.5 se 22.9)' },
      over: { label: 'Healthy se thoda zyada', sub: '(Indians ke liye overweight, BMI 23 se 24.9)' },
      obese1: { label: 'Healthy wazan se zyada', sub: '(Indians ke liye motapa, BMI 25 se 29.9)' },
      obese2: { label: 'Healthy wazan se kaafi zyada', sub: '(BMI 30 ya usse zyada)' },
    },
    healthyRange: (a, b) => `Aapki height ke liye healthy wazan: lagbhag ${a} se ${b} kg`,
    barTitle: 'Aap kahan hain (Indian cut-offs)',
    barUnder: 'Kam',
    barHealthy: 'Healthy 18.5-22.9',
    barOver: '23-24.9',
    barObese: '25 aur upar',
    you: 'Aap',
    waistTitleAbove: (cm, limit, who) => `Waist ${cm} cm: ${who} ki ${limit} cm limit se upar ya barabar`,
    waistTitleOk: (cm, limit, who) => `Waist ${cm} cm: ${who} ki ${limit} cm limit ke andar`,
    whoMan: 'purushon',
    whoWoman: 'mahilaon',
    waistAboveText: 'Pet ke aas-paas ki charbi se sugar, BP aur dil ki bimariyon ka khatra badhta hai, chahe wazan normal dikhe.',
    waistOkText: 'Achha hai. Rozana walk aur santulit thali se ise aise hi rakhein.',
    adviceTitle: 'Kya madad kar sakta hai',
    advice: {
      under: [
        'Dal, ande, paneer, doodh ya ankurit anaaj ke saath time par khaana khaayein',
        'Khaane ke beech mein ek mutthi dry fruits ya ek kela lein',
        'Thakaan rehti hai to doctor se haemoglobin aur thyroid ki jaanch karwayein',
      ],
      healthy: [
        'Walk karte rahein: roz 30 minute, hafte mein 5 din',
        'Aadhi thali sabzi se bharein',
        'Saal mein ek baar sugar, BP aur cholesterol check karwayein',
      ],
      over: [
        'Hafte mein 5 din, 30 minute walk karein',
        'Cheeni, tali hui cheezein aur meethe drinks kam karein',
        'Saal mein ek baar sugar, BP aur cholesterol check karwayein',
      ],
      obese1: [
        'Zyaadatar din 30 minute walk karein, dheere-dheere badhaayein',
        'Cheeni, tali hui cheezein aur meethe drinks kam karein',
        'Is saal sugar, BP aur cholesterol ki jaanch zaroor karwayein',
      ],
      obese2: [
        'Chhoti si roz ki walk se shuru karein aur dheere-dheere badhaayein',
        'Cheeni, tali hui cheezein aur meethe drinks kam karein',
        'Kripya jaldi sugar, BP aur cholesterol ki jaanch karwayein',
      ],
    },
    urgentTitle: 'Kripya jaldi doctor se milein',
    urgentLow: 'Bahut kam wazan bimari ya poshan ki kami ka sanket ho sakta hai. Doctor kaaran dhoondh kar surakshit tareeke se wazan badhaane mein madad kar sakte hain.',
    urgentHigh: 'Itna zyada wazan diabetes, high BP, dil aur jodon ki bimariyon ka khatra badhaata hai. Doctor aapke saath surakshit kadam tay karke sugar aur BP check kar sakte hain.',
    readMore: 'Aage padhein',
    doctor: '🩺 General Physician se baat karein',
    doctorNote: 'Doctor aapki poori tasveer dekh sakte hain: wazan, sugar, BP, thyroid aur parivaar ki history.',
    share: '💬 Yeh free tool share karein',
    shareMsg: (url) => `Mujhe ek free Healthy Weight Check mila 🩺 Indian cut-offs ke saath BMI + waist, Hindi + English, aur jaankari aapke phone par hi rehti hai:\n${url}`,
    again: 'Dobara check karein',
    safety: 'Yeh sirf ek screening number hai, bimari ka nidaan nahi. BMI charbi ko seedha nahi naapta. Yeh sirf adults ke liye hai, pregnancy ya breastfeeding mein nahi. Tabiyat theek na lage ya chinta ho to doctor se milein.',
    privacy: 'Aap jo type karte hain woh aapke phone par hi rehta hai. Hisaab yahin hota hai, ProMedicoz ko kuch nahi bheja jaata, kuch save nahi hota aur kisi ke saath share nahi hota.',
    howTitle: 'Yeh kaise nikaala jaata hai',
    how: 'BMI matlab aapka wazan (kg) ko height (metre) ke varg se bhaag dena. Indians mein, Europe ke logon ke mukaable, usi BMI par zyada charbi hoti hai, khaaskar pet ke aas-paas. Isliye diabetes aur dil ki bimari ka khatra kam BMI se shuru ho jaata hai. Indian guidelines BMI 23 se 24.9 ko overweight aur 25 ya usse zyada ko motapa maanti hain, 25 aur 30 ki jagah. Waist mein purushon ke liye 90 cm ya zyada aur mahilaon ke liye 80 cm ya zyada pet ka motapa maana jaata hai.',
    faqTitle: 'Aksar poochhe jaane wale sawaal',
    faq: [
      { q: 'Indians ke liye limits alag kyun hain?', a: 'Usi BMI par Indians mein aam taur par Europeans se zyada charbi aur pet ki charbi hoti hai, aur diabetes tatha dil ki samasya jaldi shuru hoti hai. Isliye Indian guidelines overweight ke liye 23 aur motape ke liye 25 maanti hain, 25 aur 30 ki jagah.' },
      { q: 'Kya BMI sabke liye sahi hota hai?', a: 'Nahi. Yeh ek tez screening number hai, charbi ko seedha nahi naapta. Bahut masalwaale vyakti ka BMI zyada ho sakta hai par charbi kam, aur bujurg ka BMI normal ho sakta hai par masal kam aur pet ki charbi zyada. Isi liye waist doosra upyogi number hai.' },
      { q: 'Kya bachche ya pregnant mahilayein ise use kar sakti hain?', a: 'Nahi. Bachchon ke liye growth chart chahiye jo umar aur ladka/ladki dekhta hai, aur pregnancy mein wazan badhna normal hai. Kripya apne bachchon ke doctor ya gynaecologist se poochhein.' },
      { q: 'Waist kaise naapein?', a: 'Seedhe khade hon aur saamanya tareeke se saans bahar chhodein. Naabhi ke star par pet ke chaaron taraf tape lapetein, kasa hua nahi par tight bhi nahi, seedhe tvacha ya patle kapde par. Pet andar na khichein.' },
      { q: 'Doctor se kab milna chahiye?', a: 'Agar BMI 17 se kam ya 35 ya usse zyada ho, bina wajah wazan badla ho, waist limit se upar ho aur bahut thakaan ya pyaas lagti ho, ya parivaar mein diabetes ya dil ki bimari ho.' },
    ],
  },
};
