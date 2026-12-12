import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, MapPin, Compass, ChevronDown, Building2,
  Phone, Clock, ArrowRight, List, Map as MapIcon,
  CheckCircle, ExternalLink
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { isPharmacyOpenNow } from '../utils/pharmacyHours';
import { PharmacyLocationMap } from './PharmacyLocationMap';
import type { PharmacySummary } from '../types';

interface FindPharmacyPageProps {
  onNavigate: (view: string) => void;
  onOpenRegisterPharmacy?: () => void;
}

const CITIES = ['Mianwali', 'Lahore', 'Islamabad', 'Rawalpindi', 'Karachi', 'Peshawar'];

function formatTime(time?: string) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

export const FindPharmacyPage: React.FC<FindPharmacyPageProps> = ({
  onNavigate,
  onOpenRegisterPharmacy,
}) => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(() => user?.city || 'ALL');
  const [area, setArea] = useState('ALL');
  const [radius, setRadius] = useState(0);
  const [openStatusFilter, setOpenStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'detecting' | 'granted' | 'denied'>('idle');

  // Detect GPS
  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) { setGeoStatus('denied'); return; }
    setGeoStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      pos => {
        setUserCoords({ lat: parseFloat(pos.coords.latitude.toFixed(6)), lng: parseFloat(pos.coords.longitude.toFixed(6)) });
        setCity('ALL');
        setGeoStatus('granted');
      },
      () => setGeoStatus('denied'),
      { timeout: 7000 }
    );
  }, []);

  const fetchPharmacies = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (city !== 'ALL') params.append('city', city);
      if (query.trim()) params.append('search', query.trim());
      if (area !== 'ALL') params.append('area', area);
      if (radius > 0) params.append('radius', String(radius));
      if (userCoords) {
        params.append('lat', String(userCoords.lat));
        params.append('lng', String(userCoords.lng));
      }
      const res = await apiClient.get(`/pharmacies/public/?${params.toString()}`);
      const data = res.data.results || res.data;
      if (Array.isArray(data)) {
        setPharmacies(data.filter(p => p.verification_status === 'APPROVED' && p.is_active));
      }
    } catch {
      setPharmacies([]);
    } finally {
      setLoading(false);
    }
  }, [city, query, area, radius, userCoords]);

  useEffect(() => { fetchPharmacies(); }, [userCoords, city, area, radius]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchPharmacies(); };

  const filteredPharmacies = pharmacies.filter((p) => {
    if (openStatusFilter === 'ALL') return true;
    const isOpen = isPharmacyOpenNow(p.opening_time, p.closing_time);
    return openStatusFilter === 'OPEN' ? isOpen : !isOpen;
  });

  return (
    <div className="min-h-screen bg-[#F7FAF9] page-enter">

      {/* Page Header */}
      <section className="bg-gradient-to-b from-[#F0FDF8] to-[#F7FAF9] pt-10 pb-8 border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="badge-green mb-4">
              <Building2 className="w-3.5 h-3.5" />
              Verified Pharmacies Near You
            </div>
            <h1 className="section-heading text-3xl sm:text-4xl mb-3">
              Find a Pharmacy
            </h1>
            <p className="text-[#718096] text-sm leading-relaxed">
              Discover licensed pharmacies in your area. View their address, phone number, opening hours, and get directions instantly.
            </p>
          </div>

          {/* Search form */}
          <form onSubmit={handleSearch} className="mt-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                {/* Pharmacy name */}
                <div className="relative flex-1">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search pharmacy name (e.g. Shaheen Chemist, Khyber Medical)"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-[#172B35] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#159B72] focus:bg-white transition"
                  />
                </div>
                {/* City */}
                <div className="relative w-full sm:w-40">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="w-full pl-9 pr-8 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-[#172B35] appearance-none focus:outline-none focus:ring-2 focus:ring-[#159B72] cursor-pointer"
                  >
                    <option value="ALL">All Cities</option>
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                {/* GPS */}
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={geoStatus === 'detecting'}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition whitespace-nowrap ${
                    geoStatus === 'granted'
                      ? 'border-[#159B72] bg-[#159B72]/8 text-[#087653]'
                      : 'border-slate-200 text-[#718096] hover:border-[#159B72] hover:text-[#159B72]'
                  }`}
                >
                  <Compass className={`w-4 h-4 ${geoStatus === 'detecting' ? 'animate-spin text-[#159B72]' : ''}`} />
                  <span className="hidden sm:inline">
                    {geoStatus === 'detecting' ? 'Locating...' : geoStatus === 'granted' ? 'Near Me ✓' : 'Near Me'}
                  </span>
                </button>
                {/* Search */}
                <button type="submit" className="btn-primary px-6 py-3 rounded-xl whitespace-nowrap">
                  <Search className="w-4 h-4" />
                  Search
                </button>
              </div>

              {/* Sub-filters row */}
              <div className="flex flex-wrap items-center gap-3 mt-2.5 pt-2.5 border-t border-slate-100">
                {/* Distance */}
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#718096] whitespace-nowrap">Distance:</label>
                  <select
                    value={radius}
                    onChange={e => setRadius(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#172B35] focus:outline-none focus:ring-1 focus:ring-[#159B72] cursor-pointer"
                  >
                    <option value={0}>Any distance</option>
                    <option value={5}>Within 5 km</option>
                    <option value={10}>Within 10 km</option>
                    <option value={25}>Within 25 km</option>
                  </select>
                </div>

                {/* Open Now / Closed Filter */}
                <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-xl p-0.5 text-xs font-bold">
                  {(['ALL', 'OPEN', 'CLOSED'] as const).map((statusOpt) => (
                    <button
                      key={statusOpt}
                      type="button"
                      onClick={() => setOpenStatusFilter(statusOpt)}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        openStatusFilter === statusOpt
                          ? statusOpt === 'CLOSED'
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#159B72] text-white'
                          : 'text-[#64748B] hover:text-[#172B35]'
                      }`}
                    >
                      {statusOpt === 'ALL' ? 'All' : statusOpt === 'OPEN' ? 'Open Now' : 'Closed'}
                    </button>
                  ))}
                </div>

                {/* List/Map toggle */}
                <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden ml-auto">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition ${
                      viewMode === 'list' ? 'bg-[#159B72] text-white' : 'text-[#718096] hover:bg-slate-50'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    List
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('map')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition ${
                      viewMode === 'map' ? 'bg-[#159B72] text-white' : 'text-[#718096] hover:bg-slate-50'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    Map
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Results */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16">

        {/* Count + status */}
        {!loading && filteredPharmacies.length > 0 && (
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm text-[#718096]">
              <strong className="text-[#172B35]">{filteredPharmacies.length}</strong> verified pharmacies found
              {geoStatus === 'granted' && <span className="text-[#159B72] ml-2">· Sorted by distance</span>}
            </p>
          </div>
        )}

        {/* Map view */}
        {viewMode === 'map' && (
          <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-soft mb-6" style={{ height: 420 }}>
            <PharmacyLocationMap pharmacies={filteredPharmacies} userLocation={userCoords} />
          </div>
        )}

        {/* Loading skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <div className="skeleton h-4 w-2/3 rounded-lg" />
                <div className="skeleton h-3 w-1/2 rounded-lg" />
                <div className="skeleton h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredPharmacies.length === 0 ? (
          /* Empty state */
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-slate-100 flex items-center justify-center">
              <Building2 className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-[#172B35] mb-2">No pharmacies found</h3>
            <p className="text-sm text-[#718096] mb-6 max-w-sm mx-auto">
              We didn't find any verified pharmacies matching your search. Try a different city or clear your filters.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => { setQuery(''); setCity('ALL'); setArea('ALL'); setRadius(0); setOpenStatusFilter('ALL'); fetchPharmacies(); }}
                className="btn-secondary text-sm"
              >
                Clear filters
              </button>
              {onOpenRegisterPharmacy && (
                <button onClick={onOpenRegisterPharmacy} className="btn-primary text-sm">
                  Register Your Pharmacy
                </button>
              )}
            </div>
          </div>
        ) : (
          /* List view */
          viewMode === 'list' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPharmacies.map(pharmacy => (
                <div
                  key={pharmacy.id}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-soft hover:border-[#159B72]/30 card-interactive p-5 flex flex-col gap-3"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#159B72]/15 to-[#12A89D]/15 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-[#159B72]" />
                      </div>
                      <div>
                        <h3 className="font-bold text-[#172B35] text-sm leading-snug">{pharmacy.name}</h3>
                        <div className="flex items-center gap-1 mt-0.5">
                          <CheckCircle className="w-3 h-3 text-[#159B72]" />
                          <span className="text-[10px] text-[#159B72] font-semibold">Verified & Licensed</span>
                        </div>
                      </div>
                    </div>
                    {pharmacy.distance_km != null && (
                      <span className="shrink-0 text-xs font-bold text-[#718096] bg-slate-100 px-2.5 py-1 rounded-full">
                        {pharmacy.distance_km < 1
                          ? `${(pharmacy.distance_km * 1000).toFixed(0)}m`
                          : `${pharmacy.distance_km.toFixed(1)} km`}
                      </span>
                    )}
                  </div>

                  {/* Info rows */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-start gap-2 text-[#718096]">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <span>{pharmacy.address}{pharmacy.area ? `, ${pharmacy.area}` : ''}, {pharmacy.city}</span>
                    </div>
                    {pharmacy.opening_time && pharmacy.closing_time && (
                      <div className="flex items-center gap-2 text-[#718096]">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{formatTime(pharmacy.opening_time)} – {formatTime(pharmacy.closing_time)}</span>
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 mt-auto pt-2 border-t border-slate-100">
                    <a
                      href={`tel:${pharmacy.phone_number}`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#159B72] hover:text-[#159B72] text-xs font-bold text-[#172B35] transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call
                    </a>
                    {pharmacy.latitude && pharmacy.longitude ? (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Directions
                      </a>
                    ) : (
                      <button
                        onClick={() => onNavigate('medicines')}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition"
                      >
                        Find Medicine
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </section>

      {/* CTA for pharmacy owners */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-gradient-to-r from-[#172B35] to-[#1e3a4a] rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
          <div>
            <h3 className="text-lg font-bold mb-1">Own a Pharmacy?</h3>
            <p className="text-sm text-slate-300">Get your pharmacy listed and reach customers looking for medicines near them.</p>
          </div>
          {onOpenRegisterPharmacy && (
            <button
              onClick={onOpenRegisterPharmacy}
              className="shrink-0 px-6 py-3 rounded-xl bg-[#159B72] hover:bg-[#12A89D] text-white text-sm font-bold transition shadow-brand whitespace-nowrap"
            >
              Register Your Pharmacy
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
