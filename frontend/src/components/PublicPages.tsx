import React, { useState } from 'react';
import {
  Building2, ShoppingBag, ArrowRight, Pill, MapPin,
  Clock, TrendingUp, Users, FileText, Truck, Receipt,
  Calendar, AlertTriangle, CreditCard, Layers, Lock,
  Search, Activity, Shield, Phone,
  ChevronDown, ChevronUp
} from 'lucide-react';
import { BrandLogo } from './Navbar';

interface PublicPageProps {
  onRegisterCustomer?: () => void;
  onRegisterPharmacy?: () => void;
  onNavigatePage?: (page: string) => void;
}

// ==============================================================================
// 1. PHARMACY PMS PAGE (FOR PHARMACY OWNERS)
// ==============================================================================
export const PharmacyPMSPage: React.FC<PublicPageProps> = ({ onRegisterPharmacy }) => {
  const [group, setGroup] = useState<'ALL' | 'INVENTORY' | 'SALES' | 'FINANCE'>('ALL');
  const features = [
    {
      group: 'INVENTORY',
      icon: <Building2 className="w-5 h-5" />,
      title: "Your Own Private Store",
      desc: "Your pharmacy operates independently. Your data, your stock, your customers — completely separate from other pharmacies.",
      color: 'text-[#159B72] bg-[#159B72]/12',
    },
    {
      group: 'INVENTORY',
      icon: <Pill className="w-5 h-5" />,
      title: "Full Medicine Catalog",
      desc: "Add medicines with brand names, generic names, strengths, and categories. Set low-stock alerts so you never run out.",
      color: 'text-[#12A89D] bg-[#12A89D]/12',
    },
    {
      group: 'INVENTORY',
      icon: <Layers className="w-5 h-5" />,
      title: "Stock In & Stock Out",
      desc: "Log new stock received from suppliers, and record medicines removed due to expiry or damage — with a full history.",
      color: 'text-blue-700 bg-blue-100',
    },
    {
      group: 'INVENTORY',
      icon: <Calendar className="w-5 h-5" />,
      title: "Expiry Date Tracking",
      desc: "We automatically alert you about medicines nearing expiry. Sell oldest batches first to avoid waste and losses.",
      color: 'text-amber-700 bg-amber-100',
    },
    {
      group: 'INVENTORY',
      icon: <Truck className="w-5 h-5" />,
      title: "Supplier Management",
      desc: "Keep a list of your distributors and purchase invoices. Track what you ordered, what arrived, and what you owe.",
      color: 'text-purple-700 bg-purple-100',
    },
    {
      group: 'SALES',
      icon: <Receipt className="w-5 h-5" />,
      title: "Counter Billing (POS)",
      desc: "Fast checkout for walk-in customers. Apply discounts, calculate change, and print a thermal receipt in seconds.",
      color: 'text-emerald-700 bg-emerald-100',
    },
    {
      group: 'SALES',
      icon: <TrendingUp className="w-5 h-5" />,
      title: "Sales Records",
      desc: "Review daily sales, cashier performance, customer invoices, and process returns with automatic stock adjustment.",
      color: 'text-teal-700 bg-teal-100',
    },
    {
      group: 'SALES',
      icon: <ShoppingBag className="w-5 h-5" />,
      title: "Online Orders",
      desc: "Receive orders placed by customers through the DispensaryCare platform. Accept, pack, and dispatch with one click.",
      color: 'text-[#159B72] bg-[#159B72]/12',
    },
    {
      group: 'FINANCE',
      icon: <Users className="w-5 h-5" />,
      title: "Staff & Permissions",
      desc: "Create accounts for cashiers and pharmacists with different levels of access. Keep sensitive reports visible only to owners.",
      color: 'text-indigo-700 bg-indigo-100',
    },
    {
      group: 'FINANCE',
      icon: <CreditCard className="w-5 h-5" />,
      title: "Expense Tracking",
      desc: "Log your store's expenses — rent, electricity, salaries, maintenance. See your true costs alongside your income.",
      color: 'text-orange-700 bg-orange-100',
    },
    {
      group: 'FINANCE',
      icon: <FileText className="w-5 h-5" />,
      title: "Profit & Loss Reports",
      desc: "Instantly see your gross profit, net earnings after expenses, and the total value of your current stock.",
      color: 'text-cyan-700 bg-cyan-100',
    },
    {
      group: 'FINANCE',
      icon: <Lock className="w-5 h-5" />,
      title: "Subscription Plans",
      desc: "Affordable monthly or yearly plans — no expensive upfront licence fee. Pay for what you use, cancel anytime.",
      color: 'text-purple-700 bg-purple-100',
    },
  ];

  const visibleFeatures = group === 'ALL' ? features : features.filter((f) => f.group === group);

  return (
    <div className="min-h-screen bg-[#F4F8FB] page-enter">
      {/* Compact Header */}
      <section className="bg-gradient-hero pt-8 pb-7 border-b border-[#DCE7F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="badge-green mb-3 mx-auto inline-flex">
            <Building2 className="w-3.5 h-3.5" />
            For Pharmacy Owners
          </div>
          <h1 className="section-heading text-3xl sm:text-4xl mb-3">
            Run Your Pharmacy Better
          </h1>
          <p className="text-[#64748B] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-5">
            Everything you need to manage stock, bill customers, pay staff, and grow your business — in one easy system built for local pharmacies.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onRegisterPharmacy}
              className="px-6 py-2.5 rounded-full bg-[#0E3A5D] hover:bg-[#0B2D48] text-white text-sm font-bold inline-flex items-center gap-2 transition shadow-sm"
            >
              <Building2 className="w-4 h-4" />
              Register Your Pharmacy
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#64748B]">Free to get started · No credit card needed</span>
          </div>
        </div>
      </section>

      {/* Interactive Features Filter + Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="section-heading text-xl sm:text-2xl">Everything Your Pharmacy Needs</h2>
            <p className="text-xs sm:text-sm text-[#64748B]">12 built-in tools, all working together — no extra software to install or configure.</p>
          </div>
          <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-full border border-[#DCE7F0]">
            {[
              { id: 'ALL', label: 'All (12)' },
              { id: 'INVENTORY', label: 'Stock & Expiry' },
              { id: 'SALES', label: 'POS & Orders' },
              { id: 'FINANCE', label: 'Staff & Accounts' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroup(tab.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  group === tab.id ? 'bg-[#0E3A5D] text-white' : 'text-[#64748B] hover:text-[#0E3A5D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleFeatures.map((f, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 border border-[#DCE7F0] shadow-xs card-interactive flex flex-col gap-2.5"
            >
              <div className={`w-9 h-9 rounded-xl ${f.color} flex items-center justify-center`}>
                {f.icon}
              </div>
              <h3 className="font-extrabold text-sm text-[#0E3A5D]">{f.title}</h3>
              <p className="text-xs text-[#64748B] leading-relaxed flex-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Compact CTA Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="bg-navy-clinical rounded-3xl p-7 text-white flex flex-col md:flex-row items-center justify-between gap-5">
          <div>
            <h3 className="text-xl font-extrabold mb-1">
              Ready to get started?
            </h3>
            <p className="text-slate-300 text-xs sm:text-sm max-w-md">
              Register your pharmacy today, submit your license, and go live within 24 hours after approval.
            </p>
          </div>
          <button
            onClick={onRegisterPharmacy}
            className="shrink-0 px-6 py-3 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold transition shadow-brand whitespace-nowrap"
          >
            Register Your Pharmacy →
          </button>
        </div>
      </section>
    </div>
  );
};

// ==============================================================================
// 2. HOW IT WORKS PAGE
// ==============================================================================
export const HowItWorksPage: React.FC<PublicPageProps> = ({ onRegisterCustomer, onRegisterPharmacy }) => {
  const [audience, setAudience] = useState<'CUSTOMER' | 'PHARMACY'>('CUSTOMER');
  const customerSteps = [
    { title: "Create a Free Account", desc: "Sign up with your name, email, phone, and city. Quick and completely free." },
    { title: "Search for Your Medicine", desc: "Type the medicine name or ingredient. See which pharmacies near you have it." },
    { title: "Pick Your Preferred Pharmacy", desc: "Compare prices, check distance, read store hours, and choose the right one." },
    { title: "Place Your Order", desc: "Add to cart, pick counter pickup or home delivery, and submit. No payment yet." },
    { title: "Get a Confirmation Call", desc: "The pharmacy calls your phone to confirm before packing. This keeps everything safe." },
    { title: "Receive Your Medicine", desc: "Pick it up from the counter, or have it delivered to your door. Pay cash on receipt." },
  ];

  const pharmacySteps = [
    { title: "Register Your Pharmacy", desc: "Fill in your store name, address, phone number, and opening hours." },
    { title: "Submit Your Drug Licence", desc: "Enter your official Drug Sale Licence number and upload the certificate document." },
    { title: "Get Verified", desc: "Our team reviews your application and approves it — usually within 24 hours." },
    { title: "Set Up Your Store", desc: "Add your location on the map, set staff permissions, and configure stock alerts." },
    { title: "Manage Stock & Sales", desc: "Log new stock, track expiry dates, and bill walk-in customers from the POS terminal." },
    { title: "Receive Online Orders", desc: "When a customer orders online, accept it to reserve stock automatically — no overselling." },
  ];

  const activeSteps = audience === 'CUSTOMER' ? customerSteps : pharmacySteps;

  return (
    <div className="min-h-screen bg-[#F4F8FB] page-enter">
      {/* Compact Header + Interactive Audience Switch */}
      <section className="bg-gradient-hero pt-8 pb-7 border-b border-[#DCE7F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="badge-green mb-3 mx-auto inline-flex">Step-by-Step Guide</div>
          <h1 className="section-heading text-3xl sm:text-4xl mb-3">How DispensaryCare Works</h1>
          <p className="text-[#64748B] text-sm sm:text-base max-w-xl mx-auto mb-5">
            Whether you&apos;re looking for medicine or running a pharmacy — here&apos;s exactly what happens, step by step.
          </p>
          <div className="inline-flex p-1 rounded-full bg-white border border-[#DCE7F0] shadow-xs">
            <button
              type="button"
              onClick={() => setAudience('CUSTOMER')}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold transition ${
                audience === 'CUSTOMER' ? 'bg-[#0E3A5D] text-white' : 'text-[#64748B] hover:text-[#0E3A5D]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              For Patients &amp; Customers
            </button>
            <button
              type="button"
              onClick={() => setAudience('PHARMACY')}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold transition ${
                audience === 'PHARMACY' ? 'bg-[#159B72] text-white' : 'text-[#64748B] hover:text-[#0E3A5D]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              For Pharmacy Owners
            </button>
          </div>
        </div>
      </section>

      {/* Compact 6-Step Interactive Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {activeSteps.map((step, i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#DCE7F0] p-5 shadow-xs flex items-start gap-3.5">
              <div
                className={`w-8 h-8 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0 ${
                  audience === 'CUSTOMER' ? 'bg-[#0E3A5D]' : 'bg-[#159B72]'
                }`}
              >
                {i + 1}
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-[#0E3A5D]">{step.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed mt-1">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-2xl border border-[#DCE7F0] p-5 mb-6">
          <div className="text-center sm:text-left">
            <h3 className="font-extrabold text-sm text-[#0E3A5D]">
              {audience === 'CUSTOMER' ? 'For Patients & Customers' : 'For Pharmacy Owners'}
            </h3>
            <p className="text-xs text-[#64748B]">
              {audience === 'CUSTOMER'
                ? '6 steps from search to receiving your medicine'
                : '6 steps from sign-up to managing your digital store'}
            </p>
          </div>
          <button
            onClick={audience === 'CUSTOMER' ? onRegisterCustomer : onRegisterPharmacy}
            className="px-6 py-2.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-xs sm:text-sm font-bold transition shadow-brand"
          >
            {audience === 'CUSTOMER' ? 'Create a Free Customer Account' : 'Register Your Pharmacy'}
          </button>
        </div>

        {/* Phone confirmation notice */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-4">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-amber-900 mb-1">Phone Confirmation Required for Every Order</h3>
            <p className="text-xs text-amber-800 leading-relaxed">
              For your safety, every order placed through DispensaryCare requires a confirmation call from the pharmacy before the medicine is packed. This prevents errors, verifies prescription requirements, and protects both you and the pharmacy.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

// ==============================================================================
// 3. MARKETPLACE / FIND MEDICINE INFO PAGE
// ==============================================================================
export const MarketplacePage: React.FC<PublicPageProps> = ({ onRegisterCustomer }) => {
  const features = [
    { icon: <Search className="w-5 h-5" />, title: "Search Any Medicine", desc: "Find by brand name (e.g. Panadol) or ingredient (Paracetamol) across all pharmacies in your area.", color: 'text-[#159B72] bg-[#159B72]/12' },
    { icon: <MapPin className="w-5 h-5" />, title: "Find Verified Pharmacies", desc: "Every chemist you see is licensed and verified. No fake or unlicensed stores.", color: 'text-[#12A89D] bg-[#12A89D]/12' },
    { icon: <TrendingUp className="w-5 h-5" />, title: "Compare Prices", desc: "See prices from different pharmacies side by side and find the best deal.", color: 'text-purple-700 bg-purple-100' },
    { icon: <Activity className="w-5 h-5" />, title: "Live Availability", desc: "Stock is updated in real time. If a medicine shows available, it really is.", color: 'text-blue-700 bg-blue-100' },
    { icon: <Receipt className="w-5 h-5" />, title: "Order & Pay on Delivery", desc: "Place an order online, then pay cash when you collect from the counter or receive at home.", color: 'text-emerald-700 bg-emerald-100' },
    { icon: <Clock className="w-5 h-5" />, title: "Track Your Order", desc: "Watch your order status update live — from accepted, to being packed, to ready.", color: 'text-amber-700 bg-amber-100' },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAF9] page-enter">
      <section className="bg-gradient-to-b from-[#F0FDF8] to-[#F7FAF9] pt-12 pb-10 border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="badge-green mb-5 mx-auto inline-flex">
            <ShoppingBag className="w-3.5 h-3.5" />
            For Patients & Customers
          </div>
          <h1 className="section-heading text-4xl sm:text-5xl mb-5">Find Genuine Medicine Near You</h1>
          <p className="text-[#718096] text-base max-w-2xl mx-auto leading-relaxed mb-8">
            Search medicines, compare prices at nearby pharmacies, and place orders — all for free. No account required to browse.
          </p>
          <button
            onClick={onRegisterCustomer}
            className="btn-primary text-sm py-3 px-7 mx-auto"
          >
            <ShoppingBag className="w-4 h-4" />
            Create a Free Account
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
          {features.map((f, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft card-interactive flex flex-col gap-3">
              <div className={`w-10 h-10 rounded-xl ${f.color} flex items-center justify-center`}>{f.icon}</div>
              <h3 className="font-bold text-sm text-[#172B35]">{f.title}</h3>
              <p className="text-xs text-[#718096] leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Prescription safety notice */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-amber-900 mb-1">Prescription Medicines</h3>
            <p className="text-xs text-amber-800 leading-relaxed">
              Medicines marked as "Prescription Required" (antibiotics, controlled substances, etc.) need a valid doctor's prescription at the time of pickup or delivery. The pharmacy will verify this before handing over your order.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

// ==============================================================================
// 4. ABOUT PAGE (professional, not academic)
// ==============================================================================
export const AboutPage: React.FC<PublicPageProps> = ({ onRegisterPharmacy }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "Is DispensaryCare free to use?",
      a: "Yes, completely free for customers. You can search medicines, compare prices, and browse pharmacies without creating an account. Creating an account to place orders is also free."
    },
    {
      q: "How do I know the pharmacies are real and licensed?",
      a: "Every pharmacy on DispensaryCare submits their Drug Sale Licence during registration. Our team manually reviews and verifies each one before approving them to appear on the platform."
    },
    {
      q: "Do I need to pay online?",
      a: "No. You never pay online through DispensaryCare. All payments are made in cash — either at the pharmacy counter when you pick up, or to the delivery person when your medicine arrives."
    },
    {
      q: "What if the medicine is out of stock?",
      a: "We only show medicines with live stock data from the pharmacy. If a medicine shows as available, the pharmacy has it on their shelf. The pharmacy also calls to confirm before packing your order."
    },
    {
      q: "I am a pharmacy owner. How do I join?",
      a: "Click 'Register Your Pharmacy', fill in your store details and submit your Drug Sale Licence. Our team will verify and approve you, usually within 24 hours."
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAF9] page-enter">
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#F0FDF8] to-[#F7FAF9] pt-12 pb-12 border-b border-slate-200/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-6 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="section-heading text-3xl sm:text-4xl mb-4">
            About DispensaryCare
          </h1>
          <p className="text-[#718096] text-base leading-relaxed max-w-2xl mx-auto">
            DispensaryCare connects patients with verified local pharmacies in Pakistan. We make it easy to find the right medicine, compare prices, and place orders — all from your phone.
          </p>
        </div>
      </section>

      {/* Mission cards */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {[
            {
              icon: <AlertTriangle className="w-6 h-6 text-rose-500" />,
              bg: 'bg-rose-50 border-rose-100',
              title: "The Problem We're Solving",
              desc: "Patients in Pakistan often visit multiple pharmacies to find a single prescribed medicine — wasting time, money, and energy. Many pharmacies still use paper registers with no way to check stock online.",
            },
            {
              icon: <Activity className="w-6 h-6 text-[#159B72]" />,
              bg: 'bg-[#F0FDF8] border-[#159B72]/20',
              title: "What We Do",
              desc: "We give pharmacies digital tools to manage their stock, billing, and staff — and we give patients a simple way to find medicines nearby, compare prices, and order online.",
            },
            {
              icon: <Shield className="w-6 h-6 text-[#12A89D]" />,
              bg: 'bg-[#F0FFFE] border-[#12A89D]/20',
              title: "Our Promise to You",
              desc: "Only verified, licensed pharmacies. Real-time stock. No fake prices. Cash payments only. Your information is kept private and never shared without your consent.",
            },
          ].map((c, i) => (
            <div key={i} className={`${c.bg} border rounded-2xl p-6 shadow-soft`}>
              <div className="mb-4">{c.icon}</div>
              <h3 className="font-bold text-base text-[#172B35] mb-2">{c.title}</h3>
              <p className="text-xs text-[#718096] leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>

        {/* Two services */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft p-8 mb-14">
          <h2 className="section-heading text-2xl mb-2 text-center">Two Services, One Platform</h2>
          <p className="text-sm text-[#718096] text-center mb-8">DispensaryCare serves two groups of users, both connected through the same platform.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#F0FDF8] border border-[#159B72]/20 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <Building2 className="w-4 h-4 text-[#159B72]" />
                <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider">For Pharmacy Owners</span>
              </div>
              <h3 className="font-bold text-base text-[#172B35] mb-2">Pharmacy Management System</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                A complete digital system for managing medicine inventory, tracking expiry dates, billing walk-in customers, managing staff, and receiving online orders — all in one dashboard.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <ShoppingBag className="w-4 h-4 text-[#12A89D]" />
                <span className="text-xs font-bold text-[#12A89D] uppercase tracking-wider">For Patients & Customers</span>
              </div>
              <h3 className="font-bold text-base text-[#172B35] mb-2">Medicine Discovery Marketplace</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                Search medicines, check live stock at nearby pharmacies, compare prices, and place orders for pickup or home delivery — with no online payment required.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div>
          <h2 className="section-heading text-2xl mb-6 text-center">Common Questions</h2>
          <div className="space-y-3 max-w-3xl mx-auto">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200/80 shadow-soft overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                >
                  <span className="font-semibold text-sm text-[#172B35]">{faq.q}</span>
                  {openFaq === i
                    ? <ChevronUp className="w-4 h-4 text-[#159B72] shrink-0" />
                    : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  }
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5 text-xs text-[#718096] leading-relaxed border-t border-slate-100 pt-4 animate-fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-14 text-center">
          <button
            onClick={onRegisterPharmacy}
            className="btn-primary text-sm py-3 px-8 mx-auto"
          >
            <Building2 className="w-4 h-4" />
            Register Your Pharmacy
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
