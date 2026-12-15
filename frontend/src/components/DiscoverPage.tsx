import React, { useEffect, useState } from 'react';
import { Building2, Pill } from 'lucide-react';
import { FindMedicinePage } from './FindMedicinePage';
import { FindPharmacyPage } from './FindPharmacyPage';

interface DiscoverPageProps {
  initialMode?: 'medicines' | 'pharmacies';
  initialQuery?: string;
  onOpenCustomerLogin: () => void;
  onOpenCart: () => void;
  onNavigate: (view: string) => void;
  onOpenRegisterPharmacy: () => void;
  hideHeader?: boolean;
}

export const DiscoverPage: React.FC<DiscoverPageProps> = ({
  initialMode = 'medicines',
  initialQuery = '',
  onOpenCustomerLogin,
  onOpenCart,
  onNavigate,
  onOpenRegisterPharmacy,
  hideHeader = false,
}) => {
  const [mode, setMode] = useState<'medicines' | 'pharmacies'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  return (
    <div className="bg-[#F4F8FB] min-h-screen">
      {/* Combined Discovery Mode Switcher */}
      {!hideHeader && (
      <div className="bg-white border-b border-[#DCE7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-[#0E3A5D]">
              Find Medicines &amp; Nearby Pharmacies
            </h1>
            <p className="text-xs text-[#64748B]">
              Search real-time medicine stock or locate verified chemists near you.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Search Mode"
            className="inline-flex p-1 rounded-full bg-[#F4F8FB] border border-[#DCE7F0] self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'medicines'}
              onClick={() => setMode('medicines')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition ${
                mode === 'medicines'
                  ? 'bg-[#0E3A5D] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0E3A5D]'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              <span>Search Medicines</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pharmacies'}
              onClick={() => setMode('pharmacies')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition ${
                mode === 'pharmacies'
                  ? 'bg-[#159B72] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0E3A5D]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Search Pharmacies</span>
            </button>
          </div>
        </div>
      </div>
      )}

      {mode === 'medicines' ? (
        <FindMedicinePage
          initialQuery={initialQuery}
          onOpenCustomerLogin={onOpenCustomerLogin}
          onOpenCart={onOpenCart}
        />
      ) : (
        <FindPharmacyPage
          onNavigate={onNavigate}
          onOpenRegisterPharmacy={onOpenRegisterPharmacy}
        />
      )}
    </div>
  );
};
