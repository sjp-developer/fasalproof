import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Mic,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';

export const HelpPage: React.FC = () => {
  const { lang } = useApp();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      qTa: 'தமிழில் எப்படிப் பேச வேண்டும்?',
      qEn: 'How should I speak in Tamil?',
      aTa: 'நீங்கள் இயல்பாகப் பேசலாம்: “நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு”. தமிழ் எண்கள், Tanglish சொற்கள் மற்றும் 38 மாவட்ட ஊர்களையும் FasalProof புரிந்துகொள்ளும்.',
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
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <main className="page-fade mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF2ED] pb-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F0E7] text-[#174D35]">
                <HelpCircle className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#103D2B]">
                  {t(lang, 'உதவி & விவசாயி வழிகாட்டி', 'Help & Farmer Support')}
                </h1>
                <p className="text-xs text-[#7D857E]">
                  {t(
                    lang,
                    'குரல் பதிவு, புகைப்பட ஆதாரம் மற்றும் 14447 அறிக்கை வழிகாட்டுதல்',
                    'Guidance for voice capture, evidence collection, and 14447 reporting'
                  )}
                </p>
              </div>
            </div>
            <a
              href="tel:14447"
              className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#103D2B]"
            >
              <PhoneCall className="h-4 w-4 text-[#D9A441]" />
              Call PMFBY 14447
            </a>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-5">
              <Mic className="h-5 w-5 text-[#174D35]" />
              <p className="mt-3 text-sm font-extrabold text-[#103D2B]">
                {t(lang, 'குரல் வழிகாட்டுதல்', 'Voice Usage Guide')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'பேச மைக்ரோஃபோனைத் தட்டி, முடிந்ததும் சிவப்பு பொத்தானைத் தட்டவும். எப்போதும் தட்டச்சு வசதியும் உண்டு.',
                  'Tap mic to speak in Tamil or Tanglish, tap Stop when finished. Typing & quick-tap chips are always available.'
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-5">
              <Camera className="h-5 w-5 text-[#174D35]" />
              <p className="mt-3 text-sm font-extrabold text-[#103D2B]">
                {t(lang, 'புகைப்பட வழிகாட்டி', 'Evidence Collection')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'பகல் வெளிச்சத்தில் முழு வயல், அருகில் சேதம் மற்றும் வரப்பு எல்லை ஆகிய 3 கோணங்களை எடுக்கவும்.',
                  'Take clear daylight shots of Wide field, Close-up crop damage, and Field boundary with GPS.'
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-5">
              <PhoneCall className="h-5 w-5 text-[#174D35]" />
              <p className="mt-3 text-sm font-extrabold text-[#103D2B]">
                {t(lang, '72-மணி நேர அறிக்கை', 'Crop-Loss Reporting')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'பயிர் இழப்பு ஏற்பட்ட 72 மணி நேரத்திற்குள் 14447 அழைத்து உங்கள் PDF விவரங்களைப் பகிரவும்.',
                  'Report within 72 hours via toll-free 14447 or Crop Insurance App and record your ticket in Proof Timeline.'
                )}
              </p>
            </div>
          </div>

          <h2 className="mt-8 mb-3 text-sm font-extrabold uppercase tracking-wider text-[#28764B]">
            {t(lang, 'அடிக்கடி கேட்கப்படும் கேள்விகள்', 'Frequently Asked Questions')}
          </h2>
          <div className="space-y-2.5">
            {faqs.map((item, i) => {
              const open = openIdx === i;
              return (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1]/70"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? null : i)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-extrabold text-[#103D2B]"
                  >
                    <span>{t(lang, item.qTa, item.qEn)}</span>
                    {open ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#28764B]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#7D857E]" />
                    )}
                  </button>
                  {open && (
                    <div className="border-t border-[#E4EAE3] bg-white px-5 py-4 text-xs leading-relaxed text-[#525A52]">
                      {t(lang, item.aTa, item.aEn)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#6B9D70]/35 bg-[#E8F0E7] p-4 text-xs">
            <span className="inline-flex items-center gap-2 font-bold text-[#174D35]">
              <ShieldCheck className="h-4 w-4 text-[#28764B]" />
              {t(lang, 'புதிய பயிர் இழப்பைப் பதிவு செய்யத் தயாரா?', 'Ready to document a crop loss?')}
            </span>
            <Link
              to="/new-report"
              className="rounded-xl bg-[#174D35] px-4 py-2 font-bold text-white transition hover:bg-[#103D2B]"
            >
              {t(lang, 'தொடங்குக', 'Start Report')}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
