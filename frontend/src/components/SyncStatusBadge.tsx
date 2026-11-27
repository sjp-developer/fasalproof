import React from 'react';
import { AlertCircle, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { Language, SyncStatus } from '../types';
import { t } from '../i18n/translations';

interface Props {
  status: SyncStatus;
  lang: Language;
  pendingCount?: number;
  onRetry?: () => void;
}

export const SyncStatusBadge: React.FC<Props> = ({ status, lang, pendingCount = 0, onRetry }) => {
  if (status === 'saved_offline') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
        <CloudOff className="h-3.5 w-3.5" />
        {t(lang, 'தொலைபேசியில் சேமிக்கப்பட்டது', 'Saved on phone')}
      </span>
    );
  }
  if (status === 'pending_sync') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-900 hover:bg-sky-100"
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
        {t(lang, `ஒத்திசைக்கக் காத்திருக்கிறது (${pendingCount})`, `Waiting to sync (${pendingCount})`)}
      </button>
    );
  }
  if (status === 'sync_failed') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
      >
        <AlertCircle className="h-3.5 w-3.5" />
        {t(lang, 'ஒத்திசைவு தோல்வி — மீண்டும் முயற்சிக்கவும்', 'Sync failed — Retry')}
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900">
      <CheckCircle2 className="h-3.5 w-3.5" />
      {t(lang, 'ஒத்திசைக்கப்பட்டது', 'Synced')}
    </span>
  );
};
