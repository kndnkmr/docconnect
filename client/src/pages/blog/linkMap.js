// ============================================
// Internal link map — auto-link key topics between articles
// ============================================
// WHY: Internal links between related articles are one of the strongest, most
// mechanical SEO wins for a content site. They help Google discover and
// understand the whole blog as a connected resource (spreading "authority"
// across pages), and they keep readers moving from article to article instead
// of bouncing after one. The articles already reference each other in prose
// ("see our guide on dengue") — this turns those mentions into real links,
// automatically, without hand-editing 200+ articles.
//
// HOW IT'S USED: BlogArticle's text renderer scans body text for the phrases
// below and turns the FIRST occurrence of each target (that isn't the current
// article) into a link to that article. See linkifyText() in BlogArticle.jsx.
//
// SAFETY / QUALITY RULES (enforced by the renderer, not here):
//   - Never links a phrase to the article you're already on (no self-links).
//   - Links only the FIRST occurrence of each target per article (no spammy
//     repeated links).
//   - Matches whole words only, case-insensitive.
//   - Phrases are hand-curated and specific, so they map unambiguously to one
//     article. We deliberately keep the list conservative — better to miss a
//     link than to create a wrong or confusing one.
//
// MAINTAINING: add an entry as `'phrase': 'slug'`. Longer/more-specific phrases
// are matched first (the renderer sorts by length), so 'high blood pressure'
// wins over a shorter overlapping phrase. Keep phrases distinctive enough that
// they almost always mean the linked topic.

// Map of lowercase phrase -> target article slug.
// One slug can have several phrasings (e.g. "high bp" and "high blood pressure").
export const INTERNAL_LINKS = {
  // Heart & BP
  'high blood pressure': 'high-bp-the-silent-killer',
  'high bp': 'high-bp-the-silent-killer',
  'blood pressure readings': 'understanding-blood-pressure-readings-numbers-guide',
  'heart attack': 'heart-attack-warning-signs',
  'cholesterol': 'cholesterol-explained-good-bad-guide',
  'heart palpitations': 'heart-palpitations-racing-heart-guide',
  'heart disease': 'healthy-heart-preventing-heart-disease-guide',

  // Diabetes & metabolic
  'high blood sugar': 'silent-signs-high-blood-sugar',
  'diabetes diet': 'diabetes-diet-what-to-eat-avoid-guide',
  'hba1c': 'diabetes-tests-hba1c-fasting-sugar-explained-guide',
  'fatty liver': 'fatty-liver-silent-rising-problem-guide',
  'belly fat': 'belly-fat-metabolic-health-india',
  'thyroid': 'thyroid-explained-hypo-hyper-guide',

  // Infections / fever
  'dengue': 'dengue-mosquito-fever-warning-signs-guide',
  'malaria': 'malaria-symptoms-prevention-when-urgent-guide',
  'chikungunya': 'chikungunya-mosquito-fever-joint-pain-guide',
  'typhoid': 'typhoid-fever-symptoms-care-prevention-guide',
  'viral fever': 'viral-fever-symptoms-home-care-when-to-worry-guide',
  'food poisoning': 'food-poisoning-diarrhoea-vomiting-home-care-guide',
  'common cold': 'common-cold-home-care-relief-guide',

  // Emergencies / red flags
  'heat stroke': 'heat-stroke-heat-exhaustion-summer-safety-guide',
  'stroke': 'stroke-fast-warning-signs-guide',
  'choking': 'choking-first-aid-heimlich-what-to-do-guide',
  'seizure': 'seizure-fit-first-aid-what-to-do-guide',
  'snakebite': 'snakebite-first-aid-what-to-do-guide',
  'symptoms you should never ignore': 'symptoms-you-should-never-ignore-guide',

  // Digestive
  'acidity': 'acidity-heartburn-causes-relief',
  'constipation': 'constipation-causes-relief-guide',
  'piles': 'piles-haemorrhoids-causes-relief-guide',
  'gallstones': 'gallstones-symptoms-diet-when-surgery-guide',
  'kidney stones': 'kidney-stones-causes-relief-prevention-guide',

  // Women's health
  'pcos': 'pcos-pcod-irregular-periods-guide',
  'menopause': 'menopause-what-to-expect-guide',
  'irregular periods': 'irregular-periods-menstrual-cycle-basics-guide',
  'early pregnancy signs': 'early-pregnancy-signs-first-trimester-care-guide',
  'pregnancy nutrition': 'pregnancy-diet-nutrition-trimester-guide',
  'postpartum recovery': 'postpartum-recovery-after-delivery-care-guide',

  // Nutrition & lifestyle
  'balanced diet': 'balanced-diet-healthy-eating-simple-plate-guide',
  'hidden sugar': 'hidden-sugar-how-much-is-too-much-guide',
  'quitting tobacco': 'quit-chewing-tobacco-gutka-oral-cancer-guide',
  'quit smoking': 'quit-smoking-what-happens-to-body',
  'preventive check-ups': 'why-preventive-health-checkups-matter',
  'preventive health checkups': 'why-preventive-health-checkups-matter',

  // Deficiencies
  'vitamin d': 'vitamin-d-deficiency-india-guide',
  'vitamin b12': 'vitamin-b12-deficiency-symptoms-causes-guide',
  'iron deficiency': 'iron-deficiency-anaemia-women-guide',

  // Tests / procedures
  'blood test report': 'understanding-blood-test-report-cbc-guide',
  'biopsy': 'what-is-a-biopsy-why-doctors-take-one-guide',
  'endoscopy': 'endoscopy-gastroscopy-what-to-expect-guide',
  'colonoscopy': 'colonoscopy-what-to-expect-screening-guide',

  // Care navigation
  'using antibiotics wisely': 'using-antibiotics-wisely-resistance-guide',
  'online consultation': 'is-online-doctor-consultation-safe',
  'second opinion': 'getting-a-second-opinion-when-and-how-guide',
  'air pollution': 'air-pollution-and-your-lungs-protection-guide',
  // Added Oct 2026 (neuro, women's health, baby care, general)
  'peripheral neuropathy': 'peripheral-neuropathy-burning-tingling-feet-causes-guide',
  'neuropathy': 'peripheral-neuropathy-burning-tingling-feet-causes-guide',
  "bell's palsy": 'bells-palsy-sudden-face-weakness-one-side-guide',
  'tension headache': 'tension-headache-stress-headache-relief-guide',
  'medication-overuse headache': 'tension-headache-stress-headache-relief-guide',
  'bleeding between periods': 'spotting-bleeding-between-periods-causes-guide',
  'morning sickness': 'morning-sickness-nausea-vomiting-pregnancy-relief-guide',
  'miscarriage': 'bleeding-in-early-pregnancy-miscarriage-signs-guide',
  'ectopic pregnancy': 'bleeding-in-early-pregnancy-miscarriage-signs-guide',
  'colic': 'colic-baby-crying-a-lot-why-how-to-soothe-guide',
  'diaper rash': 'diaper-rash-nappy-rash-baby-care-guide',
  'nappy rash': 'diaper-rash-nappy-rash-baby-care-guide',
  'starting solids': 'starting-solid-foods-baby-6-months-first-foods-guide',
  'first foods': 'starting-solid-foods-baby-6-months-first-foods-guide',
  'body ache': 'body-ache-all-over-causes-when-to-worry-guide',
  // Added Nov 2026 (second batch)
  'pcos diet': 'pcos-diet-indian-food-plan-what-to-eat-guide',
  'breastfeeding': 'breastfeeding-problems-latch-sore-nipples-low-milk-guide',
  'mastitis': 'breastfeeding-problems-latch-sore-nipples-low-milk-guide',
  'late period': 'period-late-not-pregnant-reasons-guide',
  'essential tremor': 'shaking-hands-tremor-causes-when-to-worry-guide',
  'shaking hands': 'shaking-hands-tremor-causes-when-to-worry-guide',
  'trigeminal neuralgia': 'trigeminal-neuralgia-electric-shock-face-pain-guide',
  'brain fog': 'brain-fog-forgetfulness-poor-concentration-causes-guide',
  'deworming': 'worms-in-children-deworming-signs-prevention-guide',
  'threadworms': 'worms-in-children-deworming-signs-prevention-guide',
  'safe sleep': 'baby-sleep-how-much-safe-sleep-routine-guide',
  'unexplained weight loss': 'losing-weight-without-trying-causes-when-to-worry-guide',
  // Added Nov 2026 (third batch)
  'pregnancy test': 'pregnancy-test-when-to-take-faint-line-guide',
  'folic acid': 'folic-acid-before-pregnancy-when-how-much-guide',
  'c-section': 'c-section-recovery-at-home-care-guide',
  'caesarean': 'c-section-recovery-at-home-care-guide',
  'menstrual migraine': 'menstrual-migraine-headache-before-periods-guide',
  'pinched nerve': 'pinched-nerve-neck-arm-numbness-tingling-guide',
  'febrile seizure': 'febrile-seizure-child-fits-with-fever-guide',
  'febrile seizures': 'febrile-seizure-child-fits-with-fever-guide',
  'hand, foot and mouth disease': 'hand-foot-mouth-disease-children-rash-mouth-sores-guide',
  'uric acid': 'high-uric-acid-what-the-number-means-diet-guide',
  'low platelets': 'low-platelet-count-what-it-means-dengue-guide',
  'platelet count': 'low-platelet-count-what-it-means-dengue-guide',
  'pre-eclampsia': 'preeclampsia-high-bp-in-pregnancy-warning-signs-guide',
  'preeclampsia': 'preeclampsia-high-bp-in-pregnancy-warning-signs-guide',
  'high bp in pregnancy': 'preeclampsia-high-bp-in-pregnancy-warning-signs-guide',
  'baby movements': 'baby-movements-in-pregnancy-kick-count-guide',
  'reduced movements': 'baby-movements-in-pregnancy-kick-count-guide',
  'pregnancy discomforts': 'pregnancy-discomforts-back-pain-heartburn-constipation-guide',
  'caring for a stroke patient': 'stroke-patient-care-at-home-family-guide',
  'morning headaches': 'morning-headache-waking-up-with-headache-guide',
  'morning headache': 'morning-headache-waking-up-with-headache-guide',
  'spit-up': 'baby-spit-up-vs-vomiting-reflux-guide',
  'speech delay': 'speech-delay-late-talking-child-guide',
  'late talking': 'speech-delay-late-talking-child-guide',
  'toddler tantrums': 'toddler-tantrums-how-to-handle-guide',
  'tantrums': 'toddler-tantrums-how-to-handle-guide',
  'liver function test': 'liver-function-test-sgpt-sgot-high-meaning-guide',
  'sgpt': 'liver-function-test-sgpt-sgot-high-meaning-guide',
  'esr and crp': 'esr-crp-high-meaning-blood-test-guide',
  'crp': 'esr-crp-high-meaning-blood-test-guide',
  'ovulation': 'ovulation-fertile-days-when-can-you-get-pregnant-guide',
  'fertile days': 'ovulation-fertile-days-when-can-you-get-pregnant-guide',
  'fertile window': 'ovulation-fertile-days-when-can-you-get-pregnant-guide',
  'pregnancy week by week': 'pregnancy-week-by-week-baby-growth-guide',
  'week by week': 'pregnancy-week-by-week-baby-growth-guide',
  'trimesters': 'pregnancy-week-by-week-baby-growth-guide',
  'implantation bleeding': 'implantation-bleeding-vs-period-difference-guide',
  'labour pains': 'labour-pain-signs-true-vs-false-labour-guide',
  'false labour': 'labour-pain-signs-true-vs-false-labour-guide',
  'signs of labour': 'labour-pain-signs-true-vs-false-labour-guide',
  'anaemia in pregnancy': 'anaemia-in-pregnancy-low-haemoglobin-guide',
  'low haemoglobin': 'anaemia-in-pregnancy-low-haemoglobin-guide',
  'widal test': 'widal-test-typhoid-report-meaning-guide',
  'widal': 'widal-test-typhoid-report-meaning-guide',
  'tsh': 'thyroid-test-tsh-t3-t4-report-meaning-guide',
  'thyroid test': 'thyroid-test-tsh-t3-t4-report-meaning-guide',
  'thyroid report': 'thyroid-test-tsh-t3-t4-report-meaning-guide',
  'eeg': 'eeg-ncv-emg-nerve-brain-tests-explained-guide',
  'nerve conduction': 'eeg-ncv-emg-nerve-brain-tests-explained-guide',
  'ncv': 'eeg-ncv-emg-nerve-brain-tests-explained-guide',
  'headache in children': 'headache-in-children-causes-when-to-worry-guide',
  'growth chart': 'baby-weight-height-chart-by-month-guide',
  'weight chart': 'baby-weight-height-chart-by-month-guide',
  'baby poop': 'baby-poop-colour-what-is-normal-guide',
  'poop colour': 'baby-poop-colour-what-is-normal-guide',
  'fever after vaccination': 'fever-after-vaccination-baby-what-to-do-guide',
  'fever after a vaccine': 'fever-after-vaccination-baby-what-to-do-guide',
  'mustard oil': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'cooking oil': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'cooking oils': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'sarson ka tel': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'brown rice': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'parboiled rice': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'vanaspati': 'best-cooking-oil-rice-grains-indian-food-mustard-oil-guide',
  'non-stick': 'safe-cooking-utensils-aluminium-non-stick-steel-iron-guide',
  'aluminium utensils': 'safe-cooking-utensils-aluminium-non-stick-steel-iron-guide',
  'cooking utensils': 'safe-cooking-utensils-aluminium-non-stick-steel-iron-guide',
  'iron kadhai': 'safe-cooking-utensils-aluminium-non-stick-steel-iron-guide',
  'jaggery': 'sugar-vs-jaggery-honey-sweeteners-which-is-healthier-guide',
  'artificial sweeteners': 'sugar-vs-jaggery-honey-sweeteners-which-is-healthier-guide',
  'sweeteners': 'sugar-vs-jaggery-honey-sweeteners-which-is-healthier-guide',
  'aspartame': 'sugar-vs-jaggery-honey-sweeteners-which-is-healthier-guide',
  'stevia': 'sugar-vs-jaggery-honey-sweeteners-which-is-healthier-guide',
  'a2 milk': 'milk-a1-vs-a2-cow-buffalo-packet-milk-myths-guide',
  'a1 milk': 'milk-a1-vs-a2-cow-buffalo-packet-milk-myths-guide',
  'buffalo milk': 'milk-a1-vs-a2-cow-buffalo-packet-milk-myths-guide',
  'packet milk': 'milk-a1-vs-a2-cow-buffalo-packet-milk-myths-guide',
  'lactose intolerance': 'milk-a1-vs-a2-cow-buffalo-packet-milk-myths-guide',
  'food adulteration': 'food-adulteration-home-tests-milk-ghee-haldi-chilli-honey-guide',
  'adulteration': 'food-adulteration-home-tests-milk-ghee-haldi-chilli-honey-guide',
  'fssai dart': 'food-adulteration-home-tests-milk-ghee-haldi-chilli-honey-guide',
  'cooking methods': 'cooking-without-losing-vitamins-boil-steam-pressure-cook-guide',
  'steaming': 'cooking-without-losing-vitamins-boil-steam-pressure-cook-guide',
  'pressure cooker': 'cooking-without-losing-vitamins-boil-steam-pressure-cook-guide',
  'boiling vegetables': 'cooking-without-losing-vitamins-boil-steam-pressure-cook-guide',
  'reheat rice': 'cooking-without-losing-vitamins-boil-steam-pressure-cook-guide',
  'losing vitamins cooking': 'cooking-without-losing-vitamins-boil-steam-pressure-cook-guide',
  'frying': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'deep frying': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'reuse oil': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'smoke point': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'acrylamide': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'burnt food': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'oven temperature': 'frying-tadka-oven-temperature-how-hot-how-long-safe-guide',
  'strength training': 'strength-training-for-beginners-muscle-health-at-home-guide',
  'resistance training': 'strength-training-for-beginners-muscle-health-at-home-guide',
  'weight training': 'strength-training-for-beginners-muscle-health-at-home-guide',
  'muscle strength': 'strength-training-for-beginners-muscle-health-at-home-guide',
  'underweight': 'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide',
  'gain weight': 'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide',
  'how to gain weight': 'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide',
  'low bmi': 'underweight-adults-low-bmi-how-to-gain-weight-healthily-guide',
  'sleep and weight': 'poor-sleep-and-weight-gain-why-short-sleep-makes-you-hungrier-guide',
  'lack of sleep': 'poor-sleep-and-weight-gain-why-short-sleep-makes-you-hungrier-guide',
  'short sleep': 'poor-sleep-and-weight-gain-why-short-sleep-makes-you-hungrier-guide',
  'yoga': 'yoga-and-pranayama-for-beginners-benefits-safety-guide',
  'pranayama': 'yoga-and-pranayama-for-beginners-benefits-safety-guide',
  'anulom vilom': 'yoga-and-pranayama-for-beginners-benefits-safety-guide',
  'kapalbhati': 'yoga-and-pranayama-for-beginners-benefits-safety-guide',
  'exercise with diabetes': 'exercise-with-diabetes-high-bp-heart-disease-safe-guide',
  'exercise and diabetes': 'exercise-with-diabetes-high-bp-heart-disease-safe-guide',
  'exercise with high bp': 'exercise-with-diabetes-high-bp-heart-disease-safe-guide',
  'safe exercise': 'exercise-with-diabetes-high-bp-heart-disease-safe-guide',
  'exercise in pregnancy': 'exercise-during-pregnancy-safe-workouts-warning-signs-guide',
  'pregnancy exercise': 'exercise-during-pregnancy-safe-workouts-warning-signs-guide',
  'exercise during pregnancy': 'exercise-during-pregnancy-safe-workouts-warning-signs-guide',
  'prenatal yoga': 'exercise-during-pregnancy-safe-workouts-warning-signs-guide',
  'physical activity for children': 'children-physical-activity-how-much-play-screen-time-by-age-guide',
  'kids exercise': 'children-physical-activity-how-much-play-screen-time-by-age-guide',
  'play and screen time': 'children-physical-activity-how-much-play-screen-time-by-age-guide',
  'running for beginners': 'running-for-beginners-walk-run-plan-injury-prevention-guide',
  'walk run plan': 'running-for-beginners-walk-run-plan-injury-prevention-guide',
  'jogging': 'running-for-beginners-walk-run-plan-injury-prevention-guide',
  'warm up': 'warm-up-cool-down-stretching-what-works-and-what-is-myth-guide',
  'warm-up': 'warm-up-cool-down-stretching-what-works-and-what-is-myth-guide',
  'cool down': 'warm-up-cool-down-stretching-what-works-and-what-is-myth-guide',
  'stretching': 'warm-up-cool-down-stretching-what-works-and-what-is-myth-guide',
  'sudden cardiac arrest': 'heart-safety-young-gym-goers-sudden-cardiac-arrest-warning-signs-guide',
  'cardiac arrest in gym': 'heart-safety-young-gym-goers-sudden-cardiac-arrest-warning-signs-guide',
  'hands-only cpr': 'heart-safety-young-gym-goers-sudden-cardiac-arrest-warning-signs-guide',
};
