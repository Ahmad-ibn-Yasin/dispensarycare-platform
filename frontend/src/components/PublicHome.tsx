import React, { useState } from 'react';
import { 
  Building2, 
  ShoppingBag, 
  ShieldCheck, 
  CheckCircle2, 
  ArrowRight, 
  Pill, 
  Clock, 
  Activity, 
  TrendingUp, 
  Users, 
  FileText, 
  ChevronDown, 
  Truck, 
  ExternalLink,
  AlertTriangle
} from 'lucide-react';

interface PublicHomeProps {
  onOpenCustomerLogin: () => void;
  onOpenPharmacyLogin: () => void;
  onNavigate: (view: string) => void;
  onNavigateDashboard?: () => void;
}

export const PublicHome: React.FC<PublicHomeProps> = ({ 
  onOpenCustomerLogin, 
  onOpenPharmacyLogin, 
  onNavigate
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div className="bg-[#F7FAF9] text-[#172B35]">
      
      {/* =====================================================================
          1. HERO SECTION (PART 3 A - 1)
          ===================================================================== */}
      <section className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28 bg-gradient-to-b from-[#F0FDF8] via-[#F7FAF9] to-[#F7FAF9]">
        
        {/* Soft background glow accents */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#159B72]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-10 w-80 h-80 bg-[#12A89D]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Left Hero Content (7 Cols) */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              
              {/* Trust Badge */}
              <div className="inline-flex items-center space-x-2 bg-white px-3.5 py-1.5 rounded-full border border-[#159B72]/20 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
                <span className="text-xs font-bold text-[#087653] tracking-wide uppercase">
                  HealthTech SaaS & Marketplace
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-xs font-semibold text-[#172B35]">Namal University ENT Project</span>
              </div>

              {/* Exact Master Tagline Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#172B35] leading-[1.12]">
                Your Medicine, Your Pharmacy, <span className="text-[#159B72]">One Platform.</span>
              </h1>

              {/* Supporting Description */}
              <p className="text-base sm:text-lg text-[#718096] max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                DispensaryCare connects independent pharmacies with customers and provides pharmacy owners with modern business management software. Automate batch-level inventory, prevent drug expiry losses, operate counter POS, and let patients search real-time medicine availability in their city.
              </p>

              {/* Two CTA Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <button
                  onClick={() => onNavigate('marketplace')}
                  className="w-full sm:w-auto flex items-center justify-center space-x-2.5 px-7 py-3.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-sm shadow-md shadow-[#159B72]/25 transition transform active:scale-95"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Explore Marketplace</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </button>

                <button
                  onClick={() => onNavigate('for_pharmacies')}
                  className="w-full sm:w-auto flex items-center justify-center space-x-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#172B35] font-bold text-sm border border-slate-300/80 shadow-xs transition"
                >
                  <Building2 className="w-4 h-4 text-[#159B72]" />
                  <span>Register Your Pharmacy</span>
                </button>
              </div>

              {/* Micro Trust Indicators */}
              <div className="pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-2 text-center lg:text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-black text-[#172B35]">100%</div>
                  <div className="text-xs text-[#718096] font-medium">Verified Drug Licenses</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-[#159B72]">4-State</div>
                  <div className="text-xs text-[#718096] font-medium">Atomic Concurrency</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-[#12A89D]">Cash POS</div>
                  <div className="text-xs text-[#718096] font-medium">Pickup & COD Supported</div>
                </div>
              </div>

            </div>

            {/* Right Hero Visual Composition (5 Cols) */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                
                {/* Main Card: Pharmacy Verified Profile & Stock Status */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-soft p-6 space-y-5 relative z-20">
                  
                  {/* Store Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#087653] to-[#159B72] text-white flex items-center justify-center font-bold text-lg shadow-sm">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <h4 className="font-bold text-base text-[#172B35]">Shaheen Chemist</h4>
                          <ShieldCheck className="w-4 h-4 text-[#159B72]" />
                        </div>
                        <p className="text-xs text-[#718096]">DHQ Hospital Road, Mianwali • 0.8 km</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#087653] border border-emerald-200">
                      Verified Store
                    </span>
                  </div>

                  {/* Real-time Medicine Price & Stock Ticker */}
                  <div className="bg-[#F7FAF9] rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#172B35] flex items-center">
                        <Pill className="w-3.5 h-3.5 mr-1 text-[#159B72]" /> Augmentin 625mg (Tablet)
                      </span>
                      <span className="font-mono text-[#087653] font-bold bg-[#159B72]/10 px-2 py-0.5 rounded text-[11px]">
                        PKR 340.00
                      </span>
                    </div>

                    <div className="text-[11px] text-[#718096] flex items-center justify-between">
                      <span>Batch: BN-AUG26 (Exp: Dec 2027)</span>
                      <span className="text-emerald-600 font-semibold">Available on Shelf</span>
                    </div>

                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#159B72] h-full rounded-full w-4/5" />
                    </div>
                  </div>

                  {/* 4-State Inventory Concurrency Status Widget */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10px] uppercase font-bold text-[#718096]">Available</div>
                      <div className="font-bold text-emerald-600 text-sm">150 units</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10px] uppercase font-bold text-[#718096]">Reserved</div>
                      <div className="font-bold text-amber-600 text-sm">20 units</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10px] uppercase font-bold text-[#718096]">Sold</div>
                      <div className="font-bold text-blue-600 text-sm">330 units</div>
                    </div>
                  </div>

                  {/* Fast Action Footer */}
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#718096] flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-1 text-[#159B72]" /> Open Now (08:00 - 23:30)
                    </span>
                    <button
                      onClick={() => onNavigate('marketplace')}
                      className="text-xs font-bold text-[#159B72] hover:text-[#087653] flex items-center transition"
                    >
                      <span>View in Marketplace</span>
                      <ArrowRight className="w-3 h-3 ml-1" />
                    </button>
                  </div>

                </div>

                {/* Floating Decorative Badges */}
                <div className="absolute -top-4 -left-6 bg-white rounded-2xl border border-slate-200 shadow-md p-3 hidden sm:flex items-center space-x-2.5 z-30">
                  <div className="w-8 h-8 rounded-xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#172B35]">Daily POS Sales</div>
                    <div className="text-[10px] text-emerald-600 font-semibold">Active Counter Billing</div>
                  </div>
                </div>

                <div className="absolute -bottom-5 -right-4 bg-white rounded-2xl border border-slate-200 shadow-md p-3 hidden sm:flex items-center space-x-2.5 z-30">
                  <div className="w-8 h-8 rounded-xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#172B35]">Store Pickup & COD</div>
                    <div className="text-[10px] text-[#718096]">Cash On Handover</div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* =====================================================================
          2. PROBLEM AND SOLUTION SECTION (PART 3 A - 2)
          ===================================================================== */}
      <section className="py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-rose-600 uppercase tracking-wider bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
              The Healthcare Challenge
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
              Bridging the Traditional Pharmacy Divide
            </h2>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
              Why traditional pharmacy operations struggle, and how DispensaryCare creates a win-win ecosystem for chemists and patients.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            
            {/* The Traditional Problem */}
            <div className="bg-rose-50/50 rounded-3xl p-8 border border-rose-100 space-y-5">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-xl text-[#172B35]">Traditional Pharmacy Friction</h3>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-[#718096]">
                <li className="flex items-start">
                  <span className="text-rose-500 font-bold mr-2.5">✕</span>
                  <span><strong>Manual Paper Registers:</strong> Stock counts recorded by hand lead to discrepancies, untracked shrinkage, and billing errors.</span>
                </li>
                <li className="flex items-start">
                  <span className="text-rose-500 font-bold mr-2.5">✕</span>
                  <span><strong>Expired Medicine Losses:</strong> Hundreds of thousands in capital write-offs because batches nearing expiry are hidden at the back of shelves.</span>
                </li>
                <li className="flex items-start">
                  <span className="text-rose-500 font-bold mr-2.5">✕</span>
                  <span><strong>Patient Search Fatigue:</strong> Sick patients or their relatives travel from pharmacy to pharmacy searching for out-of-stock prescribed drugs.</span>
                </li>
                <li className="flex items-start">
                  <span className="text-rose-500 font-bold mr-2.5">✕</span>
                  <span><strong>Opaque Pricing:</strong> Consumers have zero price transparency or generic medicine alternatives before visiting a shop.</span>
                </li>
              </ul>
            </div>

            {/* The DispensaryCare Solution */}
            <div className="bg-emerald-50/50 rounded-3xl p-8 border border-emerald-100 space-y-5">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-[#159B72]/15 text-[#087653] flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-xl text-[#172B35]">The DispensaryCare Solution</h3>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-[#172B35]">
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Automated FEFO Cloud ERP:</strong> First-Expiry-First-Out dispensing logic automatically prompts cashiers to sell older lots first.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Atomic Inventory Concurrency:</strong> Online orders lock reserved stock atomically, ensuring zero walk-in counter overselling.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Live Discovery Marketplace:</strong> Patients instantly see nearby licensed dispensaries with verified stock and retail prices.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Regulatory Trust:</strong> Only DRAP-licensed pharmacies approved by Super Admin are allowed to list on the platform.</span>
                </li>
              </ul>
            </div>

          </div>

        </div>
      </section>

      {/* =====================================================================
          3. TWO CORE SERVICES SECTION (PART 3 A - 3)
          ===================================================================== */}
      <section className="py-20 bg-[#F7FAF9] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/10 px-3 py-1 rounded-full border border-[#159B72]/20">
              The Connected Business Model
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
              Two Services. One Unified HealthTech Platform.
            </h2>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
              DispensaryCare operates two complementary solutions that reinforce each other.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Service 1: B2B Pharmacy Management System */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-soft space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#087653] uppercase tracking-wider">Service 01 • B2B SaaS</span>
                    <h3 className="font-bold text-2xl text-[#172B35]">Pharmacy Management System</h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#718096] leading-relaxed">
                  A complete cloud ERP for independent community dispensaries: batch & expiry tracking, inward supplier invoicing, rapid counter POS billing, employee permissions, expense recording, and real-time Profit & Loss accounting.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs text-[#172B35]">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#159B72]" />
                    <span>FEFO Batch Tracking</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#159B72]" />
                    <span>Thermal POS Invoicing</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#159B72]" />
                    <span>Distributor Purchases</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#159B72]" />
                    <span>Gross & Net P&L</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => onNavigate('for_pharmacies')}
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#159B72] hover:text-[#087653] transition"
                >
                  <span>Learn about Pharmacy SaaS</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onOpenPharmacyLogin}
                  className="px-4 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
                >
                  Pharmacy Login
                </button>
              </div>
            </div>

            {/* Service 2: B2C Online Medicine Marketplace */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-soft space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#12A89D] uppercase tracking-wider">Service 02 • B2C Marketplace</span>
                    <h3 className="font-bold text-2xl text-[#172B35]">Online Medicine Marketplace</h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#718096] leading-relaxed">
                  A consumer-facing web and mobile platform enabling patients to discover verified pharmacies, search medicine inventory in real time, compare neighborhood prices, and place orders with cash payment upon pickup or delivery.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs text-[#172B35]">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#12A89D]" />
                    <span>OpenStreetMap Discovery</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#12A89D]" />
                    <span>Live Stock Verification</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#12A89D]" />
                    <span>Retail Price Comparison</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#12A89D]" />
                    <span>Cash on Handover</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => onNavigate('marketplace')}
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#12A89D] hover:text-[#087653] transition"
                >
                  <span>Explore Marketplace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onOpenCustomerLogin}
                  className="px-4 py-2 rounded-xl bg-[#172B35] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs"
                >
                  Customer Login
                </button>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* =====================================================================
          4. KEY PLATFORM FEATURES (PART 3 A - 4)
          ===================================================================== */}
      <section className="py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/10 px-3 py-1 rounded-full border border-[#159B72]/20">
              Core Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
              Built for Performance, Auditability & Scale
            </h2>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
              Every feature is architected for strict data isolation, zero concurrency race conditions, and complete regulatory compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div className="bg-[#F7FAF9] rounded-2xl p-6 border border-slate-200 shadow-card-hover space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
                <Pill className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#172B35]">FEFO Batch-Level Inventory</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                Track each medicine batch with unique lot numbers, manufacturing dates, expiry dates, purchase cost, and retail selling price. Never sell an expired drug again.
              </p>
            </div>

            <div className="bg-[#F7FAF9] rounded-2xl p-6 border border-slate-200 shadow-card-hover space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
                <Activity className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#172B35]">Atomic 4-State Concurrency</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                Physical sales and online orders share the exact same inventory without overselling. Available stock decreases instantly; accepted online orders reserve stock safely.
              </p>
            </div>

            <div className="bg-[#F7FAF9] rounded-2xl p-6 border border-slate-200 shadow-card-hover space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#172B35]">Counter Sales & Instant POS</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                High-speed cashier checkout with instant barcode/batch lookup, automated item discounts, printable thermal invoices, and sales returns.
              </p>
            </div>

            <div className="bg-[#F7FAF9] rounded-2xl p-6 border border-slate-200 shadow-card-hover space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#172B35]">Suppliers & Purchase Invoices</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                Log distributor invoices, manage vendor payables, and automatically update warehouse stock counts and expiry batches upon purchase entry.
              </p>
            </div>

            <div className="bg-[#F7FAF9] rounded-2xl p-6 border border-slate-200 shadow-card-hover space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-[#087653] flex items-center justify-center font-bold">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#172B35]">Automated P&L Statements</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                Real-time Gross Profit (Sales - COGS), Operating Expenses deduction, Net Profit reports, and current Stock Valuation at the click of a button.
              </p>
            </div>

            <div className="bg-[#F7FAF9] rounded-2xl p-6 border border-slate-200 shadow-card-hover space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#172B35]">Staff Roles & Granular RBAC</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                Hire cashiers and inventory handlers with selective permissions. Keep sensitive profit & loss and expense data restricted exclusively to the pharmacy owner.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* =====================================================================
          5. HOW IT WORKS (PART 3 A - 5)
          ===================================================================== */}
      <section className="py-20 bg-[#F7FAF9] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/10 px-3 py-1 rounded-full border border-[#159B72]/20">
              Clear Workflows
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
              How DispensaryCare Operates
            </h2>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
              Step-by-step journeys for pharmacy operators and everyday healthcare consumers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3 relative">
              <span className="text-2xl font-black text-[#159B72]/30 block">01</span>
              <h4 className="font-bold text-sm text-[#172B35]">License Onboarding</h4>
              <p className="text-xs text-[#718096] leading-relaxed">
                Pharmacy Owner registers and uploads official Drug License documents for Super Admin verification.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3 relative">
              <span className="text-2xl font-black text-[#159B72]/30 block">02</span>
              <h4 className="font-bold text-sm text-[#172B35]">Stock Inflow & POS</h4>
              <p className="text-xs text-[#718096] leading-relaxed">
                Stock is added via purchase invoices with batch numbers and expiries; counter walk-in sales are billed.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3 relative">
              <span className="text-2xl font-black text-[#159B72]/30 block">03</span>
              <h4 className="font-bold text-sm text-[#172B35]">Customer Discovery</h4>
              <p className="text-xs text-[#718096] leading-relaxed">
                Customers search local pharmacies on OpenStreetMap, compare medicine prices, and place pickup/COD orders.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3 relative">
              <span className="text-2xl font-black text-[#159B72]/30 block">04</span>
              <h4 className="font-bold text-sm text-[#172B35]">Atomic Reservation</h4>
              <p className="text-xs text-[#718096] leading-relaxed">
                Pharmacy accepts the order, reserving stock atomically. Handover completes with cash collection.
              </p>
            </div>

          </div>

          <div className="text-center pt-2">
            <button
              onClick={() => onNavigate('how_it_works')}
              className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#159B72] hover:underline"
            >
              <span>View full 6-step Customer and Pharmacy breakdown</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </section>

      {/* =====================================================================
          6 & 7. BENEFITS FOR PHARMACY OWNERS & CUSTOMERS (PART 3 A - 6, 7)
          ===================================================================== */}
      <section className="py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-3xl font-black text-[#172B35] tracking-tight">
              Value Proposition for Every Stakeholder
            </h2>
            <p className="text-xs sm:text-sm text-[#718096]">
              DispensaryCare is engineered to bring tangible commercial and healthcare value.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* For Pharmacy Owners */}
            <div className="bg-[#F7FAF9] rounded-3xl p-8 border border-slate-200 shadow-soft space-y-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-[#159B72]/15 text-[#159B72] rounded-2xl font-bold">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-[#172B35]">For Independent Pharmacy Owners</h3>
                  <p className="text-xs text-[#718096]">Modern SaaS ERP + Digital Storefront</p>
                </div>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-[#172B35]">
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Zero Stock Write-offs:</strong> 90-day automated expiry alerts ensure First-Expiry-First-Out dispensing.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Expand Market Reach:</strong> Reach thousands of nearby customers beyond traditional walk-in foot traffic.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Automated Accounting:</strong> Stop compiling manual spreadsheets; view real-time daily, weekly, and monthly P&L.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#159B72] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Role Delegation:</strong> Confidently delegate cashier duties with sensitive financial data locked away.</span>
                </li>
              </ul>
            </div>

            {/* For Customers */}
            <div className="bg-[#F7FAF9] rounded-3xl p-8 border border-slate-200 shadow-soft space-y-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-[#12A89D]/15 text-[#12A89D] rounded-2xl font-bold">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-[#172B35]">For Patients & Medicine Shoppers</h3>
                  <p className="text-xs text-[#718096]">Transparent Healthcare Access</p>
                </div>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-[#172B35]">
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#12A89D] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Guaranteed Authentic Medication:</strong> Only licensed, government-verified pharmacies are permitted to sell.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#12A89D] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>End Scarcity Frustration:</strong> Check live medicine inventory before leaving your house.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#12A89D] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Best Price Guarantee:</strong> Compare retail prices across multiple local chemists with full transparency.</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 className="w-4 h-4 text-[#12A89D] mr-2.5 flex-shrink-0 mt-0.5" />
                  <span><strong>Cash on Handover:</strong> Pay comfortably in cash at counter pickup or upon home delivery.</span>
                </li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* =====================================================================
          8. PHARMACY VERIFICATION AND TRUST (PART 3 A - 8)
          ===================================================================== */}
      <section className="py-20 bg-[#F7FAF9] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-[#087653] to-[#159B72] rounded-3xl p-8 sm:p-12 text-white shadow-soft relative overflow-hidden">
            <div className="max-w-3xl space-y-4 relative z-10">
              <div className="inline-flex items-center space-x-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-200" />
                <span>Drug Regulatory Authority Compliance</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-snug">
                Safety First: Every Pharmacy Verified Before Going Live
              </h2>
              <p className="text-sm sm:text-base text-emerald-50 leading-relaxed font-light">
                DispensaryCare strictly prohibits unverified sellers. Platform Super Administrators verify official drug regulatory license credentials, premises registration, and location before any pharmacy can list medicines on the marketplace.
              </p>
              <div className="pt-4 flex flex-wrap gap-4 text-xs font-semibold text-emerald-100">
                <div className="flex items-center space-x-1.5 bg-black/15 px-3 py-1.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Counterfeit Drug Prevention</span>
                </div>
                <div className="flex items-center space-x-1.5 bg-black/15 px-3 py-1.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Strict Multi-Tenant Database Isolation</span>
                </div>
                <div className="flex items-center space-x-1.5 bg-black/15 px-3 py-1.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Audit Trail on Stock Adjustments</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          9. FAQ SECTION (PART 3 A - 9)
          ===================================================================== */}
      <section className="py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black text-[#172B35] tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-[#718096]">
              Clear answers regarding DispensaryCare operations, licensing, and billing.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "What is DispensaryCare?",
                a: "DispensaryCare is a dual-system HealthTech platform that provides independent pharmacies with a comprehensive B2B Management System (inventory, POS, suppliers, P&L) and connects customers to an online B2C multi-pharmacy marketplace for medicine price comparison and ordering."
              },
              {
                q: "How does DispensaryCare prevent stock overselling between counter sales and online orders?",
                a: "DispensaryCare maintains a strict 4-state inventory model (Total = Available + Reserved + Sold). When a counter sale occurs, available stock decreases immediately. When an online order is accepted, required stock is locked as 'Reserved' using database atomic transactions (select_for_update), making it impossible for walk-in counter sales to oversell reserved stock."
              },
              {
                q: "How are pharmacies verified before listing on the marketplace?",
                a: "During registration, pharmacy owners must submit their official government Drug License Number and upload their verification document. A platform Super Administrator reviews the application and approves or rejects it before any medicines appear to marketplace customers."
              },
              {
                q: "Can one pharmacy view another pharmacy's sales or inventory?",
                a: "No. DispensaryCare enforces strict multi-tenant isolation at the database ORM level. Every pharmacy's private inventory, customer records, supplier bills, sales, and financial statements are completely inaccessible to other pharmacies."
              },
              {
                q: "What payment methods are supported?",
                a: "In the initial release, cash transactions are supported exclusively: cash at the pharmacy counter for in-store pickup, and Cash on Delivery (COD) for home delivery orders."
              },
              {
                q: "Can pharmacy owners restrict employee access to financial data?",
                a: "Yes. Pharmacy owners can create employee accounts with granular permission flags (e.g. allow counter POS and inventory management, while restricting sensitive profit & loss and expense reports)."
              }
            ].map((faq, idx) => (
              <div 
                key={idx}
                className="bg-[#F7FAF9] rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden transition"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between text-sm sm:text-base font-bold text-[#172B35] hover:text-[#159B72] transition"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[#718096] transition-transform ${openFaq === idx ? 'transform rotate-180 text-[#159B72]' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-5 text-xs sm:text-sm text-[#718096] leading-relaxed border-t border-slate-200/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* =====================================================================
          10. FOOTER (PART 3 A - 10)
          ===================================================================== */}
      <footer className="bg-[#172B35] text-slate-400 text-xs py-14 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center space-x-2 text-white">
                <div className="w-8 h-8 rounded-xl bg-[#159B72] flex items-center justify-center font-bold">
                  <Pill className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold tracking-tight">Dispensary<span className="text-[#159B72]">Care</span></span>
              </div>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Your Medicine, Your Pharmacy, One Platform. An enterprise HealthTech SaaS and multi-pharmacy marketplace bridging independent community chemists and patient care.
              </p>
              <div className="text-[11px] text-slate-500">
                Namal University Mianwali • Semester 05 ENT Project
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-white font-bold text-xs uppercase tracking-wider block">Platform Modules</span>
              <ul className="space-y-1.5 text-xs">
                <li><button onClick={() => onNavigate('for_pharmacies')} className="hover:text-white transition">Pharmacy PMS (B2B)</button></li>
                <li><button onClick={() => onNavigate('marketplace')} className="hover:text-white transition">Medicine Marketplace (B2C)</button></li>
                <li><button onClick={() => onNavigate('how_it_works')} className="hover:text-white transition">How It Works</button></li>
                <li><button onClick={() => onNavigate('about')} className="hover:text-white transition">About Us</button></li>
                <li><a href="/api/docs/" target="_blank" className="hover:text-white transition flex items-center">OpenAPI Specs <ExternalLink className="w-3 h-3 ml-1" /></a></li>
              </ul>
            </div>

            <div className="space-y-2">
              <span className="text-white font-bold text-xs uppercase tracking-wider block">Project Team</span>
              <ul className="space-y-1 text-[11px] text-slate-400">
                <li>Ali Abbas (NUM-BSCS-2024-06)</li>
                <li>Muhammad Ahmad (NUM-BSCS-2024-44)</li>
                <li>Muhammad Ahmad (NUM-BSCS-2024-45)</li>
                <li>Muhammad Ali (NUM-BSCS-2024-46)</li>
              </ul>
            </div>

          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
            <div>© 2026 DispensaryCare HealthTech. All Rights Reserved.</div>
            <div>Built with Python Django 5.1 & React 19 TypeScript</div>
          </div>

        </div>
      </footer>

    </div>
  );
};
