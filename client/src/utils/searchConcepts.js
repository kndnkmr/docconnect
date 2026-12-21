// ============================================
// Search concepts: what people MEAN when they type a word
// ============================================
// A reader who types "sex" wants everything about sexual health: erectile
// problems, premature ejaculation, contraception, STIs, nightfall, libido…
// Those articles never contain the word "sex" in their titles. Each concept
// here lists the words that TRIGGER it (English, Roman Hindi, Devanagari) and
// the related terms with a closeness weight (default 1; "^.7" = 0.7).
//   - A trailing "*" means "starts with" ("ejaculat*" matches ejaculation).
//   - Multi-word terms are matched as phrases.
// Closer terms rank higher, so the most direct articles come first and the
// loosely related ones follow. Pure data + a tiny parser; tested in
// tests/smartSearch.test.mjs.

const C = (id, triggers, terms) => ({ id, triggers, terms });

export const CONCEPTS = [
  C('sex', ['sex', 'sexual', 'sexual health', 'sex life', 'sexually', 'intercourse', 'sambhog', 'physical relation', 'shaadi ke baad', 'सेक्स', 'यौन', 'संभोग', 'शारीरिक संबंध', 'सेक्स लाइफ', 'सेक्शुअल'],
    ['sex', 'sexual', 'sexuality', 'intercourse', 'safe sex', 'sex drive^.9', 'libido^.9', 'erectile^.9', 'erection^.9', 'ejaculat*^.9', 'premature ejaculation', 'sti^.9', 'std^.9', 'sexually transmitted^.9',
      'condom^.8', 'contracepti*^.8', 'nightfall^.8', 'swapndosh^.8', 'masturbation^.8', 'impotence^.8', 'testosterone^.7', 'sperm^.7', 'semen^.7', 'hiv^.6', 'hpv^.6', 'genital^.6', 'i-pill^.6', 'fertility^.5',
      'painful intercourse^.8', 'vaginal^.5', 'menopause^.3', 'conceive^.45']),
  C('erection', ['erection', 'erectile', 'erectile dysfunction', 'impotence', 'ed', 'नपुंसकता', 'इरेक्शन', 'लिंग', 'लिंग में तनाव', 'लिंग का तनाव', 'लिंग में तनाव नहीं', 'लिंग ढीला', 'पुरुष कमज़ोरी', 'mardana kamzori', 'mardana', 'ling mein tanav'],
    ['erectile', 'erection', 'impotence', 'libido^.9', 'sex drive^.9', 'premature ejaculation^.9', 'ejaculat*^.8', 'testosterone^.8', 'sexual^.8', 'low energy^.5', 'nightfall^.6', 'diabetes^.2', 'blood pressure^.15']),
  C('sti', ['std', 'stds', 'sti', 'stis', 'sexually transmitted', 'hiv', 'aids', 'gonorrhoea', 'gonorrhea', 'syphilis', 'herpes', 'chlamydia', 'एचआईवी', 'एड्स', 'यौन रोग', 'गुप्त रोग', 'gupt rog'],
    ['sti^1', 'std^1', 'sexually transmitted', 'sexual health', 'safe sex^.9', 'condom^.8', 'hiv^.9', 'hpv^.8', 'herpes^.7', 'genital^.7', 'hepatitis^.45', 'cervical cancer^.5', 'sex^.6']),
  C('contraception', ['contraception', 'contraceptive', 'birth control', 'family planning', 'condom', 'copper t', 'iucd', 'pill', 'ipill', 'i-pill', 'unwanted pregnancy', 'गर्भनिरोधक', 'गर्भ निरोधक', 'कंडोम', 'परिवार नियोजन', 'कॉपर टी'],
    ['contracepti*', 'birth control', 'condom^.9', 'copper t^.9', 'iucd^.9', 'i-pill^.9', 'emergency contraceptive^1', 'family planning^.9', 'pregnancy test^.6', 'ovulation^.6', 'sexual^.6', 'sex^.6', 'periods^.3']),
  C('nightfall', ['nightfall', 'night fall', 'swapndosh', 'wet dream', 'स्वप्नदोष', 'masturbation', 'हस्तमैथुन', 'mutthi'],
    ['nightfall', 'swapndosh', 'masturbation', 'semen^.8', 'sperm^.8', 'sexual^.7', 'sex^.6', 'weakness^.5', 'libido^.5', 'testosterone^.5']),
  C('fertility', ['fertility', 'infertility', 'conceive', 'conception', 'trying to conceive', 'baby plan', 'baby planning', 'sperm count', 'बांझपन', 'गर्भधारण', 'बच्चा नहीं हो रहा', 'bachcha nahi ho raha'],
    ['fertility', 'infertility^1', 'conceive', 'conception', 'ovulation^.9', 'sperm^.9', 'semen analysis^.9', 'pcos^.7', 'folic acid^.6', 'pregnancy^.55', 'periods^.5', 'fertile^.9', 'sexual^.45']),
  C('periods', ['period', 'periods', 'menses', 'menstrual', 'menstruation', 'mahwari', 'maahwari', 'mc', 'पीरियड', 'पीरियड्स', 'माहवारी', 'मासिक धर्म', 'masik dharm'],
    ['period*', 'menstrual', 'menstruation', 'cycle^.8', 'cramps^.8', 'pcos^.8', 'pcod^.8', 'pms^.8', 'heavy bleeding^.9', 'spotting^.8', 'late period^.9', 'irregular^.8', 'ovulation^.6', 'endometriosis^.7', 'fibroid^.55', 'anaemia^.4', 'pregnancy test^.6', 'menopause^.5']),
  C('pregnancy', ['pregnancy', 'pregnant', 'garbh', 'garbhavastha', 'expecting', 'गर्भावस्था', 'प्रेगनेंसी', 'प्रेग्नेंसी', 'गर्भवती', 'garbhwati'],
    ['pregnan*', 'trimester^.9', 'antenatal^.9', 'prenatal^.9', 'morning sickness^.9', 'pregnancy test^.9', 'folic acid^.8', 'miscarriage^.8', 'gestational^.8', 'delivery^.7', 'labour^.7', 'c-section^.6', 'baby movements^.8', 'ultrasound^.5', 'breastfeeding^.5', 'postpartum^.5', 'ovulation^.45', 'yoga^.3']),
  C('delivery', ['delivery', 'labour', 'labor', 'c section', 'c-section', 'caesarean', 'cesarean', 'normal delivery', 'प्रसव', 'डिलीवरी', 'सिजेरियन', 'सी सेक्शन'],
    ['delivery', 'labour', 'labor', 'c-section', 'caesarean', 'postpartum^.8', 'after delivery^.9', 'pregnan*^.5', 'breastfeeding^.5', 'jaapa^.7', 'stitches^.6']),
  C('menopause', ['menopause', 'perimenopause', 'hot flash', 'hot flashes', 'मेनोपॉज़', 'मेनोपॉज', 'रजोनिवृत्ति'],
    ['menopause', 'perimenopause', 'hot flash*', 'hrt^.9', 'mood swings^.6', 'periods^.5', 'osteoporosis^.5', 'vaginal^.5', 'sleep^.3']),
  C('breast', ['breast', 'breasts', 'mammogram', 'lump', 'स्तन', 'ब्रेस्ट', 'छाती में गांठ'],
    ['breast', 'mammogram', 'lump^.7', 'cancer^.5', 'breastfeeding^.6', 'self exam^.8', 'nipple^.7']),
  C('baby', ['baby', 'babies', 'newborn', 'infant', 'toddler', 'bachcha', 'bacche', 'bachche', 'baccha', 'shishu', 'बच्चा', 'बच्चे', 'बच्चों', 'शिशु', 'नवजात', 'बेबी'],
    ['baby', 'babies', 'newborn^.9', 'infant^.9', 'toddler^.8', 'child*^.8', 'kids^.8', 'breastfeeding^.7', 'solid food*^.7', 'vaccin*^.6', 'diaper^.7', 'teething^.7', 'colic^.8', 'weight chart^.7', 'sleep^.4', 'fever^.3']),
  C('child', ['child', 'children', 'kid', 'kids', 'paediatric', 'pediatric', 'बाल रोग'],
    ['child*', 'kids^.9', 'baby^.7', 'infant^.6', 'toddler^.7', 'school^.4', 'teen*^.5', 'vaccin*^.5']),
  C('immunity', ['immunity', 'immune', 'weak immunity', 'immune system', 'rog pratirodhak', 'इम्यूनिटी', 'रोग प्रतिरोधक', 'प्रतिरक्षा', 'रोग प्रतिरोधक क्षमता'],
    ['immunity', 'immune', 'vitamin c^.8', 'vitamin d^.8', 'zinc^.7', 'amla^.7', 'infection*^.45', 'vaccin*^.4', 'sleep^.35', 'haldi^.4', 'turmeric^.4', 'nutrition^.4', 'giloy^.7']),
  C('weakness', ['weakness', 'weak', 'kamzori', 'kamjori', 'tired', 'tiredness', 'fatigue', 'thakan', 'low energy', 'exhausted', 'कमज़ोरी', 'कमजोरी', 'थकान', 'थकावट', 'सुस्ती'],
    ['weakness', 'tired*', 'fatigue', 'exhaust*^.9', 'low energy^.95', 'energy^.7', 'anaemia^.8', 'vitamin b12^.8', 'vitamin d^.7', 'thyroid^.7', 'iron^.7', 'diabetes^.45', 'sleep^.5', 'always tired^1', 'protein^.4']),
  C('fever', ['fever', 'bukhar', 'bukhaar', 'temperature', 'viral', 'बुखार', 'तेज़ बुखार', 'ज्वर'],
    ['fever', 'viral^.8', 'dengue^.8', 'malaria^.8', 'typhoid^.8', 'chikungunya^.7', 'paracetamol^.8', 'temperature^.7', 'infection*^.4', 'flu^.6', 'cold^.4']),
  C('cough', ['cough', 'khansi', 'khasi', 'dry cough', 'cold', 'jukam', 'zukam', 'sardi', 'खांसी', 'खाँसी', 'जुकाम', 'ज़ुकाम', 'सर्दी', 'सर्दी जुकाम'],
    ['cough', 'cold^.9', 'flu^.8', 'sore throat^.8', 'throat^.7', 'phlegm^.8', 'bronchitis^.8', 'pneumonia^.6', 'asthma^.5', 'allerg*^.45', 'sinus^.5', 'wheez*^.6', 'tb^.5', 'tuberculosis^.5']),
  C('stomach', ['stomach', 'pet', 'pet dard', 'pet mein dard', 'abdomen', 'belly pain', 'stomach pain', 'पेट', 'पेट दर्द', 'पेट में दर्द', 'पेट की समस्या'],
    ['stomach', 'abdominal^.9', 'belly^.8', 'gut^.8', 'digest*^.8', 'acidity^.7', 'gas^.7', 'bloating^.7', 'gastritis^.7', 'ulcer^.7', 'ibs^.7', 'indigestion^.8', 'constipation^.55', 'diarrhoea^.55', 'vomiting^.5', 'appendicitis^.6', 'gallstone*^.6', 'liver^.35']),
  C('acidity', ['acidity', 'acid', 'heartburn', 'reflux', 'gerd', 'gas', 'gas problem', 'एसिडिटी', 'गैस', 'सीने में जलन', 'खट्टी डकार', 'khatti dakar'],
    ['acidity', 'acid', 'heartburn', 'reflux^.9', 'gerd^.9', 'gas^.9', 'gastritis^.8', 'bloating^.8', 'belching^.8', 'burping^.8', 'indigestion^.8', 'ulcer^.7', 'h. pylori^.7', 'stomach^.5', 'yoga for acidity^1']),
  C('constipation', ['constipation', 'kabz', 'kabj', 'qabz', 'hard stool', 'कब्ज', 'कब्ज़', 'पेट साफ़ नहीं'],
    ['constipation', 'stool*^.8', 'bowel^.8', 'fibre^.6', 'fiber^.6', 'piles^.55', 'fissure^.55', 'laxative^.7', 'ibs^.5', 'toilet^.5']),
  C('diarrhoea', ['diarrhoea', 'diarrhea', 'loose motion', 'loose motions', 'dast', 'potty', 'दस्त', 'लूज़ मोशन', 'लूज मोशन', 'पतला दस्त'],
    ['diarrh*', 'loose motion*', 'ors^.9', 'dehydrat*^.7', 'food poisoning^.7', 'vomiting^.5', 'stomach^.4', 'gastro*^.5', 'typhoid^.4']),
  C('vomiting', ['vomiting', 'vomit', 'nausea', 'ulti', 'उल्टी', 'मिचली', 'जी मचलना'],
    ['vomit*', 'nausea', 'morning sickness^.7', 'food poisoning^.7', 'motion sickness^.8', 'dehydrat*^.5', 'stomach^.4', 'reflux^.4']),
  C('diabetes', ['diabetes', 'sugar', 'diabetic', 'blood sugar', 'madhumeh', 'glucose', 'hba1c', 'insulin', 'शुगर', 'डायबिटीज', 'डायबिटीज़', 'मधुमेह', 'शुगर की बीमारी'],
    ['diabet*', 'sugar', 'blood sugar^1', 'glucose', 'hba1c^.95', 'insulin^.9', 'metformin^.85', 'hypoglyc*^.8', 'low blood sugar^.9', 'prediabet*^.9', 'sugar level*^.9', 'diabetic foot^.8', 'thyroid^.25', 'weight^.25', 'diet^.3', 'neuropathy^.5', 'kidney^.25', 'yoga for diabetes^.9']),
  C('bp', ['bp', 'blood pressure', 'hypertension', 'high bp', 'low bp', 'ब्लड प्रेशर', 'बीपी', 'रक्तचाप', 'हाई बीपी', 'लो बीपी'],
    ['blood pressure', 'bp', 'hypertension^.95', 'low blood pressure^.8', 'high blood pressure^1', 'salt^.5', 'heart^.35', 'stroke^.4', 'kidney^.25', 'amlodipine^.7', 'telmisartan^.7', 'cholesterol^.3', 'yoga for high blood pressure^.9']),
  C('cholesterol', ['cholesterol', 'lipid', 'ldl', 'triglyceride', 'triglycerides', 'कोलेस्ट्रॉल', 'कोलेस्ट्राल', 'चर्बी खून में'],
    ['cholesterol', 'lipid', 'ldl^.95', 'hdl^.9', 'triglyceride*^.9', 'statin*^.8', 'heart^.4', 'fatty liver^.4', 'oil^.3', 'egg*^.3', 'heart blockage^.5']),
  C('heart', ['heart', 'heart attack', 'cardiac', 'chest pain', 'dil', 'दिल', 'हार्ट', 'हार्ट अटैक', 'दिल का दौरा', 'सीने में दर्द', 'छाती में दर्द', 'blockage'],
    ['heart', 'cardiac^.9', 'chest pain^.95', 'heart attack^1', 'cardiac arrest^.9', 'blockage^.9', 'angioplasty^.8', 'bypass^.8', 'ecg^.8', 'palpitation*^.8', 'cholesterol^.55', 'blood pressure^.5', 'stroke^.5', 'cpr^.7', 'angina^.9', 'breathless*^.45']),
  C('stroke', ['stroke', 'paralysis', 'lakwa', 'lakva', 'brain attack', 'लकवा', 'पक्षाघात', 'स्ट्रोक'],
    ['stroke', 'paralysis', 'bell*^.6', 'face droop*^.8', 'fast^.5', 'blood pressure^.5', 'clot*^.5', 'brain^.5', 'weakness^.35']),
  C('thyroid', ['thyroid', 'goitre', 'goiter', 'tsh', 'थायरॉइड', 'थायराइड', 'घेंघा'],
    ['thyroid', 'tsh^.95', 'hypothyroid*^.95', 'hyperthyroid*^.95', 'goit*^.8', 'levothyroxine^.8', 'thyronorm^.8', 'weight^.3', 'hair^.3', 'yoga for thyroid^.9']),
  C('kidney', ['kidney', 'kidneys', 'gurda', 'creatinine', 'dialysis', 'किडनी', 'गुर्दा', 'गुर्दे', 'क्रिएटिनिन'],
    ['kidney', 'creatinine^.9', 'egfr^.9', 'dialysis^.9', 'urine^.6', 'stone*^.7', 'uti^.4', 'urolog*^.6', 'bp^.25', 'diabetes^.25', 'swelling^.3']),
  C('urine', ['urine', 'urinary', 'uti', 'peshab', 'pishab', 'burning urination', 'पेशाब', 'पेशाब में जलन', 'मूत्र', 'यूरिन'],
    ['urine', 'urinary^.95', 'uti^.95', 'urination^.95', 'bladder^.9', 'kidney^.5', 'stone*^.5', 'prostate^.7', 'incontinence^.8', 'leaking^.7', 'blood in urine^.9', 'burning^.6']),
  C('liver', ['liver', 'jigar', 'fatty liver', 'hepatitis', 'cirrhosis', 'लिवर', 'जिगर', 'हेपेटाइटिस'],
    ['liver', 'jaundice^.9', 'hepatitis^.9', 'fatty liver^1', 'cirrhosis^.95', 'sgpt^.9', 'sgot^.9', 'alcohol^.5', 'yellow eyes^.8', 'paracetamol^.3']),
  C('asthma', ['asthma', 'breathing', 'breathless', 'breathlessness', 'wheezing', 'inhaler', 'dama', 'saans', 'साँस', 'सांस', 'दमा', 'अस्थमा', 'सांस फूलना', 'साँस फूलना'],
    ['asthma', 'breath*', 'wheez*^.9', 'inhaler^.9', 'lungs^.7', 'copd^.8', 'pneumonia^.6', 'cough^.5', 'allerg*^.4', 'pollution^.45', 'oxygen^.7', 'spo2^.7', 'pranayam*^.6', 'yoga for asthma^.9']),
  C('headache', ['headache', 'head ache', 'migraine', 'sir dard', 'sar dard', 'sirdard', 'सिरदर्द', 'सिर दर्द', 'सर दर्द', 'माइग्रेन', 'आधा सिर दर्द'],
    ['headache', 'migraine^.95', 'head pain^.95', 'tension headache^.95', 'sinus^.5', 'eye strain^.5', 'dizz*^.4', 'blood pressure^.35', 'sleep^.3', 'screen*^.3']),
  C('dizziness', ['dizziness', 'dizzy', 'chakkar', 'vertigo', 'giddiness', 'चक्कर', 'चक्कर आना', 'सिर घूमना'],
    ['dizz*', 'vertigo', 'giddiness', 'faint*^.85', 'low blood pressure^.7', 'anaemia^.6', 'low blood sugar^.6', 'dehydrat*^.5', 'ear^.5', 'balance^.7']),
  C('stress', ['stress', 'tension', 'anxiety', 'chinta', 'worry', 'overthinking', 'panic', 'tanav', 'तनाव', 'टेंशन', 'चिंता', 'घबराहट', 'एंग्जायटी', 'एंजायटी'],
    ['stress', 'anxiety', 'panic^.95', 'tension^.9', 'worry^.9', 'overthinking^.9', 'burnout^.9', 'mental health^.9', 'meditation^.85', 'yoga nidra^.8', 'sleep^.5', 'depression^.5', 'relax*^.7', 'pranayam*^.5']),
  C('depression', ['depression', 'depressed', 'udaas', 'udas', 'sad', 'suicide', 'mood', 'उदासी', 'डिप्रेशन', 'अवसाद', 'मूड', 'मन नहीं लगता'],
    ['depress*', 'sad*^.8', 'mood^.8', 'mental health^.9', 'anxiety^.6', 'stress^.55', 'sleep^.4', 'burnout^.6', 'helpline^.6', 'tele-manas^.7', 'bipolar^.5']),
  C('sleep', ['sleep', 'insomnia', 'neend', 'sleeplessness', 'can\'t sleep', 'cant sleep', 'नींद', 'नींद नहीं आती', 'अनिद्रा'],
    ['sleep*', 'insomnia', 'melatonin^.8', 'snoring^.7', 'sleep apnea^.7', 'yoga nidra^.8', 'bedtime^.8', 'stress^.4', 'anxiety^.4', 'nightmare*^.6', 'tired*^.35']),
  C('weight', ['weight', 'weight loss', 'weight gain', 'obesity', 'fat', 'belly fat', 'motapa', 'vajan', 'wajan', 'diet', 'वज़न', 'वजन', 'मोटापा', 'पेट की चर्बी', 'वज़न घटाना', 'वजन कम'],
    ['weight', 'obesity^.95', 'belly fat^.95', 'bmi^.9', 'weight loss^1', 'diet^.7', 'calorie*^.7', 'waist^.7', 'thyroid^.35', 'pcos^.4', 'exercise^.5', 'walking^.5', 'yoga for weight loss^.9', 'intermittent fasting^.7', 'ozempic^.5', 'sleep^.3']),
  C('bone', ['bone', 'bones', 'joint', 'joints', 'joint pain', 'arthritis', 'gathiya', 'haddi', 'हड्डी', 'हड्डियां', 'जोड़', 'जोड़ों का दर्द', 'गठिया', 'घुटने का दर्द'],
    ['bone', 'joint*', 'arthritis^.95', 'osteoporosis^.9', 'calcium^.8', 'vitamin d^.8', 'knee^.9', 'gout^.8', 'uric acid^.8', 'fracture*^.6', 'physiotherapy^.6', 'back pain^.5', 'frozen shoulder^.8', 'spondyl*^.7', 'yoga for knee pain^.9']),
  C('back', ['back', 'back pain', 'backache', 'kamar', 'kamar dard', 'spine', 'neck pain', 'sciatica', 'slip disc', 'कमर', 'कमर दर्द', 'कमर में दर्द', 'पीठ दर्द', 'पीठ', 'गर्दन दर्द'],
    ['back', 'spine^.9', 'sciatica^.9', 'slip* disc^.9', 'spondyl*^.8', 'neck^.85', 'posture^.8', 'lumbar^.9', 'yoga for back^.9', 'ergonomic*^.5', 'desk^.5', 'physiotherapy^.6']),
  C('skin', ['skin', 'twacha', 'rash', 'itching', 'itch', 'khujli', 'allergy skin', 'त्वचा', 'स्किन', 'खुजली', 'चकत्ते', 'दाने'],
    ['skin', 'rash^.9', 'itch*^.9', 'eczema^.85', 'psoriasis^.85', 'fungal^.8', 'ringworm^.8', 'hives^.85', 'allerg*^.6', 'dermat*^.7', 'acne^.5', 'sunscreen^.5', 'pigmentation^.6', 'dry skin^.9', 'scabies^.8']),
  C('acne', ['acne', 'pimple', 'pimples', 'mudhase', 'muhase', 'pimple marks', 'acne scars', 'dark spots', 'मुँहासे', 'मुंहासे', 'पिंपल', 'दाग', 'दाग धब्बे'],
    ['acne', 'pimple*', 'scar*^.9', 'dark spot*^.85', 'pigmentation^.7', 'blackhead*^.8', 'face^.5', 'oily skin^.8', 'sunscreen^.4', 'melasma^.6', 'skin^.4']),
  C('hair', ['hair', 'hair fall', 'hairfall', 'baal', 'baal jhadna', 'baldness', 'gaanjapan', 'बाल', 'बाल झड़ना', 'बालों का झड़ना', 'गंजापन'],
    ['hair', 'hair fall^1', 'hair loss^1', 'dandruff^.9', 'bald*^.9', 'scalp^.85', 'minoxidil^.8', 'ferritin^.7', 'iron^.45', 'thyroid^.4', 'biotin^.7', 'pcos^.4', 'lice^.5', 'grey*^.6']),
  C('eye', ['eye', 'eyes', 'aankh', 'aankhen', 'vision', 'nazar', 'eyesight', 'chashma', 'spectacles', 'आंख', 'आँख', 'आँखें', 'नज़र', 'चश्मा', 'नजर कमज़ोर'],
    ['eye*', 'vision^.95', 'sight^.9', 'cataract^.9', 'glaucoma^.9', 'lasik^.9', 'spectacle*^.8', 'glasses^.8', 'contact lens*^.8', 'conjunctivitis^.9', 'screen*^.5', 'squint^.8', 'ophthalm*^.7']),
  C('ear', ['ear', 'ears', 'kaan', 'hearing', 'earache', 'tinnitus', 'कान', 'कान दर्द', 'कान में आवाज़', 'सुनाई'],
    ['ear*', 'hearing^.95', 'tinnitus^.9', 'vertigo^.5', 'wax^.8', 'deaf*^.9', 'infection*^.35', 'ent^.5']),
  C('nose', ['nose', 'naak', 'sinus', 'nasal', 'nosebleed', 'blocked nose', 'नाक', 'साइनस', 'नकसीर', 'नाक बंद', 'नाक से खून'],
    ['nose', 'nasal^.95', 'sinus^.9', 'nosebleed*^.9', 'septum^.9', 'polyp*^.85', 'allerg*^.6', 'sneez*^.7', 'cold^.4', 'neti^.8', 'smell^.6', 'snoring^.5']),
  C('teeth', ['teeth', 'tooth', 'dental', 'dentist', 'daant', 'daant dard', 'gums', 'cavity', 'दांत', 'दाँत', 'दांत दर्द', 'मसूड़े', 'कैविटी'],
    ['teeth', 'tooth', 'dental^.95', 'dentist^.9', 'cavit*^.95', 'gum*^.9', 'braces^.8', 'root canal^.9', 'wisdom tooth^.9', 'brush*^.8', 'bad breath^.8', 'mouth ulcer*^.6', 'oral^.7', 'toothache^1']),
  C('allergy', ['allergy', 'allergies', 'allergic', 'sneezing', 'dust allergy', 'एलर्जी', 'छींक', 'छींकें'],
    ['allerg*', 'sneez*^.85', 'hay fever^.9', 'antihistamine*^.8', 'cetirizine^.8', 'dust^.7', 'pollen^.7', 'rhinitis^.9', 'hives^.7', 'asthma^.45', 'sinus^.45', 'food allergy^.9', 'eczema^.4']),
  C('piles', ['piles', 'haemorrhoids', 'hemorrhoids', 'bawasir', 'fissure', 'fistula', 'बवासीर', 'पाइल्स', 'भगंदर'],
    ['piles', 'haemorrhoid*', 'hemorrhoid*', 'fissure^.9', 'fistula^.9', 'blood in stool^.9', 'constipation^.5', 'rectal^.8', 'anal^.8']),
  C('anaemia', ['anaemia', 'anemia', 'haemoglobin', 'hemoglobin', 'hb', 'khoon ki kami', 'iron deficiency', 'blood less', 'खून की कमी', 'एनीमिया', 'हीमोग्लोबिन', 'खून कम'],
    ['anaemia', 'anemia', 'haemoglobin^.95', 'hemoglobin^.95', 'iron*^.9', 'ferritin^.85', 'pale^.7', 'tired*^.35', 'vitamin b12^.6', 'folic acid^.5', 'heavy period*^.5', 'dizz*^.3']),
  C('vitamin', ['vitamin', 'vitamins', 'deficiency', 'calcium', 'b12', 'vitamin d', 'vitamin b12', 'supplement', 'supplements', 'विटामिन', 'कैल्शियम', 'कमी'],
    ['vitamin*', 'deficienc*^.9', 'calcium^.9', 'b12^.9', 'iron^.8', 'zinc^.7', 'magnesium^.7', 'omega^.6', 'supplement*^.8', 'folic acid^.7', 'multivitamin*^.8', 'sunlight^.5']),
  C('yoga', ['yoga', 'yog', 'pranayam', 'pranayama', 'meditation', 'asana', 'surya namaskar', 'योग', 'प्राणायाम', 'ध्यान', 'सूर्य नमस्कार', 'आसन'],
    ['yoga', 'pranayam*^.95', 'meditation^.9', 'surya namaskar^.95', 'kapalbhati^.9', 'anulom vilom^.9', 'asana*^.9', 'yoga nidra^.9', 'breathing exercise*^.85', 'neti^.6', 'stretching^.5', 'exercise^.4']),
  C('exercise', ['exercise', 'workout', 'gym', 'fitness', 'running', 'walking', 'steps', 'kasrat', 'व्यायाम', 'कसरत', 'जिम', 'वर्कआउट', 'पैदल चलना'],
    ['exercise', 'workout^.95', 'gym^.9', 'fitness^.9', 'running^.85', 'walking^.85', 'steps^.7', 'strength^.7', 'stretch*^.7', 'protein^.45', 'creatine^.5', 'yoga^.45', 'weight loss^.4', 'warm-up^.6', 'injur*^.4']),
  C('diet', ['diet', 'food', 'nutrition', 'what to eat', 'khana', 'khana kya khayein', 'आहार', 'खाना', 'खान पान', 'क्या खाएं', 'डाइट'],
    ['diet', 'food*^.8', 'nutrition^.9', 'eat*^.7', 'protein^.6', 'meal*^.7', 'millet*^.6', 'ghee^.5', 'oil^.5', 'sugar^.4', 'salt^.4', 'tea^.4', 'milk^.5', 'fruit*^.5', 'vegetable*^.5', 'kitchen^.5', 'adulteration^.45']),
  C('cancer', ['cancer', 'tumour', 'tumor', 'lump', 'biopsy', 'कैंसर', 'ट्यूमर', 'गांठ'],
    ['cancer', 'tumour*', 'tumor*', 'biopsy^.9', 'oncolog*^.8', 'lump*^.7', 'mammogram^.7', 'screening^.5', 'smok*^.4', 'tobacco^.5', 'hpv^.5', 'pap smear^.7']),
  C('smoking', ['smoking', 'smoke', 'tobacco', 'cigarette', 'gutka', 'vaping', 'bidi', 'alcohol', 'drinking', 'शराब', 'सिगरेट', 'तंबाकू', 'गुटका', 'धूम्रपान', 'नशा'],
    ['smok*', 'tobacco^.95', 'cigarette*^.95', 'vaping^.9', 'e-cigarette*^.9', 'gutka^.9', 'chewing tobacco^.9', 'alcohol^.8', 'quit*^.8', 'lung*^.5', 'cancer^.4', 'addiction^.8']),
  C('first aid', ['first aid', 'emergency', 'accident', 'burn', 'burns', 'cut', 'bleeding', 'snake bite', 'dog bite', 'choking', 'cpr', 'फर्स्ट एड', 'इमरजेंसी', 'जलना', 'कटना', 'सांप का काटना', 'कुत्ता काटना'],
    ['first aid', 'emergency^.9', 'cpr^.9', 'choking^.9', 'burn*^.8', 'bleeding^.7', 'snake*^.9', 'dog bite^.9', 'rabies^.85', 'wound*^.8', 'fracture*^.6', 'heat stroke^.8', 'poison*^.8', 'unconscious^.8']),
  C('vaccine', ['vaccine', 'vaccination', 'vaccines', 'teeka', 'tika', 'immunization', 'injection', 'टीका', 'टीकाकरण', 'वैक्सीन', 'इंजेक्शन'],
    ['vaccin*', 'immunisation^.95', 'immunization^.95', 'injection*^.7', 'booster^.8', 'hpv^.6', 'schedule^.6', 'baby^.4', 'fever after vaccination^.9']),
  C('covid', ['covid', 'corona', 'coronavirus', 'flu', 'influenza', 'swine flu', 'कोविड', 'कोरोना', 'फ्लू'],
    ['covid*', 'corona*', 'flu*^.9', 'influenza^.9', 'viral^.6', 'mask*^.6', 'oxygen^.6', 'spo2^.6', 'fever^.5', 'cough^.4']),
  C('mosquito', ['dengue', 'malaria', 'chikungunya', 'mosquito', 'डेंगू', 'मलेरिया', 'चिकनगुनिया', 'मच्छर'],
    ['dengue', 'malaria', 'chikungunya', 'mosquito*^.9', 'platelet*^.8', 'fever^.6', 'monsoon^.6', 'typhoid^.35', 'viral^.4']),
  C('men', ['men', 'mens health', 'male', 'purush', 'prostate', 'testosterone', 'पुरुष', 'प्रोस्टेट'],
    ['prostate^.95', 'testosterone^.9', 'erectile^.85', 'libido^.8', 'sperm^.85', 'male fertility^.9', 'premature ejaculation^.85', 'hair loss^.5', 'urinary^.5', 'beard*^.4']),
];

// Parse "term^.8" / "prefix*" into { term, w, prefix }.
export function parseTerm(raw) {
  const m = /^(.*?)(?:\^(\d*\.?\d+))?$/.exec(String(raw).trim());
  let term = m[1].trim().toLowerCase();
  const w = m[2] ? parseFloat(m[2]) : 1;
  const prefix = term.endsWith('*');
  if (prefix) term = term.slice(0, -1);
  return { term, w, prefix };
}

// Every concept term as a flat list (used by the index builder so words that
// matter to a concept are kept even when they occur only a couple of times).
export function allConceptTerms() {
  const set = new Set();
  for (const c of CONCEPTS) for (const t of c.terms) set.add(parseTerm(t).term);
  return [...set];
}

// Hindi words people type in Devanagari for things we write in English (loanwords), plus
// the "filler" nouns ("लक्षण" = symptoms) that only help ranking. Keys are written naturally;
// they are normalised (nukta, chandrabindu) when loaded. Values are English search words.
export const HI_LOAN = {
  'टेस्ट': 'test', 'जांच': 'test', 'स्टोन': 'stone', 'पथरी': 'stone', 'इन्फेक्शन': 'infection', 'इंफेक्शन': 'infection', 'संक्रमण': 'infection',
  'टैबलेट': 'tablet', 'टेबलेट': 'tablet', 'गोली': 'tablet', 'दवा': 'medicine', 'दवाई': 'medicine', 'दवाइयां': 'medicine', 'डॉक्टर': 'doctor',
  'सर्जरी': 'surgery', 'ऑपरेशन': 'surgery', 'स्कैन': 'scan', 'एक्सरे': 'xray', 'एक्स-रे': 'xray', 'टीबी': 'tb', 'क्षय': 'tb', 'तपेदिक': 'tb',
  'कैल्शियम': 'calcium', 'प्रोटीन': 'protein', 'आयरन': 'iron', 'ज़िंक': 'zinc', 'जिंक': 'zinc', 'इंजेक्शन': 'injection', 'डाइट': 'diet',
  'एक्सरसाइज': 'exercise', 'योगा': 'yoga', 'मेडिटेशन': 'meditation', 'स्ट्रेस': 'stress', 'पैनिक': 'panic', 'फीवर': 'fever', 'कफ': 'phlegm',
  'वायरल': 'viral', 'बेबी': 'baby', 'किड्स': 'kids', 'चाइल्ड': 'child', 'ब्लड': 'blood', 'प्रेशर': 'pressure', 'एसिड': 'acid', 'यूरिक': 'uric',
  'वीर्य': 'semen', 'शुक्राणु': 'sperm', 'शीघ्रपतन': 'ejaculation', 'लिंग': 'penis', 'योनि': 'vaginal', 'सफेद पानी': 'discharge', 'ल्यूकोरिया': 'discharge',
  'बी12': 'b12', 'बी 12': 'b12', 'थायराइड': 'thyroid', 'हार्मोन': 'hormone', 'इलाज': 'treatment', 'उपचार': 'treatment', 'लक्षण': 'symptoms',
  'कारण': 'causes', 'उपाय': 'remedy', 'घरेलू': 'home', 'नुस्खे': 'remedy', 'नुस्खा': 'remedy', 'समस्या': 'problem', 'परेशानी': 'problem', 'तकलीफ': 'problem',
  'फ्लू': 'flu', 'मसूड़े': 'gum', 'मुंह': 'mouth', 'छाले': 'ulcer', 'पेशाब': 'urine', 'मल': 'stool',
  'पानी': 'water', 'नमक': 'salt', 'चीनी': 'sugar', 'घी': 'ghee', 'दूध': 'milk', 'दही': 'curd', 'चाय': 'tea', 'कॉफी': 'coffee', 'अंडा': 'egg', 'अंडे': 'egg',
  'फल': 'fruit', 'सब्जी': 'vegetable', 'सब्ज़ी': 'vegetable', 'चावल': 'rice', 'रोटी': 'roti', 'आंवला': 'amla', 'हल्दी': 'turmeric', 'अदरक': 'ginger',
  'डी': 'd', 'सी': 'c', 'चेहरे': 'face', 'चेहरा': 'face', 'जलन': 'burning', 'खाएं': 'diet', 'खाएँ': 'diet', 'खाये': 'diet', 'खाइए': 'diet', 'खाना': 'food', 'खाने': 'food', 'खानपान': 'diet', 'आहार': 'diet', 'परहेज': 'diet', 'चोट': 'injury', 'मोच': 'sprain', 'फ्रैक्चर': 'fracture', 'जलना': 'burn', 'सांप': 'snake', 'कुत्ते': 'dog',
};

// ---- Roman-script Hindi (Hinglish) -------------------------------------------------
// Filler words that carry no search meaning ("hichki aane ka karan kya hai").
export const ROMAN_STOP = new Set(('kyu kyun kyon hota hoti hote hona hain ho hoga hogi jata jaata jati jaati jaye jaaye jaane aata aati aate aane aana aa aaya aayi pad padte padta padti padna kitne kitna kitni din kab kaise kaisa kre kare kren karen karna kar karte karta karti rahi rahe raha rahta rahti gaye gaya gayi lag laga lagi lage agar ya to pr par ne bhi hi na nahi nhi mat wala wali wale nikale nikalna nikalta badh badhna badhta ek is us iske uske mujhe mera meri mere apne kuch koi sabse zyada jyada bahut thoda full form in english hindi meaning matlab mein me ko se ka ki ke hai kya ki bhai karne karni karo kijiye kijie door dur tarika tarike tariqa tarikay rakhe rakhen rakhna peena pina jayega jayegi hone honi honge honay lagta lagti lagte lagne jaana hoon hun please plz batao batayen bataye bataiye chahiye chahie sakta sakti sakte lete lena dena lekar liye liya hua hui hue tha thi the vo woh yeh ye').split(/\s+/));

// Hinglish word → English search words (only used for words that are not already a known trigger).
export const HI_ROMAN = {
  lakshan: 'symptoms', lakshano: 'symptoms', alamat: 'symptoms', alamaat: 'symptoms', ilaj: 'treatment', ilaaj: 'treatment', upchar: 'treatment', ilaz: 'treatment',
  karan: 'causes', wajah: 'causes', vajah: 'causes', upay: 'remedy', upaay: 'remedy', gharelu: 'home', nuskhe: 'remedy', nuskha: 'remedy', ghar: 'home',
  samasya: 'problem', dikkat: 'problem', takleef: 'problem', taklif: 'problem', bimari: 'problem', bimaari: 'problem', rog: 'problem', roknay: 'prevention', rokne: 'prevention',
  nakhun: 'nail', nakhoon: 'nail', nakhuno: 'nail', pair: 'feet', pairo: 'feet', pairon: 'feet', paon: 'feet', pao: 'feet', haath: 'hands', hath: 'hands', haathon: 'hands',
  aankh: 'eye', aankhon: 'eye', aankhein: 'eye', ankh: 'eye', gala: 'throat', gale: 'throat', muh: 'mouth', mooh: 'mouth', munh: 'mouth', chehra: 'face', chehre: 'face',
  seena: 'chest', seene: 'chest', peeth: 'back', bhookh: 'appetite', pyas: 'thirst', khujli: 'itching', jalan: 'burning', sujan: 'swelling', soojan: 'swelling',
  ghav: 'wound', phoda: 'boil', phunsi: 'pimple', phunsiyan: 'pimple', daad: 'ringworm', chhale: 'ulcer', chale: 'ulcer', kala: 'dark', kale: 'dark', kali: 'dark',
  neela: 'blue', neele: 'blue', peela: 'yellow', peele: 'yellow', lal: 'red', safed: 'white', badan: 'body', shareer: 'body', sharir: 'body', body: 'body',
  garmi: 'heat', dhoop: 'sun', barish: 'monsoon', thakan: 'tired', kamzor: 'weakness', kamjor: 'weakness', motapa: 'weight', patla: 'underweight', patle: 'underweight',
  bachche: 'child', bacchon: 'child', bachon: 'child', bachcha: 'child', mahila: 'women', mahilaon: 'women', aurat: 'women', purush: 'men', budhape: 'elderly', budhapa: 'elderly',
  khana: 'food', khane: 'food', khaye: 'diet', khayein: 'diet', khaen: 'diet', parhej: 'diet', dawai: 'medicine', dawa: 'medicine', davai: 'medicine', goli: 'tablet', goliyan: 'tablet',
  operation: 'surgery', jaanch: 'test', janch: 'test', report: 'report', ghatana: 'reduce', ghatayein: 'reduce', badhana: 'increase', badhayein: 'increase',
};

// Extra concepts for everyday Hinglish / Hindi queries (merged into CONCEPTS below).
export const MORE_CONCEPTS = [
  C('bruise', ['bruise', 'bruises', 'bruising', 'neel', 'neel padna', 'neel pad', 'body par neel', 'नील', 'नील पड़ना', 'नीले निशान', 'नील के निशान'],
    ['bruis*', 'easy bruising^1', 'platelet*^.5', 'vitamin c^.4', 'vitamin k^.5', 'blood thinner*^.5', 'bleeding^.4', 'low platelet^.5']),
  C('nails', ['nail', 'nails', 'nakhun', 'nakhoon', 'nail fungus', 'toenail', 'toenails', 'नाखून', 'नाखून खराब', 'नाखून सड़ना', 'पैर के नाखून'],
    ['nail*', 'fungal^.7', 'fungus^.6', 'toenail*^.9', 'fingernail*^.9', 'ingrown^.8', 'psoriasis^.25', 'anaemia^.25']),
  C('lice', ['lice', 'louse', 'ju', 'joon', 'jun', 'sir ki ju', 'sir ju', 'head lice', 'जूं', 'जुएं', 'जू', 'सिर की जूं', 'सिर में जुएं'],
    ['lice', 'head lice', 'nits^.9', 'scalp^.6', 'itch*^.4', 'dandruff^.3']),
  C('measles', ['measles', 'khasra', 'khasre', 'खसरा', 'rubella', 'mmr', 'german measles'],
    ['measles', 'rubella^.8', 'mmr^.7', 'rash^.4', 'vaccin*^.4', 'fever^.3', 'chickenpox^.3']),
  C('chickenpox', ['chickenpox', 'chicken pox', 'chhoti mata', 'choti mata', 'chotimata', 'छोटी माता', 'छोटी माता के लक्षण', 'varicella', 'smallpox'],
    ['chickenpox', 'varicella', 'shingles^.6', 'blister*^.5', 'rash^.4', 'itch*^.4', 'vaccin*^.3', 'measles^.3']),
  C('ovulation', ['ovulation', 'ovulate', 'ovulation date', 'ovulation calculator', 'ovulation period', 'fertile days', 'fertile window', 'safe period', 'ओवुलेशन', 'ओव्यूलेशन', 'ओवुलेशन कैलकुलेटर', 'अंडोत्सर्ग'],
    ['ovulation', 'fertile^.95', 'fertile days', 'cycle^.5', 'conceive^.5', 'pregnan*^.35', 'periods^.35', 'pcos^.3', 'tracking^.4']),
  C('coldhands', ['cold hands', 'cold feet', 'cold hands and feet', 'pair thanda', 'pairo thanda', 'pairon thanda', 'thanda pair', 'thande pair', 'haath pair thande', 'thande haath pair', 'haath thanda', 'हाथ पैर ठंडे', 'पैर ठंडे', 'हाथ ठंडे', 'ठंडे हाथ पैर'],
    ['cold hands', 'cold feet', 'hands and feet^.9', 'raynaud*^.8', 'circulation^.7', 'poor circulation^.8', 'anaemia^.4', 'thyroid^.4', 'low blood pressure^.3']),
  C('discharge', ['white discharge', 'safed pani', 'safed paani', 'सफेद पानी', 'ल्यूकोरिया', 'leucorrhoea', 'leukorrhea', 'leucorrhea', 'discharge', 'vaginal discharge', 'सफेद पानी की समस्या'],
    ['discharge', 'leucorrhoea', 'white discharge', 'vaginal^.7', 'yeast^.6', 'thrush^.6', 'infection*^.4', 'itching^.3']),
  C('sgpt', ['sgpt', 'sgot', 'alt', 'ast', 'liver enzymes', 'liver function', 'lft', 'एसजीपीटी', 'एसजीओटी'],
    ['sgpt', 'sgot', 'liver function^.9', 'lft^.9', 'enzyme*^.8', 'liver^.6']),
  C('darkcircles', ['dark circles', 'dark circle', 'eye darkness', 'kale ghere', 'aankhon neeche kale ghere', 'काले घेरे', 'आँखों के नीचे काले घेरे', 'डार्क सर्कल'],
    ['dark circles', 'under eyes^.9', 'under-eye^.9', 'eye bags^.8', 'puffy eyes^.7', 'sleep^.3', 'screen*^.3', 'anaemia^.25']),
  C('throat', ['throat', 'sore throat', 'gala dard', 'gale mein kharash', 'kharash', 'गला', 'गले', 'गले में खराश', 'खराश', 'tonsil', 'tonsils', 'टॉन्सिल', 'गले में दर्द'],
    ['throat', 'sore throat', 'tonsil*^.9', 'strep*^.7', 'voice^.5', 'hoarse*^.6', 'cough^.4', 'cold^.4']),
  C('tb', ['tb', 'tuberculosis', 'टीबी', 'क्षय रोग', 'तपेदिक'],
    ['tuberculosis', 'tb', 'sputum^.6', 'cough^.5', 'contact tracing^.5', 'weight loss^.3']),
  C('jaundice', ['jaundice', 'piliya', 'pilia', 'पीलिया', 'yellow eyes', 'peeli aankhen', 'पीली आँखें'],
    ['jaundice', 'yellow eyes^.9', 'yellow skin^.9', 'bilirubin^.8', 'newborn jaundice^.8', 'hepatitis^.6', 'liver^.45']),
];
MORE_CONCEPTS.push(C('dandruff', ['dandruff', 'dandruf', 'roosi', 'flaky scalp', 'itchy scalp', 'रूसी', 'सिर में रूसी', 'सिर की रूसी'], ['dandruff', 'scalp^.8', 'seborrh*^.8', 'flaky^.8', 'hair^.4', 'itch*^.35', 'fungal^.3']));
CONCEPTS.push(...MORE_CONCEPTS);
