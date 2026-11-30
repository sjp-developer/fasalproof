import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

export const SyncConflictModal: React.FC = () => {
  const { syncConflict, resolveSyncConflict, lang } = useApp();
  if (!syncConflict) return null;

  const { serverReport, localReport } = syncConflict;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#103D2B]/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-elevated">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF9EC] text-[#8A6112]">
            <AlertTriangle className="h-5 w-5 text-[#D9A441]" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#103D2B]">
              {t(lang, 'ஒத்திசைவு முரண்பாடு கண்டறியப்பட்டது', 'Sync Conflict Detected')}
            </h2>
            <p className="text-xs text-[#7D857E]">
              {t(
                lang,
                `அறிக்கை ${serverReport.id} சேவையகத்திலும் தொலைபேசியிலும் மாற்றப்பட்டுள்ளது.`,
                `Report ${serverReport.id} was modified on both this device and the server.`
              )}
            </p>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1] p-4 text-xs">
            <p className="mb-1 font-extrabold text-[#174D35]">
              {t(lang, 'தொலைபேசி நகல்', 'Phone Draft')}
            </p>
            <p className="font-semibold text-[#202820]">
              {localReport?.crop || '-'} / {localReport?.acres ?? '-'} ac
            </p>
            <p className="mt-0.5 text-[#7D857E]">{localReport?.village || '-'}</p>
          </div>
          <div className="rounded-2xl border border-[#6B9D70]/40 bg-[#E8F0E7]/60 p-4 text-xs">
            <p className="mb-1 font-extrabold text-[#174D35]">
              {t(lang, 'சேவையக நகல்', 'Server Copy')}
            </p>
            <p className="font-semibold text-[#202820]">
              {serverReport.crop || '-'} / {serverReport.acres ?? '-'} ac
            </p>
            <p className="mt-0.5 text-[#7D857E]">{serverReport.village || '-'}</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => resolveSyncConflict('use_server')}
            className="rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-4 py-2.5 text-xs font-bold text-[#202820] transition hover:bg-[#E8F0E7]"
          >
            {t(lang, 'சேவையக நகலைப் பயன்படுத்து', 'Use Server Copy')}
          </button>
          <button
            type="button"
            onClick={() => resolveSyncConflict('keep_local')}
            className="rounded-xl bg-[#174D35] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#103D2B]"
          >
            {t(lang, 'தொலைபேசி நகலைப் பதிவேற்று', 'Keep Phone Copy')}
          </button>
        </div>
      </div>
    </div>
  );
};
