import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  FileCheck2,
  Globe,
  Mic,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';

export const LandingPage: React.FC = () => {
  const { lang, user, loginDemoFarmer } = useApp();
  const navigate = useNavigate();

  const handleStartReport = () => {
    navigate(user ? '/new-report' : '/login');
  };

  const handleTryDemo = async () => {
    await loginDemoFarmer(lang);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F1] text-[#202820]">
      <Navbar />

      {/* Hero Section */}
      <section className="page-fade relative border-b border-[#E0E7DF] bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 md:grid-cols-12 md:py-20">
          <div className="md:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#6B9D70]/30 bg-[#E8F0E7] px-3.5 py-1.5 text-xs font-bold text-[#174D35]">
              <Sparkles className="h-3.5 w-3.5 text-[#D9A441]" />
              {t(
                lang,
                'தமிழ்நாடு விவசாயிகளுக்கான குரல்-முதல் தளம்',
                'Voice-First Agritech Platform for Bharat'
              )}
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#103D2B] sm:text-5xl">
              Every Crop Loss Deserves Proof.
            </h1>

            <p className="mt-4 font-tamil text-xl font-bold text-[#28764B] sm:text-2xl">
              உங்கள் குரல். உங்கள் ஆதாரம். உங்கள் உரிமை.
            </p>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#525A52]">
              {t(
                lang,
                'மழை, வெள்ளம் அல்லது புயல் சேதங்களை உங்கள் சொந்த தமிழ் குரலிலேயே பதிவு செய்யுங்கள். புகைப்பட ஆதாரங்களை ஒழுங்கமைத்து, காப்பீட்டு அறிக்கையைத் தயாரிக்க FasalProof உதவுகிறது.',
                'Document crop damage, organize evidence and navigate insurance reporting through a simple voice-first experience.'
              )}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartReport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-6 py-3.5 text-sm font-bold text-white shadow-card transition hover:bg-[#103D2B]"
              >
                {t(lang, 'புதிய அறிக்கையைத் தொடங்குக', 'Start Your Report')}
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-5 py-3.5 text-sm font-bold text-[#174D35] transition hover:border-[#6B9D70] hover:bg-[#E8F0E7]"
              >
                {t(lang, 'எப்படி செயல்படுகிறது?', 'Explore How It Works')}
              </a>

              <button
                type="button"
                onClick={handleTryDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D9A441]/50 bg-[#D9A441]/15 px-5 py-3.5 text-sm font-bold text-[#7A540E] transition hover:bg-[#D9A441]/25"
              >
                {t(lang, 'மாதிரி அனுபவம் (Demo)', 'Launch Judge Demo')}
              </button>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E8ECE7] pt-6 text-xs">
              <div className="flex items-center gap-2 text-[#202820]">
                <Volume2 className="h-4 w-4 shrink-0 text-[#28764B]" />
                <span className="font-semibold">
                  {t(lang, 'தமிழ் & Tanglish', 'Tamil & Tanglish')}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#202820]">
                <WifiOff className="h-4 w-4 shrink-0 text-[#28764B]" />
                <span className="font-semibold">
                  {t(lang, 'இணையம் இன்றி சேமிப்பு', 'Offline Drafts')}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#202820]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#28764B]" />
                <span className="font-semibold">
                  {t(lang, 'காலவரிசை ஆதாரம்', 'Proof Timeline')}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#DCE4DC] bg-[#E8F0E7] shadow-elevated">
              <div className="relative">
                <img
                  src="/images/hero-farmer.jpg"
                  alt="South Indian farmer documenting paddy fields with FasalProof"
                  className="h-[340px] w-full object-cover sm:h-[420px]"
                />
                <div className="absolute left-4 top-4 rounded-xl border border-white/40 bg-[#103D2B]/85 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm">
                  {t(lang, 'தமிழ்நாடு 38 மாவட்டங்கள்', '38 Tamil Nadu Districts Ready')}
                </div>
              </div>
              <div className="border-t border-[#DCE4DC] bg-white p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#174D35] text-white shadow-soft">
                    <Mic className="h-5 w-5 text-[#D9A441]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D857E]">
                        {t(lang, 'குரல் உதவியாளர் முன்னோட்டம்', 'Live Voice Extraction Preview')}
                      </p>
                      <span className="rounded-full bg-[#E8F0E7] px-2 py-0.5 text-[10px] font-bold text-[#174D35]">
                        ta-IN
                      </span>
                    </div>
                    <p className="mt-1.5 font-tamil text-sm font-bold text-[#202820]">
                      “நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.”
                    </p>
                    <p className="mt-1 font-tamil text-xs font-semibold text-[#28764B]">
                      → FasalProof: “நெல், 2 ஏக்கர், நேற்று இரவு மழை. சரியா?”
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#28764B]">
            {t(lang, 'செயல்முறை', 'How It Works')}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#103D2B] sm:text-3xl">
            {t(
              lang,
              'பேசுவதில் இருந்து முழு ஆதார அறிக்கை வரை 4 எளிய படிகள்',
              'Four guided steps from spoken incident to verified proof'
            )}
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: Mic,
              title: t(lang, 'தமிழில் பேசுங்கள்', 'Speak Naturally'),
              desc: t(
                lang,
                'விவசாயி இயல்பாகப் பேசினால் பயிர், ஏக்கர், ஊர், சேத வகை தானாகப் பிரித்தெடுக்கப்படும்.',
                'Speak in Tamil, Tanglish, or English—FasalProof extracts details and asks only what is missing.'
              ),
            },
            {
              step: '02',
              icon: Camera,
              title: t(lang, '3 புகைப்படங்கள் எடுங்கள்', 'Capture 3 Field Photos'),
              desc: t(
                lang,
                'முழு வயல், அருகில் சேதம் மற்றும் எல்லைப் புகைப்படங்களை நேரம் & GPS உடன் சேர்க்கவும்.',
                'Wide, close-up, and boundary photos with preserved timestamps, SHA-256 hashes, and optional GPS.'
              ),
            },
            {
              step: '03',
              icon: CheckCircle2,
              title: t(lang, '9-புள்ளி சரிபார்ப்பு', 'Verify Completeness'),
              desc: t(
                lang,
                'விடுபட்ட சர்வே எண், பாலிசி எண் அல்லது புகைப்படத்தை ஒரே தட்டில் சரிசெய்யலாம்.',
                'Deterministic 9-point validation flags missing mandatory or scheme items with one-tap fixes.'
              ),
            },
            {
              step: '04',
              icon: PhoneCall,
              title: t(lang, '14447 & காலவரிசை', 'Report & Proof Timeline'),
              desc: t(
                lang,
                'PDF அறிக்கை, 14447 உதவி எண் வழிகாட்டுதல் மற்றும் காலவரிசை ஆதாரத்தைப் பாதுகாக்கவும்.',
                'Export a structured PDF, follow 14447 helpline steps, and track milestones in a Proof Timeline.'
              ),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="group rounded-2xl border border-[#E0E7DF] bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:border-[#6B9D70] hover:shadow-card"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#174D35] transition group-hover:bg-[#174D35] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-extrabold text-[#D9A441]">{item.step}</span>
                </div>
                <h3 className="text-base font-extrabold text-[#103D2B]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#7D857E]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Modules */}
      <section className="border-y border-[#E0E7DF] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#28764B]">
              {t(lang, 'முக்கிய தொகுதிகள்', 'Core Platform Capabilities')}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#103D2B] sm:text-3xl">
              {t(lang, 'கிராமப்புறச் சூழலுக்கு ஏற்ப உருவாக்கப்பட்டது', 'Built for real rural connectivity and clarity')}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Mic,
                title: t(lang, '1. தமிழ் குரல் உதவியாளர்', '1. Tamil Voice Assistant'),
                desc: t(
                  lang,
                  'தமிழ் எண் சொற்கள், Tanglish மற்றும் அனைத்து 38 மாவட்ட ஊர்களைப் புரிந்துகொண்டு எளிய தமிழில் உரையாடும்.',
                  'Understands Tamil numbers, Tanglish crop/peril terms, all 38 TN districts, and speaks back clearly in Tamil.'
                ),
              },
              {
                icon: Camera,
                title: t(lang, '2. ஆதாரப் புகைப்படத் தொகுப்பு', '2. Guided Evidence Collection'),
                desc: t(
                  lang,
                  'கேமரா அல்லது கோப்பு பதிவேற்றம், SHA-256 பாதுகாப்பு, GPS மற்றும் கைமுறை இருப்பிட மாற்று வசதி.',
                  'Structured wide, close-up, and boundary capture with SHA-256 hashes, timestamps, and manual GPS fallback.'
                ),
              },
              {
                icon: FileCheck2,
                title: t(lang, '3. 9-புள்ளி முழுமை சரிபார்ப்பு', '3. Completeness Checker & PDF'),
                desc: t(
                  lang,
                  'கட்டாய விவரங்கள், திட்டம் சார்ந்த எண்கள் மற்றும் பரிந்துரைக்கப்பட்ட ஆதாரங்களைத் தெளிவாகப் பிரித்துக் காட்டும்.',
                  'Separates mandatory, scheme-dependent, and recommended checks with downloadable ReportLab PDF reports.'
                ),
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1] p-7 transition hover:border-[#6B9D70]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#174D35] shadow-soft">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-[#103D2B]">{mod.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#525A52]">{mod.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Accessibility & Trust */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E0E7DF] bg-white p-8 shadow-soft">
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#E8F0E7] px-3 py-1.5 text-xs font-bold text-[#174D35]">
              <Globe className="h-4 w-4" />
              {t(lang, 'தமிழ்-முதல் அணுகல்', 'Tamil-First Accessibility')}
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-[#103D2B]">
              {t(
                lang,
                '30–70 வயது விவசாயிகள் மற்றும் குடும்பத்தினருக்கு எளிமையான வடிவமைப்பு',
                'Accessible for farmers aged 30–70, families & Krishi Sakhis'
              )}
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#525A52]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#28764B]" />
                {t(lang, 'பெரிய எழுத்துரு (Large Text) மற்றும் உயர் மாறுபாடு (High Contrast) அமைப்புகள்.', 'Readable typography with Large Text and High Contrast accessibility toggles.')}
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#28764B]" />
                {t(lang, 'குரல், தட்டச்சு அல்லது தட்டித் தேர்ந்தெடுக்கும் மூன்று வழிகளும் கிடைக்கும்.', 'Seamless switching between voice, typing, and quick-tap chips on any Android device.')}
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#28764B]" />
                {t(lang, 'தமிழ் மற்றும் ஆங்கிலம் உடனடி மாற்றம் (எதிர்காலத்தில் ஹிந்தி, தெலுங்கு, கன்னடம்).', 'Instant Tamil & English toggle; structured for Hindi, Telugu, and Kannada expansion.')}
              </li>
            </ul>
          </div>

          <div className="rounded-3xl bg-[#174D35] p-8 text-white shadow-card">
            <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-[#F6F7F1]">
              <Clock className="h-4 w-4 text-[#D9A441]" />
              {t(lang, 'நம்பகத்தன்மை மற்றும் வெளிப்படைத்தன்மை', 'Trust & Transparency')}
            </div>
            <h3 className="mt-4 text-xl font-extrabold">
              {t(lang, 'உண்மையான பதிவு. மிகைப்படுத்தப்பட்ட வாக்குறுதிகள் இல்லை.', 'Honest documentation. Zero false guarantees.')}
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-emerald-50/90">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]" />
                {t(
                  lang,
                  'FasalProof அரசாங்கத்தின் சார்பாக தானாகக் காப்பீட்டு விண்ணப்பத்தை சமர்ப்பிக்காது; உங்கள் ஆதாரங்களைத் தயாரித்து 14447 வழிகாட்டுதலை வழங்கும்.',
                  'FasalProof does not claim government partnership or auto-submit claims—it prepares verified documentation and guides you to helpline 14447 and official apps.'
                )}
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]" />
                {t(
                  lang,
                  'உங்கள் GPS, நேரம் அல்லது புகைப்படங்கள் எதுவும் போலியாக உருவாக்கப்படாது.',
                  'No fabricated GPS, timestamps, or portal acknowledgements—every timeline entry reflects real recorded actions.'
                )}
              </li>
            </ul>
            <div className="mt-7">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-3 text-sm font-extrabold text-[#103D2B] transition hover:bg-[#e3b14f]"
              >
                {t(lang, 'இப்போதே தொடங்குங்கள்', 'Get Started Now')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E0E7DF] bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-sm font-extrabold text-[#174D35]">FasalProof</p>
            <p className="text-xs text-[#7D857E]">
              Every Crop Loss Deserves Proof. Voice-First Crop-Loss Documentation (Tamil Nadu Pilot).
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#7D857E]">
            <Link to="/help" className="hover:text-[#174D35]">
              {t(lang, 'உதவி & வழிகாட்டி', 'Help & Support')}
            </Link>
            <Link to="/login" className="hover:text-[#174D35]">
              {t(lang, 'மாதிரி உள்நுழைவு', 'Demo Login')}
            </Link>
            <span>PMFBY Helpline Reference: 14447</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
