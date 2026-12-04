// ============================================
// Protein and Water Check — shared logic + copy
// ============================================
// Plain JS (no JSX) on purpose: imported by BOTH the page component
// (ProteinWaterCheck.jsx) and the build-time prerender script, so the text
// crawlers read is exactly the text users see. Edit copy here only.
//
// BASIS (screening guide, not a prescription):
//   PROTEIN  ICMR-NIN RDA 2020: about 0.83 g per kg body weight per day for
//            healthy adults. Adults 60+ and people who train or do heavy work
//            get a higher range (1.0 to 1.2 g/kg), taken from general
//            nutrition practice, not from ICMR. ICMR-NIN Dietary Guidelines
//            2024 advise against regular protein powders.
//   WATER    ICMR gives no single number we could confirm, so this uses the
//            EFSA adequate total water intake: 2.0 L (women) and 2.5 L (men)
//            a day, +0.3 L pregnant, +0.7 L breastfeeding. About 20% of that
//            comes from food, so the DRINKS figure is lower (1.6 / 2.0 L).
// Pregnant or breastfeeding users get water figures but no protein number
// (needs are higher, ask the doctor). Adults 18+ only. A tick-box confirms no
// kidney / liver disease, heart failure or doctor-set limit; without it no
// result is shown. Nothing is stored or sent: all calculation runs in the
// browser.
export const TOOL_PATH = '/tools/protein-water-check';
export const MIN_WEIGHT = 25; // kg
export const MAX_WEIGHT = 250;
export const PROTEIN_PER_KG = 0.83;
export const GLASS_ML = 200;
// [low, high] grams of protein per kg, by group and activity.
export const PROTEIN_RANGE = {
  adult: { sit: [0.83, 0.83], active: [0.83, 1.0], train: [1.0, 1.2] },
  senior: { sit: [1.0, 1.2], active: [1.0, 1.2], train: [1.0, 1.2] },
};
// Litres of DRINKS (water, tea, buttermilk...) for a sitting person in normal weather.
export const DRINKS_BASE = { man: [2.0, 2.0], woman: [1.6, 1.6], pregnant: [1.9, 2.2] };
export const HOT_EXTRA = 0.5; // litres
export const TRAIN_EXTRA = 0.5; // litres (about an hour of hard exercise)

const toNum = (v) => {
  if (v === null || v === undefined) return NaN;
  const s = String(v).trim().replace(',', '.');
  if (s === '') return NaN;
  return Number(s);
};
const round1 = (n) => Math.round(n * 10) / 10;

// input: { group: 'man'|'woman'|'pregnant', senior: boolean, weightKg,
//   activity: 'sit'|'active'|'train', hot: boolean, confirmed: boolean }
// Returns { error } or the result. Errors: invalid, badWeight, confirm.
export function calculate(input = {}) {
  const group = ['man', 'woman', 'pregnant'].includes(input.group) ? input.group : '';
  const activity = ['sit', 'active', 'train'].includes(input.activity) ? input.activity : '';
  const w = toNum(input.weightKg);
  if (!group || !activity || !Number.isFinite(w)) return { error: 'invalid' };
  if (w < MIN_WEIGHT || w > MAX_WEIGHT) return { error: 'badWeight' };
  if (input.confirmed !== true) return { error: 'confirm' };
  const senior = input.senior === true && group !== 'pregnant';
  const hot = input.hot === true;

  let protein = null;
  if (group !== 'pregnant') {
    const [lo, hi] = PROTEIN_RANGE[senior ? 'senior' : 'adult'][activity];
    protein = { min: Math.round(w * lo), max: Math.round(w * hi), perKgLow: lo, perKgHigh: hi };
    protein.perMeal = Math.round(((protein.min + protein.max) / 2) / 3);
  }

  const extra = (hot ? HOT_EXTRA : 0) + (activity === 'train' ? TRAIN_EXTRA : 0);
  const [dLo, dHi] = DRINKS_BASE[group];
  const drinksMin = round1(dLo + extra);
  const drinksMax = round1(dHi + extra);
  const glassesMin = Math.round((drinksMin * 1000) / GLASS_ML);
  const glassesMax = Math.round((drinksMax * 1000) / GLASS_ML);
  return {
    group, senior, activity, hot, weightKg: w,
    protein,
    water: { min: drinksMin, max: drinksMax, glassesMin, glassesMax },
  };
}

// Approximate protein in common foods (grams), shown as "about".
export const FOODS = [
  { key: 'dal', g: 7 },
  { key: 'milk', g: 8 },
  { key: 'egg', g: 6 },
  { key: 'paneer', g: 9 },
  { key: 'roti', g: 6 },
  { key: 'soya', g: 13 },
];

// Articles suggested on the page (slugs from blogData.js).
export const RELATED_ARTICLES = [
  'protein-how-much-do-you-need-guide',
  'plant-protein-vegetarian-sources-how-to-get-enough-guide',
  'how-much-water-hydration-myths',
  'strength-training-for-beginners-muscle-health-at-home-guide',
  'best-morning-drinks-warm-water-detox-myths-guide',
];
export const PROTEIN_ARTICLE = 'protein-how-much-do-you-need-guide';
export const WATER_ARTICLE = 'how-much-water-hydration-myths';

export const COPY = {
  en: {
    seoTitle: 'Protein and Water Calculator for Indians: How Much Do You Need? (Free)',
    seoDesc: 'Free protein and water calculator using ICMR-NIN guidance. Find your daily protein in grams and water in litres. Hindi + English. Stays on your phone.',
    kicker: 'ProMedicoz · Free · Private',
    title: 'Protein and Water Check',
    subtitle: 'How much protein and water do you need each day?',
    intro: 'Based on ICMR-NIN guidance. Adults 18 and over. Takes 20 seconds.',
    sexLabel: 'I am',
    man: 'Man',
    woman: 'Woman',
    pregnant: 'Pregnant / feeding',
    ageLabel: 'Age',
    adultAge: '18 to 59 years',
    seniorAge: '60 years or more',
    weightLabel: 'Weight (kg)',
    weightHint: 'If you are overweight, enter the weight you would like to reach.',
    activityLabel: 'Daily activity',
    sit: 'Mostly sitting (desk or home)',
    active: 'On my feet / walk daily',
    train: 'Gym, sport or heavy physical work',
    climateLabel: 'Weather where you live',
    normal: 'Normal',
    hot: 'Hot and humid',
    confirm: 'I do NOT have kidney or liver disease, heart failure, or a doctor-set limit on protein or fluids.',
    confirmNote: 'If you do, ask your doctor. This tool is not for you.',
    calc: 'Show my needs →',
    errInvalid: 'Please choose an option in every question and enter your weight.',
    errWeight: 'Please enter a weight between 25 and 250 kg.',
    errConfirm: 'Please tick the box to confirm. If you have kidney or liver disease, heart failure or a limit set by your doctor, please follow your doctor\'s advice instead.',
    yourResult: 'Your daily needs',
    proteinTitle: 'PROTEIN',
    waterTitle: 'WATER AND DRINKS',
    perDay: 'per day',
    atLeast: 'at least',
    proteinValue: (min, max) => (min === max ? `${min} g` : `${min} to ${max} g`),
    proteinNote: (lo, hi) => (lo === hi ? `${lo} g per kg of your weight` : `${lo} to ${hi} g per kg of your weight`),
    pregnantProtein: 'Protein needs are higher in pregnancy and while breastfeeding. Please ask your doctor or dietitian for your number.',
    waterValue: (min, max) => (min === max ? `${min} L` : `${min} to ${max} L`),
    waterNote: (a, b) => (a === b ? `about ${a} glasses a day` : `about ${a} to ${b} glasses a day`),
    waterPlus: 'plus the water in food. Tea, buttermilk and dal count.',
    perMeal: (g) => `Aim for about ${g} g at each of 3 meals, rather than all at dinner.`,
    foodsTitle: 'Protein in common foods (approximate)',
    foods: {
      dal: '1 bowl cooked dal',
      milk: '1 glass milk (250 ml)',
      egg: '1 egg',
      paneer: '50 g paneer',
      roti: '2 rotis',
      soya: '25 g soya chunks (dry)',
    },
    foodsNote: 'Most people eating a normal mixed diet get this from food. Vegetarians do well with dal, milk, curd, paneer and soya.',
    tipsTitle: 'Good to know',
    tips: [
      'Pale yellow urine means you are drinking enough. Dark yellow means drink more.',
      'Tea, buttermilk, dal, fruit and vegetables also count towards your water.',
      'Drink more in hot weather and about 500 ml more for each hour of hard exercise.',
      'ICMR advises against regular protein powders. Get protein from food first.',
      'Do not force water. Drinking far more than thirst asks for can also harm.',
    ],
    seniorTip: 'With age, thirst weakens. Drink a glass at set times, such as with each meal and tea.',
    watchTitle: 'See a doctor if',
    watch: 'you are always thirsty, pass very little urine, have swollen feet or face, foamy urine, or you lose weight without trying.',
    readMore: 'Read next',
    doctor: '🩺 Talk to a doctor online',
    doctorNote: 'A doctor can look at your whole picture: kidneys, sugar, BP, medicines and diet.',
    share: '💬 Share this free tool',
    shareMsg: (url) => `I found a free Protein and Water Check 🥛 how much protein and water you need each day, Hindi + English, and your details stay on your phone:\n${url}`,
    again: 'Check again',
    safety: 'This is a general guide for healthy adults, not a diet prescription. Needs change with kidney, liver or heart disease, diabetes, illness, pregnancy and medicines. If you are unwell or unsure, please see a doctor.',
    privacy: 'What you type stays on your phone. It is worked out right here and is never sent to ProMedicoz, never saved and never shared with anyone.',
    howTitle: 'How this is worked out',
    how: 'For protein, ICMR-NIN recommends about 0.83 g per kg of body weight a day for healthy adults. This tool gives a higher range of 1.0 to 1.2 g per kg for people aged 60 and over and for people who train or do heavy physical work. That higher range comes from general nutrition practice, not from ICMR. For water, ICMR gives no single number we could confirm, so we use the European Food Safety Authority figure of about 2.0 litres a day for women and 2.5 litres for men in total. About one fifth comes from food, which leaves about 1.6 litres of drinks for women and 2.0 litres for men. We add 0.5 litre for hot weather and 0.5 litre for hard training.',
    faqTitle: 'Frequently asked questions',
    faq: [
      { q: 'How much protein do I need a day?', a: 'ICMR-NIN suggests about 0.83 g per kg of body weight for healthy adults, so about 48 g for a 58 kg person. People over 60 and people who train hard may need somewhat more, around 1.0 to 1.2 g per kg.' },
      { q: 'Do I need protein powder?', a: 'Most people do not. The ICMR-NIN 2024 guidelines advise against regular use of protein powders and concentrates. Dal, milk, curd, eggs, paneer, soya and sprouts usually meet the need.' },
      { q: 'Is 8 glasses of water a rule?', a: 'No, it is a rough guide. Your need depends on your body, weather and activity. Pale yellow urine and normal thirst are the easiest checks.' },
      { q: 'Does tea or coffee count as water?', a: 'Mostly yes. Tea, coffee, buttermilk, soup, fruit and vegetables all add to your fluids, though plain water is the best everyday choice.' },
      { q: 'Who should not use this tool?', a: 'People with kidney or liver disease, heart failure, or a doctor-set limit on protein or fluids. Their needs are different and must come from their doctor. Children under 18 also need different advice.' },
      { q: 'Can I drink too much water?', a: 'Yes, though it is rare. Forcing large amounts beyond thirst can upset the salt balance of the body. Listen to thirst and watch your urine colour.' },
    ],
  },
  hi: {
    seoTitle: 'Protein Aur Water Calculator Hindi: Roz Kitna Chahiye? (Free)',
    seoDesc: 'Free protein aur paani calculator, ICMR-NIN ki salah par. Roz kitne gram protein aur kitne litre paani chahiye jaanein. Jaankari phone par hi rehti hai.',
    kicker: 'ProMedicoz · Free · Private',
    title: 'Protein Aur Water Check',
    subtitle: 'Roz kitna protein aur paani chahiye?',
    intro: 'ICMR-NIN ki salah par. 18 saal ya usse zyada umar ke liye. 20 second lagte hain.',
    sexLabel: 'Main hoon',
    man: 'Purush',
    woman: 'Mahila',
    pregnant: 'Pregnant / doodh pilati',
    ageLabel: 'Umar',
    adultAge: '18 se 59 saal',
    seniorAge: '60 saal ya zyada',
    weightLabel: 'Wazan (kg)',
    weightHint: 'Wazan zyada ho to wo wazan daalein jo aap paana chahte hain.',
    activityLabel: 'Roz ki activity',
    sit: 'Zyadaatar baithna (desk ya ghar)',
    active: 'Khade rehna / roz walk',
    train: 'Gym, khel ya bhaari sharirik kaam',
    climateLabel: 'Aapke yahan ka mausam',
    normal: 'Saamanya',
    hot: 'Garam aur umas',
    confirm: 'Mujhe kidney ya liver ki beemari, heart failure, ya protein ya paani par doctor ki tay ki hui limit NAHI hai.',
    confirmNote: 'Agar hai to doctor se poochhein. Yeh tool aapke liye nahi hai.',
    calc: 'Meri zaroorat dikhayein →',
    errInvalid: 'Kripya har sawaal mein ek option chunein aur wazan daalein.',
    errWeight: 'Kripya 25 se 250 kg ke beech wazan daalein.',
    errConfirm: 'Kripya confirm karne ke liye box tick karein. Kidney ya liver ki beemari, heart failure ya doctor ki limit ho to apne doctor ki salah maanein.',
    yourResult: 'Aapki roz ki zaroorat',
    proteinTitle: 'PROTEIN',
    waterTitle: 'PAANI AUR DRINKS',
    perDay: 'roz',
    atLeast: 'kam se kam',
    proteinValue: (min, max) => (min === max ? `${min} g` : `${min} se ${max} g`),
    proteinNote: (lo, hi) => (lo === hi ? `har kg wazan par ${lo} g` : `har kg wazan par ${lo} se ${hi} g`),
    pregnantProtein: 'Pregnancy aur doodh pilane ke dauran protein ki zaroorat zyada hoti hai. Apna number doctor ya dietitian se poochhein.',
    waterValue: (min, max) => (min === max ? `${min} L` : `${min} se ${max} L`),
    waterNote: (a, b) => (a === b ? `lagbhag ${a} glass roz` : `lagbhag ${a} se ${b} glass roz`),
    waterPlus: 'aur khaane ka paani alag. Chai, chaas aur dal bhi ginti mein aate hain.',
    perMeal: (g) => `3 meals mein har baar lagbhag ${g} g lein, sirf raat ko sab ek saath nahi.`,
    foodsTitle: 'Aam khaane mein protein (lagbhag)',
    foods: {
      dal: '1 katori pakki dal',
      milk: '1 glass doodh (250 ml)',
      egg: '1 anda',
      paneer: '50 g paneer',
      roti: '2 roti',
      soya: '25 g soya chunks (sookhe)',
    },
    foodsNote: 'Saamanya mishrit khaana khaane wale zyadaatar log yeh khaane se hi pa lete hain. Shakahari log dal, doodh, dahi, paneer aur soya se aasaani se pa sakte hain.',
    tipsTitle: 'Jaanne layak',
    tips: [
      'Halka peela peshab matlab aap kaafi paani pi rahe hain. Gehra peela matlab zyada piyein.',
      'Chai, chaas, dal, phal aur sabzi bhi aapke paani mein ginti mein aate hain.',
      'Garmi mein zyada piyein, aur har ghante ki tez exercise par lagbhag 500 ml aur.',
      'ICMR protein powder ko niyamit lene ke khilaaf salah deta hai. Pehle khaane se protein lein.',
      'Zabardasti paani na piyein. Pyaas se bahut zyada peena bhi nuksaan kar sakta hai.',
    ],
    seniorTip: 'Umar ke saath pyaas kam lagti hai. Har meal aur chai ke saath ek glass tay samay par piyein.',
    watchTitle: 'Doctor se milein agar',
    watch: 'aapko hamesha pyaas lagti hai, peshab bahut kam aata hai, pair ya chehre par soojan hai, jhaagdaar peshab hai, ya bina koshish wazan ghat raha hai.',
    readMore: 'Aage padhein',
    doctor: '🩺 Doctor se online baat karein',
    doctorNote: 'Doctor aapki poori tasveer dekh sakte hain: kidney, sugar, BP, dawaiyan aur khaan-paan.',
    share: '💬 Yeh free tool share karein',
    shareMsg: (url) => `Mujhe ek free Protein aur Water Check mila 🥛 roz kitna protein aur paani chahiye, Hindi + English, aur jaankari aapke phone par hi rehti hai:\n${url}`,
    again: 'Dobara check karein',
    safety: 'Yeh swasth adults ke liye ek saamanya guide hai, diet ka nuskha nahi. Kidney, liver ya dil ki beemari, diabetes, bimari, pregnancy aur dawaiyon ke saath zaroorat badal jaati hai. Tabiyat theek na ho ya shak ho to doctor se milein.',
    privacy: 'Aap jo type karte hain woh aapke phone par hi rehta hai. Hisaab yahin hota hai, ProMedicoz ko kuch nahi bheja jaata, kuch save nahi hota aur kisi ke saath share nahi hota.',
    howTitle: 'Yeh kaise nikaala jaata hai',
    how: 'Protein ke liye ICMR-NIN swasth adults ko har kg wazan par lagbhag 0.83 g roz ki salah deta hai. Yeh tool 60 saal se upar ke logon aur jo training ya bhaari sharirik kaam karte hain unke liye 1.0 se 1.2 g per kg ki ooncha range deta hai. Yeh range saamanya poshan abhyas se hai, ICMR se nahi. Paani ke liye ICMR ka koi ek number hum confirm nahi kar paaye, isliye hum European Food Safety Authority ka figure lete hain: kul lagbhag 2.0 litre mahilaon ke liye aur 2.5 litre purushon ke liye. Lagbhag paanchva hissa khaane se aata hai, to drinks mahilaon ke liye lagbhag 1.6 litre aur purushon ke liye 2.0 litre bachte hain. Garmi ke liye 0.5 litre aur tez training ke liye 0.5 litre jodte hain.',
    faqTitle: 'Aksar poochhe jaane wale sawaal',
    faq: [
      { q: 'Roz kitna protein chahiye?', a: 'ICMR-NIN swasth adults ke liye har kg wazan par lagbhag 0.83 g batata hai, yaani 58 kg ke vyakti ke liye lagbhag 48 g. 60 se upar ke log aur tez training karne wale thoda zyada, lagbhag 1.0 se 1.2 g per kg le sakte hain.' },
      { q: 'Kya protein powder zaroori hai?', a: 'Zyadaatar logon ke liye nahi. ICMR-NIN 2024 guidelines protein powder aur concentrates ko niyamit lene ke khilaaf salah deti hain. Dal, doodh, dahi, ande, paneer, soya aur ankurit anaaj aam taur par zaroorat poori kar dete hain.' },
      { q: 'Kya roz 8 glass paani ka koi niyam hai?', a: 'Nahi, yeh ek mota andaaza hai. Zaroorat aapke sharir, mausam aur activity par nirbhar karti hai. Halka peela peshab aur saamanya pyaas sabse aasaan jaanch hain.' },
      { q: 'Kya chai ya coffee paani mein ginti hai?', a: 'Zyadaatar haan. Chai, coffee, chaas, soup, phal aur sabzi sab aapke fluids mein jodte hain, par saada paani roz ke liye sabse achha vikalp hai.' },
      { q: 'Yeh tool kise use nahi karna chahiye?', a: 'Jinhe kidney ya liver ki beemari, heart failure, ya protein ya paani par doctor ki limit hai. Unki zaroorat alag hoti hai aur doctor se hi leni chahiye. 18 saal se kam bachchon ko bhi alag salah chahiye.' },
      { q: 'Kya zyada paani pi sakte hain?', a: 'Haan, par yeh kam hota hai. Pyaas se zyada zabardasti peene se sharir ka namak santulan bigad sakta hai. Pyaas sunein aur peshab ka rang dekhein.' },
    ],
  },
};
