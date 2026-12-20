import { MORE } from './visualsMore.js';
// Pictures placed inside chosen articles (see components/ArticleVisuals.jsx).
// key = article slug; `after` = index of the content block the picture follows (same index in English
// and Hindi, because the Hindi file mirrors the English block structure).
// Every picture repeats what the article text already says, in both languages.
const PLATE_EN = { l1: 'Half: vegetables', l2: 'Quarter: protein', l3: 'Quarter: grains', veg: 'Vegetables, salad', protein: 'Dal, paneer, egg', grain: 'Roti or rice', extra: ['+ curd or buttermilk', '+ one fruit'] };
const PLATE_HI = { l1: 'आधी थाली सब्ज़ी', l2: 'चौथाई प्रोटीन', l3: 'चौथाई अनाज', veg: 'सब्ज़ी, सलाद', protein: 'दाल, पनीर, अंडा', grain: 'रोटी या चावल', extra: ['+ दही या छाछ', '+ एक फल'] };

export const VISUALS = {
  'indian-diet-plan-for-weight-loss-veg-non-veg-meal-chart-portion-sizes-how-much-to-eat-guide': [
    { after: 5, kind: 'plate',
      en: { ...PLATE_EN, title: 'A plate for weight loss', alt: 'Plate: half vegetables and salad, a quarter dal or protein, a quarter roti or rice', caption: 'Eat the vegetables and dal first and the roti or rice last.' },
      hi: { ...PLATE_HI, title: 'वज़न घटाने के लिए थाली', alt: 'थाली: आधी सब्ज़ी और सलाद, चौथाई दाल या प्रोटीन, चौथाई रोटी या चावल', caption: 'पहले सब्ज़ी और दाल खाएँ, और रोटी या चावल आख़िर में।' } },
  ],
  'fatty-liver-grade-1-2-3-ultrasound-report-meaning-diet-how-to-reverse-guide': [
    { after: 16, kind: 'plate',
      en: { ...PLATE_EN, title: 'A plate for a fatty liver', alt: 'Plate: half vegetables and salad, a quarter dal or protein, a quarter roti or rice', caption: 'Cook with less oil, and keep sweets and fried snacks occasional.' },
      hi: { ...PLATE_HI, title: 'फैटी लिवर के लिए थाली', alt: 'थाली: आधी सब्ज़ी और सलाद, चौथाई दाल या प्रोटीन, चौथाई रोटी या चावल', caption: 'कम तेल में पकाएँ, और मिठाई व तली चीज़ें कभी-कभार ही लें।' } },
  ],
  'rice-at-night-weight-gain-rice-vs-roti-diabetes-reheated-rice-myths-guide': [
    { after: 10, kind: 'plate',
      en: { ...PLATE_EN, title: 'The plate method for diabetes', alt: 'Plate: half vegetables and salad, a quarter dal or protein, a quarter rice', caption: 'Eat the vegetables and dal first and the rice last.' },
      hi: { ...PLATE_HI, title: 'डायबिटीज़ के लिए थाली का तरीका', alt: 'थाली: आधी सब्ज़ी और सलाद, चौथाई दाल या प्रोटीन, चौथाई चावल', caption: 'पहले सब्ज़ी और दाल खाएँ, चावल आखिर में।' } },
  ],
  'expressing-storing-breast-milk-how-long-it-lasts-pumping-going-back-to-work-india-guide': [
    { after: 6, kind: 'bars',
      en: { title: 'How long fresh breast milk keeps', alt: 'Breast milk keeps 4 hours at room temperature, 24 hours in a cool box, 4 days in the fridge and about 6 months in the freezer', caption: 'In a hot room, use it within 1 to 2 hours.',
        items: [{ label: '🏠 Room (up to 25°C)', value: '4 hours', w: 0.18 }, { label: '🧊 Cool box with ice packs', value: '24 hours', w: 0.36 }, { label: '❄️ Fridge (4°C)', value: '4 days', w: 0.62 }, { label: '🥶 Freezer', value: '6 months', w: 0.9 }] },
      hi: { title: 'ताज़ा माँ का दूध कितनी देर ठीक रहता है', alt: 'माँ का दूध कमरे में 4 घंटे, कूल बॉक्स में 24 घंटे, फ़्रिज में 4 दिन और फ़्रीज़र में लगभग 6 महीने ठीक रहता है', caption: 'गर्म कमरे में 1 से 2 घंटे में इस्तेमाल करें।',
        items: [{ label: '🏠 कमरा (25°C तक)', value: '4 घंटे', w: 0.18 }, { label: '🧊 आइस पैक वाला कूल बॉक्स', value: '24 घंटे', w: 0.36 }, { label: '❄️ फ़्रिज (4°C)', value: '4 दिन', w: 0.62 }, { label: '🥶 फ़्रीज़र', value: '6 महीने', w: 0.9 }] } },
  ],
  'baby-food-chart-7-to-12-months-indian-diet-plan-how-much-how-often-finger-foods-guide': [
    { after: 3, kind: 'timeline',
      en: { title: 'Baby food at a glance', alt: 'Timeline of baby food from 6 to 12 months', caption: 'Keep breastfeeding all through.',
        steps: [
          { badge: '6 m', title: 'First foods 🥄', text: 'Thick mashed dal-rice, banana, suji porridge. 2 to 3 spoons, building up' },
          { badge: '7–8', title: 'Thick and mashed 🍠', text: 'Khichdi, daliya, vegetables, egg yolk, curd. 2 to 3 meals, half a katori' },
          { badge: '9–11', title: 'Small soft pieces ✋', text: 'Soft roti in dal, idli, paneer, fruit pieces. 3 to 4 meals + 1 to 2 snacks' },
          { badge: '12', title: 'Family food 🍽️', text: 'Home food with less salt and chilli. Three-quarters to 1 katori a meal' },
        ] },
      hi: { title: 'बच्चे का खाना एक नज़र में', alt: '6 से 12 महीने के बच्चे के खाने की टाइमलाइन', caption: 'पूरे समय माँ का दूध जारी रखें।',
        steps: [
          { badge: '6 मा.', title: 'पहला खाना 🥄', text: 'गाढ़ी मसली दाल-चावल, केला, सूजी का दलिया। 2 से 3 चम्मच से शुरू' },
          { badge: '7–8', title: 'गाढ़ा और मसला 🍠', text: 'खिचड़ी, दलिया, सब्ज़ी, अंडे की ज़र्दी, दही। दिन में 2 से 3 बार, आधी कटोरी' },
          { badge: '9–11', title: 'छोटे नरम टुकड़े ✋', text: 'दाल में नरम रोटी, इडली, पनीर, फल के टुकड़े। 3 से 4 बार खाना + 1 से 2 नाश्ते' },
          { badge: '12', title: 'परिवार का खाना 🍽️', text: 'कम नमक-मिर्च वाला घर का खाना। हर बार पौन से 1 कटोरी' },
        ] } },
  ],
  ...MORE,
};
