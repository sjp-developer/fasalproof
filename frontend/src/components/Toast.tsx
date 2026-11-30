import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export const ToastBanner: React.FC<{
  toast: ToastItem | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, 4200);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const palette =
    toast.type === 'error'
      ? 'border-[#C74B4B]/30 bg-white text-[#9D2E2E]'
      : toast.type === 'success'
      ? 'border-[#28764B]/30 bg-white text-[#103D2B]'
      : 'border-[#D9A441]/40 bg-white text-[#202820]';

  const Icon =
    toast.type === 'error' ? AlertCircle : toast.type === 'success' ? CheckCircle2 : Info;

  return (
    <div className="fixed bottom-20 right-4 z-50 max-w-sm md:bottom-6" role="status" aria-live="polite">
      <div className={`flex items-start gap-2.5 rounded-2xl border p-3.5 shadow-elevated ${palette}`}>
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="flex-1 text-xs font-semibold leading-relaxed">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close notification"
          className="rounded-lg p-0.5 text-[#7D857E] hover:bg-[#F6F7F1]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
