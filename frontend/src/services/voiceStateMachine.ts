import { CROP_LABELS, DAMAGE_LABELS } from '../i18n/translations';
import { ConversationState, ConversationTurn, CropLossReport, Language } from '../types';

const TAMIL_NUMBERS: Record<string, number> = {
  அரை: 0.5,
  arai: 0.5,
  half: 0.5,
  ஒன்று: 1,
  ஒண்ணு: 1,
  ஒரு: 1,
  onnu: 1,
  ondru: 1,
  oru: 1,
  one: 1,
  ஒன்றரை: 1.5,
  onnarai: 1.5,
  இரண்டு: 2,
  ரெண்டு: 2,
  rendu: 2,
  irandu: 2,
  two: 2,
  ரெண்டரை: 2.5,
  rendarai: 2.5,
  மூன்று: 3,
  மூணு: 3,
  moonu: 3,
  moondru: 3,
  three: 3,
  நான்கு: 4,
  நாலு: 4,
  naalu: 4,
  four: 4,
  ஐந்து: 5,
  அஞ்சு: 5,
  anju: 5,
  five: 5,
  ஆறு: 6,
  aaru: 6,
  six: 6,
  ஏழு: 7,
  ezhu: 7,
  seven: 7,
  எட்டு: 8,
  ettu: 8,
  eight: 8,
  ஒன்பது: 9,
  onbadhu: 9,
  nine: 9,
  பத்து: 10,
  paththu: 10,
  ten: 10,
};

const CROP_MATCHERS: Record<string, string[]> = {
  paddy: ['paddy', 'rice', 'nel', 'nellu', 'நெல்', 'நெல்லு', 'சம்பா', 'குறுவை', 'தாளடி', 'பேடி', 'பாடி', 'ரைஸ்'],
  sugarcane: ['sugarcane', 'sugar cane', 'cane', 'karumbu', 'கரும்பு', 'சுகர் கேன்', 'சுகர்கேன்', 'சுகர்'],
  banana: ['banana', 'plantain', 'vazhai', 'vaazhai', 'வாழை', 'பனானா'],
  cotton: ['cotton', 'paruthi', 'பருத்தி', 'காட்டன்'],
  groundnut: ['groundnut', 'peanut', 'kadalai', 'நிலக்கடலை', 'வேர்க்கடலை', 'கடலை', 'கிரவுண்ட்நட்', 'கிரவுண்ட் நட்', 'பீநட்'],
  maize: ['maize', 'corn', 'cholam', 'மக்காச்சோளம்', 'சோளம்', 'கார்ன்', 'மெய்ஸ்'],
  blackgram: ['blackgram', 'black gram', 'ulundhu', 'ulundu', 'உளுந்து', 'உளுத்தம்', 'பிளாக் கிராம்'],
  coconut: ['coconut', 'thennai', 'தென்னை', 'தேங்காய்', 'கோகனட்'],
  chilli: ['chilli', 'chili', 'milagai', 'மிளகாய்', 'சில்லி'],
  turmeric: ['turmeric', 'manjal', 'மஞ்சள்', 'டர்மரிக்'],
  onion: ['onion', 'vengayam', 'வெங்காயம்', 'ஆனியன்'],
  tomato: ['tomato', 'thakkali', 'தக்காளி', 'டொமேட்டோ'],
  millets: ['millet', 'millets', 'ragi', 'kambu', 'கேழ்வரகு', 'கம்பு', 'சிறுதானியம்'],
};

const DAMAGE_MATCHERS: Record<string, string[]> = {
  heavy_rain: ['heavy rain', 'rain', 'rainfall', 'mazhai', 'malai', 'மழை', 'கனமழை', 'ரெயின்', 'ஹெவி ரெயின்'],
  flood: ['flood', 'waterlogging', 'submerged', 'vellam', 'வெள்ளம்', 'நீர்', 'தண்ணீர்', 'தண்ணி', 'ஃபிளட்', 'பிளட்'],
  cyclone: ['cyclone', 'storm', 'puyal', 'புயல்', 'சைக்ளோன்', 'ஸ்டார்ம்'],
  hailstorm: ['hail', 'hailstorm', 'aalankatti', 'ஆலங்கட்டி', 'ஹெயில்'],
  drought: ['drought', 'dry', 'varatchi', 'வறட்சி', 'டிரவுட்'],
  wind: ['wind', 'gale', 'kaatru', 'காற்று', 'விண்ட்'],
  pest: ['pest', 'disease', 'poochi', 'பூச்சி', 'நோய்', 'பெஸ்ட்'],
};

const VILLAGE_TO_DISTRICT: Record<string, { village: string; district: string }> = {
  thiruvaiyaru: { village: 'Thiruvaiyaru', district: 'Thanjavur' },
  திருவையாறு: { village: 'Thiruvaiyaru', district: 'Thanjavur' },
  kumbakonam: { village: 'Kumbakonam', district: 'Thanjavur' },
  கும்பகோணம்: { village: 'Kumbakonam', district: 'Thanjavur' },
  pattukkottai: { village: 'Pattukkottai', district: 'Thanjavur' },
  பட்டுக்கோட்டை: { village: 'Pattukkottai', district: 'Thanjavur' },
  orathanadu: { village: 'Orathanadu', district: 'Thanjavur' },
  ஒரத்தநாடு: { village: 'Orathanadu', district: 'Thanjavur' },
  mannargudi: { village: 'Mannargudi', district: 'Tiruvarur' },
  மன்னார்குடி: { village: 'Mannargudi', district: 'Tiruvarur' },
  sirkazhi: { village: 'Sirkazhi', district: 'Mayiladuthurai' },
  சீர்காழி: { village: 'Sirkazhi', district: 'Mayiladuthurai' },
  chidambaram: { village: 'Chidambaram', district: 'Cuddalore' },
  சிதம்பரம்: { village: 'Chidambaram', district: 'Cuddalore' },
  lalgudi: { village: 'Lalgudi', district: 'Tiruchirappalli' },
  லால்குடி: { village: 'Lalgudi', district: 'Tiruchirappalli' },
  melur: { village: 'Melur', district: 'Madurai' },
  மேலூர்: { village: 'Melur', district: 'Madurai' },
};

const DISTRICTS: Record<string, string[]> = {
  Thanjavur: ['thanjavur', 'tanjore', 'தஞ்சாவூர்', 'தஞ்சை'],
  Tiruvarur: ['tiruvarur', 'thiruvarur', 'திருவாரூர்'],
  Nagapattinam: ['nagapattinam', 'nagai', 'நாகப்பட்டினம்'],
  Mayiladuthurai: ['mayiladuthurai', 'மயிலாடுதுறை'],
  Cuddalore: ['cuddalore', 'கடலூர்'],
  Madurai: ['madurai', 'மதுரை'],
  Tiruchirappalli: ['tiruchirappalli', 'trichy', 'திருச்சி'],
  Erode: ['erode', 'ஈரோடு'],
  Coimbatore: ['coimbatore', 'kovai', 'கோயம்புத்தூர்'],
  Salem: ['salem', 'சேலம்'],
  Tirunelveli: ['tirunelveli', 'nellai', 'திருநெல்வேலி'],
};

const QUESTION_ORDER = [
  'crop',
  'damage_type',
  'acres',
  'incident_date',
  'incident_time',
  'village',
  'district',
  'survey_number',
  'policy_number',
  'farmer_name',
  'mobile',
] as const;

const OPTIONAL_SKIPPABLE_FIELDS = new Set(['incident_time', 'survey_number', 'policy_number']);

const NON_VALUE_PHRASES = [
  'purila',
  'puriyala',
  'புரியல',
  'புரியவில்லை',
  'புரியலையே',
  'theriyala',
  'theriyathu',
  'தெரியல',
  'தெரியாது',
  'dont know',
  "don't know",
  'not sure',
  'skip',
  'later',
  'பிறகு',
  'தவிர்க்கவும்',
  'help',
  'உதவி',
  'explain',
  'என்ன',
  'what',
  'why',
  'yen',
  'ஏன்',
  'hello',
  'hi',
  'vanakkam',
  'வணக்கம்',
  'yes',
  'yeah',
  'ok',
  'okay',
  'correct',
  'ஆமா',
  'ஆமாம்',
  'சரி',
  'எஸ்',
  'ஓகே',
  'கரெக்ட்',
  'no',
  'nope',
  'wrong',
  'இல்லை',
  'இல்ல',
  'தவறு',
  'மாற்று',
  'நோ',
  'stop',
  'நிறுத்து',
  'போதும்',
  'cancel',
  'repeat',
  'again',
  'திரும்ப',
  'மறுபடியும்',
  'back',
  'previous',
  'பின்னால்',
  'முந்தைய',
];

function isNonValuePhrase(lower: string): boolean {
  return NON_VALUE_PHRASES.some(
    (p) => lower === p || lower.includes(p)
  );
}

export function getQuestionPrompt(field: string, lang: Language): string {
  const prompts: Record<string, { ta: string; en: string }> = {
    crop: {
      ta: 'உங்கள் வயலில் எந்தப் பயிர் சேதமானது? (எ.கா. நெல், வாழை, கரும்பு)',
      en: 'Which crop was damaged on your farm? (e.g., Paddy, Banana, Sugarcane)',
    },
    damage_type: {
      ta: 'எதனால் பயிர் பாதிக்கப்பட்டது? (மழை, வெள்ளம், புயல், அல்லது வறட்சி)',
      en: 'What caused the crop damage? (Heavy rain, flood, cyclone, or drought)',
    },
    acres: {
      ta: 'தோராயமாக எத்தனை ஏக்கர் பாதிக்கப்பட்டுள்ளது?',
      en: 'Roughly how many acres of crop were affected?',
    },
    incident_date: {
      ta: 'இந்தச் சேதம் எப்போது நடந்தது? (இன்று, நேற்று, அல்லது தேதி சொல்லுங்கள்)',
      en: 'When did this damage happen? (Today, yesterday, or a date)',
    },
    incident_time: {
      ta: 'அன்று எந்த நேரத்தில் நடந்தது? (காலை, மதியம், மாலை, அல்லது இரவு — தெரியாவிட்டால் "தெரியல" எனலாம்)',
      en: 'Around what time did it happen? (Morning, afternoon, evening, or night)',
    },
    village: {
      ta: 'உங்கள் வயல் எந்த ஊர் / கிராமத்தில் உள்ளது?',
      en: 'Which village is your field located in?',
    },
    district: {
      ta: 'அது எந்த மாவட்டம்? (எ.கா. தஞ்சாவூர், திருவாரூர்)',
      en: 'Which district is that in? (e.g., Thanjavur, Tiruvarur)',
    },
    survey_number: {
      ta: 'உங்கள் நிலத்தின் சர்வே எண் (Survey No.) தெரிந்தால் சொல்லுங்கள் — இல்லையெனில் "பிறகு" எனலாம்.',
      en: 'If you know your land survey number, please share it — or say "skip" to add it later.',
    },
    policy_number: {
      ta: 'பயிர் காப்பீடு பாலிசி எண் உள்ளதா? இல்லையெனில் "பிறகு" எனலாம்.',
      en: 'Do you have your crop insurance policy number? Say "skip" if you want to add it later.',
    },
    farmer_name: {
      ta: 'விவசாயியின் முழு பெயர் என்ன?',
      en: "What is the farmer's full name?",
    },
    mobile: {
      ta: 'தொடர்பு கைபேசி எண் (10 இலக்க எண்) சொல்லுங்கள்.',
      en: 'Please share the 10-digit contact mobile number.',
    },
  };
  const entry = prompts[field];
  if (!entry) return lang === 'ta' ? 'தொடர்ந்து கூறுங்கள்.' : 'Please continue.';
  return lang === 'ta' ? entry.ta : entry.en;
}

function getHelpfulExplanation(field: string | null, lang: Language): string {
  const hints: Record<string, { ta: string; en: string }> = {
    crop: {
      ta: 'பரவாயில்லை! உங்கள் நிலத்தில் விதைத்த பயிரின் பெயரை மட்டும் சொல்லுங்கள் — உதாரணமாக: "நெல்" அல்லது "வாழை".',
      en: 'No problem! Just tell me what crop you planted — for example, "Paddy" or "Banana".',
    },
    damage_type: {
      ta: 'கவலை வேண்டாம்! பயிர் எப்படிச் சேதமானது என்று சொல்லுங்கள் — உதாரணமாக: "மழை", "வெள்ளம்" அல்லது "காற்று".',
      en: 'No worries! Just say what damaged the crop — for example, "Heavy rain" or "Flood".',
    },
    acres: {
      ta: 'பரவாயில்லை! எவ்வளவு நிலம் பாதித்தது என்று சொல்லுங்கள் — உதாரணமாக: "2 ஏக்கர்" அல்லது "50 சென்ட்".',
      en: 'No worries! Just share the affected land size — for example, "2 acres".',
    },
    village: {
      ta: 'பரவாயில்லை! உங்கள் கிராமம் அல்லது ஊரின் பெயரை மட்டும் சொல்லுங்கள் — உதாரணமாக: "திருவையாறு".',
      en: 'No problem! Just tell me the name of your village — for example, "Thiruvaiyaru".',
    },
    district: {
      ta: 'உங்கள் ஊர் எந்த மாவட்டத்தில் உள்ளது என்று சொல்லுங்கள் — உதாரணமாக: "தஞ்சாவூர்".',
      en: 'Just tell me your district name — for example, "Thanjavur".',
    },
    survey_number: {
      ta: 'சர்வே எண் என்பது பட்டா அல்லது சிட்டாவில் உள்ள நில எண் (எ.கா. 142/3A). இப்போது தெரியாவிட்டால் "தெரியல" என்று சொல்லுங்கள், அடுத்து செல்லலாம்.',
      en: 'Survey number is on your land patta (e.g., 142/3A). If you do not have it handy right now, just say "skip".',
    },
    policy_number: {
      ta: 'காப்பீடு ரசீதில் உள்ள PMFBY பாலிசி எண் இது. இப்போது கையில் இல்லையென்றால் "தெரியல" என்று சொல்லுங்கள்.',
      en: 'This is the PMFBY policy number on your insurance receipt. Say "skip" if you do not have it right now.',
    },
  };
  if (field && hints[field]) {
    return lang === 'ta' ? hints[field].ta : hints[field].en;
  }
  return lang === 'ta'
    ? 'பரவாயில்லை, எளிமையாகப் பேசலாம்! உங்கள் வயலில் என்ன பயிர், என்ன சேதம், எந்த ஊர் என்று இயல்பாகச் சொல்லுங்கள்.'
    : 'No worries! Just tell me in simple words what crop was damaged, what caused it, and your village.';
}

export function getSuggestedReplies(state: ConversationState, lang: Language): string[] {
  if (state.phase === 'confirming') {
    return lang === 'ta' ? ['ஆமா, சரி', 'இல்லை, திருத்தணும்'] : ['Yes, correct', 'No, edit'];
  }
  if (state.phase === 'completed') {
    return [];
  }
  switch (state.currentField) {
    case 'crop':
      return lang === 'ta' ? ['நெல்', 'வாழை', 'கரும்பு'] : ['Paddy', 'Banana', 'Sugarcane'];
    case 'damage_type':
      return lang === 'ta' ? ['கனமழை', 'வெள்ளம்', 'புயல்'] : ['Heavy rain', 'Flood', 'Cyclone'];
    case 'acres':
      return lang === 'ta' ? ['2 ஏக்கர்', '1 ஏக்கர்', '50 சென்ட்'] : ['2 acres', '1 acre', '50 cents'];
    case 'incident_date':
      return lang === 'ta' ? ['நேத்து', 'இன்று'] : ['Yesterday', 'Today'];
    case 'incident_time':
      return lang === 'ta' ? ['இரவு', 'காலை', 'தெரியல'] : ['Night', 'Morning', 'Skip'];
    case 'village':
      return lang === 'ta' ? ['திருவையாறு', 'கும்பகோணம்', 'புரியல'] : ['Thiruvaiyaru', 'Kumbakonam', 'Help'];
    case 'district':
      return lang === 'ta' ? ['தஞ்சாவூர்', 'திருவாரூர்', 'மதுரை'] : ['Thanjavur', 'Tiruvarur', 'Madurai'];
    case 'survey_number':
      return lang === 'ta' ? ['142/3A', 'தெரியல'] : ['142/3A', 'Skip'];
    case 'policy_number':
      return lang === 'ta' ? ['PMFBY-TN-2026-88412', 'தெரியல'] : ['PMFBY-TN-2026-88412', 'Skip'];
    default:
      return lang === 'ta'
        ? ['நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.', 'திருவையாறு']
        : ['Yesterday night heavy rain, my paddy 2 acres damaged.', 'Thiruvaiyaru'];
  }
}

export type VoiceIntent =
  | 'confirm'
  | 'deny'
  | 'repeat'
  | 'back'
  | 'stop'
  | 'confused'
  | 'skip'
  | 'greeting'
  | 'inform';

export function detectVoiceIntent(text: string): VoiceIntent {
  const lower = text.trim().toLowerCase();
  if (['stop', 'நிறுத்து', 'போதும்', 'cancel'].some((w) => lower.includes(w))) return 'stop';
  if (['repeat', 'again', 'திரும்ப', 'மறுபடியும்'].some((w) => lower.includes(w)))
    return 'repeat';
  if (['back', 'previous', 'பின்னால்', 'முந்தைய'].some((w) => lower.includes(w))) return 'back';
  if (
    ['purila', 'puriyala', 'புரியல', 'புரியவில்லை', 'புரியலையே', 'explain', 'help', 'உதவி', 'என்ன கேட்கிற'].some(
      (w) => lower.includes(w)
    )
  ) {
    return 'confused';
  }
  if (
    ['theriyala', 'theriyathu', 'தெரியல', 'தெரியாது', 'dont know', "don't know", 'skip', 'later', 'பிறகு', 'இல்லை என்கிட்ட'].some(
      (w) => lower.includes(w)
    )
  ) {
    return 'skip';
  }
  if (['no', 'wrong', 'இல்லை', 'இல்ல', 'தவறு', 'மாற்று', 'நோ'].some((w) => lower === w || lower.startsWith(`${w} `)))
    return 'deny';
  if (
    ['yes', 'yeah', 'correct', 'ok', 'okay', 'ஆமா', 'ஆமாம்', 'சரி', 'எஸ்', 'ஓகே', 'கரெக்ட்'].some(
      (w) => lower === w || lower.startsWith(`${w} `)
    )
  ) {
    return 'confirm';
  }
  if (['வணக்கம்', 'vanakkam', 'hello', 'hi'].includes(lower)) {
    return 'greeting';
  }
  return 'inform';
}

export function parseUtteranceLocally(
  text: string,
  expectedField: string | null = null,
  referenceDate = new Date()
): Partial<CropLossReport> {
  const cleaned = text.trim();
  const lower = cleaned.toLowerCase();
  const extracted: Partial<CropLossReport> = {};

  for (const [code, kws] of Object.entries(CROP_MATCHERS)) {
    if (kws.some((kw) => lower.includes(kw))) {
      extracted.crop = code;
      break;
    }
  }

  for (const [code, kws] of Object.entries(DAMAGE_MATCHERS)) {
    if (kws.some((kw) => lower.includes(kw))) {
      extracted.damage_type = code;
      break;
    }
  }

  // Acres
  const numMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:acre|acres|ac|ஏக்கர்|ஏக்கர்ஸ்|எகர்|ekkar|cent|cents|சென்ட்)?/);
  const hasAreaUnit = /(?:acre|acres|ஏக்கர்|ஏக்கர்ஸ்|எகர்|ekkar|cent|cents|சென்ட்)/.test(lower);
  if (hasAreaUnit || expectedField === 'acres') {
    if (numMatch) {
      let val = parseFloat(numMatch[1]);
      if (lower.includes('cent') || lower.includes('சென்ட்')) {
        val = Number((val / 100).toFixed(2));
      }
      if (val > 0 && val <= 500) extracted.acres = val;
    } else {
      for (const [word, num] of Object.entries(TAMIL_NUMBERS)) {
        if (lower.includes(word)) {
          extracted.acres = num;
          break;
        }
      }
    }
  } else {
    for (const [word, num] of Object.entries(TAMIL_NUMBERS)) {
      if (lower.includes(word)) {
        extracted.acres = num;
        break;
      }
    }
  }

  // Date
  const toIso = (d: Date) => d.toISOString().slice(0, 10);
  if (['day before yesterday', 'முந்தாநேத்து', 'முந்தா நாள்'].some((w) => lower.includes(w))) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - 2);
    extracted.incident_date = toIso(d);
  } else if (['yesterday', 'நேற்று', 'நேத்து', 'netru', 'nethu'].some((w) => lower.includes(w))) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - 1);
    extracted.incident_date = toIso(d);
  } else if (['today', 'இன்று', 'இன்னைக்கு', 'innaiku'].some((w) => lower.includes(w))) {
    extracted.incident_date = toIso(referenceDate);
  } else {
    const iso = cleaned.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (iso) extracted.incident_date = iso[1];
  }

  // Time
  if (['night', 'இரவு', 'ராத்திரி', 'rathiri', 'நைட்'].some((w) => lower.includes(w))) {
    extracted.incident_time = 'Night (approx. 10:00 PM)';
  } else if (['morning', 'காலை', 'kaalai'].some((w) => lower.includes(w))) {
    extracted.incident_time = 'Morning (approx. 7:00 AM)';
  } else if (['afternoon', 'மதியம்', 'madhiyam'].some((w) => lower.includes(w))) {
    extracted.incident_time = 'Afternoon (approx. 2:00 PM)';
  } else if (['evening', 'மாலை', 'maalai'].some((w) => lower.includes(w))) {
    extracted.incident_time = 'Evening (approx. 6:00 PM)';
  }

  // Mobile
  const mobileMatch = cleaned.match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/);
  if (mobileMatch) {
    extracted.mobile = mobileMatch[1];
  }

  // Village & District
  for (const [kw, info] of Object.entries(VILLAGE_TO_DISTRICT)) {
    if (lower.includes(kw)) {
      extracted.village = info.village;
      extracted.district = info.district;
      break;
    }
  }
  for (const [dist, kws] of Object.entries(DISTRICTS)) {
    if (kws.some((kw) => lower.includes(kw))) {
      extracted.district = dist;
      break;
    }
  }

  // Survey number
  const surveyMatch = cleaned.match(
    /(?:survey(?:\s*no\.?|\s*number)?|சர்வே(?:\s*எண்|\s*நம்பர்)?|sf\s*no\.?)\s*[:#-]?\s*([A-Za-z0-9/-]{1,20})/i
  );
  if (surveyMatch) {
    extracted.survey_number = surveyMatch[1].trim();
  } else if (expectedField === 'survey_number' && /^[A-Za-z0-9/-]{1,20}$/.test(cleaned) && !isNonValuePhrase(lower)) {
    extracted.survey_number = cleaned;
  }

  // Policy number
  const policyMatch = cleaned.match(/\b(PMFBY[-/A-Z0-9]{4,24})\b/i);
  if (policyMatch) {
    extracted.policy_number = policyMatch[1].toUpperCase();
  } else if (
    expectedField === 'policy_number' &&
    cleaned.length >= 4 &&
    /^[A-Za-z0-9/-]{4,40}$/.test(cleaned) &&
    !isNonValuePhrase(lower)
  ) {
    extracted.policy_number = cleaned.slice(0, 40);
  }

  // Direct contextual fallback ONLY when answering a direct single-field prompt
  // and the text is genuinely a short place/crop/name value (never confusion/denial/greeting noise).
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
  if (!isNonValuePhrase(lower) && wordCount <= 3) {
    if (expectedField === 'crop' && !extracted.crop && cleaned.length >= 2) {
      extracted.crop = cleaned;
    }
    if (expectedField === 'damage_type' && !extracted.damage_type && cleaned.length >= 2) {
      extracted.damage_type = cleaned;
    }
    if (expectedField === 'village' && !extracted.village && cleaned.length >= 2) {
      extracted.village = cleaned.replace(/^(village|ஊர்)\s*[:#-]?\s*/i, '').trim();
    }
    if (expectedField === 'district' && !extracted.district && cleaned.length >= 2) {
      extracted.district = cleaned.replace(/^(district|மாவட்டம்)\s*[:#-]?\s*/i, '').trim();
    }
    if (expectedField === 'farmer_name' && !extracted.farmer_name && cleaned.length >= 2) {
      extracted.farmer_name = cleaned.replace(/^(name|பெயர்)\s*[:#-]?\s*/i, '').trim();
    }
    if (expectedField === 'incident_time' && !extracted.incident_time && cleaned.length >= 2) {
      extracted.incident_time = cleaned;
    }
  }

  return extracted;
}

export function createInitialConversationState(lang: Language): ConversationState {
  const greeting = lang === 'ta' ? 'வணக்கம். என்ன நடந்தது?' : 'Vanakkam. What happened to your crop?';
  return {
    phase: 'greeting',
    currentField: null,
    pendingConfirmationFields: [],
    turns: [
      {
        id: `turn-${Date.now()}`,
        speaker: 'assistant',
        text: greeting,
        timestamp: new Date().toISOString(),
      },
    ],
    fieldHistory: [],
    lastPrompt: greeting,
  };
}

export function findNextMissingField(
  report: Partial<CropLossReport>,
  skippedFields: string[] = []
): string | null {
  const skipSet = new Set(skippedFields);
  for (const field of QUESTION_ORDER) {
    if (skipSet.has(field)) continue;
    const val = report[field];
    if (val === undefined || val === null || String(val).trim() === '') {
      return field;
    }
  }
  return null;
}

function buildConfirmationPhrase(
  report: Partial<CropLossReport>,
  fields: string[],
  lang: Language
): string {
  const parts: string[] = [];
  if (fields.includes('crop') && report.crop) {
    const c = CROP_LABELS[report.crop]?.[lang] || report.crop;
    parts.push(c);
  }
  if (fields.includes('acres') && report.acres !== undefined && report.acres !== null) {
    parts.push(lang === 'ta' ? `${report.acres} ஏக்கர்` : `${report.acres} acres`);
  }
  if (fields.includes('incident_date') && report.incident_date) {
    const timePart = report.incident_time
      ? lang === 'ta' && report.incident_time.toLowerCase().includes('night')
        ? 'இரவு'
        : report.incident_time
      : '';
    parts.push(`${report.incident_date}${timePart ? ' ' + timePart : ''}`);
  }
  if (fields.includes('damage_type') && report.damage_type) {
    const d = DAMAGE_LABELS[report.damage_type]?.[lang] || report.damage_type;
    parts.push(d);
  }
  if (fields.includes('village') && report.village) {
    parts.push(report.village);
  }
  if (fields.includes('district') && report.district) {
    parts.push(report.district);
  }
  for (const f of fields) {
    if (!['crop', 'acres', 'incident_date', 'incident_time', 'damage_type', 'village', 'district'].includes(f)) {
      const val = report[f as keyof CropLossReport];
      if (val) parts.push(String(val));
    }
  }
  const summary = parts.join(', ');
  return lang === 'ta' ? `${summary}. சரியா?` : `${summary}. Is that correct?`;
}

function buildWarmAcknowledgement(
  report: Partial<CropLossReport>,
  extractedKeys: string[],
  lang: Language
): string {
  const parts: string[] = [];
  if (extractedKeys.includes('crop') && report.crop) {
    parts.push(CROP_LABELS[report.crop]?.[lang] || report.crop);
  }
  if (extractedKeys.includes('damage_type') && report.damage_type) {
    parts.push(DAMAGE_LABELS[report.damage_type]?.[lang] || report.damage_type);
  }
  if (extractedKeys.includes('acres') && report.acres != null) {
    parts.push(lang === 'ta' ? `${report.acres} ஏக்கர்` : `${report.acres} acres`);
  }
  if (extractedKeys.includes('village') && report.village) {
    parts.push(report.district && extractedKeys.includes('district') ? `${report.village} (${report.district})` : report.village);
  } else if (extractedKeys.includes('district') && report.district) {
    parts.push(report.district);
  }
  if (extractedKeys.includes('survey_number') && report.survey_number) {
    parts.push(lang === 'ta' ? `சர்வே எண் ${report.survey_number}` : `Survey ${report.survey_number}`);
  }
  if (extractedKeys.includes('policy_number') && report.policy_number) {
    parts.push(report.policy_number);
  }
  if (extractedKeys.includes('farmer_name') && report.farmer_name) {
    parts.push(report.farmer_name);
  }
  if (extractedKeys.includes('mobile') && report.mobile) {
    parts.push(report.mobile);
  }
  if (parts.length === 0) return '';
  return lang === 'ta' ? `சரி, ${parts.join(', ')} பதிவு செய்தேன். ` : `Got it, noted ${parts.join(', ')}. `;
}

export function advanceConversation(
  currentState: ConversationState,
  report: CropLossReport,
  userText: string,
  lang: Language,
  serverExtracted?: Partial<CropLossReport>
): {
  nextState: ConversationState;
  updatedFields: Partial<CropLossReport>;
  replyText: string;
} {
  const farmerTurn: ConversationTurn = {
    id: `turn-u-${Date.now()}`,
    speaker: 'farmer',
    text: userText,
    timestamp: new Date().toISOString(),
  };

  const replyWith = (
    patchState: Partial<ConversationState>,
    updatedFields: Partial<CropLossReport>,
    replyText: string,
    extractedKeys?: string[]
  ): {
    nextState: ConversationState;
    updatedFields: Partial<CropLossReport>;
    replyText: string;
  } => {
    const assistantTurn: ConversationTurn = {
      id: `turn-a-${Date.now()}`,
      speaker: 'assistant',
      text: replyText,
      timestamp: new Date().toISOString(),
    };
    return {
      nextState: {
        ...currentState,
        ...patchState,
        turns: [
          ...currentState.turns,
          extractedKeys && extractedKeys.length > 0 ? { ...farmerTurn, extractedKeys } : farmerTurn,
          assistantTurn,
        ],
        lastPrompt: replyText,
      },
      updatedFields,
      replyText,
    };
  };

  const intent = detectVoiceIntent(userText);

  if (intent === 'stop') {
    return replyWith(
      { phase: 'stopped' },
      {},
      lang === 'ta'
        ? 'உரையாடல் நிறுத்தப்பட்டது. உங்கள் தகவல்கள் பாதுகாப்பாகச் சேமிக்கப்பட்டுள்ளன.'
        : 'Voice session paused. Your captured details are safely saved.'
    );
  }

  if (intent === 'repeat') {
    return replyWith({}, {}, currentState.lastPrompt);
  }

  if (intent === 'back' && currentState.fieldHistory.length > 0) {
    const prevField = currentState.fieldHistory[currentState.fieldHistory.length - 1];
    return replyWith(
      {
        phase: 'asking',
        currentField: prevField,
        pendingConfirmationFields: [],
        fieldHistory: currentState.fieldHistory.slice(0, -1),
      },
      {},
      getQuestionPrompt(prevField, lang)
    );
  }

  if (intent === 'greeting') {
    const firstMissing = findNextMissingField(report) || 'crop';
    const greetMsg =
      lang === 'ta'
        ? 'வணக்கம்! உங்கள் பயிர் இழப்பைப் பதிவு செய்ய நான் உதவுகிறேன். '
        : 'Vanakkam! I am here to help document your crop loss. ';
    return replyWith(
      { phase: 'asking', currentField: firstMissing },
      {},
      greetMsg + getQuestionPrompt(firstMissing, lang)
    );
  }

  if (intent === 'confused') {
    const activeField = currentState.currentField || findNextMissingField(report);
    return replyWith(
      {
        phase: 'asking',
        currentField: activeField,
        pendingConfirmationFields: [],
      },
      {},
      getHelpfulExplanation(activeField, lang)
    );
  }

  // Handle skipping optional/later fields politely
  if (intent === 'skip' || (intent === 'deny' && currentState.phase === 'asking')) {
    const cur = currentState.currentField;
    if (cur && OPTIONAL_SKIPPABLE_FIELDS.has(cur)) {
      const skippedNow = [...(currentState.fieldHistory || []), cur];
      const nextField = findNextMissingField(report, skippedNow);
      const ackSkip =
        lang === 'ta'
          ? 'பரவாயில்லை, இதை பிறகு அறிக்கையில் சேர்க்கலாம். '
          : 'No problem, we can add that later. ';
      if (!nextField) {
        return replyWith(
          { phase: 'completed', currentField: null, pendingConfirmationFields: [] },
          {},
          ackSkip +
          (lang === 'ta'
            ? 'அடிப்படை விவரங்கள் முடிந்தன! அடுத்து வயல் புகைப்படங்களை எடுக்கலாம்.'
            : 'Key details are done! Next, let us take field photographs.')
        );
      }
      return replyWith(
        {
          phase: 'asking',
          currentField: nextField,
          pendingConfirmationFields: [],
          fieldHistory: skippedNow,
        },
        {},
        ackSkip + getQuestionPrompt(nextField, lang)
      );
    }

    if (intent === 'skip' && cur) {
      return replyWith(
        { phase: 'asking', currentField: cur },
        {},
        getHelpfulExplanation(cur, lang)
      );
    }
  }

  // Handle confirmation phase ("ஆமா" / "இல்லை")
  if (currentState.phase === 'confirming') {
    if (intent === 'confirm') {
      const nextField = findNextMissingField(report);
      if (!nextField) {
        return replyWith(
          { phase: 'completed', currentField: null, pendingConfirmationFields: [] },
          {},
          lang === 'ta'
            ? 'மிக நன்று! அனைத்து விவரங்களும் பதிவு செய்யப்பட்டன. அடுத்து வயல் புகைப்படங்களை எடுக்கலாம்.'
            : 'Great! All key details are saved. Next, let us take field photographs.'
        );
      }
      return replyWith(
        {
          phase: 'asking',
          currentField: nextField,
          pendingConfirmationFields: [],
          fieldHistory: [...currentState.fieldHistory, nextField],
        },
        {},
        getQuestionPrompt(nextField, lang)
      );
    }

    if (intent === 'deny') {
      const targetField =
        currentState.pendingConfirmationFields[0] || currentState.currentField || 'crop';
      const clearPatch: Partial<CropLossReport> = {};
      for (const f of currentState.pendingConfirmationFields) {
        (clearPatch as Record<string, null>)[f] = null;
      }
      const qText =
        (lang === 'ta' ? 'சரி, மாற்றலாம். ' : 'Okay, let us fix that. ') +
        getQuestionPrompt(targetField, lang);
      return replyWith(
        { phase: 'asking', currentField: targetField, pendingConfirmationFields: [] },
        clearPatch,
        qText
      );
    }
  }

  // Parse new information from utterance (respecting non-value guard)
  const expectedForParse = currentState.phase === 'asking' ? currentState.currentField : null;
  const localParsed = parseUtteranceLocally(userText, expectedForParse);
  const mergedParsed: Partial<CropLossReport> = {
    ...localParsed,
    ...(serverExtracted || {}),
  };

  if (intent === 'deny' && Object.keys(mergedParsed).length === 0) {
    const targetField = currentState.currentField || findNextMissingField(report) || 'crop';
    return replyWith(
      { phase: 'asking', currentField: targetField, pendingConfirmationFields: [] },
      {},
      (lang === 'ta' ? 'சரி, சரியான தகவலைச் சொல்லுங்கள். ' : 'Okay, please tell me the correct detail. ') +
      getQuestionPrompt(targetField, lang)
    );
  }

  const extractedKeys = Object.keys(mergedParsed);
  if (extractedKeys.length === 0) {
    const fallbackField = currentState.currentField || findNextMissingField(report) || 'crop';
    return replyWith(
      { phase: 'asking', currentField: fallbackField, pendingConfirmationFields: [] },
      {},
      getHelpfulExplanation(fallbackField, lang)
    );
  }

  const mergedReport: CropLossReport = { ...report, ...mergedParsed };

  // Only pause for explicit "Is that correct?" confirmation when multiple fields
  // are extracted together (like the opening story) OR acreage is unusually large.
  const isMultiFieldCapture = extractedKeys.length >= 2 && !(extractedKeys.length === 2 && extractedKeys.includes('village') && extractedKeys.includes('district'));
  const unusualAcres = mergedParsed.acres !== undefined && mergedParsed.acres !== null && mergedParsed.acres > 50;

  if (isMultiFieldCapture || unusualAcres) {
    const confirmText = buildConfirmationPhrase(mergedReport, extractedKeys, lang);
    return replyWith(
      {
        phase: 'confirming',
        currentField: null,
        pendingConfirmationFields: extractedKeys,
      },
      mergedParsed,
      confirmText,
      extractedKeys
    );
  }

  // Natural chatbot flow: warmly acknowledge what was understood + ask next question!
  const ack = buildWarmAcknowledgement(mergedReport, extractedKeys, lang);
  const nextField = findNextMissingField(mergedReport);
  if (!nextField) {
    return replyWith(
      { phase: 'completed', currentField: null, pendingConfirmationFields: [] },
      mergedParsed,
      ack +
      (lang === 'ta'
        ? 'அனைத்து அடிப்படை விவரங்களும் சேகரிக்கப்பட்டன! அடுத்து புகைப்பட ஆதாரங்களை எடுக்கலாம்.'
        : 'All key details are captured! Next, let us collect field photographs.'),
      extractedKeys
    );
  }

  return replyWith(
    {
      phase: 'asking',
      currentField: nextField,
      pendingConfirmationFields: [],
      fieldHistory: [...currentState.fieldHistory, nextField],
    },
    mergedParsed,
    ack + getQuestionPrompt(nextField, lang),
    extractedKeys
  );
}
