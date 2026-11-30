import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Info, Phone, ShieldAlert, Sparkles, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Language, UserRole } from '../types';
import { Navbar } from '../components/Navbar';

export const LoginPage: React.FC = () => {
  const { lang, setLanguage, loginDemoFarmer, loginSimulatedOtp } = useApp();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [role, setRole] = useState<UserRole>('farmer');
  const [selectedLang, setSelectedLang] = useState<Language>(lang);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginDemoFarmer(selectedLang);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = mobile.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError(
        t(
          lang,
          'சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும்.',
          'Please enter a valid 10-digit Indian mobile number.'
        )
      );
      return;
    }
    setOtpRequested(true);
    setOtp('123456');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginSimulatedOtp({
        mobile: mobile.replace(/\D/g, ''),
        otp,
        name: name.trim() || undefined,
        role,
        language: selectedLang,
      });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F1]">
      <Navbar />
      <main className="page-fade mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 md:grid-cols-12">
          {/* Demo Farmer Card */}
          <div className="md:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-3xl border border-[#D9A441]/50 bg-[#174D35] p-7 text-white shadow-card">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D9A441] px-3 py-1 text-xs font-extrabold text-[#103D2B]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t(lang, 'நடுவர் & மாதிரி உள்நுழைவு', 'Instant Judge Demo')}
                </div>

                <h1 className="mt-5 text-2xl font-extrabold leading-snug">
                  {t(lang, 'மாதிரி விவசாயி கணக்குடன் பார்க்கவும்', 'Explore Demo Farmer Account')}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-emerald-50/85">
                  {t(
                    lang,
                    'SMS அல்லது API விசைகள் இல்லாமல் திருவையாறு நெல் பயிர் சேத மாதிரி அறிக்கை, புகைப்படங்கள் மற்றும் காலவரிசையைப் பார்க்கலாம்.',
                    'Sign in immediately with preloaded Thiruvaiyaru Paddy loss sample records—zero SMS or paid API keys required.'
                  )}
                </p>

                <div className="mt-6 space-y-2 rounded-2xl border border-white/15 bg-[#103D2B]/70 p-4 text-xs">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#D9A441]" />
                    <span><strong>Farmer:</strong> Demo Farmer (Thiruvaiyaru, TN)</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#D9A441]" />
                    <span><strong>Loss:</strong> Paddy • 2 Acres • Heavy Rain</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#D9A441]" />
                    <span><strong>Data Isolation:</strong> Separate from real user records</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9A441] px-5 py-3.5 text-sm font-extrabold text-[#103D2B] shadow-soft transition hover:bg-[#e5b352] disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                {t(lang, 'மாதிரி விவசாயியாக உள்நுழைக', 'Sign in as Demo Farmer')}
              </button>
            </div>
          </div>

          {/* Mobile +91 Simulated OTP */}
          <div className="md:col-span-7">
            <div className="rounded-3xl border border-[#E0E7DF] bg-white p-7 shadow-soft">
              <h2 className="text-2xl font-extrabold text-[#103D2B]">
                {t(lang, 'கைபேசி எண் உள்நுழைவு', 'Farmer Sign In')}
              </h2>
              <p className="mt-1 text-sm text-[#7D857E]">
                {t(
                  lang,
                  'உங்கள் அறிக்கைகளைத் தனியாகச் சேமிக்க கைபேசி எண்ணைப் பயன்படுத்தவும்.',
                  'Use your mobile number to create and manage private crop-loss reports.'
                )}
              </p>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#D9A441]/40 bg-[#FEF9EC] p-3.5 text-xs text-[#7A540E]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {t(
                    lang,
                    'முன்மாதிரி அறிவிப்பு: இது SMS இல்லாத உருவகப்படுத்தப்பட்ட (Simulated) OTP உள்நுழைவு மட்டுமே; உண்மையான அரசு அல்லது தொலைத்தொடர்பு சரிபார்ப்பு அல்ல.',
                    'Prototype Notice: OTP verification is simulated for demonstration without live SMS or government KYC verification.'
                  )}
                </span>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-[#C74B4B]/30 bg-[#C74B4B]/10 p-3 text-xs font-semibold text-[#9D2E2E]">
                  {error}
                </div>
              )}

              <form onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#7D857E]">
                    {t(lang, 'விருப்ப மொழி', 'Preferred Language')}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { id: 'ta' as Language, label: 'தமிழ் (Tamil)' },
                      { id: 'en' as Language, label: 'English' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedLang(opt.id);
                          setLanguage(opt.id);
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                          selectedLang === opt.id
                            ? 'border-[#174D35] bg-[#E8F0E7] text-[#174D35]'
                            : 'border-[#E0E7DF] bg-[#F6F7F1] text-[#7D857E] hover:bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#202820]">
                      {t(lang, 'பெயர் (விருப்பம்)', 'Farmer / Helper Name')}
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t(lang, 'எ.கா. முத்துவேல்', 'e.g., Muthuvel')}
                      className="w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#28764B] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#202820]">
                      {t(lang, 'பங்கு', 'Reporting Role')}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#28764B] focus:bg-white"
                    >
                      <option value="farmer">{t(lang, 'விவசாயி (Farmer)', 'Farmer')}</option>
                      <option value="family_member">{t(lang, 'குடும்ப உறுப்பினர் (Family Member)', 'Family Member')}</option>
                      <option value="krishi_sakhi">{t(lang, 'கிருஷி சகி (Krishi Sakhi)', 'Krishi Sakhi / Volunteer')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#202820]">
                    {t(lang, 'கைபேசி எண் (+91)', 'Mobile Number (+91)')}
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] transition focus-within:border-[#28764B] focus-within:bg-white">
                    <span className="inline-flex items-center gap-1.5 border-r border-[#DCE4DC] bg-[#E8F0E7] px-3.5 text-sm font-extrabold text-[#174D35]">
                      <Phone className="h-4 w-4" /> +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9443123456"
                      className="w-full bg-transparent px-3.5 py-3 text-sm font-semibold outline-none"
                    />
                  </div>
                </div>

                {otpRequested && (
                  <div className="rounded-2xl border border-[#6B9D70]/40 bg-[#E8F0E7]/60 p-4">
                    <label className="mb-1.5 block text-xs font-bold text-[#174D35]">
                      {t(lang, '6 இலக்க மாதிரி OTP (உதாரணம்: 123456)', '6-Digit Simulated Demo OTP')}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full rounded-xl border border-[#DCE4DC] bg-white px-3.5 py-2.5 text-center text-lg font-extrabold tracking-[0.45em] text-[#174D35] outline-none focus:border-[#28764B]"
                    />
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#525A52]">
                      <Info className="h-3.5 w-3.5 text-[#28764B]" />
                      {t(
                        lang,
                        'மாதிரி OTP 123456 தானாக நிரப்பப்பட்டுள்ளது (எந்த 6 இலக்கமும் இயங்கும்).',
                        'Prefilled with simulated OTP 123456 (any 6 digits work in prototype mode).'
                      )}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D35] px-5 py-3.5 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B] disabled:opacity-60"
                >
                  {otpRequested
                    ? t(lang, 'சரிபார்த்து தொடரவும்', 'Verify Demo OTP & Continue')
                    : t(lang, 'மாதிரி OTP பெறுக', 'Get Simulated OTP')}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
