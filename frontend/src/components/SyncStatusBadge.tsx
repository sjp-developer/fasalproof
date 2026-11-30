import React from 'react';
import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { Language, SyncStatus } from '../types';
import { t } from '../i18n/translations';

interface Props {
  status: SyncStatus;
  lang: Language;
  pendingCount?: number;
  onRetry?: () => void;
}

export const SyncStatusBadge: React.FC<Props> = ({ status, lang, pendingCount = 0, onRetry }) => {
  if (status === 'sync_failed') {
    return null;
  }
  if (status === 'saved_offline') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9A441]/40 bg-[#D9A441]/10 px-2.5 py-1 text-[11px] font-semibold text-[#7A540E]">
        <CloudOff className="h-3 w-3" />
        {t(lang, 'தொலைபேசியில் சேமிப்பு', 'Saved on phone')}
      </span>
    );
  }
  if (status === 'pending_sync') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#28764B]/30 bg-[#E8F0E7] px-2.5 py-1 text-[11px] font-semibold text-[#174D35] transition hover:bg-[#dce8db]"
      >
        <RefreshCw className="h-3 w-3 animate-spin" />
        {t(lang, `ஒத்திசைவு (${pendingCount})`, `Syncing (${pendingCount})`)}
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6B9D70]/30 bg-[#E8F0E7]/70 px-2.5 py-1 text-[11px] font-semibold text-[#174D35]">
      <CheckCircle2 className="h-3 w-3 text-[#28764B]" />
      {t(lang, 'ஒத்திசைக்கப்பட்டது', 'Synced')}
    </span>
  );
};
