import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  MapPin, 
  Clock, 
  Phone, 
  Search, 
  ShieldCheck, 
  Truck, 
  RefreshCw, 
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Filter
} from 'lucide-react';
import apiClient from '../api/client';
import type { PharmacySummary } from '../types';

export const CustomerMarketplace: React.FC = () => {
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');

  const fetchPharmacies = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = selectedCity === 'ALL' 
        ? '/pharmacies/public/' 
        : `/pharmacies/public/?city=${encodeURIComponent(selectedCity)}`;
      const res = await apiClient.get<PharmacySummary[]>(url);
      setPharmacies(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load verified pharmacies from marketplace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, [selectedCity]);

  // Client-side text filter on name and address
  const filteredPharmacies = pharmacies.filter(p => {
    const q = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(q) || 
           p.address.toLowerCase().includes(q) || 
           p.city.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      
      {/* Header & Search Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#159B72]/10 text-[#087653] border border-[#159B72]/20">
                Verified B2C Marketplace
              </span>
              <span className="text-xs text-[#718096] flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 text-[#159B72] mr-1" />
                Regulated Drug Compliance
              </span>
            </div>
            <h2 className="text-xl font-black text-[#172B35] tracking-tight mt-1">
              Find Authentic Pharmacies & Compare Prices
            </h2>
            <p className="text-xs text-[#718096]">
              Browse verified community chemists with live inventories, pickup counters, and cash delivery.
            </p>
          </div>

          <button
            onClick={fetchPharmacies}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#718096] hover:text-[#172B35] bg-slate-50 hover:bg-slate-100 border border-slate-200 transition self-start md:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#159B72]' : ''}`} />
            <span>Refresh Directory</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-3">
          
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by pharmacy name, street, or hospital vicinity..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#159B72]/30 focus:border-[#159B72] transition"
            />
          </div>

          <div className="md:col-span-4 relative">
            <Filter className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 transform -translate-y-1/2" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#159B72]/30 focus:border-[#159B72] transition appearance-none font-medium text-[#172B35]"
            >
              <option value="ALL">All Available Cities</option>
              <option value="Mianwali">Mianwali</option>
              <option value="Lahore">Lahore</option>
              <option value="Islamabad">Islamabad</option>
              <option value="Rawalpindi">Rawalpindi</option>
            </select>
          </div>

        </div>
      </div>

      {/* Error Feedback */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Counter */}
      <div className="flex items-center justify-between text-xs text-[#718096] px-1">
        <span>
          Showing <strong className="text-[#172B35]">{filteredPharmacies.length}</strong> verified {filteredPharmacies.length === 1 ? 'pharmacy' : 'pharmacies'}
        </span>
        <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
          Zero Fake Drugs Guarantee
        </span>
      </div>

      {/* Pharmacy Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#159B72] animate-spin mx-auto" />
          <p className="text-xs text-[#718096] font-medium">Connecting to live marketplace directory...</p>
        </div>
      ) : filteredPharmacies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="font-bold text-sm text-[#172B35]">No Verified Pharmacies Found</h4>
          <p className="text-xs text-[#718096] max-w-sm mx-auto">
            {searchQuery 
              ? `No pharmacies match "${searchQuery}". Try a different keyword or reset filters.` 
              : 'No verified pharmacies are currently active in this city.'}
          </p>
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setSelectedCity('ALL'); }}
              className="text-xs font-bold text-[#159B72] hover:underline"
            >
              Clear Search Query
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPharmacies.map((pharmacy) => (
            <div 
              key={pharmacy.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-soft hover:shadow-card-hover transition p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                
                {/* Store Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#087653] to-[#159B72] text-white flex items-center justify-center font-bold shadow-xs">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <h4 className="font-bold text-sm text-[#172B35]">{pharmacy.name}</h4>
                        <span title="Drug License Verified">
                          <ShieldCheck className="w-4 h-4 text-[#159B72]" />
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                        License: {pharmacy.license_number}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Location & Contact Details */}
                <div className="space-y-2 pt-2 text-xs text-[#718096]">
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 text-[#159B72] shrink-0 mt-0.5" />
                    <span className="leading-tight text-[#172B35] font-medium">{pharmacy.address}, {pharmacy.city}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-[#12A89D] shrink-0" />
                    <span>{pharmacy.opening_time?.slice(0, 5) || '08:00'} - {pharmacy.closing_time?.slice(0, 5) || '23:30'}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-[#718096] shrink-0" />
                    <a href={`tel:${pharmacy.phone_number}`} className="hover:text-[#159B72] transition">
                      {pharmacy.phone_number}
                    </a>
                  </div>
                </div>

                {/* Badges */}
                <div className="pt-2 flex items-center space-x-2 text-[11px]">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-100">
                    <Truck className="w-3 h-3 mr-1" />
                    Home Delivery & COD
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100">
                    Pickup Counter
                  </span>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <a
                  href={`tel:${pharmacy.phone_number}`}
                  className="text-xs font-semibold text-[#718096] hover:text-[#172B35] flex items-center transition"
                >
                  <span>Call Store</span>
                  <ExternalLink className="w-3 h-3 ml-1" />
                </a>

                <button
                  onClick={() => alert(`Connecting with ${pharmacy.name}. Pharmacy order & prescription upload workflow will be active in Phase 3!`)}
                  className="flex items-center space-x-1 px-3.5 py-1.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-semibold transition shadow-xs"
                >
                  <span>Order Medication</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
};
