import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Globe, Users } from 'lucide-react';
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

  const roles: Array<{ id: UserRole; ta: string; en: string; descTa: string; descEn: string }> = [
    {
      id: 'farmer',
      ta: 'விவசாயி',
      en: 'Farmer',
      descTa: 'என் சொந்தப் பயிர் இழப்பைப் பதிவு செய்கிறேன்.',
      descEn: 'I am documenting loss on my own farm.',
    },
    {
      id: 'family_member',
      ta: 'குடும்ப உறுப்பினர்',
      en: 'Family Member',
      descTa: 'பெற்றோர் அல்லது உறவினருக்குப் பதிவு செய்ய உதவுகிறேன்.',
      descEn: 'I am assisting a farmer in my family.',
    },
    {
      id: 'krishi_sakhi',
      ta: 'கிருஷி சகி / தன்னார்வலர்',
      en: 'Krishi Sakhi / Volunteer',
      descTa: 'கிராம விவசாயிகளுக்கு ஆதாரங்களைத் தொகுக்க உதவுகிறேன்.',
      descEn: 'I help local farmers document and prepare reports.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#174D35]">
            {t(selectedLang, 'உங்கள் மொழி மற்றும் பங்கைத் தேர்ந்தெடுக்கவும்', 'Choose Language & Role')}
          </h1>
          <p className="mt-1 text-sm text-[#788078]">
            {t(
              selectedLang,
              'குரல் உதவியாளர் மற்றும் திரை வழிகாட்டுதலை உங்கள் விருப்பத்திற்கேற்ப அமைக்கலாம்.',
              'Personalize voice prompts and guidance for your reporting role.'
            )}
          </p>

          <div className="mt-6">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#216B45]">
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
                  className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                    selectedLang === item.id
                      ? 'border-[#174D35] bg-[#E8F0E7] text-[#174D35]'
                      : 'border-[#DCE4DC] bg-[#F7F8F3] text-[#202820]'
                  }`}
                >
                  <div>
                    <p className="text-base font-bold">{item.title}</p>
                    <p className="text-xs text-[#788078]">{item.sub}</p>
                  </div>
                  {selectedLang === item.id && <Check className="h-5 w-5 text-[#174D35]" />}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#788078]">
              {t(
                selectedLang,
                'விரைவில்: இந்தி, தெலுங்கு, கன்னடம்.',
                'Upcoming roadmap languages: Hindi, Telugu, Kannada.'
              )}
            </p>
          </div>

          <div className="mt-7">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#216B45]">
              <Users className="h-4 w-4" />
              {t(selectedLang, 'நீங்கள் யார்?', 'Select Your Role')}
            </label>
            <div className="space-y-2.5">
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRole(r.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                    selectedRole === r.id
                      ? 'border-[#174D35] bg-[#E8F0E7]'
                      : 'border-[#DCE4DC] bg-[#F7F8F3] hover:bg-white'
                  }`}
                >
                  <div>
                    <p className="font-bold text-[#174D35]">{t(selectedLang, r.ta, r.en)}</p>
                    <p className="mt-0.5 text-xs text-[#525A52]">{t(selectedLang, r.descTa, r.descEn)}</p>
                  </div>
                  {selectedRole === r.id && <Check className="h-5 w-5 shrink-0 text-[#174D35]" />}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D35] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#216B45]"
          >
            {t(selectedLang, 'முகப்பிற்குச் செல்லவும்', 'Continue to Dashboard')}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
};
