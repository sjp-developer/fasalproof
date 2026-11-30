import { Language, ReportStatus } from '../types';

export const CROP_LABELS: Record<string, { ta: string; en: string }> = {
  paddy: { ta: 'நெல்', en: 'Paddy' },
  sugarcane: { ta: 'கரும்பு', en: 'Sugarcane' },
  banana: { ta: 'வாழை', en: 'Banana' },
  cotton: { ta: 'பருத்தி', en: 'Cotton' },
  groundnut: { ta: 'நிலக்கடலை', en: 'Groundnut' },
  maize: { ta: 'மக்காச்சோளம்', en: 'Maize' },
  blackgram: { ta: 'உளுந்து', en: 'Blackgram' },
  coconut: { ta: 'தென்னை', en: 'Coconut' },
  chilli: { ta: 'மிளகாய்', en: 'Chilli' },
  turmeric: { ta: 'மஞ்சள்', en: 'Turmeric' },
  onion: { ta: 'வெங்காயம்', en: 'Onion' },
  tomato: { ta: 'தக்காளி', en: 'Tomato' },
  millets: { ta: 'சிறுதானியம்', en: 'Millets' },
};

export const DAMAGE_LABELS: Record<string, { ta: string; en: string }> = {
  heavy_rain: { ta: 'கனமழை', en: 'Heavy Rainfall' },
  flood: { ta: 'வெள்ளம் / நீர் தேக்கம்', en: 'Flood / Waterlogging' },
  cyclone: { ta: 'புயல்', en: 'Cyclone' },
  hailstorm: { ta: 'ஆலங்கட்டி மழை', en: 'Hailstorm' },
  drought: { ta: 'வறட்சி', en: 'Drought' },
  wind: { ta: 'சூறைக்காற்று', en: 'Strong Wind' },
  pest: { ta: 'பூச்சி / நோய்', en: 'Pest / Disease' },
};

export const STATUS_LABELS: Record<ReportStatus, { ta: string; en: string; badgeClass: string }> = {
  DRAFT: {
    ta: 'வரைவு (Draft)',
    en: 'Draft',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  READY_FOR_REPORTING: {
    ta: 'சமர்ப்பிக்கத் தயார்',
    en: 'Ready for Reporting',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  SUBMISSION_ATTEMPTED: {
    ta: 'முயற்சி பதிவு',
    en: 'Submission Attempted',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  ACKNOWLEDGED: {
    ta: 'ஒப்புதல் பதிவு',
    en: 'Acknowledged',
    badgeClass: 'bg-[#174D35] text-white border-[#174D35]',
  },
};

export function labelForCrop(crop: string | null | undefined, lang: Language): string {
  if (!crop) return lang === 'ta' ? 'குறிப்பிடப்படவில்லை' : 'Not specified';
  const entry = CROP_LABELS[crop.toLowerCase()];
  if (!entry) return crop;
  return lang === 'ta' ? `${entry.ta} (${entry.en})` : entry.en;
}

export function labelForDamage(damage: string | null | undefined, lang: Language): string {
  if (!damage) return lang === 'ta' ? 'குறிப்பிடப்படவில்லை' : 'Not specified';
  const entry = DAMAGE_LABELS[damage.toLowerCase()];
  if (!entry) return damage;
  return lang === 'ta' ? `${entry.ta} (${entry.en})` : entry.en;
}

export function t(lang: Language, ta: string, en: string): string {
  return lang === 'ta' ? ta : en;
}
