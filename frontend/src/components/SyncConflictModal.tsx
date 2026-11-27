import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

export const SyncConflictModal: React.FC = () => {
  const { syncConflict, resolveSyncConflict, lang } = useApp();
  if (!syncConflict) return null;

  const { serverReport, localReport } = syncConflict;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#202820]">
              {t(lang, 'ஒத்திசைவு முரண்பாடு கண்டறியப்பட்டது', 'Sync Conflict Detected')}
            </h2>
            <p className="text-xs text-[#788078]">
              {t(
                lang,
                `அறிக்கை ${serverReport.id} சேவையகத்திலும் தொலைபேசியிலும் மாற்றப்பட்டுள்ளது.`,
                `Report ${serverReport.id} was modified on both this phone and the server.`
              )}
            </p>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3 text-xs">
            <p className="mb-1 font-bold text-[#174D35]">
              {t(lang, 'தொலைபேசி நகல்', 'Phone Draft')}
            </p>
            <p>{localReport?.crop || '-'} / {localReport?.acres ?? '-'} ac</p>
            <p className="text-[#788078]">{localReport?.village || '-'}</p>
          </div>
          <div className="rounded-xl border border-[#DCE4DC] bg-[#E8F0E7]/50 p-3 text-xs">
            <p className="mb-1 font-bold text-[#174D35]">
              {t(lang, 'சேவையக நகல்', 'Server Copy')}
            </p>
            <p>{serverReport.crop || '-'} / {serverReport.acres ?? '-'} ac</p>
            <p className="text-[#788078]">{serverReport.village || '-'}</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => resolveSyncConflict('use_server')}
            className="rounded-xl border border-[#DCE4DC] px-4 py-2 text-sm font-semibold text-[#202820] hover:bg-[#F7F8F3]"
          >
            {t(lang, 'சேவையக நகலைப் பயன்படுத்து', 'Use Server Copy')}
          </button>
          <button
            type="button"
            onClick={() => resolveSyncConflict('keep_local')}
            className="rounded-xl bg-[#216B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174D35]"
          >
            {t(lang, 'தொலைபேசி நகலைப் பதிவேற்று', 'Keep Phone Copy')}
          </button>
        </div>
      </div>
    </div>
  );
};
