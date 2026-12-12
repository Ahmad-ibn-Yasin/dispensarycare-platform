import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  Heart,
  MapPin,
  Package,
  Phone,
  Pill,
  Search,
  Shield,
  Smartphone,
  Sparkles,
  Star,
  Stethoscope,
  Thermometer,
  TrendingUp,
  Truck,
  Users,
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

interface PublicHomeProps {
  onOpenCustomerLogin: () => void;
  onOpenPharmacyLogin: () => void;
  onNavigate: (view: string) => void;
  onSearchMedicine?: (query: string) => void;
  onNavigateDashboard?: () => void;
  onOpenCart?: () => void;
}

// ============================================================
//  SECTION 1 — HERO (Reference 1 Layout + Original DispensaryCare Content)
// ============================================================
const HeroSection: React.FC<{
  onNavigate: (v: string) => void;
  onSearchMedicine?: (query: string) => void;
  onOpenCustomerLogin: () => void;
}> = ({ onNavigate, onSearchMedicine, onOpenCustomerLogin }) => {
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

  return (
    <section className="relative overflow-hidden bg-gradient-hero pt-12 pb-24 lg:pt-16 lg:pb-32">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#159B72]/8 blur-3xl pointer-events-none translate-x-1/3 -translate-y-1/4" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[#0E3A5D]/8 blur-3xl pointer-events-none -translate-x-1/3 translate-y-1/3" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left column — original DispensaryCare text + search */}
          <div className="animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DCE7F0] text-xs font-bold text-[#0E3A5D] shadow-xs mb-5">
              <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
              Verified Pharmacies Across Pakistan
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-[#0E3A5D] leading-[1.1] tracking-tight">
              Find Your Medicine at a{' '}
              <span className="text-[#159B72] italic font-extrabold">Nearby Pharmacy</span>
            </h1>
            <div className="w-16 h-1 bg-[#159B72] rounded-full my-5" />

            <p className="text-[#475569] text-base sm:text-lg leading-relaxed mb-7 max-w-lg">
              Search real-time stock, compare prices from local chemists, and place orders for counter pickup or home delivery — all for free.
            </p>

            {/* Quick search bar with live suggestions */}
            <div className="relative max-w-lg mb-6">
              <form
                onSubmit={handleQuickSearch}
                className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2 rounded-2xl border border-[#DCE7F0] shadow-soft"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickSearch}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setQuickSearch(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Search a medicine (e.g. Panadol, Brufen)..."
                    className="w-full pl-10 pr-3 py-3 text-sm font-medium text-[#172B35] placeholder:text-slate-400 bg-transparent outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-[#0E3A5D] hover:bg-[#0B2D48] text-white text-sm font-bold whitespace-nowrap w-full sm:w-auto transition inline-flex items-center justify-center gap-2"
                >
                  <span>Search</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {showSuggestions && (suggestions.length > 0 || didYouMean.length > 0) && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#DCE7F0] rounded-2xl shadow-lg z-30 overflow-hidden">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={() => submitQuery(s)}
                      className="w-full text-left px-4 py-2.5 text-sm text-[#172B35] hover:bg-[#EDF8F4] flex items-center gap-2 border-b border-slate-100 last:border-b-0"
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

            {/* Quick actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate('medicines')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-[#F4F8FB] text-[#0E3A5D] border border-[#DCE7F0] text-sm font-bold shadow-xs transition"
              >
                <Pill className="w-4 h-4 text-[#159B72]" />
                <span>Browse Medicines</span>
              </button>
              <button
                onClick={() => onNavigate('pharmacies')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-[#F4F8FB] text-[#0E3A5D] border border-[#DCE7F0] text-sm font-bold shadow-xs transition"
              >
                <MapPin className="w-4 h-4 text-[#159B72]" />
                <span>Find Pharmacies</span>
              </button>
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download="DispensaryCare.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0E3A5D] hover:bg-[#0B2D48] text-white text-sm font-bold shadow-sm transition"
              >
                <Smartphone className="w-4 h-4 text-[#12A89D]" />
                <span>Download Android App</span>
                <Download className="w-3.5 h-3.5 opacity-80" />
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#E8F7F2] hover:bg-[#159B72]/15 text-[#087653] border border-[#159B72]/30 text-sm font-bold transition"
                >
                  <Download className="w-4 h-4 text-[#159B72]" />
                  <span>{pwaInstallable ? 'Install Web App' : 'Install App (PWA)'}</span>
                </button>
              )}
              <button
                onClick={onOpenCustomerLogin}
                className="text-sm font-bold text-[#159B72] hover:text-[#087653] inline-flex items-center gap-1 px-2 transition"
              >
                <span>Track an order</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {pwaNotice && (
              <p className="mt-2.5 text-xs font-medium text-[#087653] bg-[#E8F7F2] border border-[#159B72]/20 rounded-xl px-3 py-2 max-w-lg">
                {pwaNotice}
              </p>
            )}
          </div>

          {/* Right column — Original Pharmacy & Medicine Showcase in Reference 1 Clinical Frame */}
          <div className="hidden lg:block animate-fade-in-up animate-delay-200">
            <div className="bg-white/85 backdrop-blur rounded-[2rem] p-6 shadow-soft border border-[#DCE7F0] space-y-4">
              <div className="flex items-center justify-between bg-[#F4F8FB] rounded-2xl p-4 border border-[#DCE7F0]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#159B72]/20 p-1.5 flex items-center justify-center shrink-0">
                    <img src="/assets/logo.png" alt="DispensaryCare" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-[#0E3A5D]">Live Pharmacy Network</div>
                    <div className="text-xs text-[#159B72] font-semibold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
                      Real-time shelf availability
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#E8F7F2] text-[#087653] text-[11px] font-bold border border-[#159B72]/20">
                  Licensed
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    icon: <Shield className="w-5 h-5 text-[#159B72]" />,
                    title: 'Verified Chemists',
                    sub: 'Official drug sale licences checked',
                    bg: 'bg-white',
                    border: 'border-[#DCE7F0]',
                  },
                  {
                    icon: <FileCheck2 className="w-5 h-5 text-[#0E3A5D]" />,
                    title: 'Prescription Safe',
                    sub: 'Pharmacist phone check before dispatch',
                    bg: 'bg-[#F4F8FB]',
                    border: 'border-[#DCE7F0]',
                  },
                  {
                    icon: <Heart className="w-5 h-5 text-rose-500" />,
                    title: 'No Account Needed',
                    sub: 'Compare prices freely anytime',
                    bg: 'bg-white',
                    border: 'border-[#DCE7F0]',
                  },
                  {
                    icon: <Truck className="w-5 h-5 text-amber-600" />,
                    title: 'Pay Cash on Handover',
                    sub: 'Counter pickup or doorstep delivery',
                    bg: 'bg-amber-50/70',
                    border: 'border-amber-200/70',
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    className={`${card.bg} border ${card.border} rounded-2xl p-4 shadow-xs card-interactive`}
                  >
                    <div className="mb-2.5">{card.icon}</div>
                    <h3 className="font-bold text-xs text-[#0E3A5D] mb-1">{card.title}</h3>
                    <p className="text-[11px] text-[#64748B] leading-relaxed">{card.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================
//  SECTION 2 — FLOATING STATS BAR (Reference 1 Ribbon + Original Stats)
// ============================================================
const StatsBar: React.FC = () => (
  <section className="relative z-20 -mt-12 px-4 sm:px-6 lg:px-8">
    <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-[#DCE7F0] shadow-soft px-6 py-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
        {[
          { value: '50+', label: 'Verified Pharmacies', color: 'text-[#159B72]' },
          { value: '5000+', label: 'Medicines Listed', color: 'text-[#0E3A5D]' },
          { value: '4 Cities', label: 'Currently Covered', color: 'text-[#172B35]' },
          { value: 'Free', label: 'To Search & Browse', color: 'text-amber-600' },
        ].map((stat, i) => (
          <div key={i} className="pt-2 md:pt-0 px-2 animate-fade-in-up" style={{ animationDelay: `${0.1 * i}s` }}>
            <div className={`text-2xl sm:text-3xl font-black ${stat.color} mb-1`}>{stat.value}</div>
            <div className="text-xs text-[#64748B] font-semibold">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 2B — EXPLORE EVERYDAY CARE (Original Categories + Ref 1 Card Style)
// ============================================================
const CategoriesStrip: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => {
  const items = [
    { icon: <Pill className="w-5 h-5" />, label: 'Pain & Fever', sub: 'Tablets & syrups', color: 'text-[#159B72] bg-[#E8F7F2]' },
    { icon: <Stethoscope className="w-5 h-5" />, label: 'Antibiotics', sub: 'Prescription care', color: 'text-[#0E3A5D] bg-[#E6F1FA]' },
    { icon: <Heart className="w-5 h-5" />, label: 'Heart & BP', sub: 'Daily essentials', color: 'text-rose-600 bg-rose-50' },
    { icon: <Thermometer className="w-5 h-5" />, label: 'Cold & Flu', sub: 'Seasonal relief', color: 'text-sky-600 bg-sky-50' },
    { icon: <Sparkles className="w-5 h-5" />, label: 'Vitamins', sub: 'Wellness & immunity', color: 'text-amber-600 bg-amber-50' },
    { icon: <Package className="w-5 h-5" />, label: 'First Aid', sub: 'Bandages & care', color: 'text-purple-600 bg-purple-50' },
  ];

  return (
    <section className="py-14 bg-[#F4F8FB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E3A5D]">Explore Everyday Care</h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Find genuine medicines and healthcare essentials from local pharmacies near you.
            </p>
          </div>
          <button
            onClick={() => onNavigate('medicines')}
            className="text-xs font-bold text-[#159B72] hover:text-[#087653] inline-flex items-center gap-1 transition"
          >
            Browse all medicines <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {items.map((item, idx) => (
            <button
              key={idx}
              onClick={() => onNavigate('medicines')}
              className="bg-white rounded-2xl p-4 border border-[#DCE7F0] shadow-xs card-interactive text-left flex flex-col gap-2.5 group"
            >
              <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center transition-transform group-hover:scale-105`}>
                {item.icon}
              </div>
              <div>
                <div className="text-xs font-extrabold text-[#0E3A5D]">{item.label}</div>
                <div className="text-[11px] text-[#64748B]">{item.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

// ============================================================
//  SECTION 3 — HOW IT WORKS (Original 3 Steps + Reference 1 Framing)
// ============================================================
const HowItWorksMini: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => (
  <section className="py-16 bg-white border-y border-[#E2ECF3]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E8F7F2] text-[#087653] text-xs font-bold mb-3">
          Easy 3-Step Process
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E3A5D] mb-3">
          Getting Your Medicine is Simple
        </h2>
        <p className="text-[#64748B] text-sm max-w-xl mx-auto">
          No complicated forms, no hidden fees, no surprises — just find, order, and pick up.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[
          {
            step: '1',
            icon: <Search className="w-6 h-6 text-[#159B72]" />,
            title: 'Search Your Medicine',
            desc: 'Type the medicine name or the active ingredient. See which pharmacies nearby have it in stock and at what price.',
            color: 'bg-[#E8F7F2] text-[#159B72]',
          },
          {
            step: '2',
            icon: <Building2 className="w-6 h-6 text-[#0E3A5D]" />,
            title: 'Pick the Best Pharmacy',
            desc: 'Compare prices, check distance, and choose a pharmacy that suits you. Pickup or home delivery — your choice.',
            color: 'bg-[#E6F1FA] text-[#0E3A5D]',
          },
          {
            step: '3',
            icon: <Phone className="w-6 h-6 text-amber-600" />,
            title: 'Get a Confirmation Call',
            desc: 'The pharmacy calls you to confirm your order before packing. You pay cash when you receive your medicine.',
            color: 'bg-amber-50 text-amber-700',
          },
        ].map((s, i) => (
          <div key={i} className="bg-[#F4F8FB] rounded-3xl p-7 border border-[#DCE7F0] shadow-xs flex flex-col gap-4 card-interactive">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl ${s.color} flex items-center justify-center font-black text-lg`}>
                {s.step}
              </div>
              <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center`}>
                {s.icon}
              </div>
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#0E3A5D] mb-1.5">{s.title}</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center">
        <button
          onClick={() => onNavigate('how_it_works')}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold shadow-brand transition"
        >
          <span>See the full guide</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 4 — WHY DISPENSARYCARE (Original Content)
// ============================================================
const TrustSection: React.FC = () => (
  <section className="py-16 bg-[#F4F8FB]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#DCE7F0] text-[#0E3A5D] text-xs font-bold mb-3">
          Why Choose Us
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E3A5D] mb-3">
          Pharmacy Shopping You Can Trust
        </h2>
        <p className="text-[#64748B] text-sm max-w-lg mx-auto">
          We care about your safety and your money. Here&apos;s what makes DispensaryCare different.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            icon: <Shield className="w-7 h-7 text-[#159B72]" />,
            title: 'Licensed Pharmacies Only',
            desc: 'Every pharmacy on our platform has a valid drug sale license checked by our team.',
            bg: 'bg-white',
          },
          {
            icon: <TrendingUp className="w-7 h-7 text-[#0E3A5D]" />,
            title: 'Compare Prices Freely',
            desc: 'See prices from multiple pharmacies side by side — no account needed to browse.',
            bg: 'bg-white',
          },
          {
            icon: <Clock className="w-7 h-7 text-amber-500" />,
            title: 'Live Stock Updates',
            desc: "Pharmacy staff update stock in real time, so you never travel for medicine that isn't there.",
            bg: 'bg-white',
          },
          {
            icon: <Truck className="w-7 h-7 text-[#12A89D]" />,
            title: 'Cash on Handover',
            desc: 'No online payments, no credit cards, no hidden charges. Pay cash when you get your order.',
            bg: 'bg-white',
          },
        ].map((f, i) => (
          <div
            key={i}
            className={`${f.bg} rounded-2xl p-6 border border-[#DCE7F0] shadow-xs card-interactive animate-fade-in-up`}
            style={{ animationDelay: `${0.1 * i}s` }}
          >
            <div className="mb-4">{f.icon}</div>
            <h3 className="font-extrabold text-sm text-[#0E3A5D] mb-2">{f.title}</h3>
            <p className="text-xs text-[#64748B] leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 5 — PHARMACY OWNER CTA (Original Content)
// ============================================================
const PharmacyOwnerCTA: React.FC<{
  onOpenPharmacyLogin: () => void;
  onNavigate: (v: string) => void;
}> = ({ onOpenPharmacyLogin, onNavigate }) => (
  <section className="py-16 bg-white border-t border-[#E2ECF3]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="bg-navy-clinical rounded-3xl overflow-hidden relative">
        <div className="relative z-10 p-8 sm:p-12 grid lg:grid-cols-2 gap-10 items-center">
          <div className="text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#159B72]/20 border border-[#159B72]/30 text-[#12A89D] text-xs font-bold uppercase tracking-wider mb-5">
              <Building2 className="w-3.5 h-3.5" />
              For Pharmacy Owners
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 leading-tight">
              Grow Your Pharmacy with DispensaryCare
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              Get a modern management system for your pharmacy — inventory, billing, staff, and online orders — all in one place. Reach more customers in your city.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('for_pharmacies')}
                className="px-6 py-3 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold inline-flex items-center gap-2 transition"
              >
                <span>Learn More</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenPharmacyLogin}
                className="px-6 py-3 rounded-full bg-white text-[#0E3A5D] hover:bg-slate-100 text-sm font-bold transition"
              >
                Pharmacy Login
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <Package className="w-5 h-5" />, label: 'Inventory Management', color: 'text-[#159B72]', bg: 'bg-[#159B72]/15' },
              { icon: <TrendingUp className="w-5 h-5" />, label: 'Sales & POS Billing', color: 'text-[#12A89D]', bg: 'bg-[#12A89D]/15' },
              { icon: <Users className="w-5 h-5" />, label: 'Staff Management', color: 'text-purple-400', bg: 'bg-purple-500/15' },
              { icon: <Star className="w-5 h-5" />, label: 'Online Orders', color: 'text-amber-400', bg: 'bg-amber-500/15' },
            ].map((f, i) => (
              <div key={i} className="bg-white/10 border border-white/15 rounded-2xl p-4 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl ${f.bg} ${f.color} flex items-center justify-center shrink-0`}>
                  {f.icon}
                </div>
                <span className="text-xs font-semibold text-slate-100">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 6 — FOOTER (Original Content + Contact Us Link)
// ============================================================
const Footer: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => (
  <footer className="bg-[#0E3A5D] text-white">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
        <div className="md:col-span-1">
          <BrandLogo size="md" dark />
          <p className="mt-4 text-xs text-slate-300 leading-relaxed">
            Connecting patients with verified local pharmacies across Pakistan. Find medicine, compare prices, and order with confidence.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">For Patients</h4>
          <ul className="space-y-2">
            {[
              { label: 'Find Medicine', view: 'medicines' },
              { label: 'Find Pharmacy', view: 'pharmacies' },
              { label: 'How It Works', view: 'how_it_works' },
              { label: 'Create Account', view: 'register' },
            ].map((l) => (
              <li key={l.view}>
                <button
                  onClick={() => onNavigate(l.view)}
                  className="text-sm text-slate-200 hover:text-[#12A89D] transition"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">For Pharmacies</h4>
          <ul className="space-y-2">
            {[
              { label: 'Register Your Pharmacy', view: 'for_pharmacies' },
              { label: 'Pharmacy Features', view: 'for_pharmacies' },
              { label: 'Pharmacy Login', view: 'pharmacy_login' },
            ].map((l) => (
              <li key={l.label}>
                <button
                  onClick={() => onNavigate(l.view)}
                  className="text-sm text-slate-200 hover:text-[#12A89D] transition"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Contact</h4>
          <ul className="space-y-2 text-sm text-slate-200">
            <li>Mianwali, Punjab, Pakistan</li>
            <li>
              <a href="mailto:dispensarycare@gmail.com" className="hover:text-[#12A89D] transition">
                dispensarycare@gmail.com
              </a>
            </li>
            <li>
              <button
                onClick={() => onNavigate('contact')}
                className="text-sm font-bold text-[#12A89D] hover:underline transition"
              >
                Contact Us Form →
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} DispensaryCare. All rights reserved.
        </p>
        <div className="flex items-center gap-1 text-xs text-slate-400">
          <CheckCircle className="w-3.5 h-3.5 text-[#159B72]" />
          Licensed pharmacies only
        </div>
      </div>
    </div>
  </footer>
);

export const PublicHome: React.FC<PublicHomeProps> = ({
  onOpenCustomerLogin,
  onOpenPharmacyLogin,
  onNavigate,
  onSearchMedicine,
}) => {
  return (
    <div className="bg-[#F4F8FB]">
      <HeroSection onNavigate={onNavigate} onSearchMedicine={onSearchMedicine} onOpenCustomerLogin={onOpenCustomerLogin} />
      <StatsBar />
      <CategoriesStrip onNavigate={onNavigate} />
      <HowItWorksMini onNavigate={onNavigate} />
      <TrustSection />
      <PharmacyOwnerCTA onOpenPharmacyLogin={onOpenPharmacyLogin} onNavigate={onNavigate} />
      <Footer onNavigate={onNavigate} />
    </div>
  );
};
