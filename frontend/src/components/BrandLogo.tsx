import React from 'react';
import { Language } from '../types';
import { t } from '../i18n/translations';

interface Props {
  lang: Language;
  isDemo?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<Props> = ({ lang, isDemo = false, compact = false }) => {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#174D35] text-white shadow-soft ring-1 ring-[#103D2B]/20">
        {/* Custom Leaf + Voice-Wave Emblem */}
        <svg
          viewBox="0 0 32 32"
          className="h-6 w-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M7 22C7 13.5 13 7 24.5 6.5C24 18 17.5 24 9 24"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 25L12.5 19.5"
            stroke="#D9A441"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M15 13V19M18.5 11V21M22 14V18"
            stroke="#D9A441"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-lg font-extrabold tracking-tight text-[#174D35]">
            FasalProof
          </span>
          {isDemo && (
            <span className="rounded-md border border-[#D9A441]/40 bg-[#D9A441]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A6112]">
              Demo
            </span>
          )}
        </div>
        {!compact && (
          <p className="truncate text-[11px] font-medium text-[#7D857E]">
            {t(lang, 'உங்கள் குரல். உங்கள் ஆதாரம்.', 'Every Crop Loss Deserves Proof.')}
          </p>
        )}
      </div>
    </div>
  );
};
