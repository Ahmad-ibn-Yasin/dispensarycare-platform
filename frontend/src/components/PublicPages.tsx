import React from 'react';
import { 
  Building2, 
  ShoppingBag, 
  ShieldCheck, 
  ArrowRight, 
  Pill, 
  MapPin, 
  Clock, 
  Activity, 
  TrendingUp, 
  Users, 
  FileText, 
  Truck, 
  Percent, 
  Award,
  Lock,
  Search,
  Receipt,
  Calendar,
  AlertTriangle,
  CreditCard,
  Layers
} from 'lucide-react';

interface PublicPageProps {
  onRegisterCustomer?: () => void;
  onRegisterPharmacy?: () => void;
  onNavigatePage?: (page: string) => void;
}

// ==============================================================================
// 1. ABOUT PAGE (PART 3 E)
// ==============================================================================
export const AboutPage: React.FC<PublicPageProps> = ({ 
  onRegisterPharmacy 
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/10 px-3 py-1 rounded-full border border-[#159B72]/20">
          Academic HealthTech Initiative
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
          About DispensaryCare
        </h1>
        <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
          An enterprise HealthTech SaaS and multi-pharmacy discovery platform conceived and engineered at Namal University Mianwali as a Semester 05 Entrepreneurship (ENT) Project.
        </p>
      </div>

      {/* Honest Academic Context Banner */}
      <div className="bg-[#F0FDF8] rounded-3xl p-6 sm:p-8 border border-[#159B72]/25 shadow-xs space-y-4">
        <div className="flex items-center space-x-2 text-[#087653] font-bold text-xs uppercase tracking-wider">
          <Award className="w-4 h-4" />
          <span>University Project Context & Current Development Stage</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-[#172B35]">
          Namal University Mianwali • Semester 05 ENT Project
        </h3>
        <p className="text-xs sm:text-sm text-[#718096] leading-relaxed">
          DispensaryCare is currently in its active initial development and pilot validation stage. We do not claim established commercial partnerships or large-scale market dominance; rather, our engineering focuses on delivering rigorous, auditable software adhering to international architectural standards for independent community pharmacies in Pakistan.
        </p>
        <div className="pt-2 flex flex-wrap gap-2 text-xs font-semibold text-[#172B35]">
          <span className="px-3 py-1 rounded-lg bg-white border border-slate-200">
            Ali Abbas (NUM-BSCS-2024-06)
          </span>
          <span className="px-3 py-1 rounded-lg bg-white border border-slate-200">
            Muhammad Ahmad (NUM-BSCS-2024-44)
          </span>
          <span className="px-3 py-1 rounded-lg bg-white border border-slate-200">
            Muhammad Ahmad (NUM-BSCS-2024-45)
          </span>
          <span className="px-3 py-1 rounded-lg bg-white border border-slate-200">
            Muhammad Ali (NUM-BSCS-2024-46)
          </span>
        </div>
      </div>

      {/* Problem, Vision, Mission Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* The Problem */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">The Problem</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Independent retail pharmacies struggle with manual bookkeeping, paper stock registers, unmonitored drug expiry losses, and untracked inventory shrinkage. Meanwhile, patients repeatedly travel between physical shops in search of critical prescribed medications.
          </p>
        </div>

        {/* Project Vision */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
            <Activity className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Project Vision</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            To digitally transform local healthcare ecosystems by providing neighborhood chemists with affordable enterprise ERP tools, ensuring zero drug wastage, and offering patients immediate visibility into authentic, regulated medicine supplies.
          </p>
        </div>

        {/* Project Mission */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Project Mission</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Bridge community pharmacies and consumers through a unified, regulatory-compliant platform: verified licenses, First-Expiry-First-Out batch tracking, and atomic inventory concurrency that prevents overselling.
          </p>
        </div>

      </div>

      {/* Two-Service Business Model Explanation */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-soft space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h3 className="text-xl sm:text-2xl font-black text-[#172B35]">
            The Two-Service Connected Business Model
          </h3>
          <p className="text-xs text-[#718096]">
            DispensaryCare does not operate standalone warehouses or sell drugs directly; it empowers local licensed chemists.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          
          <div className="p-6 rounded-2xl bg-[#F7FAF9] border border-slate-200/80 space-y-3">
            <div className="flex items-center space-x-2 text-[#087653] font-bold text-xs uppercase">
              <Building2 className="w-4 h-4" />
              <span>Service 1: B2B Subscription SaaS</span>
            </div>
            <h4 className="font-bold text-base text-[#172B35]">Pharmacy Management System</h4>
            <p className="text-xs text-[#718096] leading-relaxed">
              Provides independent pharmacy owners with digital tools: FEFO inventory, supplier purchase tracking, thermal POS receipt printing, multi-tier staff RBAC, and instant profit & loss statements.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#F7FAF9] border border-slate-200/80 space-y-3">
            <div className="flex items-center space-x-2 text-[#12A89D] font-bold text-xs uppercase">
              <ShoppingBag className="w-4 h-4" />
              <span>Service 2: B2C Discovery Marketplace</span>
            </div>
            <h4 className="font-bold text-base text-[#172B35]">Multi-Pharmacy Marketplace</h4>
            <p className="text-xs text-[#718096] leading-relaxed">
              Allows patients to locate verified neighborhood chemists via OpenStreetMap, compare transparent medicine prices, verify live stock availability, and place orders for counter pickup or cash on delivery.
            </p>
          </div>

        </div>
      </div>

      {/* University Project CTA */}
      <div className="text-center pt-2">
        <button
          onClick={onRegisterPharmacy}
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
        >
          <Building2 className="w-4 h-4" />
          <span>Apply to Pilot DispensaryCare at Your Pharmacy</span>
          <ArrowRight className="w-4 h-4 ml-1" />
        </button>
      </div>

    </div>
  );
};

// ==============================================================================
// 2. FOR PHARMACIES PAGE (PART 3 B - B2B SaaS)
// ==============================================================================
export const PharmacyPMSPage: React.FC<PublicPageProps> = ({ 
  onRegisterPharmacy 
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/10 px-3 py-1 rounded-full border border-[#159B72]/20">
          B2B Pharmacy Management SaaS
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
          Enterprise ERP Built for Independent Pharmacies
        </h1>
        <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
          Upgrade your dispensary with professional stock control, batch-level tracking, counter POS billing, supplier management, and automated financial accounting in one unified cloud system.
        </p>
        <div className="pt-2">
          <button
            onClick={onRegisterPharmacy}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-md shadow-[#159B72]/20 transition"
          >
            <Building2 className="w-4 h-4" />
            <span>Register Your Pharmacy</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>

      {/* Detailed Features Matrix matching requirements */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* 1. Independent Pharmacy Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
            <Building2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Independent Multi-Tenant Stores</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Every pharmacy operates in complete isolation with its own private database partition, store profile, operating hours, and location data.
          </p>
        </div>

        {/* 2. Medicine Inventory */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
            <Pill className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Comprehensive Medicine Catalog</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Manage brand names, generic formulations, strengths, therapeutic categories, and prescription requirements with custom low-stock alert thresholds.
          </p>
        </div>

        {/* 3. Stock In & Stock Out */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Stock Inward & Outward Tracking</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Log physical receiving from distributors (Stock In) and record damaged or expired stock removals (Stock Out) with full audit trails.
          </p>
        </div>

        {/* 4. Batch and Expiry Tracking */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">FEFO Batch & Expiry Tracking</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            First-Expiry-First-Out prioritization alerts staff to batches nearing expiry, preventing unsellable medication on shelves and eliminating capital write-offs.
          </p>
        </div>

        {/* 5. Supplier and Purchase Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
            <Truck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Suppliers & Purchase Invoicing</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Maintain authorized pharmaceutical distributors, track purchase orders, record invoice numbers, and auto-populate inventory upon receipt approval.
          </p>
        </div>

        {/* 6. Counter POS */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <Receipt className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Counter POS & Thermal Receipts</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Rapid checkout terminal supporting item search, instant discount calculations, cash handling, and print-ready thermal sales receipts.
          </p>
        </div>

        {/* 7. Sales Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Sales Management & Invoices</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Review detailed daily sales records, cashier breakdowns, customer invoices, and process customer product returns with automated restocking.
          </p>
        </div>

        {/* 8. Online Order Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Marketplace Order Fulfillment</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Receive incoming online orders from patients, accept to reserve batch stock, pack items, and coordinate pickup or local cash delivery.
          </p>
        </div>

        {/* 9. Employee Permissions */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Granular Employee Permissions</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Create employee accounts with role-based controls: authorize POS counter billing while keeping sensitive Profit & Loss reports strictly confidential.
          </p>
        </div>

        {/* 10. Expense Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center font-bold">
            <CreditCard className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Store Expense Tracking</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Log routine operating overhead including store rent, utility bills, staff payroll, and maintenance for comprehensive financial bookkeeping.
          </p>
        </div>

        {/* 11. Business Reports */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Real-time Financial P&L Reports</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Instantly compute Gross Profit (Revenue - COGS), net earnings after overhead deductions, and calculate active warehouse stock asset valuation.
          </p>
        </div>

        {/* 12. Subscription-Based Access */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Subscription-Based SaaS Tiers</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Affordable monthly and annual software access tiers tailored for independent retailers, avoiding heavy upfront licensing fees.
          </p>
        </div>

      </div>

      {/* Actual Live Dashboard Preview Callout */}
      <div className="bg-[#172B35] rounded-3xl p-8 text-white space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider">Live System Interface</span>
            <h3 className="text-2xl font-black">Demonstrated in Live Workspace</h3>
            <p className="text-xs text-slate-300 max-w-xl mt-1">
              All 17 operational modules are active in the DispensaryCare codebase. Sign in with demo credentials (<code className="text-[#12A89D]">owner_b</code>) to test live POS transactions and inventory deductions.
            </p>
          </div>
          <button
            onClick={onRegisterPharmacy}
            className="px-6 py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
          >
            Apply for Pharmacy Onboarding
          </button>
        </div>
      </div>

    </div>
  );
};

// ==============================================================================
// 3. MARKETPLACE PAGE (PART 3 C - B2C)
// ==============================================================================
export const MarketplacePage: React.FC<PublicPageProps> = ({ 
  onRegisterCustomer 
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold text-[#12A89D] uppercase tracking-wider bg-[#12A89D]/10 px-3 py-1 rounded-full border border-[#12A89D]/20">
          Consumer Medicine Discovery
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
          Find Genuine Medicines at Verified Local Pharmacies
        </h1>
        <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
          Search genuine prescription and OTC medications, check actual live stock on pharmacy shelves, compare prices, and order for rapid counter pickup or cash on delivery.
        </p>
        <div className="pt-2">
          <button
            onClick={onRegisterCustomer}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-md shadow-[#159B72]/20 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Open Customer Marketplace</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>

      {/* Feature Breakdown matching requirements */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Search Prescribed Medicines</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Search by brand trade name (e.g. Panadol, Augmentin, Brufen) or generic molecule (Paracetamol, Amoxicillin) across all registered chemists in your area.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Discover Verified Pharmacies</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Locate officially licensed neighborhood dispensaries with verified Drug Regulatory Authority (DRAP) credentials, contact phones, and operating hours.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
            <Percent className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Transparent Price Comparison</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Compare retail prices across multiple nearby stores to identify affordable options and select cost-effective generic alternatives.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Activity className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Live Shelf Availability</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Verify actual medicine availability before leaving home. Our atomic 4-state inventory prevents showing false or out-of-stock items.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <Receipt className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Order Placement & Cash Payment</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Place eligible orders with Cash on Handover. Choose between rapid store counter pickup or direct Cash on Delivery (COD). No credit card required.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#172B35]">Order Tracking & Purchase History</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            Follow the live status of your order from Pending to Accepted, Preparing, and Ready. Access full past purchase receipts in your customer dashboard.
          </p>
        </div>

      </div>

      {/* Prescription Compliance Notice */}
      <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start space-x-3 text-xs leading-relaxed">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-bold text-sm mb-1">Prescription Drug Safety & Regulatory Compliance</strong>
          Prescription-only medicines (Antibiotics, Controlled substances, Narcotic analgesics) require verification of a valid registered medical practitioner prescription upon counter collection or home delivery in compliance with DRAP regulations.
        </div>
      </div>

    </div>
  );
};

// ==============================================================================
// 4. HOW IT WORKS PAGE (PART 3 D - DUAL 6-STEP JOURNEYS)
// ==============================================================================
export const HowItWorksPage: React.FC<PublicPageProps> = ({ 
  onRegisterCustomer, 
  onRegisterPharmacy 
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/10 px-3 py-1 rounded-full border border-[#159B72]/20">
          Dual Operational Journeys
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172B35] tracking-tight">
          How DispensaryCare Operates
        </h1>
        <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
          A clear, transparent breakdown of both user journeys: from patient prescription search to pharmacy owner store management.
        </p>
      </div>

      {/* Side-by-Side Dual 6-Step Journeys */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* CUSTOMER JOURNEY (6 STEPS) */}
        <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-soft space-y-6">
          <div className="flex items-center space-x-3 pb-2 border-b border-slate-100">
            <div className="w-11 h-11 rounded-2xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-bold">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#172B35]">Customer Journey</h3>
              <p className="text-xs text-[#718096]">6 steps to authentic medicines and cash pickup</p>
            </div>
          </div>

          <div className="space-y-4 text-xs text-[#718096]">
            
            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#12A89D] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                1
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Create an Account</strong>
                Register with your basic name, email, phone number, and city to access personal order history.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#12A89D] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                2
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Search for Medicines</strong>
                Search by brand or generic name to see which community dispensaries have active stock.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#12A89D] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                3
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Select a Pharmacy</strong>
                Choose your preferred store based on distance, price comparison, opening hours, and verified status.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#12A89D] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                4
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Place an Eligible Order</strong>
                Add items to cart, select Counter Pickup or Cash on Delivery (COD), and submit with zero upfront online payment.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#12A89D] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                5
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Track the Order</strong>
                Watch live status updates as the pharmacy reviews, accepts, and packs your order in real time.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#12A89D] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                6
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Receive or Collect the Order</strong>
                Collect from the store counter or receive doorstep delivery, inspect packages, and hand over cash.
              </div>
            </div>

          </div>

          <button
            onClick={onRegisterCustomer}
            className="w-full py-2.5 rounded-xl bg-[#12A89D] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
          >
            Start as Customer
          </button>
        </div>

        {/* PHARMACY JOURNEY (6 STEPS) */}
        <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-soft space-y-6">
          <div className="flex items-center space-x-3 pb-2 border-b border-slate-100">
            <div className="w-11 h-11 rounded-2xl bg-[#159B72]/15 text-[#159B72] flex items-center justify-center font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#172B35]">Pharmacy Owner Journey</h3>
              <p className="text-xs text-[#718096]">6 steps from verification to digital sales ERP</p>
            </div>
          </div>

          <div className="space-y-4 text-xs text-[#718096]">
            
            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#159B72] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                1
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Register the Pharmacy</strong>
                Submit store details, contact phone, operating address, city, and daily opening hours.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#159B72] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                2
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Submit License Information</strong>
                Enter official Drug Sale License (DSL) registration number and upload certificate document for verification.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#159B72] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                3
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Complete Verification</strong>
                DispensaryCare Super Administrator reviews submitted documentation and approves platform activation.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#159B72] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                4
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Set Up the Pharmacy Profile</strong>
                Configure OpenStreetMap coordinates, assign employee cashier permissions, and set low-stock thresholds.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#159B72] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                5
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Manage Inventory and Sales</strong>
                Log inward stock with batch numbers and expiry dates; operate counter POS with instant thermal receipt generation.
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="w-6 h-6 rounded-full bg-[#159B72] text-white font-bold flex items-center justify-center shrink-0 text-xs">
                6
              </span>
              <div>
                <strong className="text-[#172B35] text-sm block">Receive and Process Online Orders</strong>
                Review customer orders; accepting automatically reserves batch stock without overselling risks.
              </div>
            </div>

          </div>

          <button
            onClick={onRegisterPharmacy}
            className="w-full py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
          >
            Register Pharmacy
          </button>
        </div>

      </div>

    </div>
  );
};
