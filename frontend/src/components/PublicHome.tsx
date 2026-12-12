import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Baby,
  CheckCircle,
  Download,
  Flame,
  Headphones,
  HeartPulse,
  MoreHorizontal,
  Pill,
  Search,
  ShieldCheck,
  ShieldPlus,
  ShoppingBag,
  Smartphone,
  Store,
  Thermometer,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import apiClient from '../api/client';
import { BrandLogo } from './Navbar';
import {
  canInstallPwa,
  isStandalonePwa,
  promptPwaInstall,
  subscribePwaState,
} from '../utils/pwa';

const ANDROID_APK_DOWNLOAD_URL =
  'https://dispensarycare.vercel.app/api/app/latest-apk/';

const POPULAR_SEARCHES = ['Fever', 'Allergy', 'Pain Relief', 'Cough', 'Flu', 'Vitamins'];

interface PublicHomeProps {
  onOpenCustomerLogin: () => void;
  onOpenPharmacyLogin: () => void;
  onNavigate: (view: string) => void;
  onSearchMedicine?: (query: string) => void;
  onNavigateDashboard?: () => void;
  onOpenCart?: () => void;
}

export const PublicHome: React.FC<PublicHomeProps> = ({
  onOpenPharmacyLogin,
  onNavigate,
  onSearchMedicine,
}) => {
  const [quickSearch, setQuickSearch] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [didYouMean, setDidYouMean] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [pwaInstallable, setPwaInstallable] = useState<boolean>(canInstallPwa());
  const [pwaNotice, setPwaNotice] = useState<string | null>(null);

  useEffect(() => {
    return subscribePwaState(() => {
      setPwaInstallable(canInstallPwa());
    });
  }, []);

  useEffect(() => {
    const q = quickSearch.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setDidYouMean([]);
      return;
    }
    const timer = setTimeout(() => {
      apiClient
        .get('/inventory/suggestions/', { params: { q } })
        .then((res) => {
          setSuggestions(res.data?.suggestions || []);
          setDidYouMean(res.data?.did_you_mean || []);
        })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [quickSearch]);

  const submitQuery = (val: string) => {
    setShowSuggestions(false);
    if (onSearchMedicine) {
      onSearchMedicine(val.trim());
    } else {
      onNavigate('medicines');
    }
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(quickSearch);
  };

  const healthNeeds = [
    {
      label: 'Fever',
      query: 'Fever',
      Icon: Thermometer,
      bg: 'bg-[#E6F7F1]',
      color: 'text-[#159B72]',
    },
    {
      label: 'Allergy',
      query: 'Allergy',
      Icon: Wind,
      bg: 'bg-[#FFF5E6]',
      color: 'text-[#D97706]',
    },
    {
      label: 'Pain Relief',
      query: 'Panadol',
      Icon: Pill,
      bg: 'bg-[#E8F7F2]',
      color: 'text-[#087653]',
    },
    {
      label: 'Heart Care',
      query: 'Heart',
      Icon: HeartPulse,
      bg: 'bg-[#FEECEF]',
      color: 'text-rose-500',
    },
    {
      label: 'Baby Care',
      query: 'Syrup',
      Icon: Baby,
      bg: 'bg-[#FEF3C7]',
      color: 'text-amber-600',
    },
    {
      label: 'Wellness',
      query: 'Vitamin',
      Icon: ShieldPlus,
      bg: 'bg-[#E8F7F2]',
      color: 'text-[#159B72]',
    },
    {
      label: 'More',
      query: '',
      Icon: MoreHorizontal,
      bg: 'bg-[#EDF3F7]',
      color: 'text-[#159B72]',
    },
  ];

  return (
    <div className="bg-[#F5FAF8] text-[#172B35]">
      {/* ============================================================
          SECTION 1 — HERO (Reference Layout + Exact Heading & Bar)
         ============================================================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#F4FBF8] to-[#E6F7F0] pt-8 pb-16 lg:pt-12 lg:pb-20">
        {/* Right-side genuine pharmacist photograph */}
        <div className="hidden lg:block absolute inset-y-0 right-0 w-[50%] pointer-events-none">
          <img
            src="/assets/hero-pharmacist.jpg"
            alt="Verified DispensaryCare Pharmacist"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F6FCF9] via-[#F6FCF9]/65 to-transparent" />
        </div>

        {/* Sweeping mint/emerald wave accent */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="hidden lg:block absolute bottom-0 left-0 right-0 w-full h-24 pointer-events-none"
        >
          <path
            d="M0,120 C340,210 680,175 1020,85 C1210,35 1350,15 1440,5 L1440,220 L0,220 Z"
            fill="#159B72"
            fillOpacity="0.16"
          />
          <path
            d="M780,190 C1020,165 1230,90 1440,12 L1440,220 L780,220 Z"
            fill="#159B72"
            fillOpacity="0.78"
          />
        </svg>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#172B35] leading-[1.12] tracking-tight mb-3">
              Find Medicine at{' '}
              <span className="text-[#159B72]">Nearby Pharmacy</span>
            </h1>

            <p className="text-[#475569] text-sm sm:text-base leading-relaxed mb-6 max-w-xl">
              Search real-time stock, compare prices from local chemists, and place orders for counter pickup or home delivery — all for free.
            </p>

            {/* Large Pill-Shaped Medicine-Only Search Bar */}
            <div className="relative max-w-xl mb-4">
              <form
                onSubmit={handleQuickSearch}
                className="flex items-center gap-2 bg-white p-1.5 pl-4 rounded-full border border-slate-200/90 shadow-lg"
              >
                <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                <input
                  type="text"
                  value={quickSearch}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  onChange={(e) => {
                    setQuickSearch(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search medicine name..."
                  className="w-full py-2.5 px-2 text-sm font-medium text-[#172B35] placeholder:text-slate-400 bg-transparent outline-none"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold transition shadow-brand shrink-0"
                >
                  Search
                </button>
              </form>

              {showSuggestions && (suggestions.length > 0 || didYouMean.length > 0) && (
                <div className="absolute left-2 right-2 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 overflow-hidden">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={() => submitQuery(s)}
                      className="w-full text-left px-4 py-2.5 text-sm text-[#172B35] hover:bg-[#EBF9F3] flex items-center gap-2 border-b border-slate-100 last:border-b-0"
                    >
                      <Search className="w-3.5 h-3.5 text-[#159B72]" />
                      <span className="font-medium">{s}</span>
                    </button>
                  ))}
                  {suggestions.length === 0 && didYouMean.length > 0 && (
                    <div className="px-4 py-2.5 text-xs text-[#64748B] flex flex-wrap items-center gap-1.5">
                      <span>Did you mean:</span>
                      {didYouMean.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onMouseDown={() => submitQuery(d)}
                          className="px-2.5 py-1 rounded-full bg-[#E8F7F2] text-[#087653] font-bold hover:bg-[#159B72]/15"
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Popular Searches Chips */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#172B35]">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                Popular Searches:
              </span>
              {POPULAR_SEARCHES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submitQuery(chip)}
                  className="px-3 py-1 rounded-full bg-white hover:bg-[#E8F7F2] text-[#172B35] hover:text-[#087653] border border-slate-200/80 text-xs font-semibold shadow-2xs transition"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Primary APK Download + Optional PWA Install */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download="DispensaryCare.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0E4433] hover:bg-[#082E22] text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <Download className="w-4 h-4" />
                <span>Download APK</span>
                <Smartphone className="w-4 h-4 opacity-85" />
              </a>

              {!isStandalonePwa() && (
                <button
                  type="button"
                  onClick={async () => {
                    const outcome = await promptPwaInstall();
                    if (outcome === 'ios_manual') {
                      setPwaNotice('On Safari, tap the Share icon and choose "Add to Home Screen" to install.');
                    } else if (outcome === 'unavailable') {
                      setPwaNotice('Use your browser menu ("Install app" or "Add to Home Screen") to install DispensaryCare.');
                    } else if (outcome === 'accepted') {
                      setPwaNotice(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-[#EBF9F3] text-[#087653] border border-[#159B72]/30 text-xs font-bold transition shadow-xs"
                >
                  <Download className="w-3.5 h-3.5 text-[#159B72]" />
                  <span>{pwaInstallable ? 'Install Web App' : 'Install App (PWA)'}</span>
                </button>
              )}
            </div>

            {pwaNotice && (
              <p className="mt-2.5 text-xs font-medium text-[#087653] bg-white/95 border border-[#159B72]/20 rounded-xl px-3.5 py-2 max-w-lg shadow-xs">
                {pwaNotice}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 2 — EXPLORE BY HEALTH NEED (Floating White Card)
         ============================================================ */}
      <section className="relative z-20 -mt-9 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto bg-white rounded-3xl border border-slate-200/70 shadow-soft px-5 py-5 sm:px-7">
          <div className="flex flex-col lg:flex-row lg:items-center gap-5">
            <div className="shrink-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#172B35] leading-tight">
                Explore by <br className="hidden lg:block" />
                <span className="text-[#159B72]">Health Need</span>
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 flex-1">
              {healthNeeds.map(({ label, query, Icon, bg, color }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => submitQuery(query)}
                  className="group bg-[#F9FCFB] hover:bg-[#EBF9F3] rounded-2xl border border-slate-200/70 hover:border-[#159B72]/40 p-3 flex flex-col items-center justify-center gap-2 transition-all duration-150"
                >
                  <div className={`w-11 h-11 rounded-full ${bg} ${color} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#172B35] text-center whitespace-nowrap">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 3 — 3-CARD PROMO ROW (How Works, Pharmacy Owners, App)
         ============================================================ */}
      <section className="py-7 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Card 1: How DispensaryCare Works (5 cols) */}
          <div className="lg:col-span-5 bg-[#EBF9F3] border border-[#D3EFE3] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="space-y-3 text-center sm:text-left shrink-0">
              <div className="w-11 h-11 rounded-full bg-white text-[#159B72] flex items-center justify-center shadow-xs mx-auto sm:mx-0">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#172B35] leading-snug">
                  How DispensaryCare Works
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">Find. Compare. Order.</p>
              </div>
              <button
                onClick={() => onNavigate('how_it_works')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
              >
                <span>Learn More</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {[
                { num: '1', label: 'Search\nMedicine', Icon: Pill },
                { num: '2', label: 'Choose\nPharmacy', Icon: Store },
                { num: '3', label: 'Place\nOrder', Icon: ShoppingBag },
              ].map(({ num, label, Icon }, idx) => (
                <React.Fragment key={num}>
                  <div className="flex flex-col items-center text-center gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-white border border-[#159B72]/40 text-[#087653] text-[11px] font-extrabold flex items-center justify-center">
                      {num}
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-white text-[#159B72] flex items-center justify-center shadow-2xs">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold text-[#172B35] whitespace-pre-line leading-tight">
                      {label}
                    </span>
                  </div>
                  {idx < 2 && <ArrowRight className="w-3.5 h-3.5 text-[#159B72] shrink-0 -mt-5" />}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Card 2: For Pharmacy Owners (3.5 cols -> 4 cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-xs flex flex-col sm:flex-row items-stretch">
            <div className="sm:w-40 h-36 sm:h-auto shrink-0 overflow-hidden bg-[#EBF9F3]">
              <img
                src="/assets/pharmacy-interior.jpg"
                alt="Modern Pharmacy Dispensary"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex flex-col justify-center space-y-2.5">
              <h3 className="text-base font-extrabold text-[#172B35]">For Pharmacy Owners</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Manage your pharmacy with ease.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onNavigate('for_pharmacies')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
                >
                  <span>Join Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onOpenPharmacyLogin}
                  className="text-xs font-bold text-[#087653] hover:underline"
                >
                  Sign In
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Get the DispensaryCare App (3 cols) */}
          <div className="lg:col-span-3 bg-[#EBF9F3] border border-[#D3EFE3] rounded-3xl p-5 flex items-center gap-4">
            {/* Sleek Phone Mockup with Actual Logo */}
            <div className="w-20 h-36 rounded-2xl bg-[#172B35] p-1.5 shadow-md shrink-0 flex flex-col">
              <div className="w-7 h-1 bg-slate-600 rounded-full mx-auto mb-1" />
              <div className="flex-1 bg-white rounded-xl flex flex-col items-center justify-center p-1.5 text-center">
                <img
                  src="/assets/logo.png"
                  alt="DispensaryCare App"
                  className="w-9 h-9 object-contain mb-1"
                />
                <span className="text-[8px] font-extrabold text-[#172B35] leading-none">
                  Dispensary<span className="text-[#159B72]">Care</span>
                </span>
                <span className="mt-2 w-10 h-1.5 rounded-full bg-[#159B72]/30" />
              </div>
            </div>

            <div className="space-y-2 min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-[#172B35] leading-snug">
                Get the DispensaryCare App
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Search, shop and manage on the go.
              </p>
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download="DispensaryCare.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0E4433] hover:bg-[#082E22] text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download APK</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 4 — BOTTOM TRUST STRIP + COMPACT FOOTER
         ============================================================ */}
      <section className="bg-white border-t border-slate-200/70 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 text-center">
          {[
            { Icon: ShieldCheck, label: 'Secure & Trusted' },
            { Icon: Zap, label: 'Fast & Reliable' },
            { Icon: Headphones, label: '24/7 Support' },
            { Icon: Users, label: 'Better Healthcare for Everyone' },
          ].map(({ Icon, label }) => (
            <div key={label} className="flex items-center justify-center gap-2 pt-2 md:pt-0 px-2">
              <Icon className="w-4 h-4 text-[#159B72] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[#172B35]">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-[#172B35] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" dark />
            <span className="text-xs text-slate-400 hidden sm:inline">
              • Verified Pharmacies Across Pakistan
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-300">
            <button onClick={() => onNavigate('medicines')} className="hover:text-[#159B72] transition">
              Find Medicine
            </button>
            <button onClick={() => onNavigate('pharmacies')} className="hover:text-[#159B72] transition">
              Find Pharmacy
            </button>
            <button onClick={() => onNavigate('how_it_works')} className="hover:text-[#159B72] transition">
              How It Works
            </button>
            <button onClick={() => onNavigate('for_pharmacies')} className="hover:text-[#159B72] transition">
              For Pharmacies
            </button>
            <button onClick={() => onNavigate('contact')} className="hover:text-[#159B72] transition">
              Contact
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <CheckCircle className="w-3.5 h-3.5 text-[#159B72]" />
            <span>© {new Date().getFullYear()} DispensaryCare</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
