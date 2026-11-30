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
  paddy: ['paddy', 'rice', 'nel', 'nellu', 'நெல்', 'நெல்லு', 'சம்பா', 'குறுவை', 'பேடி', 'ரைஸ்'],
  sugarcane: ['sugarcane', 'cane', 'karumbu', 'கரும்பு'],
  banana: ['banana', 'plantain', 'vazhai', 'vaazhai', 'வாழை'],
  cotton: ['cotton', 'paruthi', 'பருத்தி'],
  groundnut: ['groundnut', 'peanut', 'kadalai', 'நிலக்கடலை', 'வேர்க்கடலை'],
  maize: ['maize', 'corn', 'cholam', 'மக்காச்சோளம்', 'சோளம்'],
  blackgram: ['blackgram', 'ulundhu', 'ulundu', 'உளுந்து'],
  coconut: ['coconut', 'thennai', 'தென்னை'],
  chilli: ['chilli', 'chili', 'milagai', 'மிளகாய்'],
  turmeric: ['turmeric', 'manjal', 'மஞ்சள்'],
};

const DAMAGE_MATCHERS: Record<string, string[]> = {
  heavy_rain: ['heavy rain', 'rain', 'rainfall', 'mazhai', 'malai', 'மழை', 'கனமழை', 'ரெயின்', 'ஹெவி ரெயின்'],
  flood: ['flood', 'waterlogging', 'submerged', 'vellam', 'வெள்ளம்', 'நீர்', 'ஃபிளட்'],
  cyclone: ['cyclone', 'storm', 'puyal', 'புயல்'],
  hailstorm: ['hail', 'hailstorm', 'aalankatti', 'ஆலங்கட்டி'],
  drought: ['drought', 'dry', 'varatchi', 'வறட்சி'],
  wind: ['wind', 'gale', 'kaatru', 'காற்று'],
  pest: ['pest', 'disease', 'poochi', 'பூச்சி'],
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

export function getQuestionPrompt(field: string, lang: Language): string {
  const prompts: Record<string, { ta: string; en: string }> = {
    crop: {
      ta: 'எந்த பயிர் பாதிக்கப்பட்டது? (எ.கா. நெல், கரும்பு, வாழை)',
      en: 'Which crop was damaged? (e.g., Paddy, Sugarcane, Banana)',
    },
    damage_type: {
      ta: 'எதனால் பயிர் சேதம் ஏற்பட்டது? (மழை, வெள்ளம், புயல், ஆலங்கட்டி)',
      en: 'What caused the crop loss? (Heavy rain, flood, hailstorm, wind)',
    },
    acres: {
      ta: 'எத்தனை ஏக்கர் பாதிக்கப்பட்டுள்ளது?',
      en: 'How many acres of crop were affected?',
    },
    incident_date: {
      ta: 'சேதம் எப்போது நடந்தது? (இன்று, நேற்று, அல்லது தேதி)',
      en: 'When did the damage happen? (Today, yesterday, or date)',
    },
    incident_time: {
      ta: 'தோராயமாக எந்த நேரம்? (காலை, மதியம், மாலை, இரவு)',
      en: 'Approximately what time did it happen? (Morning, afternoon, evening, night)',
    },
    village: {
      ta: 'எந்த ஊர்?',
      en: 'Which village is your field in?',
    },
    district: {
      ta: 'எந்த மாவட்டம்? (எ.கா. தஞ்சாவூர், திருவாரூர்)',
      en: 'Which district? (e.g., Thanjavur, Tiruvarur)',
    },
    survey_number: {
      ta: 'உங்கள் நிலத்தின் சர்வே எண் (Survey Number) என்ன?',
      en: 'What is your land survey number?',
    },
    policy_number: {
      ta: 'பயிர் காப்பீடு பாலிசி / விண்ணப்ப எண் உள்ளதா?',
      en: 'What is your crop insurance policy or application number?',
    },
    farmer_name: {
      ta: 'விவசாயியின் முழு பெயர் என்ன?',
      en: "What is the farmer's full name?",
    },
    mobile: {
      ta: 'தொடர்பு கைபேசி எண் (10 இலக்க எண்) என்ன?',
      en: 'What is the 10-digit contact mobile number?',
    },
  };
  const entry = prompts[field];
  if (!entry) return lang === 'ta' ? 'தொடர்ந்து கூறுங்கள்.' : 'Please continue.';
  return lang === 'ta' ? entry.ta : entry.en;
}

export function detectVoiceIntent(
  text: string
): 'confirm' | 'deny' | 'repeat' | 'back' | 'stop' | 'inform' {
  const lower = text.trim().toLowerCase();
  if (['stop', 'நிறுத்து', 'போதும்', 'cancel'].some((w) => lower.includes(w))) return 'stop';
  if (['repeat', 'again', 'திரும்ப', 'மறுபடியும்', 'புரியல'].some((w) => lower.includes(w)))
    return 'repeat';
  if (['back', 'previous', 'பின்னால்', 'முந்தைய'].some((w) => lower.includes(w))) return 'back';
  if (['no', 'wrong', 'இல்லை', 'இல்ல', 'தவறு', 'மாற்று', 'நோ'].some((w) => lower.includes(w)))
    return 'deny';
  if (
    ['yes', 'yeah', 'correct', 'ok', 'okay', 'ஆமா', 'ஆமாம்', 'சரி', 'எஸ்', 'ஓகே', 'கரெக்ட்'].some(
      (w) => lower === w || lower.startsWith(`${w} `) || lower.includes(w)
    )
  ) {
    return 'confirm';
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
  } else if (expectedField === 'survey_number' && /^[A-Za-z0-9/-]{1,20}$/.test(cleaned)) {
    extracted.survey_number = cleaned;
  }

  // Policy number
  const policyMatch = cleaned.match(/\b(PMFBY[-/A-Z0-9]{4,24})\b/i);
  if (policyMatch) {
    extracted.policy_number = policyMatch[1].toUpperCase();
  } else if (expectedField === 'policy_number' && cleaned.length >= 4 && !['skip', 'no', 'இல்லை'].includes(lower)) {
    extracted.policy_number = cleaned.slice(0, 40);
  }

  // Direct contextual fallback when user answers a single-field question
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

export function findNextMissingField(report: Partial<CropLossReport>): string | null {
  for (const field of QUESTION_ORDER) {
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
    parts.push(
      lang === 'ta'
        ? `${report.incident_date}${timePart ? ' ' + timePart : ''}`
        : `${report.incident_date}${timePart ? ' ' + timePart : ''}`
    );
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

  const intent = detectVoiceIntent(userText);

  if (intent === 'stop') {
    const replyText =
      lang === 'ta'
        ? 'உரையாடல் நிறுத்தப்பட்டது. உங்கள் தகவல்கள் சேமிக்கப்பட்டுள்ளன.'
        : 'Voice session paused. Your captured details are saved.';
    return {
      nextState: {
        ...currentState,
        phase: 'stopped',
        turns: [
          ...currentState.turns,
          farmerTurn,
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: replyText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: replyText,
      },
      updatedFields: {},
      replyText,
    };
  }

  if (intent === 'repeat') {
    const replyText = currentState.lastPrompt;
    return {
      nextState: {
        ...currentState,
        turns: [
          ...currentState.turns,
          farmerTurn,
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: replyText, timestamp: new Date().toISOString() },
        ],
      },
      updatedFields: {},
      replyText,
    };
  }

  if (intent === 'back' && currentState.fieldHistory.length > 0) {
    const prevField = currentState.fieldHistory[currentState.fieldHistory.length - 1];
    const replyText = getQuestionPrompt(prevField, lang);
    return {
      nextState: {
        ...currentState,
        phase: 'asking',
        currentField: prevField,
        pendingConfirmationFields: [],
        fieldHistory: currentState.fieldHistory.slice(0, -1),
        turns: [
          ...currentState.turns,
          farmerTurn,
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: replyText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: replyText,
      },
      updatedFields: {},
      replyText,
    };
  }

  // Handle confirmation phase
  if (currentState.phase === 'confirming' && intent === 'confirm') {
    const nextField = findNextMissingField(report);
    if (!nextField) {
      const doneText =
        lang === 'ta'
          ? 'அனைத்து அடிப்படை விவரங்களும் சேகரிக்கப்பட்டன! அடுத்து புகைப்பட ஆதாரங்களை எடுக்கலாம்.'
          : 'All key details are captured! Next, let us collect field photographs.';
      return {
        nextState: {
          ...currentState,
          phase: 'completed',
          currentField: null,
          pendingConfirmationFields: [],
          turns: [
            ...currentState.turns,
            farmerTurn,
            { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: doneText, timestamp: new Date().toISOString() },
          ],
          lastPrompt: doneText,
        },
        updatedFields: {},
        replyText: doneText,
      };
    }

    const qText = getQuestionPrompt(nextField, lang);
    return {
      nextState: {
        ...currentState,
        phase: 'asking',
        currentField: nextField,
        pendingConfirmationFields: [],
        fieldHistory: [...currentState.fieldHistory, nextField],
        turns: [
          ...currentState.turns,
          farmerTurn,
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: qText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: qText,
      },
      updatedFields: {},
      replyText: qText,
    };
  }

  // Parse new information from utterance (either initial, answering, or correcting)
  const localParsed = parseUtteranceLocally(userText, currentState.currentField);
  const mergedParsed: Partial<CropLossReport> = {
    ...localParsed,
    ...(serverExtracted || {}),
  };

  // If user denied without giving replacement value, re-ask the last confirmed field
  if (intent === 'deny' && Object.keys(mergedParsed).length === 0) {
    const targetField =
      currentState.pendingConfirmationFields[0] || currentState.currentField || 'crop';
    const clearPatch: Partial<CropLossReport> = {};
    for (const f of currentState.pendingConfirmationFields) {
      (clearPatch as Record<string, null>)[f] = null;
    }
    const qText =
      (lang === 'ta' ? 'சரி, திருத்தலாம். ' : 'Okay, let us correct that. ') +
      getQuestionPrompt(targetField, lang);
    return {
      nextState: {
        ...currentState,
        phase: 'asking',
        currentField: targetField,
        pendingConfirmationFields: [],
        turns: [
          ...currentState.turns,
          farmerTurn,
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: qText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: qText,
      },
      updatedFields: clearPatch,
      replyText: qText,
    };
  }

  const extractedKeys = Object.keys(mergedParsed);
  if (extractedKeys.length === 0) {
    const fallbackField = currentState.currentField || findNextMissingField(report) || 'crop';
    const retryText =
      (lang === 'ta' ? 'மன்னிக்கவும், புரியவில்லை. ' : 'Sorry, I did not catch that. ') +
      getQuestionPrompt(fallbackField, lang);
    return {
      nextState: {
        ...currentState,
        phase: 'asking',
        currentField: fallbackField,
        turns: [
          ...currentState.turns,
          farmerTurn,
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: retryText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: retryText,
      },
      updatedFields: {},
      replyText: retryText,
    };
  }

  const mergedReport: CropLossReport = { ...report, ...mergedParsed };

  // Ask confirmation if critical fields were captured or multiple fields captured at once
  const criticalSet = new Set(['crop', 'acres', 'damage_type', 'incident_date', 'village']);
  const needsConfirmation =
    extractedKeys.length >= 2 || extractedKeys.some((k) => criticalSet.has(k));

  if (needsConfirmation) {
    const confirmText = buildConfirmationPhrase(mergedReport, extractedKeys, lang);
    return {
      nextState: {
        ...currentState,
        phase: 'confirming',
        pendingConfirmationFields: extractedKeys,
        turns: [
          ...currentState.turns,
          { ...farmerTurn, extractedKeys },
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: confirmText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: confirmText,
      },
      updatedFields: mergedParsed,
      replyText: confirmText,
    };
  }

  const nextField = findNextMissingField(mergedReport);
  if (!nextField) {
    const doneText =
      lang === 'ta'
        ? 'அனைத்து அடிப்படை விவரங்களும் சேகரிக்கப்பட்டன! அடுத்து புகைப்பட ஆதாரங்களை எடுக்கலாம்.'
        : 'All key details are captured! Next, let us collect field photographs.';
    return {
      nextState: {
        ...currentState,
        phase: 'completed',
        currentField: null,
        pendingConfirmationFields: [],
        turns: [
          ...currentState.turns,
          { ...farmerTurn, extractedKeys },
          { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: doneText, timestamp: new Date().toISOString() },
        ],
        lastPrompt: doneText,
      },
      updatedFields: mergedParsed,
      replyText: doneText,
    };
  }

  const nextQ = getQuestionPrompt(nextField, lang);
  return {
    nextState: {
      ...currentState,
      phase: 'asking',
      currentField: nextField,
      pendingConfirmationFields: [],
      fieldHistory: [...currentState.fieldHistory, nextField],
      turns: [
        ...currentState.turns,
        { ...farmerTurn, extractedKeys },
        { id: `turn-a-${Date.now()}`, speaker: 'assistant', text: nextQ, timestamp: new Date().toISOString() },
      ],
      lastPrompt: nextQ,
    },
    updatedFields: mergedParsed,
    replyText: nextQ,
  };
}
