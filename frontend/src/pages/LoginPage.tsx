import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Phone, ShieldAlert, Sparkles, UserCheck } from 'lucide-react';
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
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="grid gap-6 md:grid-cols-12">
          {/* Left: Hackathon Demo Card */}
          <div className="md:col-span-5">
            <div className="h-full rounded-2xl border border-[#D9A441]/50 bg-white p-6 shadow-soft">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D9A441]/20 px-3 py-1 text-xs font-bold text-[#8A6112]">
                <Sparkles className="h-3.5 w-3.5" />
                {t(lang, 'நடுவர் & மாதிரி உள்நுழைவு', 'Hackathon Demo Mode')}
              </div>

              <h1 className="mt-4 text-xl font-extrabold text-[#174D35]">
                {t(lang, 'உடனடியாகச் சோதித்துப் பாருங்கள்', 'Explore Demo Farmer Account')}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'SMS அல்லது API விசைகள் இல்லாமல் திருவையாறு நெல் பயிர் சேத மாதிரி அறிக்கை, புகைப்படங்கள் மற்றும் காலவரிசையைப் பார்க்கலாம்.',
                  'Sign in instantly with preloaded Thiruvaiyaru Paddy loss demonstration records—no SMS or paid API keys required.'
                )}
              </p>

              <div className="mt-4 rounded-xl border border-[#E8F0E7] bg-[#F7F8F3] p-3.5 text-xs text-[#202820]">
                <p><strong>Farmer:</strong> Demo Farmer (Thiruvaiyaru, TN)</p>
                <p className="mt-1"><strong>Sample Loss:</strong> Paddy • 2 Acres • Heavy Rainfall</p>
                <p className="mt-1"><strong>Isolation:</strong> Kept separate from real farmer records</p>
              </div>

              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={loading}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D35] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#216B45] disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                {t(lang, 'மாதிரி விவசாயியாக உள்நுழைக', 'Sign in as Demo Farmer')}
              </button>
            </div>
          </div>

          {/* Right: Mobile +91 + 6-digit Demo OTP */}
          <div className="md:col-span-7">
            <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
              <h2 className="text-xl font-extrabold text-[#174D35]">
                {t(lang, 'கைபேசி எண் உள்நுழைவு', 'Farmer Sign In')}
              </h2>
              <p className="mt-1 text-xs text-[#788078]">
                {t(
                  lang,
                  'உங்கள் அறிக்கைகளைத் தனியாகச் சேமிக்க கைபேசி எண்ணைப் பயன்படுத்தவும்.',
                  'Use your mobile number to keep your own private crop-loss reports.'
                )}
              </p>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {t(
                    lang,
                    'ஹேக்கத்தான் முன்மாதிரி அறிவிப்பு: இது SMS இல்லாத உருவகப்படுத்தப்பட்ட (Simulated) OTP உள்நுழைவு மட்டுமே; உண்மையான தொலைத்தொடர்பு சரிபார்ப்பு அல்ல.',
                    'Prototype Notice: OTP verification here is simulated for hackathon demonstration (no real SMS or government identity verification is performed).'
                  )}
                </span>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  {error}
                </div>
              )}

              <form onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202820]">
                    {t(lang, 'விருப்ப மொழி', 'Preferred Language')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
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
                        className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                          selectedLang === opt.id
                            ? 'border-[#174D35] bg-[#E8F0E7] text-[#174D35]'
                            : 'border-[#DCE4DC] bg-white text-[#788078]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202820]">
                    {t(lang, 'பெயர் (விருப்பம்)', 'Farmer / Helper Name (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t(lang, 'எ.கா. முத்துவேல்', 'e.g., Muthuvel')}
                    className="w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#216B45] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202820]">
                    {t(lang, 'கைபேசி எண் (+91)', 'Mobile Number (+91)')}
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] focus-within:border-[#216B45] focus-within:bg-white">
                    <span className="inline-flex items-center gap-1 border-r border-[#DCE4DC] bg-[#E8F0E7]/60 px-3 text-sm font-bold text-[#174D35]">
                      <Phone className="h-3.5 w-3.5" /> +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9443123456"
                      className="w-full bg-transparent px-3.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202820]">
                    {t(lang, 'பங்கு', 'Who is reporting?')}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#216B45]"
                  >
                    <option value="farmer">{t(lang, 'விவசாயி (Farmer)', 'Farmer')}</option>
                    <option value="family_member">{t(lang, 'குடும்ப உறுப்பினர் (Family Member)', 'Family Member')}</option>
                    <option value="krishi_sakhi">{t(lang, 'கிருஷி சகி / தன்னார்வலர் (Krishi Sakhi)', 'Krishi Sakhi / Community Volunteer')}</option>
                  </select>
                </div>

                {otpRequested && (
                  <div className="rounded-xl border border-[#3D9460]/40 bg-[#E8F0E7]/50 p-4">
                    <label className="mb-1.5 block text-xs font-semibold text-[#174D35]">
                      {t(lang, '6 இலக்க மாதிரி OTP (உதாரணம்: 123456)', '6-Digit Simulated Demo OTP')}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full rounded-xl border border-[#DCE4DC] bg-white px-3.5 py-2.5 text-center text-lg font-bold tracking-[0.4em] text-[#174D35] outline-none focus:border-[#216B45]"
                    />
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#525A52]">
                      <Info className="h-3.5 w-3.5 text-[#216B45]" />
                      {t(
                        lang,
                        'மாதிரி OTP தானாக 123456 என நிரப்பப்பட்டுள்ளது. நீங்கள் எந்த 6 இலக்க எண்ணையும் உள்ளிடலாம்.',
                        'Prefilled with simulated OTP 123456 (any 6 digits work in prototype mode).'
                      )}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#216B45] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#174D35] disabled:opacity-60"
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
