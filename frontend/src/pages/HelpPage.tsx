import React from 'react';
import { Link } from 'react-router-dom';
import { Camera, HelpCircle, Mic, PhoneCall, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';

export const HelpPage: React.FC = () => {
  const { lang } = useApp();

  const faqs = [
    {
      qTa: 'தமிழில் எப்படிப் பேச வேண்டும்?',
      qEn: 'How should I speak in Tamil?',
      aTa: 'நீங்கள் இயல்பாகப் பேசலாம்: “நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு”. எண்கள் மற்றும் Tanglish சொற்களையும் FasalProof புரிந்துகொள்ளும்.',
      aEn: 'Speak naturally in Tamil, Tanglish, or English—for example: "Yesterday night heavy rain, 2 acres paddy damaged." You can also type or tap quick suggestions.',
    },
    {
      qTa: 'என்ன 3 புகைப்படங்கள் அவசியம்?',
      qEn: 'Which 3 photographs are needed?',
      aTa: '1) முழு வயல் காட்சி (Wide), 2) சேதமான பயிர் அருகில் (Close-up), 3) வரப்பு / எல்லைக் கல் (Boundary).',
      aEn: '1) Wide field overview, 2) Close-up of damaged crop stalks, and 3) Field-boundary / bund photo.',
    },
    {
      qTa: 'இணையம் இல்லாவிட்டால் தரவு அழியுமா?',
      qEn: 'Will my report be lost if there is no internet?',
      aTa: 'இல்லை. வரைவுகள் மற்றும் புகைப்படங்கள் தொலைபேசியின் IndexedDB-இல் பாதுகாக்கப்பட்டு, இணையம் வந்ததும் ஒத்திசைக்கப்படும்.',
      aEn: 'No. Drafts and photos are saved locally in IndexedDB on your phone and synced automatically when connectivity returns.',
    },
    {
      qTa: 'FasalProof தானாகக் காப்பீட்டு விண்ணப்பத்தை சமர்ப்பிக்குமா?',
      qEn: 'Does FasalProof submit my insurance claim automatically?',
      aTa: 'இல்லை. FasalProof உங்கள் ஆதார அறிக்கையைத் தயாரித்து, 14447 உதவி எண் மற்றும் அதிகாரப்பூர்வ செயலி வழிகாட்டுதலை மட்டுமே வழங்கும்.',
      aEn: 'No. FasalProof organizes your evidence and guides you to report via helpline 14447, the Crop Insurance App, or your local Agriculture Office.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#174D35]">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#174D35]">
                {t(lang, 'உதவி & வழிகாட்டுதல்', 'Help & Farmer Support')}
              </h1>
              <p className="text-xs text-[#788078]">
                {t(lang, 'பயிர் இழப்பு ஆதாரப் பதிவு குறித்த பொதுவான கேள்விகள்', 'Guides for voice capture, evidence photos, and 14447 reporting')}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-4">
              <PhoneCall className="h-5 w-5 text-[#174D35]" />
              <p className="mt-2 text-sm font-bold text-[#174D35]">PMFBY Helpline: 14447</p>
              <p className="mt-1 text-xs text-[#525A52]">
                {t(lang, 'பயிர் இழப்பு ஏற்பட்ட 72 மணி நேரத்திற்குள் அழைக்கவும்.', 'Call toll-free within 72 hours of localized crop loss.')}
              </p>
            </div>
            <div className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-4">
              <Mic className="h-5 w-5 text-[#174D35]" />
              <p className="mt-2 text-sm font-bold text-[#174D35]">{t(lang, 'குரல் அல்லது தட்டச்சு', 'Voice or Type')}</p>
              <p className="mt-1 text-xs text-[#525A52]">
                {t(lang, 'குரல் வேலை செய்யாத உலாவியில் தட்டச்சு வசதி எப்போதும் உண்டு.', 'Manual input is always available when browser speech is unsupported.')}
              </p>
            </div>
            <div className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-4">
              <Camera className="h-5 w-5 text-[#174D35]" />
              <p className="mt-2 text-sm font-bold text-[#174D35]">{t(lang, 'பாதுகாப்பான ஆதாரம்', 'Tamper-Evident Photos')}</p>
              <p className="mt-1 text-xs text-[#525A52]">
                {t(lang, 'ஒவ்வொரு புகைப்படமும் நேரம் மற்றும் SHA-256 உடன் சேமிக்கப்படும்.', 'Each photo retains capture time and a SHA-256 integrity hash.')}
              </p>
            </div>
          </div>

          <div className="mt-7 space-y-3">
            {faqs.map((item, i) => (
              <div key={i} className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3]/60 p-4">
                <h2 className="text-sm font-bold text-[#174D35]">
                  {t(lang, item.qTa, item.qEn)}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#525A52]">
                  {t(lang, item.aTa, item.aEn)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-[#DCE4DC] bg-[#E8F0E7]/60 p-4 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-[#174D35]">
              <ShieldCheck className="h-4 w-4" />
              {t(lang, 'அறிக்கைத் தொடக்கத்திற்குத் தயாரா?', 'Ready to document a crop loss?')}
            </span>
            <Link
              to="/new-report"
              className="rounded-xl bg-[#174D35] px-4 py-2 font-bold text-white hover:bg-[#216B45]"
            >
              {t(lang, 'தொடங்குக', 'Start Report')}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
