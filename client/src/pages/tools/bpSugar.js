// ============================================
// BP and Sugar Check — shared logic + copy
// ============================================
// Adults only. The user types a blood pressure (top and bottom number) or a
// blood sugar (fasting, 2 hours after a meal, random, or HbA1c) and sees which
// range it falls in and what to do next. Nothing is stored or sent.
//
// MEDICAL BASIS (widely used cut-offs, in mg/dL and mmHg):
//  Blood pressure (clinic readings): under 120/80 normal; 120-129 with bottom
//   under 80 "raised"; 130-139 or 80-89 "high-normal / early high"; 140/90 and
//   above = hypertension range (India's guidelines use 140/90); 180/120 and
//   above = crisis; under 90 or 60 = low.
//  Blood sugar (ADA / ICMR): fasting under 100 normal, 100-125 prediabetes range,
//   126 and above diabetes range; 2 hours after food under 140 normal, 140-199
//   prediabetes range, 200 and above diabetes range; HbA1c under 5.7% normal,
//   5.7-6.4% prediabetes range, 6.5% and above diabetes range. A diagnosis needs a
//   repeat test or a doctor, so the page says "in the diabetes range", never "you have".
//  People who already have diabetes are shown the usual treatment targets
//   (fasting 80-130, after meals under 180, HbA1c under 7%).
//  Under 70 mg/dL is low sugar; under 54 is severe.
export const TOOL_PATH = '/tools/bp-sugar-check';
export function num(v) {
  if (v === '' || v == null) return NaN;
  return Number(v);
}
export function bpCategory(sys, dia) {
  if (!(sys >= 60 && sys <= 260) || !(dia >= 30 && dia <= 160)) return { error: 'range' };
  if (sys <= dia) return { error: 'order' };
  if (sys >= 180 || dia >= 120) return { cat: 'crisis' };
  if (sys >= 140 || dia >= 90) return { cat: 'high' };
  if (sys >= 130 || dia >= 80) return { cat: 'early' };
  if (sys >= 120) return { cat: 'raised' };
  if (sys < 90 || dia < 60) return { cat: 'low' };
  return { cat: 'normal' };
}
export const SUGAR_TYPES = ['fasting', 'after', 'random', 'hba1c'];
export function sugarCategory(type, value, hasDiabetes = false) {
  const v = value;
  if (!SUGAR_TYPES.includes(type)) return { error: 'type' };
  if (type === 'hba1c') {
    if (!(v >= 3 && v <= 18)) return { error: 'range' };
    if (hasDiabetes) return { cat: v < 7 ? 'inTarget' : v < 9 ? 'aboveTarget' : 'wellAbove' };
    if (v < 5.7) return { cat: 'normal' };
    if (v < 6.5) return { cat: 'pre' };
    return { cat: v >= 10 ? 'diabVeryHigh' : 'diab' };
  }
  if (!(v >= 20 && v <= 700)) return { error: 'range' };
  if (v < 54) return { cat: 'severeLow' };
  if (v < 70) return { cat: 'low' };
  if (v >= 300) return { cat: 'veryHigh' };
  if (hasDiabetes) {
    if (type === 'fasting') return { cat: v <= 130 ? 'inTarget' : v < 180 ? 'aboveTarget' : 'wellAbove' };
    if (type === 'after') return { cat: v < 180 ? 'inTarget' : v < 250 ? 'aboveTarget' : 'wellAbove' };
    return { cat: v < 180 ? 'inTarget' : v < 250 ? 'aboveTarget' : 'wellAbove' };
  }
  if (type === 'fasting') return { cat: v < 100 ? 'normal' : v < 126 ? 'pre' : 'diab' };
  if (type === 'after') return { cat: v < 140 ? 'normal' : v < 200 ? 'pre' : 'diab' };
  return { cat: v < 140 ? 'normal' : v < 200 ? 'pre' : 'diab' }; // random
}
export const RELATED_ARTICLES = [
  'diabetes-tests-hba1c-fasting-sugar-explained-guide',
  'prediabetes-warning-stage-reverse-guide',
  'diabetes-diet-what-to-eat-avoid-guide',
  'low-blood-sugar-hypoglycemia-symptoms-what-to-do-15-15-rule-diabetes-causes-guide',
  'silent-signs-high-blood-sugar',
  'normal-blood-pressure-by-age-chart-children-adults-elderly-bp-kitna-hona-chahiye-guide',
  'high-bp-the-silent-killer',
];
const TIPS_BP = {
  en: ['Sit quietly for 5 minutes, back supported, feet on the floor, arm at heart level.', 'No tea, coffee, smoking or exercise for 30 minutes before.', 'Take 2 readings, 1 minute apart, and write the average.', 'A diagnosis needs readings on different days, not one reading.'],
  hi: ['5 minute shaant baithein, peeth ko sahaara dein, pair zameen par, haath dil ke star par.', 'Naapne se 30 minute pehle chai, coffee, dhoomrapaan ya vyayaam nahi.', '1 minute ke antar par 2 baar naapein aur average likhein.', 'Bimari tay karne ke liye alag-alag dino ki readings chahiye, ek reading nahi.'],
};
export const TIPS = TIPS_BP;
export const COPY = {
  en: {
    seoTitle: 'BP and Sugar Checker — Is My Blood Pressure or Sugar Normal? Free',
    seoDesc: 'Free BP and blood sugar checker for adults. Enter your blood pressure, fasting sugar, sugar after food or HbA1c and see which range it is in and what to do next. Private: nothing leaves your phone.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Is my BP or sugar normal?',
    subtitle: 'Blood pressure and blood sugar check for adults',
    intro: 'Type the reading from your machine or lab report. We show the range it falls in and what to do next.',
    tabBp: 'Blood pressure',
    tabSugar: 'Blood sugar',
    sys: 'Top number (systolic)',
    dia: 'Bottom number (diastolic)',
    bpHint: 'Example: 128 and 82 (written 128/82)',
    sugarType: 'Which reading is it?',
    types: { fasting: 'Fasting (8 hours no food)', after: '2 hours after a meal', random: 'Random (any time)', hba1c: 'HbA1c (3-month average)' },
    sugarValue: 'Reading',
    unitMg: 'mg/dL',
    unitPct: '%',
    hasDiabetes: 'I already have diabetes and take treatment',
    adultOnly: 'This tool is for adults (18 and above). It is not for children or pregnant women, who have different limits.',
    calc: 'Check →',
    errRange: 'This number looks unusual. Please check it and type it again.',
    errOrder: 'The top number must be higher than the bottom number.',
    errEmpty: 'Please enter the numbers.',
    yourResult: 'Your result',
    cats: {
      normal: 'Normal',
      raised: 'Slightly raised',
      early: 'High-normal, early high',
      high: 'In the high BP range',
      crisis: 'Very high. Needs care now',
      low: 'Low',
      pre: 'In the prediabetes range',
      diab: 'In the diabetes range',
      diabVeryHigh: 'Very high, in the diabetes range',
      veryHigh: 'Very high sugar',
      severeLow: 'Very low sugar. Act now',
      inTarget: 'Within the usual treatment target',
      aboveTarget: 'Above the usual target',
      wellAbove: 'Well above the usual target',
    },
    advice: {
      bp_normal: 'Your BP is in the healthy range. Keep salt low, stay active and check it at least once a year.',
      bp_raised: 'Slightly raised. Cut down salt, walk daily, keep weight healthy and re-check in a few weeks.',
      bp_early: 'This is above ideal. Repeat the reading on 2 or 3 different days. Lifestyle changes help, and a doctor visit is sensible, especially with diabetes, heart or kidney disease, or a family history.',
      bp_high: 'This is in the high BP range. One reading does not make the diagnosis, but please see a doctor in the next few days with 3 to 5 readings from different days. Do not start or stop medicines on your own.',
      bp_crisis: 'Rest for 5 minutes and measure again. If it is still this high, call your doctor today. If you also have chest pain, trouble breathing, weakness or numbness on one side, confusion, trouble speaking or a sudden severe headache, go to the hospital now.',
      bp_low: 'Low readings can be normal for some people. If you feel dizzy, faint, very weak or have blurred vision, drink fluids, sit down and see a doctor. Go to the hospital if you faint or feel confused.',
      sg_normal: 'This is in the normal range. Keep eating well and staying active. Get tested at least once every 1 to 3 years if you are over 30 or have risk factors.',
      sg_pre: 'This is in the prediabetes range, which is the stage where lifestyle change can turn things around. Please get a repeat test and see a doctor. Walk after meals, cut sweets and refined flour, and lose a little weight if you carry extra.',
      sg_diab: 'This is in the diabetes range. One reading is not a diagnosis, but please see a doctor in the next few days for a repeat test and a plan. Do not start or stop medicine on your own.',
      sg_diabVeryHigh: 'This is very high. Please see a doctor today or tomorrow. Do not wait.',
      sg_veryHigh: 'Sugar at 300 or more needs a doctor today. If you are also vomiting, very thirsty, drowsy, breathing fast or confused, go to the hospital now.',
      sg_low: 'Sugar under 70 is low. If you feel shaky, sweaty or dizzy, take 15 g of fast sugar now, such as 3 teaspoons of sugar in water or half a glass of juice, then re-check in 15 minutes. If you take diabetes medicine or insulin, tell your doctor.',
      sg_severeLow: 'Sugar under 54 is very low. Take fast sugar now (3 to 4 teaspoons of sugar in water). If the person is drowsy, confused or cannot swallow, do not give anything by mouth and take them to the hospital at once.',
      sg_inTarget: 'This is within the usual target for people on treatment. Keep taking medicines as advised and keep up your routine.',
      sg_aboveTarget: 'This is above target. Note your meals and medicines for the last few days and show the readings to your doctor at the next visit.',
      sg_wellAbove: 'This is well above target. Please contact your doctor in the next day or two to review the treatment.',
    },
    nextTitle: 'Next steps',
    tipsTitle: 'To measure BP correctly',
    seeDoc: 'See a general physician',
    seeDocNote: 'Book online or in person.',
    emergency: 'Call 108 or go to the nearest hospital for chest pain, trouble breathing, fainting, one-sided weakness, trouble speaking or confusion.',
    again: 'Check another reading',
    safety: 'This tool shows ranges and general advice. It cannot diagnose or replace a doctor. A diagnosis of high BP or diabetes needs repeat readings and a doctor’s review.',
    privacy: 'What you type is worked out on your phone and is never sent to ProMedicoz, saved or shared.',
    readMore: 'Read next',
    faqTitle: 'Frequently asked questions',
    howTitle: 'How the ranges are set',
    how: 'Blood pressure: under 120/80 is normal, 130/80 and above is above ideal, and 140/90 and above is the high BP range used in India. 180/120 and above is an emergency range. Blood sugar: for people without diabetes, fasting under 100, 2 hours after food under 140 and HbA1c under 5.7% are normal. Fasting 126, after food 200 or HbA1c 6.5% and above are the diabetes range, and the values in between are the prediabetes range. People already on treatment are shown the usual targets: fasting 80 to 130, after meals under 180 and HbA1c under 7%.',
    faq: [
      { q: 'What is a normal BP for an adult?', a: 'Under 120/80 mmHg is normal. Between 120/80 and 139/89 is above ideal and worth watching. From 140/90, doctors in India call it high blood pressure, once confirmed on repeat readings.' },
      { q: 'My BP is high only at the clinic. Does it count?', a: 'Some people have a higher reading at the clinic from nervousness, which is called white-coat effect. Home readings are useful. A home average of 135/85 or more is treated like 140/90 at the clinic. Show your doctor a few days of readings.' },
      { q: 'What is a normal fasting sugar?', a: 'Under 100 mg/dL after 8 hours without food. From 100 to 125 is prediabetes, and 126 or more is in the diabetes range, confirmed on a repeat test.' },
      { q: 'What is HbA1c?', a: 'HbA1c shows your average blood sugar over about 3 months. Under 5.7% is normal, 5.7 to 6.4% is prediabetes and 6.5% or more is in the diabetes range.' },
      { q: 'Can I stop my medicine if the reading is normal?', a: 'No. A normal reading on medicine usually means the medicine is working. Never stop or change BP or diabetes medicines without your doctor.' },
      { q: 'Is it OK to use this for a child or in pregnancy?', a: 'No. Children and pregnant women have different limits, so please ask your doctor.' },
    ],
    shareMsg: (url) => `Is my BP or sugar normal? 🩺 Free BP and sugar checker. Hindi + English, and the details stay on your phone:\n${url}`,
  },
  hi: {
    seoTitle: 'BP Aur Sugar Checker — Kya Mera BP Ya Sugar Normal Hai? Free',
    seoDesc: 'Adults ke liye free BP aur blood sugar checker. BP, fasting sugar, khaane ke baad sugar ya HbA1c daalein aur dekhein woh kis range mein hai aur aage kya karein. Private: jaankari phone se bahar nahi jaati.',
    kicker: 'ProMedicoz · Free tool',
    title: 'Kya mera BP ya sugar normal hai?',
    subtitle: 'Adults ke liye BP aur blood sugar check',
    intro: 'Apni machine ya lab report ki reading daalein. Hum batate hain woh kis range mein hai aur aage kya karein.',
    tabBp: 'Blood pressure',
    tabSugar: 'Blood sugar',
    sys: 'Upar ka number (systolic)',
    dia: 'Neeche ka number (diastolic)',
    bpHint: 'Jaise: 128 aur 82 (128/82 likha jaata hai)',
    sugarType: 'Yeh kaunsi reading hai?',
    types: { fasting: 'Fasting (8 ghante kuch nahi khaya)', after: 'Khaane ke 2 ghante baad', random: 'Random (kisi bhi samay)', hba1c: 'HbA1c (3 mahine ka average)' },
    sugarValue: 'Reading',
    unitMg: 'mg/dL',
    unitPct: '%',
    hasDiabetes: 'Mujhe pehle se diabetes hai aur ilaaj chal raha hai',
    adultOnly: 'Yeh tool adults (18 saal ya zyada) ke liye hai. Bachchon aur pregnant mahilaon ke liye limits alag hoti hain, unke liye nahi.',
    calc: 'Check karein →',
    errRange: 'Yeh number alag lag raha hai. Kripya dekhkar dobara likhein.',
    errOrder: 'Upar ka number neeche ke number se bada hona chahiye.',
    errEmpty: 'Kripya numbers daalein.',
    yourResult: 'Aapka result',
    cats: {
      normal: 'Normal',
      raised: 'Thoda badha hua',
      early: 'High-normal, shuruaati high',
      high: 'High BP ki range mein',
      crisis: 'Bahut high. Abhi dhyaan chahiye',
      low: 'Kam',
      pre: 'Prediabetes ki range mein',
      diab: 'Diabetes ki range mein',
      diabVeryHigh: 'Bahut high, diabetes ki range mein',
      veryHigh: 'Sugar bahut high',
      severeLow: 'Sugar bahut kam. Abhi kadam uthayein',
      inTarget: 'Ilaaj ke usual target ke andar',
      aboveTarget: 'Usual target se upar',
      wellAbove: 'Usual target se kaafi upar',
    },
    advice: {
      bp_normal: 'Aapka BP healthy range mein hai. Namak kam rakhein, active rahein aur saal mein kam se kam ek baar check karein.',
      bp_raised: 'Thoda badha hua. Namak kam karein, roz paidal chalein, wazan theek rakhein aur kuch hafton mein dobara check karein.',
      bp_early: 'Yeh ideal se upar hai. Reading 2-3 alag dino mein dobara lein. Lifestyle badlaav se fayda hota hai, aur doctor se milna samajhdaari hai, khaaskar agar diabetes, dil ya kidney ki bimari ya parivaar mein history ho.',
      bp_high: 'Yeh high BP ki range mein hai. Ek reading se bimari tay nahi hoti, par kripya agle kuch dino mein alag-alag dino ki 3 se 5 readings lekar doctor ko dikhayein. Apne se dawa shuru ya band na karein.',
      bp_crisis: '5 minute araam karke dobara naapein. Phir bhi itna high ho to aaj hi doctor ko phone karein. Agar saath mein seene mein dard, saans lene mein dikkat, kamzori ya ek taraf sunn hona, confusion, bolne mein dikkat ya achanak tez sir dard ho to turant hospital jaayein.',
      bp_low: 'Kuch logon mein kam reading normal ho sakti hai. Agar chakkar, behoshi jaisa lage, bahut kamzori ho ya dhundhla dikhe to paani ya liquid peekar baith jaayein aur doctor ko dikhayein. Behosh ho jaayein ya confusion ho to hospital jaayein.',
      sg_normal: 'Yeh normal range mein hai. Achha khaate rahein aur active rahein. 30 se upar ya risk factor ho to 1 se 3 saal mein ek baar jaanch karayein.',
      sg_pre: 'Yeh prediabetes ki range hai, yaani woh stage jahan lifestyle badal kar halaat palat sakte hain. Kripya dobara jaanch karayein aur doctor ko dikhayein. Khaane ke baad chalein, meetha aur maida kam karein aur wazan zyada ho to thoda kam karein.',
      sg_diab: 'Yeh diabetes ki range mein hai. Ek reading nidaan nahi hai, par kripya agle kuch dino mein dobara jaanch aur plan ke liye doctor ko dikhayein. Apne se dawa shuru ya band na karein.',
      sg_diabVeryHigh: 'Yeh bahut high hai. Kripya aaj ya kal doctor ko dikhayein. Intezaar na karein.',
      sg_veryHigh: '300 ya usse zyada sugar mein aaj doctor ko dikhana zaroori hai. Saath mein ulti, bahut pyaas, ghabrahat, tez saans ya confusion ho to turant hospital jaayein.',
      sg_low: '70 se kam sugar low hai. Kaampna, paseena ya chakkar lage to abhi 15 g tez sugar lein, jaise paani mein 3 chammach cheeni ya aadha glass juice, aur 15 minute baad dobara naapein. Diabetes ki dawa ya insulin lete hain to doctor ko batayein.',
      sg_severeLow: '54 se kam sugar bahut kam hai. Abhi tez sugar lein (paani mein 3-4 chammach cheeni). Agar vyakti sust, confused ho ya nigal na paaye to munh se kuch na dein aur turant hospital le jaayein.',
      sg_inTarget: 'Yeh ilaaj par chal rahe logon ke usual target ke andar hai. Dawa salah ke mutabik lete rahein aur routine banaye rakhein.',
      sg_aboveTarget: 'Yeh target se upar hai. Pichhle kuch dino ka khana aur dawa note karein aur agli visit par readings doctor ko dikhayein.',
      sg_wellAbove: 'Yeh target se kaafi upar hai. Kripya ek-do din mein doctor se sampark karke ilaaj ki samiksha karayein.',
    },
    nextTitle: 'Aage kya karein',
    tipsTitle: 'BP sahi se kaise naapein',
    seeDoc: 'General physician se milein',
    seeDocNote: 'Online ya saamne book karein.',
    emergency: 'Seene mein dard, saans mein dikkat, behoshi, ek taraf kamzori, bolne mein dikkat ya confusion ho to 108 par phone karein ya paas ke hospital jaayein.',
    again: 'Dusri reading check karein',
    safety: 'Yeh tool range aur aam salah dikhata hai. Yeh nidaan nahi kar sakta aur doctor ki jagah nahi le sakta. High BP ya diabetes ka nidaan dobara readings aur doctor ki jaanch se hota hai.',
    privacy: 'Jo aap likhte hain woh aapke phone par hi nikalta hai, ProMedicoz ko nahi bheja jaata, save ya share nahi hota.',
    readMore: 'Aage padhein',
    faqTitle: 'Aksar pooche jaane waale sawaal',
    howTitle: 'Range kaise tay hoti hai',
    how: 'Blood pressure: 120/80 se kam normal hai, 130/80 aur upar ideal se zyada hai, aur 140/90 ya upar Bharat mein high BP ki range maani jaati hai. 180/120 ya upar emergency range hai. Blood sugar: bina diabetes waalon ke liye fasting 100 se kam, khaane ke 2 ghante baad 140 se kam aur HbA1c 5.7% se kam normal hai. Fasting 126, khaane ke baad 200 ya HbA1c 6.5% aur upar diabetes ki range hai, beech ke value prediabetes ki range hain. Jo log ilaaj par hain unhe usual target dikhaye jaate hain: fasting 80 se 130, khaane ke baad 180 se kam aur HbA1c 7% se kam.',
    faq: [
      { q: 'Adult ke liye normal BP kitna hota hai?', a: '120/80 mmHg se kam normal hai. 120/80 se 139/89 ke beech ideal se upar hai aur dhyaan dene layak hai. 140/90 se Bharat mein doctor ise high blood pressure kehte hain, jab dobara readings se pushti ho jaye.' },
      { q: 'Mera BP sirf clinic mein high aata hai. Kya yeh ginti mein aata hai?', a: 'Kuch logon ki reading clinic mein ghabrahat se zyada aati hai, ise white-coat effect kehte hain. Ghar ki readings kaam aati hain. Ghar ka average 135/85 ya zyada clinic ke 140/90 jaisa maana jaata hai. Doctor ko kuch dino ki readings dikhayein.' },
      { q: 'Normal fasting sugar kitna hota hai?', a: '8 ghante kuch na khane ke baad 100 mg/dL se kam. 100 se 125 prediabetes hai, aur 126 ya zyada diabetes ki range hai, jo dobara jaanch se confirm hoti hai.' },
      { q: 'HbA1c kya hai?', a: 'HbA1c lagbhag 3 mahine ka average blood sugar dikhata hai. 5.7% se kam normal, 5.7 se 6.4% prediabetes aur 6.5% ya zyada diabetes ki range hai.' },
      { q: 'Reading normal aaye to kya dawa band kar sakte hain?', a: 'Nahi. Dawa par normal reading ka matlab aam taur par dawa kaam kar rahi hai. BP ya diabetes ki dawa doctor ke bina kabhi band ya badli na karein.' },
      { q: 'Kya yeh bachche ya pregnancy mein use kar sakte hain?', a: 'Nahi. Bachchon aur pregnant mahilaon ki limits alag hoti hain, kripya doctor se poochein.' },
    ],
    shareMsg: (url) => `Kya mera BP ya sugar normal hai? 🩺 Free BP aur sugar checker. Hindi + English, aur jaankari aapke phone par hi rehti hai:\n${url}`,
  },
};
