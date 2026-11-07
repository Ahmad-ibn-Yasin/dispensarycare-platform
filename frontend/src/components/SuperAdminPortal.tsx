import React, { useState } from 'react';
import { 
  ShieldCheck, 
  CheckCircle2
} from 'lucide-react';
import { AdminVerificationDashboard } from './AdminVerificationDashboard';

interface SuperAdminPortalProps {
  currentSection?: string;
  onSelectSection?: (section: string) => void;
}

export const SuperAdminPortal: React.FC<SuperAdminPortalProps> = ({ 
  currentSection = 'overview', 
  onSelectSection 
}) => {
  const [activeTab, setActiveTab] = useState<string>(currentSection);

  React.useEffect(() => {
    if (currentSection) setActiveTab(currentSection);
  }, [currentSection]);

  const selectTab = (tab: string) => {
    setActiveTab(tab);
    if (onSelectSection) onSelectSection(tab);
  };

  return (
    <div className="space-y-6">
      
      {/* Super Admin Top Governance Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black text-[#172B35]">Super Administrator Portal</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  Platform Governance
                </span>
              </div>
              <p className="text-xs text-[#718096]">
                Drug Regulatory Authority compliance, license verification, customer moderation & SaaS oversight.
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 self-start sm:self-auto flex items-center">
            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse" />
            <span>Platform Core & DRAP Gate Online</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-3 text-xs font-semibold">
          {[
            { id: 'overview', label: 'Platform Overview' },
            { id: 'applications', label: 'Pharmacy Applications (Live API)' },
            { id: 'pharmacies', label: 'Registered Pharmacies' },
            { id: 'customers', label: 'Customers Directory' },
            { id: 'subscriptions', label: 'SaaS Subscriptions' },
            { id: 'reviews', label: 'Reviews Moderation' },
            { id: 'complaints', label: 'Complaints & Disputes' },
            { id: 'reports', label: 'Platform Reports' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition ${
                activeTab === tab.id ? 'bg-[#172B35] text-white font-bold shadow-xs' : 'text-[#718096] hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Pending Applications</span>
              <div className="text-3xl font-black text-amber-600">1 Pending</div>
              <button onClick={() => selectTab('applications')} className="text-[11px] text-[#159B72] font-semibold hover:underline">
                Review Al-Rehman Medicose →
              </button>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Approved Pharmacies</span>
              <div className="text-3xl font-black text-[#159B72]">1 Active</div>
              <span className="text-[11px] text-[#718096]">Shaheen Chemist (Mianwali)</span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Registered Customers</span>
              <div className="text-3xl font-black text-[#172B35]">42 Users</div>
              <span className="text-[11px] text-[#718096]">Active in Mianwali & Lahore</span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">System Reliability</span>
              <div className="text-3xl font-black text-emerald-600">99.98%</div>
              <span className="text-[11px] text-[#718096]">REST API / PostgreSQL</span>
            </div>
          </div>

          {/* Quick Applications Review Box */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#172B35]">Urgent Drug License Approvals</h3>
                <p className="text-xs text-[#718096]">Community chemists awaiting regulatory authorization.</p>
              </div>
              <button onClick={() => selectTab('applications')} className="text-xs font-bold text-[#159B72] hover:underline">
                Open Full Review Center →
              </button>
            </div>

            <AdminVerificationDashboard />
          </div>
        </div>
      )}

      {/* 2. PHARMACY APPLICATIONS (Full Live API View) */}
      {activeTab === 'applications' && (
        <AdminVerificationDashboard />
      )}

      {/* 3. REGISTERED PHARMACIES */}
      {activeTab === 'pharmacies' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Registered Platform Pharmacies</h3>
              <p className="text-xs text-[#718096]">Directory of all onboarding and verified chemist stores.</p>
            </div>
            <span className="text-xs text-[#718096]">2 Total Pharmacies</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-sm text-[#172B35]">Shaheen Chemist</h4>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    APPROVED & ACTIVE
                  </span>
                </div>
                <span className="text-[#718096]">Lic: REG-PHARM-2026-B • Owner: owner_b • DHQ Hospital Road, Mianwali</span>
              </div>
              <span className="text-xs font-semibold text-emerald-700">Marketplace Visible</span>
            </div>

            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/30 flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-sm text-[#172B35]">Al-Rehman Medicose</h4>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                    PENDING VERIFICATION
                  </span>
                </div>
                <span className="text-[#718096]">Lic: REG-PHARM-2026-A • Owner: owner_a • PAF Road, Mianwali</span>
              </div>
              <button
                onClick={() => selectTab('applications')}
                className="px-3 py-1 bg-amber-600 text-white rounded-lg font-bold text-xs"
              >
                Review License
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. CUSTOMERS DIRECTORY */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <h3 className="font-bold text-base text-[#172B35]">Registered Customers Directory</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {[
              { username: 'regular_customer', name: 'Regular Customer', email: 'customer@dispensarycare.com', phone: '+92 300 1234567', city: 'Mianwali', orders: 2 },
              { username: 'zahid_khan', name: 'Zahid Khan', email: 'zahid@example.com', phone: '+92 301 9988776', city: 'Mianwali', orders: 1 },
              { username: 'amina_bibi', name: 'Amina Bibi', email: 'amina@example.com', phone: '+92 302 4433221', city: 'Lahore', orders: 4 }
            ].map((c, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center">
                <div>
                  <h4 className="font-bold text-[#172B35]">{c.name} (@{c.username})</h4>
                  <span className="text-[#718096]">{c.email} • {c.phone} • {c.city}</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  {c.orders} Lifetime Orders
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. SAAS SUBSCRIPTIONS */}
      {activeTab === 'subscriptions' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-[#172B35]">Pharmacy SaaS Subscriptions</h3>
            <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold">
              MRR: Rs 15,000 / mo
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 flex justify-between items-center bg-[#F7FAF9]">
              <div>
                <h4 className="font-bold text-[#172B35]">Shaheen Chemist</h4>
                <span className="text-[#718096]">Tier: Professional Chemist • Rs 5,000/mo • Renews: Dec 01, 2026</span>
              </div>
              <span className="font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">Active</span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 flex justify-between items-center bg-[#F7FAF9]">
              <div>
                <h4 className="font-bold text-[#172B35]">Al-Rehman Medicose</h4>
                <span className="text-[#718096]">Tier: Starter Plan • Free Trial (Awaiting License Approval)</span>
              </div>
              <span className="font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">Trial</span>
            </div>
          </div>
        </div>
      )}

      {/* 6. REVIEWS MODERATION */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <h3 className="font-bold text-base text-[#172B35]">Customer Reviews Moderation Queue</h3>
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 bg-[#F7FAF9] space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#172B35]">Shaheen Chemist</span>
                  <div className="flex items-center text-amber-500 text-[10px]">★★★★★</div>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Verified Purchase
                </span>
              </div>
              <p className="text-[#718096]">"Quick counter pickup for Panadol Extra and Augmentin. Correct batch numbers with 2027 expiry."</p>
              <span className="text-[10px] text-slate-400 block">— by @regular_customer on 2026-11-03</span>
            </div>
          </div>
        </div>
      )}

      {/* 7. COMPLAINTS & DISPUTES */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <h3 className="font-bold text-base text-[#172B35]">Customer & Chemist Issue Tickets</h3>
          <div className="p-4 rounded-xl border border-slate-200 bg-[#F7FAF9] text-xs text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <h4 className="font-bold text-sm text-[#172B35]">Zero Open Dispute Tickets</h4>
            <p className="text-[#718096]">All patient fulfillment issues have been resolved cleanly with zero escalated claims.</p>
          </div>
        </div>
      )}

      {/* 8. PLATFORM REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <h3 className="font-bold text-base text-[#172B35]">Platform-Wide Growth & Regulatory Compliance Audit</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F7FAF9] border border-slate-200">
              <span className="text-[10px] font-bold text-[#718096] uppercase">Monthly Platform Volume</span>
              <div className="text-xl font-black text-[#172B35]">Rs 2,890,000</div>
            </div>
            <div className="p-4 rounded-xl bg-[#F7FAF9] border border-slate-200">
              <span className="text-[10px] font-bold text-[#718096] uppercase">Verified Drug Rate</span>
              <div className="text-xl font-black text-emerald-600">100%</div>
            </div>
            <div className="p-4 rounded-xl bg-[#F7FAF9] border border-slate-200">
              <span className="text-[10px] font-bold text-[#718096] uppercase">Active Chemists</span>
              <div className="text-xl font-black text-[#12A89D]">Mianwali Zone</div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
