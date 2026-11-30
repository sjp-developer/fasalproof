import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Globe, HeartHandshake, Sprout, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Language, UserRole } from '../types';
import { Navbar } from '../components/Navbar';

export const OnboardingPage: React.FC = () => {
  const { user, lang, setLanguage, updateUserProfile } = useApp();
  const navigate = useNavigate();

  const [selectedLang, setSelectedLang] = useState<Language>(user?.language || lang);
  const [selectedRole, setSelectedRole] = useState<UserRole>(user?.role || 'farmer');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setLanguage(selectedLang);
      if (user) {
        await updateUserProfile({ language: selectedLang, role: selectedRole });
      }
      navigate('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  const roles: Array<{
    id: UserRole;
    icon: typeof Sprout;
    ta: string;
    en: string;
    descTa: string;
    descEn: string;
  }> = [
    {
      id: 'farmer',
      icon: Sprout,
      ta: 'விவசாயி',
      en: 'Farmer',
      descTa: 'என் சொந்தப் பயிர் இழப்பைப் பதிவு செய்கிறேன்.',
      descEn: 'I am documenting crop loss on my own farm.',
    },
    {
      id: 'family_member',
      icon: Users,
      ta: 'குடும்ப உறுப்பினர்',
      en: 'Family Member',
      descTa: 'பெற்றோர் அல்லது உறவினருக்குப் பதிவு செய்ய உதவுகிறேன்.',
      descEn: 'I am assisting a farmer in my family.',
    },
    {
      id: 'krishi_sakhi',
      icon: HeartHandshake,
      ta: 'கிருஷி சகி / தன்னார்வலர்',
      en: 'Krishi Sakhi / Community Volunteer',
      descTa: 'கிராம விவசாயிகளுக்கு ஆதாரங்களைத் தொகுக்க உதவுகிறேன்.',
      descEn: 'I support local farmers in organizing crop-loss proof.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-20 md:pb-10">
      <Navbar />
      <main className="page-fade mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-3xl border border-[#E0E7DF] bg-white p-7 shadow-card sm:p-9">
          <span className="inline-flex rounded-full bg-[#E8F0E7] px-3 py-1 text-xs font-bold text-[#174D35]">
            {t(selectedLang, 'படி 1 / 1 • அமைப்பு', 'Quick Setup')}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#103D2B]">
            {t(selectedLang, 'உங்கள் மொழி மற்றும் பங்கைத் தேர்ந்தெடுக்கவும்', 'Choose Language & Role')}
          </h1>
          <p className="mt-1.5 text-sm text-[#7D857E]">
            {t(
              selectedLang,
              'குரல் உதவியாளர் மற்றும் திரை வழிகாட்டுதலை உங்கள் விருப்பத்திற்கேற்ப அமைக்கலாம்.',
              'Personalize voice prompts and guidance for your reporting role.'
            )}
          </p>

          <div className="mt-7">
            <label className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#28764B]">
              <Globe className="h-4 w-4" />
              {t(selectedLang, 'முதன்மை மொழி', 'Primary Language')}
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { id: 'ta' as Language, title: 'தமிழ்', sub: 'Tamil (Primary)' },
                { id: 'en' as Language, title: 'English', sub: 'English (Secondary)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedLang(item.id)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                    selectedLang === item.id
                      ? 'border-[#174D35] bg-[#E8F0E7] text-[#174D35] shadow-soft'
                      : 'border-[#E0E7DF] bg-[#F6F7F1] text-[#202820] hover:bg-white'
                  }`}
                >
                  <div>
                    <p className="text-base font-extrabold">{item.title}</p>
                    <p className="text-xs text-[#7D857E]">{item.sub}</p>
                  </div>
                  {selectedLang === item.id && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#174D35] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#7D857E]">
              <span>{t(selectedLang, 'விரைவில்:', 'Roadmap languages:')}</span>
              {['हिन्दी', 'తెలుగు', 'ಕನ್ನಡ'].map((l) => (
                <span key={l} className="rounded-md bg-[#F6F7F1] px-2 py-0.5 font-medium">
                  {l}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <label className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#28764B]">
              <Users className="h-4 w-4" />
              {t(selectedLang, 'நீங்கள் யார்?', 'Select Your Role')}
            </label>
            <div className="space-y-2.5">
              {roles.map((r) => {
                const Icon = r.icon;
                const active = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-[#174D35] bg-[#E8F0E7] shadow-soft'
                        : 'border-[#E0E7DF] bg-[#F6F7F1] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          active ? 'bg-[#174D35] text-white' : 'bg-white text-[#174D35]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-extrabold text-[#103D2B]">{t(selectedLang, r.ta, r.en)}</p>
                        <p className="mt-0.5 text-xs text-[#525A52]">
                          {t(selectedLang, r.descTa, r.descEn)}
                        </p>
                      </div>
                    </div>
                    {active && (
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#174D35] text-white">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D35] px-5 py-3.5 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
          >
            {t(selectedLang, 'முகப்பிற்குச் செல்லவும்', 'Continue to Dashboard')}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
};
