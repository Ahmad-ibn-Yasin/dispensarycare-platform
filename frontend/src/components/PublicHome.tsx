import React, { useEffect, useState } from 'react';
import {
  Search, Building2, ArrowRight, Pill, Shield,
  Clock, Truck, Star, CheckCircle, Phone, Users,
  TrendingUp, MapPin, ChevronRight, Heart, Package,
  FileCheck2, Stethoscope, Thermometer, Sparkles, Smartphone, Download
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
  'https://github.com/Ahmad-ibn-Yasin/dispensarycare-platform/releases/latest/download/DispensaryCare.apk';

interface PublicHomeProps {
  onOpenCustomerLogin: () => void;
  onOpenPharmacyLogin: () => void;
  onNavigate: (view: string) => void;
  onSearchMedicine?: (query: string) => void;
  onNavigateDashboard?: () => void;
  onOpenCart?: () => void;
}

// ============================================================
//  SECTION 1 — HERO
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
    <section className="relative overflow-hidden bg-gradient-hero pt-14 pb-20 lg:pt-20 lg:pb-28">
      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#159B72]/8 blur-3xl pointer-events-none translate-x-1/3 -translate-y-1/4" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[#12A89D]/8 blur-3xl pointer-events-none -translate-x-1/3 translate-y-1/3" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          
          {/* Left column — text + search */}
          <div className="animate-fade-in-up">
            {/* Trust badge */}
            <div className="badge-green mb-6">
              <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
              Verified Pharmacies Across Pakistan
            </div>

            <h1 className="section-heading text-4xl sm:text-5xl lg:text-6xl mb-5 leading-[1.1]">
              Find Your Medicine at a{' '}
              <span className="text-gradient-brand">Nearby Pharmacy</span>
            </h1>

            <p className="text-[#64748B] text-base sm:text-lg leading-relaxed mb-8 max-w-lg">
              Search real-time stock, compare prices from local chemists, and place orders for counter pickup or home delivery — all for free.
            </p>

            {/* Quick search bar with live suggestions */}
            <div className="relative max-w-lg mb-6">
              <form onSubmit={handleQuickSearch} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-soft">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickSearch}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={e => {
                      setQuickSearch(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Search a medicine (e.g. Panadol, Brufen)..."
                    className="w-full pl-10 pr-3 py-3 text-sm font-medium text-[#172B35] placeholder:text-slate-400 bg-transparent outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary py-3 px-5 rounded-xl whitespace-nowrap text-sm w-full sm:w-auto"
                >
                  Search
                </button>
              </form>

              {showSuggestions && (suggestions.length > 0 || didYouMean.length > 0) && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-lg z-30 overflow-hidden">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={() => submitQuery(s)}
                      className="w-full text-left px-4 py-2.5 text-sm text-[#172B35] hover:bg-[#F0FDF8] flex items-center gap-2 border-b border-slate-100 last:border-b-0"
                    >
                      <Search className="w-3.5 h-3.5 text-[#159B72]" />
                      <span className="font-medium">{s}</span>
                    </button>
                  ))}
                  {suggestions.length === 0 && didYouMean.length > 0 && (
                    <div className="px-4 py-2.5 text-xs text-[#718096] flex flex-wrap items-center gap-1.5">
                      <span>Did you mean:</span>
                      {didYouMean.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onMouseDown={() => submitQuery(d)}
                          className="px-2.5 py-1 rounded-full bg-[#F0FDF8] text-[#087653] font-bold hover:bg-[#159B72]/15"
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
                className="btn-secondary text-sm gap-2"
              >
                <Pill className="w-4 h-4 text-[#159B72]" />
                Browse Medicines
              </button>
              <button
                onClick={() => onNavigate('pharmacies')}
                className="btn-secondary text-sm gap-2"
              >
                <MapPin className="w-4 h-4 text-[#159B72]" />
                Find Pharmacies
              </button>
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B35] hover:bg-[#0f1f27] text-white text-sm font-bold shadow-sm transition"
              >
                <Smartphone className="w-4 h-4 text-[#12A89A]" />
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F0FDF8] hover:bg-[#159B72]/15 text-[#087653] border border-[#159B72]/30 text-sm font-bold transition"
                >
                  <Download className="w-4 h-4 text-[#159B72]" />
                  <span>{pwaInstallable ? 'Install Web App' : 'Install App (PWA)'}</span>
                </button>
              )}
              <button
                onClick={onOpenCustomerLogin}
                className="text-sm font-semibold text-[#159B72] hover:text-[#087653] flex items-center gap-1 px-2 transition"
              >
                Track an order <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {pwaNotice && (
              <p className="mt-2.5 text-xs font-medium text-[#087653] bg-[#F0FDF8] border border-[#159B72]/20 rounded-xl px-3 py-2 max-w-lg">
                {pwaNotice}
              </p>
            )}
          </div>

          {/* Right column — Pharmacy & Medicine Showcase */}
          <div className="hidden lg:block animate-fade-in-up animate-delay-200">
            <div className="glass rounded-3xl p-6 shadow-brand border border-[#159B72]/20 space-y-4">
              {/* Top Mini Card Header */}
              <div className="flex items-center justify-between bg-white rounded-2xl p-4 border border-slate-100 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#F0FDF8] border border-[#159B72]/20 p-1.5 flex items-center justify-center shrink-0">
                    <img src="/assets/logo.png" alt="DispensaryCare" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-[#172B35]">Live Pharmacy Network</div>
                    <div className="text-xs text-[#159B72] font-semibold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
                      Real-time shelf availability
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#087653] text-[11px] font-bold border border-emerald-200">
                  Licensed
                </span>
              </div>

              {/* Feature grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    icon: <Shield className="w-5 h-5 text-[#159B72]" />,
                    title: "Verified Chemists",
                    sub: "Official drug sale licences checked",
                    bg: "bg-white",
                    border: "border-slate-200/80",
                  },
                  {
                    icon: <FileCheck2 className="w-5 h-5 text-[#12A89D]" />,
                    title: "Prescription Safe",
                    sub: "Pharmacist phone check before dispatch",
                    bg: "bg-white",
                    border: "border-slate-200/80",
                  },
                  {
                    icon: <Heart className="w-5 h-5 text-rose-500" />,
                    title: "No Account Needed",
                    sub: "Compare prices freely anytime",
                    bg: "bg-white",
                    border: "border-slate-200/80",
                  },
                  {
                    icon: <Truck className="w-5 h-5 text-amber-500" />,
                    title: "Pay Cash on Handover",
                    sub: "Counter pickup or doorstep delivery",
                    bg: "bg-amber-50/80",
                    border: "border-amber-200/70",
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    className={`${card.bg} border ${card.border} rounded-2xl p-4 shadow-xs card-interactive`}
                  >
                    <div className="mb-2.5">{card.icon}</div>
                    <h3 className="font-bold text-xs text-[#172B35] mb-1">{card.title}</h3>
                    <p className="text-[11px] text-[#718096] leading-relaxed">{card.sub}</p>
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
//  SECTION 2 — TRUST STATS BAR
// ============================================================
const StatsBar: React.FC = () => (
  <section className="bg-white border-y border-slate-200/60">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        {[
          { value: '50+', label: 'Verified Pharmacies', color: 'text-[#159B72]' },
          { value: '5000+', label: 'Medicines Listed', color: 'text-[#12A89D]' },
          { value: '4 Cities', label: 'Currently Covered', color: 'text-[#172B35]' },
          { value: 'Free', label: 'To Search & Browse', color: 'text-amber-600' },
        ].map((stat, i) => (
          <div key={i} className="animate-fade-in-up" style={{ animationDelay: `${0.1 * i}s` }}>
            <div className={`text-2xl sm:text-3xl font-black ${stat.color} mb-1`}>{stat.value}</div>
            <div className="text-xs text-[#718096] font-semibold">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 2B — HEALTHCARE CATEGORIES STRIP
// ============================================================
const CategoriesStrip: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => {
  const items = [
    { icon: <Pill className="w-5 h-5" />, label: 'Pain & Fever', sub: 'Tablets & syrups', color: 'text-[#159B72] bg-[#159B72]/10' },
    { icon: <Stethoscope className="w-5 h-5" />, label: 'Antibiotics', sub: 'Prescription care', color: 'text-[#12A89D] bg-[#12A89D]/10' },
    { icon: <Heart className="w-5 h-5" />, label: 'Heart & BP', sub: 'Daily essentials', color: 'text-rose-600 bg-rose-50' },
    { icon: <Thermometer className="w-5 h-5" />, label: 'Cold & Flu', sub: 'Seasonal relief', color: 'text-sky-600 bg-sky-50' },
    { icon: <Sparkles className="w-5 h-5" />, label: 'Vitamins', sub: 'Wellness & immunity', color: 'text-amber-600 bg-amber-50' },
    { icon: <Package className="w-5 h-5" />, label: 'First Aid', sub: 'Bandages & care', color: 'text-purple-600 bg-purple-50' },
  ];

  return (
    <section className="py-12 bg-[#F7FAF9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="section-heading text-2xl sm:text-3xl">Explore Everyday Care</h2>
            <p className="text-xs sm:text-sm text-[#718096] mt-1">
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
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs card-interactive text-left flex flex-col gap-2.5 group"
            >
              <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center transition-transform group-hover:scale-105`}>
                {item.icon}
              </div>
              <div>
                <div className="text-xs font-bold text-[#172B35]">{item.label}</div>
                <div className="text-[11px] text-[#718096]">{item.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

// ============================================================
//  SECTION 3 — HOW IT WORKS (MINI)
// ============================================================
const HowItWorksMini: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => (
  <section className="py-16 bg-[#F7FAF9]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <div className="badge-green mb-3 mx-auto inline-flex">Easy 3-Step Process</div>
        <h2 className="section-heading text-3xl sm:text-4xl mb-3">
          Getting Your Medicine is Simple
        </h2>
        <p className="text-[#718096] text-sm max-w-xl mx-auto">
          No complicated forms, no hidden fees, no surprises — just find, order, and pick up.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[
          {
            step: '1',
            icon: <Search className="w-6 h-6 text-[#159B72]" />,
            title: "Search Your Medicine",
            desc: "Type the medicine name or the active ingredient. See which pharmacies nearby have it in stock and at what price.",
            color: 'bg-[#159B72]/12 text-[#159B72]',
          },
          {
            step: '2',
            icon: <Building2 className="w-6 h-6 text-[#12A89D]" />,
            title: "Pick the Best Pharmacy",
            desc: "Compare prices, check distance, and choose a pharmacy that suits you. Pickup or home delivery — your choice.",
            color: 'bg-[#12A89D]/12 text-[#12A89D]',
          },
          {
            step: '3',
            icon: <Phone className="w-6 h-6 text-amber-600" />,
            title: "Get a Confirmation Call",
            desc: "The pharmacy calls you to confirm your order before packing. You pay cash when you receive your medicine.",
            color: 'bg-amber-100 text-amber-700',
          },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-soft flex flex-col gap-4 card-interactive">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl ${s.color} flex items-center justify-center font-black text-lg`}>
                {s.step}
              </div>
              <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center`}>
                {s.icon}
              </div>
            </div>
            <div>
              <h3 className="font-bold text-base text-[#172B35] mb-1.5">{s.title}</h3>
              <p className="text-xs text-[#718096] leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center">
        <button
          onClick={() => onNavigate('how_it_works')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#159B72] hover:text-[#087653] transition"
        >
          See the full guide <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 4 — WHY DISPENSARYCARE
// ============================================================
const TrustSection: React.FC = () => (
  <section className="py-16 bg-white border-t border-slate-200/60">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <div className="badge-green mb-3 mx-auto inline-flex">Why Choose Us</div>
        <h2 className="section-heading text-3xl sm:text-4xl mb-3">
          Pharmacy Shopping You Can Trust
        </h2>
        <p className="text-[#718096] text-sm max-w-lg mx-auto">
          We care about your safety and your money. Here's what makes DispensaryCare different.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            icon: <Shield className="w-7 h-7 text-[#159B72]" />,
            title: "Licensed Pharmacies Only",
            desc: "Every pharmacy on our platform has a valid drug sale license checked by our team.",
            bg: "bg-[#F0FDF8]",
          },
          {
            icon: <TrendingUp className="w-7 h-7 text-[#12A89D]" />,
            title: "Compare Prices Freely",
            desc: "See prices from multiple pharmacies side by side — no account needed to browse.",
            bg: "bg-[#F0FFFE]",
          },
          {
            icon: <Clock className="w-7 h-7 text-amber-500" />,
            title: "Live Stock Updates",
            desc: "Pharmacy staff update stock in real time, so you never travel for medicine that isn't there.",
            bg: "bg-amber-50",
          },
          {
            icon: <Truck className="w-7 h-7 text-blue-500" />,
            title: "Cash on Handover",
            desc: "No online payments, no credit cards, no hidden charges. Pay cash when you get your order.",
            bg: "bg-blue-50",
          },
        ].map((f, i) => (
          <div
            key={i}
            className={`${f.bg} rounded-2xl p-6 border border-slate-200/60 card-interactive animate-fade-in-up`}
            style={{ animationDelay: `${0.1 * i}s` }}
          >
            <div className="mb-4">{f.icon}</div>
            <h3 className="font-bold text-sm text-[#172B35] mb-2">{f.title}</h3>
            <p className="text-xs text-[#718096] leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 5 — PHARMACY OWNER CTA
// ============================================================
const PharmacyOwnerCTA: React.FC<{
  onOpenPharmacyLogin: () => void;
  onNavigate: (v: string) => void;
}> = ({ onOpenPharmacyLogin, onNavigate }) => (
  <section className="py-16 bg-[#F7FAF9] border-t border-slate-200/60">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="bg-gradient-to-r from-[#172B35] via-[#1a3344] to-[#172B35] rounded-3xl overflow-hidden relative">
        {/* Background decorations */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-[#159B72] blur-3xl" />
          <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full bg-[#12A89D] blur-3xl" />
        </div>

        <div className="relative z-10 p-8 sm:p-12 grid lg:grid-cols-2 gap-10 items-center">
          <div className="text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#159B72]/20 border border-[#159B72]/30 text-[#12A89D] text-xs font-bold uppercase tracking-wider mb-5">
              <Building2 className="w-3.5 h-3.5" />
              For Pharmacy Owners
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 leading-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Grow Your Pharmacy with DispensaryCare
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              Get a modern management system for your pharmacy — inventory, billing, staff, and online orders — all in one place. Reach more customers in your city.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('for_pharmacies')}
                className="btn-primary py-3 px-6 rounded-xl text-sm"
              >
                Learn More
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenPharmacyLogin}
                className="btn-secondary py-3 px-6 rounded-xl text-sm"
              >
                Pharmacy Login
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <Package className="w-5 h-5" />, label: "Inventory Management", color: 'text-[#159B72]', bg: 'bg-[#159B72]/15' },
              { icon: <TrendingUp className="w-5 h-5" />, label: "Sales & POS Billing", color: 'text-[#12A89D]', bg: 'bg-[#12A89D]/15' },
              { icon: <Users className="w-5 h-5" />, label: "Staff Management", color: 'text-purple-400', bg: 'bg-purple-500/15' },
              { icon: <Star className="w-5 h-5" />, label: "Online Orders", color: 'text-amber-400', bg: 'bg-amber-500/15' },
            ].map((f, i) => (
              <div key={i} className="bg-white/8 border border-white/10 rounded-2xl p-4 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl ${f.bg} ${f.color} flex items-center justify-center shrink-0`}>
                  {f.icon}
                </div>
                <span className="text-xs font-semibold text-slate-200">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

// ============================================================
//  SECTION 6 — FOOTER
// ============================================================
const Footer: React.FC<{ onNavigate: (v: string) => void }> = ({ onNavigate }) => (
  <footer className="bg-[#172B35] text-white">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
        {/* Brand */}
        <div className="md:col-span-1">
          <BrandLogo size="md" dark />
          <p className="mt-4 text-xs text-slate-400 leading-relaxed">
            Connecting patients with verified local pharmacies across Pakistan. Find medicine, compare prices, and order with confidence.
          </p>
        </div>

        {/* Patients */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">For Patients</h4>
          <ul className="space-y-2">
            {[
              { label: 'Find Medicine', view: 'medicines' },
              { label: 'Find Pharmacy', view: 'pharmacies' },
              { label: 'How It Works', view: 'how_it_works' },
              { label: 'Create Account', view: 'register' },
            ].map(l => (
              <li key={l.view}>
                <button
                  onClick={() => onNavigate(l.view)}
                  className="text-sm text-slate-300 hover:text-[#159B72] transition"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Pharmacies */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">For Pharmacies</h4>
          <ul className="space-y-2">
            {[
              { label: 'Register Your Pharmacy', view: 'for_pharmacies' },
              { label: 'Pharmacy Features', view: 'for_pharmacies' },
              { label: 'Pharmacy Login', view: 'pharmacy_login' },
            ].map(l => (
              <li key={l.label}>
                <button
                  onClick={() => onNavigate(l.view)}
                  className="text-sm text-slate-300 hover:text-[#159B72] transition"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Contact</h4>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>Mianwali, Punjab, Pakistan</li>
            <li>
              <a href="mailto:dispensarycare@gmail.com" className="hover:text-[#159B72] transition">
                dispensarycare@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} DispensaryCare. All rights reserved.
        </p>
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <CheckCircle className="w-3.5 h-3.5 text-[#159B72]" />
          Licensed pharmacies only
        </div>
      </div>
    </div>
  </footer>
);

// ============================================================
//  MAIN EXPORT
// ============================================================
export const PublicHome: React.FC<PublicHomeProps> = ({
  onOpenCustomerLogin,
  onOpenPharmacyLogin,
  onNavigate,
  onSearchMedicine,
}) => {
  return (
    <div className="bg-[#F7FAF9]">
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
