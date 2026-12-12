import React, { useState, useEffect, useCallback } from 'react';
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
  Navigation,
  Compass,
  Map as MapIcon,
  List,
} from 'lucide-react';
import apiClient from '../api/client';
import type { PharmacySummary } from '../types';
import { isPharmacyOpenNow } from '../utils/pharmacyHours';
import { PharmacyLocationMap } from './PharmacyLocationMap';

interface CustomerMarketplaceProps {
  onSelectPharmacy?: (pharmacy: PharmacySummary) => void;
}

export const CustomerMarketplace: React.FC<CustomerMarketplaceProps> = ({
  onSelectPharmacy
}) => {
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [selectedRadius, setSelectedRadius] = useState<number | 'ALL'>('ALL');
  const [openStatusFilter, setOpenStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [viewMode, setViewMode] = useState<'both' | 'map' | 'cards'>('both');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<number | null>(null);

  // Geolocation state
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'detecting' | 'granted' | 'denied'>('idle');
  const [geoErrorMsg, setGeoErrorMsg] = useState<string | null>(null);

  // Request browser geolocation
  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      setGeoErrorMsg('Geolocation is not supported by your browser.');
      return;
    }

    setGeoStatus('detecting');
    setGeoErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: parseFloat(position.coords.latitude.toFixed(6)),
          lng: parseFloat(position.coords.longitude.toFixed(6))
        };
        setUserCoords(coords);
        setGeoStatus('granted');
      },
      (err) => {
        console.warn('Geolocation error:', err.message);
        setGeoStatus('denied');
        if (err.code === err.PERMISSION_DENIED) {
          setGeoErrorMsg('Location access was denied. You can select your city manually below.');
        } else {
          setGeoErrorMsg('Unable to acquire GPS signal. Using manual city selection.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  // Auto-detect on mount
  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  // Fetch pharmacies with live proximity calculation
  const fetchPharmacies = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedCity !== 'ALL') {
        params.append('city', selectedCity);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }
      if (userCoords) {
        params.append('lat', userCoords.lat.toString());
        params.append('lng', userCoords.lng.toString());
      }
      if (selectedRadius !== 'ALL') {
        params.append('radius', selectedRadius.toString());
      }

      const queryString = params.toString() ? `?${params.toString()}` : '';
      const res = await apiClient.get<PharmacySummary[]>(`/pharmacies/public/${queryString}`);
      setPharmacies(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load verified pharmacies from marketplace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, [selectedCity, selectedRadius, userCoords]);

  // Handle manual coordinate simulation for testing / demo (Mianwali, Lahore, Islamabad)
  const setSimulatedLocation = (city: string, lat: number, lng: number) => {
    setUserCoords({ lat, lng });
    setSelectedCity(city);
    setGeoStatus('granted');
    setGeoErrorMsg(null);
  };

  const displayedPharmacies = pharmacies.filter((p) => {
    if (openStatusFilter === 'ALL') return true;
    const open = isPharmacyOpenNow(p.opening_time, p.closing_time);
    return openStatusFilter === 'OPEN' ? open : !open;
  });

  return (
    <div className="space-y-6">
      
      {/* Header & Location Status Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#159B72]/10 text-[#087653] border border-[#159B72]/20">
                Verified B2C Chemist Discovery
              </span>
              <span className="text-xs text-[#718096] flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 text-[#159B72] mr-1" />
                Regulated Drug Compliance
              </span>
            </div>
            <h2 className="text-xl font-black text-[#172B35] tracking-tight mt-1">
              Find Nearby Community Pharmacies
            </h2>
            <p className="text-xs text-[#718096]">
              Browse verified community chemists with live inventories, pickup counters, and cash delivery.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start md:self-auto">
            <button
              onClick={detectLocation}
              disabled={geoStatus === 'detecting'}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#159B72]/10 hover:bg-[#159B72]/20 text-[#087653] border border-[#159B72]/30 transition"
              title="Detect current GPS location"
            >
              <Navigation className={`w-3.5 h-3.5 ${geoStatus === 'detecting' ? 'animate-spin' : ''}`} />
              <span>{geoStatus === 'detecting' ? 'Detecting GPS...' : 'My GPS Location'}</span>
            </button>

            <button
              onClick={fetchPharmacies}
              disabled={loading}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#718096] hover:text-[#172B35] bg-slate-50 hover:bg-slate-100 border border-slate-200 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#159B72]' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* GPS Status Banner */}
        <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2.5">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${userCoords ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
            <div>
              {userCoords ? (
                <span className="font-semibold text-[#172B35]">
                  GPS Active: Sorting by proximity to ({userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)})
                </span>
              ) : geoStatus === 'denied' ? (
                <span className="text-slate-600">
                  {geoErrorMsg || 'GPS location not available. Using city filter.'}
                </span>
              ) : (
                <span className="text-slate-600">
                  Acquiring browser location to calculate nearest pharmacies...
                </span>
              )}
            </div>
          </div>

          {/* Quick Simulated City Pills for immediate demo/testing */}
          <div className="flex items-center space-x-1.5 shrink-0">
            <span className="text-[11px] text-slate-500 font-medium">Test As:</span>
            <button
              onClick={() => setSimulatedLocation('Mianwali', 32.5833, 71.5333)}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 hover:border-[#159B72] text-[#172B35] transition"
            >
              Mianwali DHQ
            </button>
            <button
              onClick={() => setSimulatedLocation('Lahore', 31.5204, 74.3587)}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 hover:border-[#159B72] text-[#172B35] transition"
            >
              Lahore
            </button>
            <button
              onClick={() => setSimulatedLocation('Islamabad', 33.6844, 73.0479)}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 hover:border-[#159B72] text-[#172B35] transition"
            >
              Islamabad
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-3">
          
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchPharmacies()}
              placeholder="Search by pharmacy name, street, or hospital vicinity..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#159B72]/30 focus:border-[#159B72] transition"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#159B72]/30 focus:border-[#159B72] transition font-medium text-[#172B35]"
            >
              <option value="ALL">All Available Cities</option>
              <option value="Mianwali">Mianwali</option>
              <option value="Lahore">Lahore</option>
              <option value="Islamabad">Islamabad</option>
              <option value="Rawalpindi">Rawalpindi</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedRadius === 'ALL' ? 'ALL' : selectedRadius}
              onChange={(e) => setSelectedRadius(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              disabled={!userCoords}
              className="w-full px-3 py-2.5 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#159B72]/30 focus:border-[#159B72] transition font-medium text-[#172B35] disabled:opacity-50"
              title={!userCoords ? 'Enable GPS to filter by radius' : 'Filter by radius'}
            >
              <option value="ALL">Any Distance</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
            </select>
          </div>

          {/* View Mode Toggle + Open Now / Closed Filter */}
          <div className="md:col-span-2 flex items-center bg-[#F7FAF9] border border-slate-200 rounded-xl p-1">
            <button
              onClick={() => setViewMode('both')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition ${
                viewMode === 'both' ? 'bg-[#159B72] text-white shadow-xs' : 'text-[#718096] hover:text-[#172B35]'
              }`}
              title="Split View: Map and List"
            >
              Split
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition ${
                viewMode === 'map' ? 'bg-[#159B72] text-white shadow-xs' : 'text-[#718096] hover:text-[#172B35]'
              }`}
              title="Map Only"
            >
              <MapIcon className="w-3.5 h-3.5 mx-auto" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition ${
                viewMode === 'cards' ? 'bg-[#159B72] text-white shadow-xs' : 'text-[#718096] hover:text-[#172B35]'
              }`}
              title="Cards List Only"
            >
              <List className="w-3.5 h-3.5 mx-auto" />
            </button>
          </div>

        </div>

        {/* Open Now / Closed Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-[#64748B]">Store Hours:</span>
            <div className="inline-flex bg-[#F7FAF9] border border-slate-200 rounded-xl p-0.5 font-bold">
              {(['ALL', 'OPEN', 'CLOSED'] as const).map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  onClick={() => setOpenStatusFilter(statusOpt)}
                  className={`px-3 py-1 rounded-lg text-xs transition ${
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
          Showing <strong className="text-[#172B35]">{displayedPharmacies.length}</strong> verified {displayedPharmacies.length === 1 ? 'pharmacy' : 'pharmacies'}
          {userCoords ? ' sorted by proximity' : ''}
        </span>
        <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
          Zero Fake Drugs Guarantee • Regulated Chemists Only
        </span>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#159B72] animate-spin mx-auto" />
          <p className="text-xs text-[#718096] font-medium">Connecting to live marketplace directory...</p>
        </div>
      ) : displayedPharmacies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="font-bold text-sm text-[#172B35]">No Verified Pharmacies Found</h4>
          <p className="text-xs text-[#718096] max-w-sm mx-auto">
            {searchQuery 
              ? `No pharmacies match "${searchQuery}". Try a different keyword or expand radius.` 
              : 'No verified pharmacies match your selected location, hours, and radius filters.'}
          </p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCity('ALL'); setSelectedRadius('ALL'); setOpenStatusFilter('ALL'); }}
            className="text-xs font-bold text-[#159B72] hover:underline"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* MAP VIEW (When active) */}
          {(viewMode === 'map' || viewMode === 'both') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-[#159B72]" />
                  <h3 className="font-bold text-sm text-[#172B35]">Interactive Chemist Proximity Map</h3>
                </div>
                <span className="text-[11px] text-[#718096]">
                  Click on any green pin to view pharmacy info & directions
                </span>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-200">
                <PharmacyLocationMap
                  centerLat={userCoords?.lat || (displayedPharmacies[0]?.latitude ? Number(displayedPharmacies[0].latitude) : 32.5833)}
                  centerLng={userCoords?.lng || (displayedPharmacies[0]?.longitude ? Number(displayedPharmacies[0].longitude) : 71.5333)}
                  zoom={userCoords ? 13 : 12}
                  pharmacies={displayedPharmacies}
                  userLocation={userCoords}
                  selectedPharmacyId={selectedPharmacyId}
                  onSelectPharmacy={(p) => {
                    setSelectedPharmacyId(p.id);
                    if (onSelectPharmacy) onSelectPharmacy(p);
                  }}
                  height={viewMode === 'map' ? '540px' : '380px'}
                />
              </div>
            </div>
          )}

          {/* CARDS LIST VIEW (When active) */}
          {(viewMode === 'cards' || viewMode === 'both') && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayedPharmacies.map((pharmacy) => {
                const isSelected = selectedPharmacyId === pharmacy.id;
                const directionsUrl = pharmacy.latitude && pharmacy.longitude 
                  ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pharmacy.name} ${pharmacy.address} ${pharmacy.city}`)}`;

                return (
                  <div 
                    key={pharmacy.id}
                    onClick={() => setSelectedPharmacyId(pharmacy.id)}
                    className={`bg-white rounded-2xl border transition p-5 flex flex-col justify-between space-y-4 cursor-pointer ${
                      isSelected 
                        ? 'border-[#159B72] ring-2 ring-[#159B72]/20 shadow-md' 
                        : 'border-slate-200 shadow-soft hover:shadow-card-hover'
                    }`}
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

                        {/* Proximity Distance Badge */}
                        {pharmacy.distance_text && (
                          <div className="shrink-0 flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-100 text-[#087653] text-[11px] font-bold">
                            <Navigation className="w-3 h-3 text-[#159B72]" />
                            <span>{pharmacy.distance_text}</span>
                          </div>
                        )}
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
                          <a 
                            href={`tel:${pharmacy.phone_number}`} 
                            onClick={(e) => e.stopPropagation()}
                            className="hover:text-[#159B72] transition"
                          >
                            {pharmacy.phone_number}
                          </a>
                        </div>
                      </div>

                      {/* Badges */}
                      <div className="pt-2 flex items-center space-x-2 text-[11px]">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-100">
                          <Truck className="w-3 h-3 mr-1" />
                          Home Delivery COD
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100">
                          Pickup Counter
                        </span>
                      </div>

                    </div>

                    {/* Action Buttons */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-semibold text-[#159B72] hover:text-[#087653] flex items-center space-x-1 transition"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Directions</span>
                        <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
                      </a>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onSelectPharmacy) {
                            onSelectPharmacy(pharmacy);
                          } else {
                            alert(`Connecting with ${pharmacy.name}. You can order medicines from this pharmacy in the Medicines tab!`);
                          }
                        }}
                        className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-semibold transition shadow-xs"
                      >
                        <span>View Chemist</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

    </div>
  );
};
