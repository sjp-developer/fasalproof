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
  Sprout,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';

export const LandingPage: React.FC = () => {
  const { lang, user, loginDemoFarmer } = useApp();
  const navigate = useNavigate();

  const handleStartReport = async () => {
    if (user) {
      navigate('/new-report');
      return;
    }
    navigate('/login');
  };

  const handleTryDemo = async () => {
    await loginDemoFarmer(lang);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3] text-[#202820]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-12 md:py-16">
          <div className="md:col-span-6">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DCE4DC] bg-[#E8F0E7] px-3.5 py-1.5 text-xs font-bold text-[#174D35]">
              <Sprout className="h-3.5 w-3.5" />
              {t(lang, 'தமிழ்நாடு விவசாயிகளுக்கான குரல்-முதல் தளம்', 'Voice-First Crop-Loss Documentation for India')}
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#174D35] sm:text-5xl">
              Every Crop Loss Deserves Proof.
            </h1>

            <p className="mt-4 font-tamil text-xl font-bold text-[#216B45] sm:text-2xl">
              உங்கள் குரல். உங்கள் ஆதாரம். உங்கள் உரிமை.
            </p>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#525A52]">
              {t(
                lang,
                'மழை, வெள்ளம் அல்லது ஆலங்கட்டி சேதங்களை உங்கள் சொந்த தமிழ் குரலிலேயே பதிவு செய்யுங்கள். புகைப்பட ஆதாரங்களை ஒழுங்கமைத்து, காப்பீட்டு அறிக்கையைத் தயாரிக்க FasalProof உதவுகிறது.',
                'Document crop damage, organize evidence and navigate insurance reporting through a simple voice-first experience.'
              )}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartReport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#216B45]"
              >
                {t(lang, 'புதிய அறிக்கையைத் தொடங்குக', 'Start Your Report')}
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-5 py-3.5 text-sm font-semibold text-[#174D35] transition hover:bg-[#E8F0E7]"
              >
                {t(lang, 'எப்படி செயல்படுகிறது?', 'Explore How It Works')}
              </a>

              <button
                type="button"
                onClick={handleTryDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9A441]/50 bg-[#D9A441]/15 px-4 py-3.5 text-sm font-semibold text-[#7A540E] transition hover:bg-[#D9A441]/25"
              >
                {t(lang, 'மாதிரி அனுபவம் (Demo)', 'Launch Judge Demo')}
              </button>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 border-t border-[#ECEFE9] pt-5 text-xs text-[#788078]">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-[#216B45]" />
                {t(lang, 'தமிழ் & Tanglish ஆதரவு', 'Tamil & Tanglish voice input')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-4 w-4 text-[#216B45]" />
                {t(lang, 'இணையம் இன்றி சேமிப்பு', 'Offline-first phone drafts')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#216B45]" />
                {t(lang, 'முழு காலவரிசை ஆதாரம்', 'Chronological Proof Timeline')}
              </span>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#DCE4DC] bg-[#E8F0E7] shadow-card">
              <img
                src="/images/hero-farmer.jpg"
                alt="South Indian farmer documenting paddy fields using FasalProof"
                className="h-[340px] w-full object-cover sm:h-[420px]"
              />
              <div className="border-t border-[#DCE4DC] bg-white/95 p-4 backdrop-blur">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#174D35] text-white">
                    <Mic className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#788078]">
                      {t(lang, 'நேரடி தயாரிப்பு முன்னோட்டம்', 'Product Conversation Preview')}
                    </p>
                    <p className="mt-1 font-tamil text-sm font-semibold text-[#202820]">
                      “நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.”
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#216B45]">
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
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#216B45]">
            {t(lang, 'செயல்முறை', 'How It Works')}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#174D35] sm:text-3xl">
            {t(
              lang,
              'பேசுவதில் இருந்து முழு ஆதார அறிக்கை வரை 4 எளிய படிகள்',
              'Four guided steps from spoken incident to verified proof'
            )}
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: Mic,
              title: t(lang, 'தமிழில் பேசுங்கள்', 'Speak in Tamil'),
              desc: t(
                lang,
                'விவசாயி இயல்பாகப் பேசினால் பயிர், ஏக்கர், சேத வகை தானாகப் பிரித்தெடுக்கப்படும்.',
                'Describe what happened naturally in Tamil, Tanglish, or English—only missing details are asked.'
              ),
            },
            {
              step: '02',
              icon: Camera,
              title: t(lang, '3 புகைப்படங்கள் எடுங்கள்', 'Capture 3 Field Photos'),
              desc: t(
                lang,
                'முழு வயல், அருகில் சேதம் மற்றும் எல்லைப் புகைப்படங்களை GPS மற்றும் நேரத்துடன் சேர்க்கவும்.',
                'Guided wide, close-up, and boundary photos with capture timestamps and optional GPS.'
              ),
            },
            {
              step: '03',
              icon: CheckCircle2,
              title: t(lang, 'நிறைவு சரிபார்ப்பு', 'Check Completeness'),
              desc: t(
                lang,
                '9-புள்ளி சரிபார்ப்பு மூலம் விடுபட்ட சர்வே எண் அல்லது புகைப்படத்தை உடனே சரிசெய்யலாம்.',
                'Deterministic 9-point checker flags missing mandatory or scheme fields with instant fix links.'
              ),
            },
            {
              step: '04',
              icon: PhoneCall,
              title: t(lang, 'சமர்ப்பிப்பு & காலவரிசை', 'Report & Proof Timeline'),
              desc: t(
                lang,
                'PDF அறிக்கை, 14447 உதவி எண் வழிகாட்டுதல் மற்றும் காலவரிசை ஆதாரத்தைப் பாதுகாக்கவும்.',
                'Generate a structured PDF, follow 14447 helpline steps, and track every milestone in a Proof Timeline.'
              ),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#174D35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-extrabold text-[#D9A441]">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-[#202820]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#788078]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Three Core Modules */}
      <section className="border-y border-[#DCE4DC] bg-white py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[#216B45]">
              {t(lang, 'முக்கிய தொகுதிகள்', 'Three Core Modules')}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#174D35] sm:text-3xl">
              {t(lang, 'களச் சூழலுக்கு ஏற்ப உருவாக்கப்பட்டது', 'Built for real rural connectivity and clarity')}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[#DCE4DC] bg-[#F7F8F3] p-6">
              <Mic className="h-6 w-6 text-[#174D35]" />
              <h3 className="mt-4 text-lg font-bold text-[#174D35]">
                {t(lang, '1. தமிழ் குரல் உதவியாளர்', '1. Tamil Voice Assistant')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'தமிழ் எண் சொற்கள் (ரெண்டு, அரை), Tanglish சொற்கள் மற்றும் உறுதிப்படுத்தல் உரையாடலைக் கையாளும் நுண்ணறிவு இயந்திரம்.',
                  'State-machine conversation engine recognizing Tamil numbers, Tanglish crop terms, confirmations, and voice commands without paid AI keys.'
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE4DC] bg-[#F7F8F3] p-6">
              <Camera className="h-6 w-6 text-[#174D35]" />
              <h3 className="mt-4 text-lg font-bold text-[#174D35]">
                {t(lang, '2. ஆதாரப் புகைப்படத் தொகுப்பு', '2. Guided Evidence Collection')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'கேமரா அல்லது கோப்பு பதிவேற்றம், SHA-256 பாதுகாப்பு, GPS ஆயத்தொலைவுகள் மற்றும் கைமுறை இருப்பிட மாற்று வசதி.',
                  'Structured wide, close-up, and boundary capture with original timestamp preservation, SHA-256 integrity hashes, and manual GPS fallback.'
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE4DC] bg-[#F7F8F3] p-6">
              <FileCheck2 className="h-6 w-6 text-[#174D35]" />
              <h3 className="mt-4 text-lg font-bold text-[#174D35]">
                {t(lang, '3. 9-புள்ளி முழுமை சரிபார்ப்பு', '3. Evidence Completeness Checker')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#525A52]">
                {t(
                  lang,
                  'கட்டாய விவரங்கள், திட்டம் சார்ந்த எண்கள் மற்றும் பரிந்துரைக்கப்பட்ட ஆதாரங்களைத் தெளிவாகப் பிரித்துக் காட்டும்.',
                  'Separates mandatory fields, scheme-dependent numbers, and recommended GPS evidence—with one-tap actions to complete missing items.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tamil-first Accessibility & Trust */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#DCE4DC] bg-white p-7 shadow-soft">
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#E8F0E7] px-3 py-1 text-xs font-bold text-[#174D35]">
              <Globe className="h-4 w-4" />
              {t(lang, 'தமிழ்-முதல் அணுகல்', 'Tamil-First Accessibility')}
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-[#174D35]">
              {t(lang, '30–70 வயது விவசாயிகள் மற்றும் குடும்பத்தினருக்கு எளிமையான வடிவமைப்பு', 'Designed for farmers aged 30–70, families & Krishi Sakhis')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#525A52]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D9460]" />
                {t(lang, 'பெரிய எழுத்துரு (Large Text) மற்றும் உயர் மாறுபாடு (High Contrast) அமைப்புகள்.', 'Adjustable large typography and high-contrast readability for bright sunlight.')}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D9460]" />
                {t(lang, 'குரல், தட்டச்சு அல்லது தட்டித் தேர்ந்தெடுக்கும் மூன்று வழிகளும் கிடைக்கும்.', 'Voice recognition with instant tap-and-type fallback on low-end Android phones.')}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D9460]" />
                {t(lang, 'தமிழ் மற்றும் ஆங்கிலம் உடனடி மாற்றம் (எதிர்காலத்தில் ஹிந்தி, தெலுங்கு, கன்னடம்).', 'Instant Tamil & English switching, architected for Hindi, Telugu, and Kannada.')}
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#DCE4DC] bg-[#174D35] p-7 text-white shadow-soft">
            <div className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold text-[#F7F8F3]">
              <Clock className="h-4 w-4" />
              {t(lang, 'நம்பகத்தன்மை மற்றும் வெளிப்படைத்தன்மை', 'Trust & Transparency')}
            </div>
            <h3 className="mt-4 text-xl font-extrabold">
              {t(lang, 'உண்மையான பதிவு. மிகைப்படுத்தப்பட்ட வாக்குறுதிகள் இல்லை.', 'Honest documentation. Zero exaggerated claims.')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-emerald-50/90">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]" />
                {t(
                  lang,
                  'FasalProof அரசாங்கத்தின் சார்பாக தானாகக் காப்பீட்டு விண்ணப்பத்தை சமர்ப்பிக்காது; உங்கள் ஆதாரங்களைத் தயாரித்து அதிகாரப்பூர்வ வழிகளுக்கு உதவும்.',
                  'FasalProof does not claim government partnership or auto-submit claims—it prepares verified documentation and guides you to 14447 and official apps.'
                )}
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]" />
                {t(
                  lang,
                  'உங்கள் GPS, நேரம் அல்லது புகைப்படங்கள் எதுவும் போலியாக உருவாக்கப்படாது.',
                  'No fabricated GPS, timestamps, or portal responses—every timeline event reflects real farmer actions.'
                )}
              </li>
            </ul>
            <div className="mt-6">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#174D35] transition hover:bg-[#e5b352]"
              >
                {t(lang, 'இப்போதே தொடங்குங்கள்', 'Get Started Now')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#DCE4DC] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#174D35]">FasalProof</p>
            <p className="text-xs text-[#788078]">
              Every Crop Loss Deserves Proof. Built for Bharat (Tamil Nadu Pilot Architecture).
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-medium text-[#788078]">
            <Link to="/help" className="hover:text-[#174D35]">
              {t(lang, 'உதவி & வழிகாட்டி', 'Help & Support')}
            </Link>
            <Link to="/login" className="hover:text-[#174D35]">
              {t(lang, 'மாதிரி உள்நுழைவு', 'Demo Login')}
            </Link>
            <span>Helpline Reference: 14447 (PMFBY)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
