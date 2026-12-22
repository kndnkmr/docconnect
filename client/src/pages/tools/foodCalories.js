// ============================================
// Indian Food Calorie Check — shared logic + copy
// ============================================
// The user picks what they ate (roti, dal, rice, ...) and how many servings, and
// sees the approximate calories and protein in total, next to a typical daily need.
// Nothing is stored or sent.
//
// DATA: approximate values per COMMON HOUSEHOLD SERVING (a roti, a katori of 150 g,
// a glass), rounded to the nearest 5. They follow typical values in the Indian
// Food Composition Tables (IFCT 2017) and NIN guidance, but real food varies a lot
// with oil, ghee, sugar, size and recipe, so every number is shown as "about".
// DAILY NEED: ICMR-NIN 2020 reference energy for an Indian adult: sedentary man
// about 2110 kcal, woman about 1660 kcal; moderately active man about 2710, woman
// about 2130. It is a rough guide, not a prescription. Not for children, pregnancy,
// breastfeeding or anyone on a doctor-set diet.
export const TOOL_PATH = '/tools/indian-food-calories';
// [key, kcal, protein g, en name + serving, hi name + serving, group]
const row = (key, kcal, protein, group, en, hi) => ({ key, kcal, protein, group, en, hi });
export const FOODS = [
  row('roti', 100, 3, 'bread', 'Roti / chapati (1 medium, no ghee)', 'Roti / chapati (1 medium, bina ghee)'),
  row('phulka', 80, 3, 'bread', 'Phulka (1, no oil)', 'Phulka (1, bina tel)'),
  row('paratha', 180, 4, 'bread', 'Plain paratha (1)', 'Plain paratha (1)'),
  row('alooparatha', 250, 5, 'bread', 'Aloo paratha (1)', 'Aloo paratha (1)'),
  row('puri', 100, 2, 'bread', 'Puri (1)', 'Puri (1)'),
  row('naan', 260, 7, 'bread', 'Naan (1, plain)', 'Naan (1, plain)'),
  row('bread', 70, 2.5, 'bread', 'Bread (1 slice)', 'Bread (1 slice)'),
  row('rice', 200, 4, 'rice', 'Plain rice (1 katori, 150 g cooked)', 'Plain chawal (1 katori, 150 g pakka hua)'),
  row('pulao', 230, 4, 'rice', 'Jeera rice / pulao (1 katori)', 'Jeera rice / pulao (1 katori)'),
  row('khichdi', 180, 6, 'rice', 'Dal khichdi (1 katori)', 'Dal khichdi (1 katori)'),
  row('vegbiryani', 350, 8, 'rice', 'Veg biryani (1 plate, 250 g)', 'Veg biryani (1 plate, 250 g)'),
  row('chickenbiryani', 450, 22, 'rice', 'Chicken biryani (1 plate, 250 g)', 'Chicken biryani (1 plate, 250 g)'),
  row('dalthin', 100, 6, 'curry', 'Dal, home-style (1 katori)', 'Dal, ghar jaisi (1 katori)'),
  row('daltadka', 150, 7, 'curry', 'Dal tadka / dal fry (1 katori)', 'Dal tadka / dal fry (1 katori)'),
  row('rajma', 170, 8, 'curry', 'Rajma (1 katori)', 'Rajma (1 katori)'),
  row('chole', 200, 9, 'curry', 'Chole (1 katori)', 'Chole (1 katori)'),
  row('sambar', 90, 4, 'curry', 'Sambar (1 katori)', 'Sambar (1 katori)'),
  row('sprouts', 100, 7, 'curry', 'Sprouts (1 katori)', 'Sprouts (1 katori)'),
  row('mixveg', 100, 3, 'curry', 'Mixed vegetable sabzi (1 katori)', 'Mixed sabzi (1 katori)'),
  row('aloosabzi', 130, 2, 'curry', 'Aloo sabzi (1 katori)', 'Aloo sabzi (1 katori)'),
  row('paneer', 250, 12, 'curry', 'Paneer sabzi (1 katori)', 'Paneer sabzi (1 katori)'),
  row('chickencurry', 250, 20, 'curry', 'Chicken curry (1 katori with 2 pieces)', 'Chicken curry (1 katori, 2 tukde)'),
  row('fishcurry', 180, 18, 'curry', 'Fish curry (1 katori)', 'Machhli curry (1 katori)'),
  row('eggboiled', 75, 6, 'protein', 'Boiled egg (1)', 'Ubla ande (1)'),
  row('omelette', 190, 12, 'protein', 'Omelette (2 eggs, 1 tsp oil)', 'Omelette (2 ande, 1 chammach tel)'),
  row('curd', 60, 3, 'dairy', 'Curd / dahi (1 katori, 100 g)', 'Dahi (1 katori, 100 g)'),
  row('milk', 120, 6, 'dairy', 'Toned milk (1 glass, 200 ml)', 'Toned doodh (1 glass, 200 ml)'),
  row('tea', 60, 1.5, 'dairy', 'Tea with milk and 1 tsp sugar (1 cup)', 'Doodh waali chai, 1 chammach cheeni (1 cup)'),
  row('idli', 45, 2, 'tiffin', 'Idli (1 medium)', 'Idli (1 medium)'),
  row('dosa', 130, 3, 'tiffin', 'Plain dosa (1)', 'Plain dosa (1)'),
  row('masaladosa', 250, 5, 'tiffin', 'Masala dosa (1)', 'Masala dosa (1)'),
  row('upma', 190, 4, 'tiffin', 'Upma (1 katori)', 'Upma (1 katori)'),
  row('poha', 180, 4, 'tiffin', 'Poha (1 katori)', 'Poha (1 katori)'),
  row('samosa', 260, 4, 'snack', 'Samosa (1, fried)', 'Samosa (1, tala hua)'),
  row('pakora', 250, 5, 'snack', 'Pakora (5 pieces)', 'Pakora (5 tukde)'),
  row('noodles', 310, 7, 'snack', 'Instant noodles (1 small packet)', 'Instant noodles (1 chhota packet)'),
  row('pizza', 270, 11, 'snack', 'Pizza (1 regular slice)', 'Pizza (1 regular slice)'),
  row('peanuts', 170, 7.5, 'snack', 'Roasted peanuts (1 handful, 30 g)', 'Bhune moongfali (1 mutthi, 30 g)'),
  row('almonds', 70, 2.5, 'snack', 'Almonds (10)', 'Badam (10)'),
  row('banana', 90, 1, 'fruit', 'Banana (1 medium)', 'Kela (1 medium)'),
  row('apple', 80, 0.5, 'fruit', 'Apple (1 medium)', 'Seb (1 medium)'),
  row('mango', 120, 1.5, 'fruit', 'Mango (1 medium)', 'Aam (1 medium)'),
  row('gulabjamun', 150, 2, 'sweet', 'Gulab jamun (1)', 'Gulab jamun (1)'),
  row('rasgulla', 110, 3, 'sweet', 'Rasgulla (1)', 'Rasgulla (1)'),
  row('sugar', 20, 0, 'sweet', 'Sugar (1 tsp)', 'Cheeni (1 chammach)'),
  row('ghee', 45, 0, 'fat', 'Ghee or oil (1 tsp)', 'Ghee ya tel (1 chammach)'),
  row('butter', 35, 0, 'fat', 'Butter (1 tsp)', 'Makkhan (1 chammach)'),
  row('cola', 105, 0, 'drink', 'Cold drink (1 glass, 250 ml)', 'Cold drink (1 glass, 250 ml)'),
  row('juice', 100, 0.5, 'drink', 'Packaged fruit juice (1 glass, 200 ml)', 'Packet ka juice (1 glass, 200 ml)'),
];
export const NEEDS = {
  man: { sedentary: 2110, moderate: 2710 },
  woman: { sedentary: 1660, moderate: 2130 },
};
export const STEP = 0.5;
export const MAX_SERVINGS = 10;
// plate: { [key]: servings }
export function setServings(plate, key, servings) {
  const n = Math.min(MAX_SERVINGS, Math.max(0, Math.round(Number(servings) / STEP) * STEP));
  const next = { ...plate };
  if (!(n > 0)) delete next[key]; else next[key] = n;
  return next;
}
// + goes 0 -> 1 -> 1.5 -> 2 ...; - goes back down and from 1 straight to 0.
export function nextServings(cur, dir) {
  const c = Number(cur) || 0;
  if (dir > 0) return c === 0 ? 1 : c + STEP;
  return c <= 1 ? 0 : c - STEP;
}
export function totals(plate) {
  let kcal = 0;
  let protein = 0;
  let items = 0;
  for (const f of FOODS) {
    const n = plate[f.key];
    if (n > 0) { kcal += f.kcal * n; protein += f.protein * n; items += 1; }
  }
  return { kcal: Math.round(kcal / 5) * 5, protein: Math.round(protein), items };
}
export function share(kcal, group, activity) {
  const need = (NEEDS[group] || NEEDS.woman)[activity] || NEEDS.woman.sedentary;
  return { need, pct: Math.round((kcal / need) * 100) };
}
export function matches(food, query, lang) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  return `${food.en} ${food.hi}`.toLowerCase().includes(q);
}
export const RELATED_ARTICLES = [
  'balanced-diet-healthy-eating-simple-plate-guide',
  'healthy-weight-loss-without-crash-diets-guide',
  'does-ghee-make-you-fat-desi-ghee-heart-cholesterol-pregnancy-normal-delivery-myths-guide',
  'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'diabetes-diet-what-to-eat-avoid-guide',
  'cold-drinks-soda-cola-diet-soda-health-risks-sugar-teeth-healthier-alternatives-guide',
];
export const GROUPS = {
  en: { bread: 'Roti and bread', rice: 'Rice dishes', curry: 'Dal and sabzi', protein: 'Eggs', dairy: 'Milk and curd', tiffin: 'Breakfast', snack: 'Snacks', fruit: 'Fruit', sweet: 'Sweets and sugar', fat: 'Ghee, oil, butter', drink: 'Drinks' },
  hi: { bread: 'Roti aur bread', rice: 'Chawal ke vyanjan', curry: 'Dal aur sabzi', protein: 'Ande', dairy: 'Doodh aur dahi', tiffin: 'Nashta', snack: 'Snacks', fruit: 'Phal', sweet: 'Meetha aur cheeni', fat: 'Ghee, tel, makkhan', drink: 'Peene ki cheezein' },
};
export const COPY = {
  en: {
    seoTitle: 'Indian Food Calorie Calculator — Calories in Roti, Dal, Rice and More (Free)',
    seoDesc: 'Free Indian food calorie calculator. Pick roti, rice, dal, sabzi, idli, samosa and more, set how many servings you ate, and see the total calories and protein next to a typical daily need. Nothing leaves your phone.',
    kicker: 'ProMedicoz · Free tool',
    title: 'How many calories did I eat?',
    subtitle: 'Indian food calorie calculator',
    intro: 'Tap + for each serving you ate. We add up the approximate calories and protein.',
    search: 'Search a food (roti, dal, idli...)',
    none: 'No food found. Try another name.',
    yourPlate: 'Your plate',
    empty: 'Add foods from the list below.',
    total: 'About',
    kcal: 'kcal',
    protein: 'protein',
    gram: 'g',
    servings: (n) => `${n} serving${n === 1 ? '' : 's'}`,
    clear: 'Clear plate',
    needTitle: 'Compared with a typical day',
    who: 'I am a',
    man: 'Man',
    woman: 'Woman',
    actLabel: 'Daily activity',
    sedentary: 'Mostly sitting',
    moderate: 'Moderately active',
    needLine: (pct, need) => `${pct}% of about ${need} kcal, the usual daily need for an adult like you.`,
    over: 'This is already more than a usual day’s need.',
    approx: 'Calories are approximate. Real food changes a lot with oil, ghee, sugar, portion size and recipe.',
    adults: 'For healthy adults. Children, pregnant or breastfeeding women, and people on a doctor-set diet have different needs.',
    tipsTitle: 'Simple ways to cut calories without hunger',
    tips: [
      'Oil, ghee and sugar add the most calories quickly. One extra tsp of ghee is about 45 kcal.',
      'Fill half the plate with vegetables and dal, and keep rice and roti to a fist-size portion.',
      'Cold drinks and packaged juice give about 100 kcal a glass with no fullness. Water or plain chaas is better.',
      'Fried snacks like samosa are 250 kcal each. Roasted chana or fruit is a lighter swap.',
    ],
    doctor: 'See a dietitian or physician',
    doctorNote: 'For a plan that fits your health, book a general physician.',
    safety: 'This is a rough guide for healthy adults, not a diet plan. If you have diabetes, kidney disease or other illness, or want to lose or gain weight, ask your doctor or dietitian.',
    privacy: 'What you pick is added up on your phone. Nothing is sent to ProMedicoz, saved or shared.',
    readMore: 'Read next',
    faqTitle: 'Frequently asked questions',
    howTitle: 'Where the numbers come from',
    how: 'Each food is one common household serving, such as one roti, one katori (150 g) of dal or rice, or one glass. The calories are typical values rounded to the nearest 5, in line with the Indian Food Composition Tables and NIN guidance. The daily need comes from ICMR-NIN reference values for Indian adults: about 2110 kcal for a mostly seated man and 1660 for a woman, rising to about 2710 and 2130 if moderately active.',
    faq: [
      { q: 'How many calories are in one roti?', a: 'A medium roti made from about 30 g of wheat flour has about 100 kcal without ghee. A tsp of ghee adds about 45 kcal. A paratha has about 180 kcal.' },
      { q: 'How many calories are in a katori of rice or dal?', a: 'A katori (150 g) of cooked white rice has about 200 kcal. Home-style dal has about 100 kcal and dal tadka about 150 kcal.' },
      { q: 'Why does my plate look different from the numbers?', a: 'Katori and roti sizes differ, and restaurant food has far more oil and ghee. Treat the total as a guide, not an exact number.' },
      { q: 'How many calories should I eat in a day?', a: 'ICMR-NIN suggests about 2110 kcal for a mostly seated adult man and 1660 for a woman, more if you are active. Your doctor or dietitian can set a number for your weight and health.' },
      { q: 'Do I need to count calories to lose weight?', a: 'Not always. Smaller portions of rice and roti, less sugar, ghee and fried food, more vegetables and dal, and a daily walk work for most people. Counting can help some people for a short time.' },
      { q: 'Is this for children?', a: 'No. Children, teenagers and pregnant or breastfeeding women have different needs. Ask your paediatrician or gynaecologist.' },
    ],
    shareMsg: (url) => `How many calories in roti, dal, rice, idli, samosa? 🍛 Free Indian food calorie calculator. Hindi + English, and nothing leaves your phone:\n${url}`,
  },
  hi: {
    seoTitle: 'Indian Food Calorie Calculator — Roti, Dal, Chawal Mein Kitni Calorie (Free)',
    seoDesc: 'Free Indian food calorie calculator. Roti, chawal, dal, sabzi, idli, samosa aur bahut kuch chunein, kitne serving khaye woh daalein aur dekhein kul calorie aur protein, aam roz ki zaroorat ke saath. Jaankari phone se bahar nahi jaati.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Maine kitni calorie khayi?',
    subtitle: 'Indian food calorie calculator',
    intro: 'Jitne serving khaye, utni baar + dabayein. Hum lagbhag calorie aur protein jodte hain.',
    search: 'Khana khojein (roti, dal, idli...)',
    none: 'Koi khana nahi mila. Dusra naam try karein.',
    yourPlate: 'Aapki plate',
    empty: 'Neeche ki list se khana jodein.',
    total: 'Lagbhag',
    kcal: 'kcal',
    protein: 'protein',
    gram: 'g',
    servings: (n) => `${n} serving`,
    clear: 'Plate saaf karein',
    needTitle: 'Aam din ke saath tulna',
    who: 'Main hoon',
    man: 'Purush',
    woman: 'Mahila',
    actLabel: 'Roz ki gatividhi',
    sedentary: 'Zyadatar baithe rehna',
    moderate: 'Thoda active',
    needLine: (pct, need) => `Aapke jaise adult ki roz ki lagbhag ${need} kcal ki zaroorat ka ${pct}%.`,
    over: 'Yeh pehle hi ek aam din ki zaroorat se zyada hai.',
    approx: 'Calorie lagbhag hain. Asli khana tel, ghee, cheeni, matra aur recipe se bahut badalta hai.',
    adults: 'Swasth adults ke liye. Bachchon, pregnant ya stanpaan karaane waali mahilaon aur doctor ki diet par chal rahe logon ki zaroorat alag hoti hai.',
    tipsTitle: 'Bhookh ke bina calorie kam karne ke aasaan tareeke',
    tips: [
      'Tel, ghee aur cheeni sabse jaldi calorie badhate hain. Ek chammach extra ghee lagbhag 45 kcal hai.',
      'Aadhi plate sabzi aur dal se bharein, chawal aur roti muththi bhar rakhein.',
      'Cold drink aur packet juice ke ek glass mein lagbhag 100 kcal hota hai aur pet nahi bharta. Paani ya sada chhaachh behtar hai.',
      'Samosa jaise tale snack mein 250 kcal hota hai. Bhune chane ya phal halka vikalp hain.',
    ],
    doctor: 'Dietitian ya physician se milein',
    doctorNote: 'Apni sehat ke hisaab se plan ke liye general physician book karein.',
    safety: 'Yeh swasth adults ke liye ek mota andaza hai, diet plan nahi. Diabetes, kidney ya koi aur bimari ho, ya wazan ghatana ya badhana ho, to doctor ya dietitian se poochein.',
    privacy: 'Jo aap chunte hain woh phone par hi jodta hai. ProMedicoz ko nahi bheja jaata, save ya share nahi hota.',
    readMore: 'Aage padhein',
    faqTitle: 'Aksar pooche jaane waale sawaal',
    howTitle: 'Yeh numbers kahan se aate hain',
    how: 'Har khana ek aam ghar ka serving hai, jaise ek roti, ek katori (150 g) dal ya chawal, ya ek glass. Calorie typical value hain jo 5 ke paas round ki gayi hain, Indian Food Composition Tables aur NIN guidance ke mutabik. Roz ki zaroorat ICMR-NIN ke Indian adults ke reference value se hai: zyadatar baithe rehne waale purush ke liye lagbhag 2110 kcal aur mahila ke liye 1660, aur thoda active hone par lagbhag 2710 aur 2130.',
    faq: [
      { q: 'Ek roti mein kitni calorie hoti hai?', a: 'Lagbhag 30 g gehu ke aate ki ek medium roti mein bina ghee ke lagbhag 100 kcal hota hai. Ek chammach ghee lagbhag 45 kcal jodta hai. Ek paratha lagbhag 180 kcal ka hota hai.' },
      { q: 'Ek katori chawal ya dal mein kitni calorie hoti hai?', a: 'Ek katori (150 g) pake safed chawal mein lagbhag 200 kcal hota hai. Ghar ki dal mein lagbhag 100 kcal aur dal tadka mein lagbhag 150 kcal.' },
      { q: 'Meri plate numbers se alag kyun lagti hai?', a: 'Katori aur roti ka size alag hota hai, aur restaurant ke khane mein tel aur ghee kaafi zyada hota hai. Kul ko ek andaza maanein, sahi number nahi.' },
      { q: 'Roz kitni calorie khani chahiye?', a: 'ICMR-NIN zyadatar baithe rehne waale adult purush ke liye lagbhag 2110 kcal aur mahila ke liye 1660 kehta hai, active hone par zyada. Aapke wazan aur sehat ke hisaab se doctor ya dietitian number tay kar sakte hain.' },
      { q: 'Kya wazan ghatane ke liye calorie ginni zaroori hai?', a: 'Hamesha nahi. Chawal aur roti kam, cheeni, ghee aur tale khane kam, zyada sabzi aur dal, aur roz paidal chalna zyadatar logon ke liye kaam karta hai. Kuch logon ko thode samay ke liye ginna madad karta hai.' },
      { q: 'Kya yeh bachchon ke liye hai?', a: 'Nahi. Bachchon, kishoron aur pregnant ya stanpaan karaane waali mahilaon ki zaroorat alag hoti hai. Apne bachchon ke doctor ya gynaecologist se poochein.' },
    ],
    shareMsg: (url) => `Roti, dal, chawal, idli, samosa mein kitni calorie? 🍛 Free Indian food calorie calculator. Hindi + English, aur jaankari phone se bahar nahi jaati:\n${url}`,
  },
};
