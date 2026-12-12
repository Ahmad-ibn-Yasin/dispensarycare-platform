import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle,
  Download,
  FileCheck2,
  FlaskConical,
  Heart,
  Lock,
  MapPin,
  Package,
  Pill,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  Syringe,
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
//  SECTION 1 — CLINICAL PHARMACEUTICAL HERO (REFERENCE 1)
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
    <section className="relative overflow-hidden bg-gradient-hero pt-10 pb-24 lg:pt-16 lg:pb-32">
      {/* Subtle clinical glow accents */}
      <div className="absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-[#159B72]/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -left-24 w-[420px] h-[420px] rounded-full bg-[#0E3A5D]/8 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 animate-fade-in-up">
            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-[#0E3A5D] leading-[1.08] tracking-tight">
              Verified Access to{' '}
              <span className="text-[#159B72] italic font-extrabold">Healthier Care</span>
            </h1>
            <div className="w-16 h-1 bg-[#159B72] rounded-full my-5" />

            <p className="text-[#475569] text-base sm:text-lg leading-relaxed mb-7 max-w-lg">
              Committed to connecting patients with licensed local pharmacies, real-time medicine stock, and transparent prices across Pakistan.
            </p>

            {/* Quick Search Bar with Live Suggestions */}
            <div className="relative max-w-xl mb-6">
              <form
                onSubmit={handleQuickSearch}
                className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2 rounded-2xl border border-[#DCE7F0] shadow-soft"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickSearch}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setQuickSearch(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Search a medicine (e.g. Panadol, Augmentin)..."
                    className="w-full pl-10 pr-3 py-3 text-sm font-medium text-[#172B35] placeholder:text-slate-400 bg-transparent outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#0E3A5D] hover:bg-[#0B2D48] text-white text-sm font-bold transition whitespace-nowrap inline-flex items-center justify-center gap-2"
                >
                  <span>Explore Medicines</span>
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

            {/* Action Pills: Find Pharmacies, Android APK, PWA Install, Track Order */}
            <div className="flex flex-wrap items-center gap-3">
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
                <Download className="w-3.5 h-3.5 opacity-85" />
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
              <p className="mt-3 text-xs font-medium text-[#087653] bg-[#E8F7F2] border border-[#159B72]/20 rounded-xl px-3.5 py-2 max-w-lg">
                {pwaNotice}
              </p>
            )}
          </div>

          {/* Right Column — Clinical Pharmaceutical Visual Composition */}
          <div className="lg:col-span-6 animate-fade-in-up animate-delay-200">
            <div className="relative bg-white/80 backdrop-blur rounded-[2rem] p-6 sm:p-8 border border-[#DCE7F0] shadow-soft overflow-hidden">
              <div className="absolute -right-10 -top-10 w-52 h-52 rounded-full bg-[#159B72]/10 pointer-events-none" />
              <div className="absolute -left-10 -bottom-10 w-44 h-44 rounded-full bg-[#0E3A5D]/8 pointer-events-none" />

              {/* Clinical Showcase Header */}
              <div className="relative flex items-center justify-between mb-6 pb-4 border-b border-[#E2ECF3]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8F7F2] border border-[#159B72]/25 p-1.5 flex items-center justify-center shrink-0">
                    <img src="/assets/logo.png" alt="DispensaryCare" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#0E3A5D]">DispensaryCare Network</p>
                    <p className="text-xs text-[#64748B]">Licensed Pharmacies • Live Batch Stock</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F7F2] text-[#087653] text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
                  Live
                </span>
              </div>

              {/* Clean Pharmaceutical Visual Cards */}
              <div className="relative grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#F4F8FB] border border-[#DCE7F0] p-4 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0E3A5D] text-white flex items-center justify-center">
                    <Pill className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-extrabold text-[#0E3A5D]">Genuine Medicines</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Batch-tracked inventory with FEFO expiry protection at every verified chemist.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#EDF8F4] border border-[#159B72]/20 p-4 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#159B72] text-white flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-extrabold text-[#0E3A5D]">Nearest First GPS</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Automatically ranks verified dispensaries by distance with pickup or COD delivery.
                  </p>
                </div>
              </div>

              <div className="relative mt-4 rounded-2xl bg-white border border-[#E2ECF3] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#159B72] shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold text-[#0E3A5D]">DRAP Licence Verified Stores</p>
                    <p className="text-[11px] text-[#64748B]">Every pharmacy is reviewed before going live</p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('medicines')}
                  className="px-3.5 py-1.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shrink-0"
                >
                  Browse
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================
//  SECTION 2 — FLOATING 4-COLUMN TRUST STRIP (REFERENCE 1)
// ============================================================
const TrustRibbon: React.FC = () => (
  <section className="relative z-20 -mt-12 px-4 sm:px-6 lg:px-8">
    <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-[#DCE7F0] shadow-soft px-6 py-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-100">
        {[
          { icon: ShieldCheck, title: 'Quality Assured', sub: 'Verified pharmacy batches' },
          { icon: FlaskConical, title: 'FEFO Tracked', sub: 'Expiry-safe dispensing' },
          { icon: Users, title: 'Patient Focused', sub: 'Pickup & Cash on Delivery' },
          { icon: FileCheck2, title: 'DRAP Standards', sub: 'Licensed stores only' },
        ].map(({ icon: Icon, title, sub }) => (
          <div key={title} className="flex flex-col items-center text-center pt-3 md:pt-0 px-2">
            <div className="w-11 h-11 rounded-2xl bg-[#F4F8FB] border border-[#DCE7F0] flex items-center justify-center mb-2.5 text-[#159B72]">
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-sm font-extrabold text-[#0E3A5D]">{title}</p>
            <p className="text-xs text-[#64748B] mt-0.5">{sub}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 3 — OUR MEDICINE RANGE (REFERENCE 1 4-CARD GRID)
// ============================================================
const MedicineRangeSection: React.FC<{
  onSearchMedicine?: (query: string) => void;
  onNavigate: (v: string) => void;
}> = ({ onSearchMedicine, onNavigate }) => {
  const ranges = [
    {
      label: 'Tablets',
      query: 'Tablet',
      bg: 'from-[#E6F1FA] to-[#D6E8F7]',
      iconColor: 'text-[#0E3A5D]',
      Icon: Pill,
      desc: 'Pain relief, chronic care & daily oral doses',
    },
    {
      label: 'Capsules',
      query: 'Capsule',
      bg: 'from-[#E5F6EE] to-[#D2EFE1]',
      iconColor: 'text-[#159B72]',
      Icon: Package,
      desc: 'Antibiotics, gastro & targeted formulas',
    },
    {
      label: 'Syrups',
      query: 'Syrup',
      bg: 'from-[#FCEFE9] to-[#F7E2D8]',
      iconColor: 'text-[#B45309]',
      Icon: FlaskConical,
      desc: 'Pediatric suspensions & cough care',
    },
    {
      label: 'Care & Wellness',
      query: '',
      bg: 'from-[#EAF5F9] to-[#D9ECF4]',
      iconColor: 'text-[#0E3A5D]',
      Icon: Syringe,
      desc: 'Injectables, vitamins & daily essentials',
    },
  ];

  const handleOpen = (q: string) => {
    if (onSearchMedicine && q) {
      onSearchMedicine(q);
    } else {
      onNavigate('medicines');
    }
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-[#F4F8FB]">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center gap-4 mb-10">
          <span className="hidden sm:block w-20 h-0.5 bg-[#159B72]/50 rounded-full" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E3A5D] text-center">
            Our Medicine Range
          </h2>
          <span className="hidden sm:block w-20 h-0.5 bg-[#159B72]/50 rounded-full" />
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ranges.map(({ label, query, bg, iconColor, Icon, desc }) => (
            <button
              key={label}
              type="button"
              onClick={() => handleOpen(query)}
              className="group text-left bg-white rounded-3xl border border-[#DCE7F0] overflow-hidden shadow-xs hover:shadow-soft hover:-translate-y-1 transition-all duration-200"
            >
              <div className={`h-36 bg-gradient-to-br ${bg} flex flex-col items-center justify-center p-5 relative`}>
                <div className={`w-14 h-14 rounded-2xl bg-white/90 shadow-xs flex items-center justify-center ${iconColor} group-hover:scale-105 transition`}>
                  <Icon className="w-7 h-7" />
                </div>
                <p className="text-[11px] font-semibold text-[#475569] mt-3 text-center line-clamp-1">
                  {desc}
                </p>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between bg-white">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${iconColor}`} />
                  <span className="text-sm font-extrabold text-[#0E3A5D]">{label}</span>
                </div>
                <span className="w-7 h-7 rounded-full border border-[#DCE7F0] flex items-center justify-center text-[#0E3A5D] group-hover:bg-[#159B72] group-hover:text-white group-hover:border-[#159B72] transition">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

// ============================================================
//  SECTION 4 — ABOUT US SPLIT (REFERENCE 1 CURVED VISUAL)
// ============================================================
const AboutSplitSection: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => (
  <section className="py-14 px-4 sm:px-6 lg:px-8 bg-white border-y border-[#E2ECF3]">
    <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
      <div className="lg:col-span-6">
        <div className="relative rounded-3xl bg-gradient-to-br from-[#0E3A5D] to-[#1E4356] p-7 sm:p-9 text-white overflow-hidden shadow-soft">
          <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-[#159B72]/25" />
          <div className="relative space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-emerald-200">
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Verified Pharmacy Operations</span>
            </div>
            <h3 className="text-2xl font-extrabold leading-snug">
              Every Pharmacy Audited Before Listing
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              DispensaryCare connects your browser and Android app directly to live pharmacy inventory—eliminating guesswork on stock, pricing, and store hours.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-white/10 p-3.5">
                <p className="text-lg font-extrabold text-white">100%</p>
                <p className="text-xs text-slate-300">Licence Checked</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5">
                <p className="text-lg font-extrabold text-[#12A89D]">COD & Pickup</p>
                <p className="text-xs text-slate-300">Flexible Fulfillment</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-extrabold text-[#159B72]">About Us</span>
          <span className="w-12 h-0.5 bg-[#159B72] rounded-full" />
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E3A5D] leading-tight">
          A Trusted Name in Digital Pharmacy Care
        </h2>
        <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
          We unify neighbourhood dispensaries and patients onto one secure platform—supporting instant medicine search, GPS-sorted nearest pharmacies, and real-time order tracking across Web, PWA, and Android.
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('how_it_works')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold shadow-brand transition"
          >
            <span>Know More</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('contact')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#DCE7F0] bg-[#F4F8FB] hover:bg-[#E8F2FA] text-[#0E3A5D] text-sm font-bold transition"
          >
            <span>Contact Support</span>
          </button>
        </div>
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 5 — COMPLIANCE & CERTIFICATIONS STRIP (REFERENCE 1)
// ============================================================
const ComplianceStrip: React.FC = () => (
  <section className="py-12 px-4 sm:px-6 lg:px-8 bg-[#F4F8FB]">
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-center gap-4 mb-8">
        <span className="hidden sm:block w-16 h-0.5 bg-[#159B72]/50 rounded-full" />
        <h3 className="text-xl sm:text-2xl font-extrabold text-[#0E3A5D] text-center">
          Standards & Verification
        </h3>
        <span className="hidden sm:block w-16 h-0.5 bg-[#159B72]/50 rounded-full" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: ShieldCheck, title: 'DRAP Licensed', desc: 'Verified pharmacy permits' },
          { icon: Lock, title: 'Encrypted Auth', desc: 'Secure JWT & OTP checks' },
          { icon: Truck, title: 'Same-Day COD', desc: 'Local delivery & pickup' },
          { icon: Heart, title: 'Authentic Stock', desc: 'FEFO batch traceability' },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="bg-white rounded-2xl border border-[#DCE7F0] p-5 text-center shadow-xs"
          >
            <Icon className="w-8 h-8 text-[#0E3A5D] mx-auto mb-2.5" />
            <p className="text-sm font-extrabold text-[#0E3A5D]">{title}</p>
            <p className="text-xs text-[#64748B] mt-0.5">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 6 — PHARMACY CTA + DEEP NAVY STATS FOOTER (REFERENCE 1)
// ============================================================
const Footer: React.FC<{
  onNavigate: (v: string) => void;
  onOpenPharmacyLogin: () => void;
}> = ({ onNavigate, onOpenPharmacyLogin }) => (
  <footer className="bg-navy-clinical text-white pt-12 pb-8 px-4 sm:px-6 lg:px-8">
    <div className="max-w-7xl mx-auto">
      {/* Pharmacy Partner Strip */}
      <div className="rounded-3xl bg-white/10 border border-white/15 p-6 sm:p-8 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#12A89D] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            For Pharmacy Owners & Staff
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
            Manage Inventory, POS Billing & Online Orders in One Place
          </h3>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            onClick={onOpenPharmacyLogin}
            className="px-5 py-2.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold transition inline-flex items-center gap-2"
          >
            <Building2 className="w-4 h-4" />
            <span>Pharmacy Portal</span>
          </button>
          <button
            onClick={() => onNavigate('for_pharmacies')}
            className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold transition"
          >
            Explore PMS
          </button>
        </div>
      </div>

      {/* Links Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-8 border-b border-white/10">
        <div className="col-span-2 md:col-span-1 space-y-3">
          <BrandLogo dark />
          <p className="text-xs text-slate-300 leading-relaxed">
            Verified pharmacy marketplace and operations platform connecting communities across Pakistan.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">For Patients</h4>
          <ul className="space-y-2 text-sm text-slate-200">
            <li>
              <button onClick={() => onNavigate('medicines')} className="hover:text-[#12A89D] transition">
                Find Medicine
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pharmacies')} className="hover:text-[#12A89D] transition">
                Find Pharmacy
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('how_it_works')} className="hover:text-[#12A89D] transition">
                How It Works
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('register')} className="hover:text-[#12A89D] transition">
                Create Account
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Platform</h4>
          <ul className="space-y-2 text-sm text-slate-200">
            <li>
              <button onClick={() => onNavigate('for_pharmacies')} className="hover:text-[#12A89D] transition">
                For Pharmacies
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pharmacy_login')} className="hover:text-[#12A89D] transition">
                Pharmacy Sign In
              </button>
            </li>
            <li>
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download="DispensaryCare.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#12A89D] transition"
              >
                Download Android App
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Support</h4>
          <ul className="space-y-2 text-sm text-slate-200">
            <li>
              <button onClick={() => onNavigate('contact')} className="hover:text-[#12A89D] transition font-semibold text-[#12A89D]">
                Contact Us Form
              </button>
            </li>
            <li>
              <a href="mailto:dispensarycare@gmail.com" className="hover:text-[#12A89D] transition break-all">
                dispensarycare@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <p>© {new Date().getFullYear()} DispensaryCare. All rights reserved.</p>
        <div className="flex items-center gap-1.5">
          <CheckCircle className="w-3.5 h-3.5 text-[#159B72]" />
          <span>Licensed pharmacies only</span>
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
      <HeroSection
        onNavigate={onNavigate}
        onSearchMedicine={onSearchMedicine}
        onOpenCustomerLogin={onOpenCustomerLogin}
      />
      <TrustRibbon />
      <MedicineRangeSection onSearchMedicine={onSearchMedicine} onNavigate={onNavigate} />
      <AboutSplitSection onNavigate={onNavigate} />
      <ComplianceStrip />
      <Footer onNavigate={onNavigate} onOpenPharmacyLogin={onOpenPharmacyLogin} />
    </div>
  );
};
