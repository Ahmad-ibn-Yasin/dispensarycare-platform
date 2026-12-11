import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Search, MapPin, ChevronDown, Pill, Check, X,
  ArrowRight, Package, Building2, Phone,
  ShoppingCart, AlertCircle, Compass
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface FindMedicinePageProps {
  initialQuery?: string;
  onOpenCustomerLogin: () => void;
  onOpenCart?: () => void;
}

interface PublicCategory {
  id: number;
  name: string;
  description: string;
  medicine_count: number;
}

interface PublicMedicine {
  id: number;
  name: string;
  generic_name: string;
  brand: string;
  strength: string;
  form: string;
  description: string;
  is_prescription_required: boolean;
  category: number | null;
  category_name: string;
  pharmacy_id: number;
  pharmacy_name: string;
  pharmacy_city: string;
  pharmacy_area: string;
  pharmacy_address: string;
  pharmacy_phone: string;
  pharmacy_license: string;
  total_available_stock: number;
  availability_status: 'AVAILABLE' | 'LIMITED_STOCK' | 'OUT_OF_STOCK';
  min_price: number;
  max_price: number;
  distance_km?: number | null;
  batches: Array<{
    id: number;
    batch_number: string;
    expiry_date: string;
    selling_price: string;
    available_stock: number;
  }>;
}

const POPULAR_MEDICINES = ['Panadol 500mg', 'Augmentin 625mg', 'Brufen 400mg', 'Risek 20mg', 'Glucophage 500mg', 'Flagyl 400mg'];
const CITIES = ['Mianwali', 'Lahore', 'Islamabad', 'Rawalpindi', 'Karachi', 'Peshawar'];

const StatusBadge: React.FC<{ status: PublicMedicine['availability_status'] }> = ({ status }) => {
  if (status === 'AVAILABLE') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-100">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      In Stock
    </span>
  );
  if (status === 'LIMITED_STOCK') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-100">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      Low Stock
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-100">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      Out of Stock
    </span>
  );
};

export const FindMedicinePage: React.FC<FindMedicinePageProps> = ({
  initialQuery = '',
  onOpenCustomerLogin,
  onOpenCart,
}) => {
  const { user } = useAuth();
  const { addToCart, totalItems } = useCart();

  const resolvedInitialQuery = useMemo(() => {
    if (initialQuery) return initialQuery;
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('search') || '';
    }
    return '';
  }, [initialQuery]);

  const [query, setQuery] = useState(resolvedInitialQuery);
  const queryRef = useRef(resolvedInitialQuery);
  const [city, setCity] = useState(() => user?.city || 'ALL');
  const [categoryId, setCategoryId] = useState('ALL');
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [didYouMean, setDidYouMean] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'detecting' | 'granted' | 'denied'>('idle');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [selectedMed, setSelectedMed] = useState<PublicMedicine | null>(null);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      return;
    }
    setGeoStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: parseFloat(pos.coords.latitude.toFixed(6)),
          lng: parseFloat(pos.coords.longitude.toFixed(6)),
        });
        setCity('ALL');
        setGeoStatus('granted');
      },
      () => setGeoStatus('denied'),
      { timeout: 7000 }
    );
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setDidYouMean([]);
      return;
    }
    const t = setTimeout(() => {
      apiClient
        .get('/inventory/suggestions/', { params: { q } })
        .then((res) => {
          setSuggestions(res.data?.suggestions || []);
          setDidYouMean(res.data?.did_you_mean || []);
        })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    queryRef.current = val;
  };

  // Fetch categories once
  useEffect(() => {
    apiClient.get('/inventory/categories/').then(res => {
      const data = res.data.results || res.data;
      if (Array.isArray(data)) setCategories(data);
    }).catch(() => {});
  }, []);

  const fetchMedicines = useCallback(async (overrideQuery?: string) => {
    const activeQuery = (overrideQuery !== undefined ? overrideQuery : queryRef.current).trim();
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      if (activeQuery) params.append('search', activeQuery);
      if (city !== 'ALL') params.append('city', city);
      if (categoryId !== 'ALL') params.append('category', categoryId);
      if (userCoords) {
        params.append('lat', String(userCoords.lat));
        params.append('lng', String(userCoords.lng));
      }
      const res = await apiClient.get(`/inventory/public-medicines/?${params.toString()}`);
      const data = res.data.results || res.data;
      if (Array.isArray(data)) setMedicines(data);
    } catch {
      setError('We could not load medicines right now. Please check your connection and try again.');
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  }, [city, categoryId, userCoords]);

  // Execute search on mount (with initialQuery) and whenever city or category changes
  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMedicines(query);
  };

  const handleAddToCart = (med: PublicMedicine) => {
    const batch = med.batches?.[0];
    if (!batch) { alert('No stock available for this medicine.'); return; }
    addToCart({
      medicineId: med.id,
      medicineName: `${med.name}${med.strength ? ` (${med.strength})` : ''}`,
      genericName: med.generic_name,
      brand: med.brand,
      strength: med.strength,
      pharmacyId: med.pharmacy_id,
      pharmacyName: med.pharmacy_name,
      pharmacyCity: med.pharmacy_city,
      pharmacyAddress: med.pharmacy_address,
      pharmacyPhone: med.pharmacy_phone,
      batchId: batch.id,
      batchNumber: batch.batch_number,
      price: parseFloat(batch.selling_price) || med.min_price || 0,
      maxStock: batch.available_stock || med.total_available_stock || 1,
    }, 1);
    setAddedNotice(med.name);
    setTimeout(() => setAddedNotice(null), 3000);
  };

  // Group medicines by name for comparison
  const sameMedListings = useMemo(() => {
    if (!selectedMed) return [];
    return medicines.filter(m =>
      m.name.toLowerCase().trim() === selectedMed.name.toLowerCase().trim() ||
      (m.generic_name.toLowerCase().trim() === selectedMed.generic_name.toLowerCase().trim() &&
       m.strength.toLowerCase().trim() === selectedMed.strength.toLowerCase().trim())
    );
  }, [selectedMed, medicines]);

  return (
    <div className="min-h-screen bg-[#F7FAF9] page-enter">

      {/* Add-to-cart toast */}
      {addedNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#172B35] text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border border-[#159B72]/30 animate-fade-in-up">
          <div className="w-7 h-7 rounded-full bg-[#159B72] flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold">"{addedNotice}" added to cart!</div>
            {onOpenCart && (
              <button onClick={onOpenCart} className="text-[11px] text-[#12A89D] hover:underline font-semibold">
                View cart ({totalItems} items) →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Page Header */}
      <section className="bg-gradient-to-b from-[#F0FDF8] to-[#F7FAF9] pt-10 pb-8 border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="badge-green mb-4">
              <Pill className="w-3.5 h-3.5" />
              Live Medicine Catalog
            </div>
            <h1 className="section-heading text-3xl sm:text-4xl mb-3">
              Find Your Medicine
            </h1>
            <p className="text-[#718096] text-sm leading-relaxed">
              Search real-time stock from verified pharmacies near you. Compare prices, check availability, and add to cart — all in one place.
            </p>
          </div>

          {/* Search form */}
          <form onSubmit={handleSearch} className="mt-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-3 flex flex-col sm:flex-row gap-2.5">
              {/* Medicine name with live suggestions */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  onChange={e => {
                    handleQueryChange(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search by name, brand or ingredient (e.g. Panadol, Paracetamol)"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-[#172B35] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#159B72] focus:bg-white transition"
                />
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onMouseDown={() => {
                          handleQueryChange(s);
                          setShowSuggestions(false);
                          fetchMedicines(s);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#172B35] hover:bg-[#F0FDF8] flex items-center gap-2 border-b border-slate-100 last:border-b-0"
                      >
                        <Search className="w-3.5 h-3.5 text-[#159B72]" />
                        <span>{s}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* GPS Near Me */}
              <button
                type="button"
                onClick={userCoords ? () => { setUserCoords(null); setGeoStatus('idle'); } : detectLocation}
                disabled={geoStatus === 'detecting'}
                className={`flex items-center gap-1.5 px-3.5 py-3 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                  geoStatus === 'granted'
                    ? 'border-[#159B72] bg-[#159B72]/8 text-[#087653]'
                    : 'border-slate-200 text-[#718096] hover:border-[#159B72] hover:text-[#159B72]'
                }`}
                title={userCoords ? 'Click to clear GPS filter' : 'Sort by nearest pharmacy'}
              >
                <Compass className={`w-4 h-4 ${geoStatus === 'detecting' ? 'animate-spin text-[#159B72]' : ''}`} />
                <span>{geoStatus === 'detecting' ? 'Locating...' : geoStatus === 'granted' ? 'Near Me ✓' : 'Near Me'}</span>
              </button>
              {/* City filter */}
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
              {/* Search button */}
              <button
                type="submit"
                className="btn-primary px-6 py-3 whitespace-nowrap rounded-xl"
              >
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>

            {/* Popular suggestions */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-xs text-slate-400 font-semibold">Common searches:</span>
              {POPULAR_MEDICINES.map(med => (
                <button
                  key={med}
                  type="button"
                  onClick={() => { handleQueryChange(med); fetchMedicines(med); }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#159B72] hover:text-[#087653] text-xs font-semibold text-[#718096] transition"
                >
                  {med}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#172B35]">Browse by Category</h2>
            {categoryId !== 'ALL' && (
              <button
                onClick={() => setCategoryId('ALL')}
                className="text-xs font-semibold text-[#159B72] hover:underline flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Clear filter
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCategoryId('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                categoryId === 'ALL'
                  ? 'bg-[#159B72] text-white shadow-brand'
                  : 'bg-white border border-slate-200 text-[#718096] hover:border-[#159B72] hover:text-[#087653]'
              }`}
            >
              All Medicines
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setCategoryId(String(cat.id))}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  categoryId === String(cat.id)
                    ? 'bg-[#159B72] text-white shadow-brand'
                    : 'bg-white border border-slate-200 text-[#718096] hover:border-[#159B72] hover:text-[#087653]'
                }`}
              >
                {cat.name}
                {cat.medicine_count > 0 && (
                  <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    categoryId === String(cat.id) ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {cat.medicine_count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Results */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        
        {error && !loading ? (
          /* Error state */
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-md mx-auto my-8 space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <h3 className="text-sm font-bold text-rose-900">Something went wrong</h3>
            <p className="text-xs text-rose-700">{error}</p>
            <button onClick={() => fetchMedicines()} className="btn-secondary text-xs">
              Try Again
            </button>
          </div>
        ) : loading ? (
          /* Skeleton loading */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <div className="skeleton h-4 w-3/4 rounded-lg" />
                <div className="skeleton h-3 w-1/2 rounded-lg" />
                <div className="skeleton h-8 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : medicines.length === 0 && hasSearched ? (
          /* Empty state */
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-slate-100 flex items-center justify-center">
              <Package className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-[#172B35] mb-2">No medicines found</h3>
            <p className="text-sm text-[#718096] mb-4 max-w-sm mx-auto">
              We couldn't find "{query || 'any medicines'}" right now. Try a different name, city, or category.
            </p>
            {didYouMean.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                <span className="text-xs font-semibold text-[#718096]">Did you mean:</span>
                {didYouMean.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => { handleQueryChange(d); fetchMedicines(d); }}
                    className="px-3 py-1.5 rounded-full bg-[#F0FDF8] border border-[#159B72]/30 text-xs font-bold text-[#087653] hover:bg-[#159B72]/15 transition"
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => { handleQueryChange(''); setCategoryId('ALL'); setCity('ALL'); fetchMedicines(''); }}
              className="btn-secondary text-sm"
            >
              Clear filters
            </button>
          </div>
        ) : medicines.length === 0 && !hasSearched ? (
          /* Prompt to search */
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-[#159B72]/10 flex items-center justify-center animate-float">
              <Search className="w-10 h-10 text-[#159B72]" />
            </div>
            <h3 className="text-lg font-bold text-[#172B35] mb-2">Search for a Medicine</h3>
            <p className="text-sm text-[#718096] max-w-sm mx-auto">
              Type a medicine name above, or pick a category to see what's available at pharmacies near you.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-[#718096]">
                Found <strong className="text-[#172B35]">{medicines.length}</strong> result{medicines.length !== 1 ? 's' : ''}
                {query && <> for "<strong className="text-[#172B35]">{query}</strong>"</>}
                {geoStatus === 'granted' && <span className="text-[#159B72] font-semibold ml-2">· Sorted nearest first</span>}
              </p>
              <button
                onClick={onOpenCustomerLogin}
                className="text-xs font-semibold text-[#159B72] hover:underline flex items-center gap-1 hidden sm:flex"
              >
                Already ordered? Track here <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {medicines.map((med, idx) => (
                <div
                  key={`${med.id}-${med.pharmacy_id}-${idx}`}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3 card-interactive shadow-soft group"
                >
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-[#172B35] text-sm leading-snug truncate">{med.name}</h3>
                      {med.generic_name && (
                        <p className="text-xs text-[#718096] truncate mt-0.5">{med.generic_name}</p>
                      )}
                    </div>
                    <StatusBadge status={med.availability_status} />
                  </div>

                  {/* Strength / Form / Prescription */}
                  <div className="flex flex-wrap gap-1.5">
                    {med.strength && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-semibold text-[#64748B]">{med.strength}</span>
                    )}
                    {med.form && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-semibold text-[#64748B]">{med.form}</span>
                    )}
                    {med.is_prescription_required && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-[10px] font-bold text-amber-700 border border-amber-100">Rx Required</span>
                    )}
                    {med.distance_km != null && (
                      <span className="px-2 py-0.5 rounded-lg bg-[#F0FDF8] text-[10px] font-bold text-[#087653] border border-[#159B72]/20">
                        {med.distance_km.toFixed(1)} km away
                      </span>
                    )}
                  </div>

                  {/* Pharmacy info */}
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="w-7 h-7 rounded-lg bg-[#159B72]/10 flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5 text-[#159B72]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#172B35] truncate">{med.pharmacy_name}</p>
                      <p className="text-[10px] text-[#718096] truncate">{med.pharmacy_area || med.pharmacy_city}</p>
                    </div>
                    <a
                      href={`tel:${med.pharmacy_phone}`}
                      onClick={e => e.stopPropagation()}
                      className="p-1.5 rounded-lg hover:bg-[#159B72]/10 text-[#159B72] transition shrink-0"
                      title={`Call ${med.pharmacy_name}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Price + action row */}
                  <div className="flex items-center justify-between gap-2 mt-auto">
                    <div>
                      <span className="text-xs text-[#718096]">Price</span>
                      <div className="text-base font-black text-[#172B35]">
                        {med.min_price > 0 ? (
                          med.min_price === med.max_price
                            ? `Rs. ${med.min_price.toFixed(0)}`
                            : `Rs. ${med.min_price.toFixed(0)}–${med.max_price.toFixed(0)}`
                        ) : (
                          <span className="text-sm text-[#718096]">Ask pharmacy</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedMed(selectedMed?.id === med.id ? null : med)}
                        className="px-3 py-2 rounded-xl border border-slate-200 hover:border-[#159B72] text-xs font-semibold text-[#718096] hover:text-[#159B72] transition"
                      >
                        Compare
                      </button>
                      <button
                        onClick={() => handleAddToCart(med)}
                        disabled={med.availability_status === 'OUT_OF_STOCK'}
                        className="px-3 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Price comparison modal */}
      {selectedMed && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
            <div className="bg-gradient-to-r from-[#172B35] to-[#1e3a4a] px-6 py-5 text-white flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base">{selectedMed.name}</h3>
                <p className="text-xs text-slate-300 mt-0.5">{selectedMed.generic_name} {selectedMed.strength && `· ${selectedMed.strength}`}</p>
              </div>
              <button
                onClick={() => setSelectedMed(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-3">
              <p className="text-xs font-semibold text-[#718096] uppercase tracking-wider">
                {sameMedListings.length} pharmacies carry this medicine
              </p>
              {sameMedListings.map((listing, i) => (
                <div key={i} className="border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-[#159B72]/40 transition">
                  <div>
                    <p className="text-sm font-bold text-[#172B35]">{listing.pharmacy_name}</p>
                    <p className="text-xs text-[#718096]">{listing.pharmacy_area || listing.pharmacy_city}</p>
                    <StatusBadge status={listing.availability_status} />
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-black text-[#172B35]">
                      Rs. {listing.min_price > 0 ? listing.min_price.toFixed(0) : '—'}
                    </p>
                    <button
                      onClick={() => { handleAddToCart(listing); setSelectedMed(null); }}
                      disabled={listing.availability_status === 'OUT_OF_STOCK'}
                      className="mt-1.5 px-3 py-1.5 rounded-lg bg-[#159B72] hover:bg-[#087653] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-bold transition"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
              {sameMedListings.length === 0 && (
                <p className="text-sm text-center text-[#718096] py-6">No other pharmacies found for this medicine.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
