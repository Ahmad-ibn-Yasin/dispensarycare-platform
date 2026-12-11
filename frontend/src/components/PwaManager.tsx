import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  applyPwaUpdate,
  hasPendingPwaUpdate,
  subscribePwaState,
} from '../utils/pwa';

export const PwaManager: React.FC = () => {
  const [updateReady, setUpdateReady] = useState<boolean>(hasPendingPwaUpdate());
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    return subscribePwaState(() => {
      setUpdateReady(hasPendingPwaUpdate());
    });
  }, []);

  if (!updateReady || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-50 bg-[#172B35] text-white rounded-2xl shadow-xl border border-[#159B72]/40 p-4 flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-white">App update available</p>
        <p className="text-xs text-slate-300">
          Refresh to load the latest DispensaryCare features.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={applyPwaUpdate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update notification"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
