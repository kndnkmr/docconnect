// ============================================
// Where to surface the free tools (due date + ovulation)
// ============================================
// Kept tiny and separate from dueDate.js / ovulation.js (which carry all the
// tools' copy) so that Home / BlogArticle / SpecializationPage can import this
// without pulling the tools' text into their bundles.

export const DUE_DATE_PATH = '/tools/due-date-calculator';
export const dueDatePath = (lang) => (lang === 'hi' ? `${DUE_DATE_PATH}/hi` : DUE_DATE_PATH);

export const OVULATION_PATH = '/tools/ovulation-calculator';
export const ovulationPath = (lang) => (lang === 'hi' ? `${OVULATION_PATH}/hi` : OVULATION_PATH);

export const REPORT_PATH = '/tools/blood-report';
export const reportPath = (lang) => (lang === 'hi' ? `${REPORT_PATH}/hi` : REPORT_PATH);

// Lab-test articles that show the "Understand your report" card.
export const REPORT_ARTICLE_SLUGS = new Set([
  'widal-test-typhoid-report-meaning-guide',
  'thyroid-test-tsh-t3-t4-report-meaning-guide',
  'understanding-blood-test-report-cbc-guide',
  'blood-tests-explained-which-test-for-what-guide',
  'iron-deficiency-anaemia-women-guide',
  'anaemia-tiredness-weakness-causes-guide',
  'thyroid-explained-hypo-hyper-guide',
  'diabetes-tests-hba1c-fasting-sugar-explained-guide',
  'prediabetes-warning-stage-reverse-guide',
  'silent-signs-high-blood-sugar',
  'diabetes-thyroid-endocrinologist',
  'vitamin-d-deficiency-india-guide',
  'vitamin-b12-deficiency-symptoms-causes-guide',
  'dengue-mosquito-fever-warning-signs-guide',
]);

export const WEIGHT_PATH = '/tools/healthy-weight-check';
export const weightPath = (lang) => (lang === 'hi' ? `${WEIGHT_PATH}/hi` : WEIGHT_PATH);
// Weight / fitness / metabolic articles that show the "Check your weight" card.
export const WEIGHT_ARTICLE_SLUGS = new Set([
  'belly-fat-metabolic-health-india',
  'understanding-obesity-bmi-health-guide',
  'healthy-weight-loss-without-crash-diets-guide',
  'walking-for-health-simplest-exercise-guide',
  'exercise-for-beginners-how-much-getting-started-guide',
  'simple-home-workouts-no-gym-equipment-guide',
  'prediabetes-warning-stage-reverse-guide',
  'losing-weight-without-trying-causes-when-to-worry-guide',
  'strength-training-for-beginners-muscle-health-at-home-guide',
  'poor-sleep-and-weight-gain-why-short-sleep-makes-you-hungrier-guide',
  'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide',
  'exercise-with-diabetes-high-bp-heart-disease-safe-guide',
]);
export const VACCINE_PATH = '/tools/vaccination-schedule';
export const vaccinePath = (lang) => (lang === 'hi' ? `${VACCINE_PATH}/hi` : VACCINE_PATH);

// Baby / child-health articles that show the "Baby's vaccine dates" card.
export const BABY_ARTICLE_SLUGS = new Set([
  'baby-weight-height-chart-by-month-guide',
  'baby-poop-colour-what-is-normal-guide',
  'fever-after-vaccination-baby-what-to-do-guide',
  'childhood-vaccines-schedule-why-they-matter-guide',
  'new-parent-baby-first-year-health-guide',
  'newborn-baby-common-concerns-guide',
  'newborn-jaundice-yellow-baby-when-to-worry-guide',
  'teething-in-babies-signs-soothing-what-to-avoid-guide',
  'fever-in-children-when-to-worry-guide',
  'child-sick-when-to-see-pediatrician',
  'diarrhoea-vomiting-in-children-ors-care-guide',
  'measles-khasra-children-symptoms-vaccine-guide',
  'mumps-swollen-cheeks-jaw-children-vaccine-guide',
  'whooping-cough-pertussis-severe-cough-babies-vaccine-guide',
]);

// Pregnancy articles that show the "Pregnant? Find your due date" card.
export const PREGNANCY_ARTICLE_SLUGS = new Set([
  'labour-pain-signs-true-vs-false-labour-guide',
  'anaemia-in-pregnancy-low-haemoglobin-guide',
  'pregnancy-week-by-week-baby-growth-guide',
  'early-pregnancy-signs-first-trimester-care-guide',
  'pregnancy-diet-nutrition-trimester-guide',
  'pregnancy-scans-ultrasound-what-to-expect-guide',
  'antenatal-care-pregnancy-checkups-what-to-expect-guide',
  'vaccines-in-pregnancy-what-is-recommended-guide',
  'gestational-diabetes-pregnancy-sugar-guide',
  'when-to-visit-a-gynaecologist',
]);

// Period / fertility articles that show the "Find your fertile days" card.
// (Deliberately not the puberty, menopause or contraception articles.)
export const CYCLE_ARTICLE_SLUGS = new Set([
  'implantation-bleeding-vs-period-difference-guide',
  'ovulation-fertile-days-when-can-you-get-pregnant-guide',
  'trying-to-conceive-fertility-basics-guide',
  'irregular-periods-menstrual-cycle-basics-guide',
  'pcos-pcod-irregular-periods-guide',
  'pms-premenstrual-syndrome-symptoms-relief-guide',
  'painful-periods-cramps-relief-guide',
  'heavy-periods-menorrhagia-causes-relief-guide',
  'menstrual-hygiene-period-products-guide',
]);

const matches = (terms) => (text) => {
  const q = String(text || '').toLowerCase();
  return q.length > 2 && terms.some((t) => q.includes(t));
};

// Does a home-search query look pregnancy-related? (English, Hinglish incl.
// common misspellings, and Devanagari.) Used to show the due-date suggestion.
export const isPregnancyQuery = matches([
  'pregnan', 'pregnen', 'pregnent', 'pragnan', 'garbh', 'due date',
  'period late', 'periods late', 'period miss', 'missed period', 'period nahi aaya',
  'periods nahi aaye', 'mahina nahi aaya', 'mahwari nahi',
  'गर्भ', 'प्रेग्नेंसी', 'प्रेगनेंसी', 'पीरियड नहीं', 'माहवारी नहीं', 'महीना नहीं आया',
]);

// Does it look like cycle / fertility tracking? Used for the ovulation suggestion.
export const isCycleQuery = matches([
  'ovulat', 'ovulaton', 'fertile', 'fertility', 'conceiv', 'baby plan', 'trying for baby',
  'period kab', 'periods kab', 'next period', 'period date', 'period cycle', 'menstrual cycle',
  'irregular period', 'mahwari kab',
  'ओव्यूलेशन', 'पीरियड कब', 'अगला पीरियड', 'माहवारी कब',
]);

// Does it look like a baby-vaccine search? Used for the vaccine suggestion.
export const isVaccineQuery = matches([
  'vaccin', 'vacin', 'vaccen', 'immuniz', 'immunis', 'teeka', 'teeke', 'tikakaran', 'teekakaran',
  'tika kab', 'tika lag', 'tike lag', 'bcg', 'polio', 'pentavalent', 'rotavirus',
  'टीका', 'टीके', 'टीकाकरण', 'वैक्सीन', 'पोलियो',
]);

// Does it look like a lab-report search? Used for the Report Samjhao suggestion.
export const isReportQuery = matches([
  'report', 'cbc', 'blood test', 'haemoglobin', 'hemoglobin', 'hb level', 'platelet', 'wbc',
  'tsh', 'thyroid test', 'thyroid report', 'hba1c', 'a1c', 'sugar test', 'sugar report', 'fasting sugar',
  'vitamin d', 'vit d', 'b12', 'lab test', 'samjhao',
  'रिपोर्ट', 'खून की जांच', 'हीमोग्लोबिन', 'प्लेटलेट', 'शुगर टेस्ट', 'थायराइड',
]);
export const PROTEIN_WATER_PATH = '/tools/protein-water-check';
export const proteinWaterPath = (lang) => (lang === 'hi' ? `${PROTEIN_WATER_PATH}/hi` : PROTEIN_WATER_PATH);
// Protein / water / nutrition articles that show the "Protein and Water Check" card.
export const PROTEIN_WATER_ARTICLE_SLUGS = new Set([
  'protein-how-much-do-you-need-guide',
  'plant-protein-vegetarian-sources-how-to-get-enough-guide',
  'how-much-water-hydration-myths',
  'best-morning-drinks-warm-water-detox-myths-guide',
  'strength-training-for-beginners-muscle-health-at-home-guide',
  'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide',
]);

// ---- Newer tools (baby growth, kick counter, check-up calendar, period tracker, BP and sugar) ----
export const GROWTH_PATH = '/tools/baby-growth-check';
export const growthPath = (lang) => (lang === 'hi' ? `${GROWTH_PATH}/hi` : GROWTH_PATH);
export const GROWTH_ARTICLE_SLUGS = new Set([
  'baby-weight-height-chart-by-month-guide',
  'starting-solid-foods-baby-6-months-first-foods-guide',
  'speech-delay-late-talking-child-guide',
  'worms-in-children-deworming-signs-prevention-guide',
  'baby-sleep-how-much-safe-sleep-routine-guide',
]);
export const KICK_PATH = '/tools/kick-counter';
export const kickPath = (lang) => (lang === 'hi' ? `${KICK_PATH}/hi` : KICK_PATH);
export const KICK_ARTICLE_SLUGS = new Set([
  'baby-movements-in-pregnancy-kick-count-guide',
  'labour-pain-signs-true-vs-false-labour-guide',
]);
export const CHECKUP_PATH = '/tools/pregnancy-checkup-calendar';
export const checkupPath = (lang) => (lang === 'hi' ? `${CHECKUP_PATH}/hi` : CHECKUP_PATH);
export const CHECKUP_ARTICLE_SLUGS = new Set([
  'antenatal-care-pregnancy-checkups-what-to-expect-guide',
  'pregnancy-scans-ultrasound-what-to-expect-guide',
  'vaccines-in-pregnancy-what-is-recommended-guide',
  'folic-acid-before-pregnancy-when-how-much-guide',
]);
export const PERIOD_PATH = '/tools/period-tracker';
export const periodPath = (lang) => (lang === 'hi' ? `${PERIOD_PATH}/hi` : PERIOD_PATH);
export const PERIOD_ARTICLE_SLUGS = new Set([
  'period-late-not-pregnant-reasons-guide',
  'pcos-diet-indian-food-plan-what-to-eat-guide',
]);
export const BPSUGAR_PATH = '/tools/bp-sugar-check';
export const bpSugarPath = (lang) => (lang === 'hi' ? `${BPSUGAR_PATH}/hi` : BPSUGAR_PATH);
export const BPSUGAR_ARTICLE_SLUGS = new Set([
  'high-bp-the-silent-killer',
  'normal-blood-pressure-by-age-chart-children-adults-elderly-bp-kitna-hona-chahiye-guide',
  'how-to-control-high-bp-diet-salt-exercise-medicines-heart-care-bp-kaise-kam-kare-guide',
  'low-blood-pressure-dizzy-on-standing-guide',
  'diabetes-diet-what-to-eat-avoid-guide',
  'diabetes-tests-hba1c-fasting-sugar-explained-guide',
  'prediabetes-warning-stage-reverse-guide',
  'low-blood-sugar-hypoglycemia-symptoms-what-to-do-15-15-rule-diabetes-causes-guide',
  'diabetes-symptoms-early-signs-of-high-sugar-in-men-women-sugar-ke-lakshan-test-guide',
]);
export const FOODCAL_PATH = '/tools/indian-food-calories';
export const foodCalPath = (lang) => (lang === 'hi' ? `${FOODCAL_PATH}/hi` : FOODCAL_PATH);
export const FOODCAL_ARTICLE_SLUGS = new Set([
  'balanced-diet-healthy-eating-simple-plate-guide',
  'healthy-weight-loss-without-crash-diets-guide',
  'does-ghee-make-you-fat-desi-ghee-heart-cholesterol-pregnancy-normal-delivery-myths-guide',
  'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'cold-drinks-soda-cola-diet-soda-health-risks-sugar-teeth-healthier-alternatives-guide',
]);
