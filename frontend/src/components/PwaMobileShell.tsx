import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Home,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  Package,
  Phone,
  Pill,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { AuthModal } from './AuthModal';
import { CartDrawer } from './CartDrawer';
import { DashboardLayout } from './DashboardLayout';
import { BrandLogo } from './Navbar';
import type { PharmacySummary, User } from '../types';

interface PublicMedicine {
  id: number;
  name: string;
  generic_name?: string;
  brand?: string;
  strength?: string;
  form?: string;
  description?: string;
  is_prescription_required?: boolean;
  pharmacy_id: number;
  pharmacy_name: string;
  pharmacy_city: string;
  pharmacy_area?: string;
  pharmacy_address?: string;
  pharmacy_phone?: string;
  distance_km?: number | null;
  category_name?: string | null;
  available_stock: number;
  selling_price: number | string | null;
  nearest_batch_id?: number | null;
  nearest_batch_number?: string | null;
}

interface MedicineCategory {
  id: number;
  name: string;
}

interface OrderRecord {
  id: number;
  order_number?: string;
  pharmacy_name?: string;
  status: string;
  order_type?: string;
  payment_method?: string;
  total_amount: number | string;
  created_at: string;
  items?: Array<{ id: number; medicine_name: string; quantity: number; unit_price: number | string }>;
}

type CustomerTab = 'home' | 'search' | 'pharmacies' | 'orders' | 'profile';

const PAKISTAN_CITIES = ['ALL', 'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta'];

export const PwaMobileShell: React.FC = () => {
  const { user, role, isAuthenticated, login, logout } = useAuth();
  const { addToCart, totalItems } = useCart();

  // Auth screen state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'register_customer' | 'register_pharmacy'>('register_customer');

  // Navigation & overlay state
  const [activeTab, setActiveTab] = useState<CustomerTab>('home');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<PublicMedicine | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Location & catalog state
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locNotice, setLocNotice] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>(() => user?.city || 'ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [didYouMean, setDidYouMean] = useState<string[]>([]);

  const [categories, setCategories] = useState<MedicineCategory[]>([]);
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const detectGps = useCallback(() => {
    if (!navigator.geolocation) {
      setLocNotice('Location is unavailable on this device. Using saved/selected city.');
      return;
    }
    setLocLoading(true);
    setLocNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSelectedCity('ALL');
        setLocLoading(false);
      },
      () => {
        setLocLoading(false);
        setLocNotice('Location permission denied. Showing results by city.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }, []);

  useEffect(() => {
    if (isAuthenticated && role === 'CUSTOMER') {
      detectGps();
    }
  }, [isAuthenticated, role, detectGps]);

  const loadCatalog = useCallback(async () => {
    if (!isAuthenticated || role !== 'CUSTOMER') return;
    setCatalogLoading(true);
    setDataError(null);
    try {
      const medParams: Record<string, string | number> = {};
      if (searchQuery.trim()) medParams.search = searchQuery.trim();
      if (selectedCategory) medParams.category = selectedCategory;
      if (coords) {
        medParams.lat = coords.lat;
        medParams.lng = coords.lng;
      } else if (selectedCity && selectedCity !== 'ALL') {
        medParams.city = selectedCity;
      }

      const pharmParams: Record<string, string | number> = {};
      if (coords) {
        pharmParams.lat = coords.lat;
        pharmParams.lng = coords.lng;
      } else if (selectedCity && selectedCity !== 'ALL') {
        pharmParams.city = selectedCity;
      }

      const [catsRes, medsRes, pharmsRes] = await Promise.all([
        apiClient.get('/inventory/categories/'),
        apiClient.get('/inventory/public-medicines/', { params: medParams }),
        apiClient.get('/pharmacies/public/', { params: pharmParams }),
      ]);
      setCategories(Array.isArray(catsRes.data) ? catsRes.data : catsRes.data?.results || []);
      setMedicines(Array.isArray(medsRes.data) ? medsRes.data : medsRes.data?.results || []);
      setPharmacies(Array.isArray(pharmsRes.data) ? pharmsRes.data : pharmsRes.data?.results || []);
    } catch {
      setDataError('Could not load medicines and pharmacies. Please check your connection.');
    } finally {
      setCatalogLoading(false);
    }
  }, [isAuthenticated, role, searchQuery, selectedCategory, coords, selectedCity]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const q = searchQuery.trim();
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
  }, [searchQuery]);

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated || role !== 'CUSTOMER') return;
    setOrdersLoading(true);
    try {
      const res = await apiClient.get('/orders/');
      setOrders(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [isAuthenticated, role]);

  useEffect(() => {
    if (activeTab === 'orders') {
      loadOrders();
    }
  }, [activeTab, loadOrders]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!email.trim() || !password) {
      setAuthError('Please enter your email address and password.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await apiClient.post('/auth/login/', {
        email: email.trim().toLowerCase(),
        password,
      });
      const userData: User = res.data.user;
      login({ access: res.data.access, refresh: res.data.refresh }, userData);
      if (userData.city) {
        setSelectedCity(userData.city);
      }
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string; error?: string } } })?.response?.data?.detail ||
        (err as { response?: { data?: { detail?: string; error?: string } } })?.response?.data?.error;
      setAuthError(detail || 'We could not sign you in. Please check your email address and password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddMedicine = (med: PublicMedicine) => {
    if (!med.nearest_batch_id || med.selling_price === null || med.available_stock <= 0) {
      showToast('This medicine is currently out of stock.');
      return;
    }
    addToCart(
      {
        medicineId: med.id,
        medicineName: med.name,
        genericName: med.generic_name,
        brand: med.brand,
        strength: med.strength,
        pharmacyId: med.pharmacy_id,
        pharmacyName: med.pharmacy_name,
        pharmacyCity: med.pharmacy_city,
        pharmacyAddress: med.pharmacy_address,
        pharmacyPhone: med.pharmacy_phone,
        batchId: med.nearest_batch_id,
        batchNumber: med.nearest_batch_number || undefined,
        price: Number(med.selling_price),
        maxStock: med.available_stock,
      },
      1
    );
    showToast(`Added ${med.name} to cart`);
  };

  // 1. Unauthenticated Mobile Login Screen (matches Expo APK LoginScreen)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F7FAF9] flex flex-col justify-between px-5 py-8 max-w-md mx-auto">
        <div>
          <div className="flex justify-center mb-6 pt-2">
            <BrandLogo />
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80">
            <h1 className="text-xl font-extrabold text-[#172B35] mb-1">Welcome Back</h1>
            <p className="text-xs text-[#718096] mb-5">
              Sign in with your email address and password to access DispensaryCare.
            </p>

            {authError && (
              <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F7FAF9] text-sm text-[#172B35] outline-none focus:border-[#159B72]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F7FAF9] text-sm text-[#172B35] outline-none focus:border-[#159B72]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{authLoading ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-center space-y-2">
              <p className="text-xs text-[#718096]">Don&apos;t have an account?</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalTab('register_customer');
                    setAuthModalOpen(true);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#E8F7F2] text-[#087653] font-bold text-xs"
                >
                  Customer Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalTab('register_pharmacy');
                    setAuthModalOpen(true);
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-100 text-[#172B35] font-bold text-xs"
                >
                  Pharmacy Sign Up
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-6">
          <a href="/?pwa=0" className="text-xs font-semibold text-[#159B72] hover:underline">
            Switch to Full Website View
          </a>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialTab={authModalTab}
        />
      </div>
    );
  }

  // 2. Super Admin restriction (matches Expo APK: website-only)
  if (role === 'SUPERADMIN') {
    return (
      <div className="min-h-screen bg-[#F7FAF9] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-extrabold text-[#172B35] mb-2">Admin Portal is Website-Only</h2>
        <p className="text-sm text-[#718096] mb-6">
          For security, Super Admin tools are only available in the full web admin portal.
        </p>
        <div className="flex flex-col gap-2.5 w-full">
          <a
            href="/?pwa=0"
            className="w-full py-3 rounded-xl bg-[#159B72] text-white font-bold text-sm"
          >
            Open Full Website
          </a>
          <button
            type="button"
            onClick={logout}
            className="w-full py-3 rounded-xl bg-white border border-slate-200 text-[#172B35] font-bold text-sm"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // 3. Pharmacy Owner / Employee mobile shell (reuses DashboardLayout)
  if (role === 'PHARMACY_OWNER' || role === 'PHARMACY_EMPLOYEE') {
    return (
      <div className="min-h-screen bg-[#F7FAF9]">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <a href="/?pwa=0" className="text-xs font-bold text-[#159B72]">
              Web View
            </a>
            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-xl bg-slate-100 text-[#172B35]"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
        <DashboardLayout
          onNavigateHome={() => {
            window.location.href = '/?pwa=0';
          }}
        />
      </div>
    );
  }

  // 4. Customer Mobile App Interface (matches Expo APK CustomerTabs)
  const firstName = user?.first_name || user?.email?.split('@')[0] || 'Customer';

  return (
    <div className="min-h-screen bg-[#F7FAF9] pb-20 max-w-md mx-auto relative shadow-sm">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-20 bg-[#F7FAF9]/95 backdrop-blur px-4 py-3 flex items-center justify-between border-b border-slate-200/60">
        <BrandLogo />
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#087653] shadow-xs"
          aria-label="Open cart"
        >
          <ShoppingCart className="w-5 h-5" />
          {totalItems > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-[#159B72] text-white text-[10px] font-bold flex items-center justify-center px-1">
              {totalItems}
            </span>
          )}
        </button>
      </header>

      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#172B35] text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#12A89A]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <main className="px-4 pt-3 space-y-4">
        {activeTab === 'home' && (
          <>
            {/* Branded Hero Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0E3A5D] via-[#159B72] to-[#087653] p-4 text-white shadow-md">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-emerald-100">Hello, {firstName}</span>
                <button
                  type="button"
                  onClick={detectGps}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold text-white"
                >
                  <MapPin className="w-3 h-3 text-emerald-200" />
                  <span>{coords ? 'Near You' : selectedCity === 'ALL' ? 'All Cities' : selectedCity}</span>
                </button>
              </div>
              <h2 className="text-lg font-extrabold leading-snug mb-3">
                Find Verified Medicines Nearby
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setActiveTab('search');
                }}
                className="flex items-center gap-2 bg-white rounded-2xl px-3 py-2 text-[#172B35]"
              >
                <Search className="w-4 h-4 text-[#718096] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Panadol, Augmentin, generic..."
                  className="w-full text-xs bg-transparent outline-none"
                />
              </form>
            </div>

            {locNotice && (
              <div className="text-[11px] text-[#087653] bg-[#E8F7F2] px-3 py-2 rounded-xl border border-[#159B72]/20">
                {locNotice}
              </div>
            )}

            {/* Categories */}
            {categories.length > 0 && (
              <div>
                <h3 className="text-sm font-extrabold text-[#172B35] mb-2">Categories</h3>
                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border ${
                      selectedCategory === null
                        ? 'bg-[#159B72] text-white border-[#159B72]'
                        : 'bg-white text-[#172B35] border-slate-200'
                    }`}
                  >
                    All
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setActiveTab('search');
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border ${
                        selectedCategory === cat.id
                          ? 'bg-[#159B72] text-white border-[#159B72]'
                          : 'bg-white text-[#172B35] border-slate-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Nearby Pharmacies Preview */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-extrabold text-[#172B35]">Verified Pharmacies Nearby</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('pharmacies')}
                  className="text-xs font-bold text-[#159B72]"
                >
                  See All
                </button>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {pharmacies.slice(0, 6).map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setActiveTab('pharmacies')}
                    className="min-w-[185px] text-left bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs shrink-0"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-[#172B35] truncate">{ph.name}</span>
                      {ph.distance_km != null && (
                        <span className="text-[10px] font-bold text-[#087653] bg-[#E8F7F2] px-1.5 py-0.5 rounded-full">
                          {ph.distance_km} km
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#718096] truncate">
                      {ph.area ? `${ph.area}, ` : ''}
                      {ph.city}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Available Medicines */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-extrabold text-[#172B35]">Available Medicines</h3>
                <button
                  type="button"
                  onClick={loadCatalog}
                  className="text-xs font-bold text-[#159B72] inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Refresh
                </button>
              </div>

              {catalogLoading ? (
                <div className="py-10 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#159B72]" />
                </div>
              ) : dataError ? (
                <div className="p-4 rounded-2xl bg-red-50 text-xs text-red-700">{dataError}</div>
              ) : (
                <div className="space-y-2.5">
                  {medicines.slice(0, 12).map((med) => (
                    <div
                      key={med.id}
                      className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedMedicine(med)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-extrabold text-[#172B35] truncate">{med.name}</span>
                          {med.strength && (
                            <span className="text-[10px] font-bold text-[#718096]">{med.strength}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#718096] truncate">
                          {med.pharmacy_name} • {med.pharmacy_city}
                          {med.distance_km != null ? ` (${med.distance_km} km)` : ''}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-extrabold text-[#087653]">
                            {med.selling_price != null ? `Rs. ${med.selling_price}` : 'Unavailable'}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              med.available_stock > 0
                                ? 'bg-[#ECFDF5] text-[#087653]'
                                : 'bg-red-50 text-red-600'
                            }`}
                          >
                            {med.available_stock > 0 ? `${med.available_stock} in stock` : 'Out of stock'}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={med.available_stock <= 0 || med.selling_price === null}
                        onClick={() => handleAddMedicine(med)}
                        className="w-9 h-9 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white flex items-center justify-center shrink-0 disabled:opacity-40"
                        aria-label={`Add ${med.name} to cart`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'search' && (
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-[#172B35]">Search Medicines</h2>
            <div className="relative">
              <div className="flex items-center gap-2 bg-white rounded-2xl px-3.5 py-2.5 border border-slate-200">
                <Search className="w-4 h-4 text-[#718096]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type medicine or generic name..."
                  className="w-full text-sm text-[#172B35] outline-none bg-transparent"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')}>
                    <X className="w-4 h-4 text-[#718096]" />
                  </button>
                )}
              </div>

              {(suggestions.length > 0 || didYouMean.length > 0) && searchQuery.trim().length >= 2 && (
                <div className="mt-1.5 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSearchQuery(s)}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#172B35] hover:bg-[#F0FDF8] border-b border-slate-100 last:border-b-0 flex items-center gap-2"
                    >
                      <Search className="w-3.5 h-3.5 text-[#159B72]" />
                      {s}
                    </button>
                  ))}
                  {suggestions.length === 0 && didYouMean.length > 0 && (
                    <div className="px-3.5 py-2 text-xs text-[#718096] flex flex-wrap items-center gap-1.5">
                      <span>Did you mean:</span>
                      {didYouMean.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSearchQuery(d)}
                          className="px-2 py-0.5 rounded-full bg-[#E8F7F2] text-[#087653] font-bold"
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={detectGps}
                className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 ${
                  coords ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-200 text-[#172B35]'
                }`}
              >
                <Navigation className="w-3 h-3" />
                {locLoading ? 'Locating...' : 'Near Me'}
              </button>
              {PAKISTAN_CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCoords(null);
                    setSelectedCity(c);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                    !coords && selectedCity === c
                      ? 'bg-[#172B35] text-white'
                      : 'bg-white border border-slate-200 text-[#718096]'
                  }`}
                >
                  {c === 'ALL' ? 'All Cities' : c}
                </button>
              ))}
            </div>

            {catalogLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#159B72]" />
              </div>
            ) : medicines.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-slate-200">
                <Pill className="w-8 h-8 text-[#718096] mx-auto mb-2 opacity-60" />
                <p className="text-sm font-bold text-[#172B35]">No medicines found</p>
                <p className="text-xs text-[#718096] mt-1">Try another spelling or switch city.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {medicines.map((med) => (
                  <div
                    key={med.id}
                    className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedMedicine(med)}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-sm font-extrabold text-[#172B35] truncate">{med.name}</p>
                      <p className="text-[11px] text-[#718096] truncate">
                        {med.pharmacy_name} • {med.pharmacy_city}
                        {med.distance_km != null ? ` (${med.distance_km} km)` : ''}
                      </p>
                      <p className="text-xs font-extrabold text-[#087653] mt-1">
                        {med.selling_price != null ? `Rs. ${med.selling_price}` : 'Out of stock'}
                      </p>
                    </button>
                    <button
                      type="button"
                      disabled={med.available_stock <= 0 || med.selling_price === null}
                      onClick={() => handleAddMedicine(med)}
                      className="px-3 py-2 rounded-xl bg-[#159B72] text-white text-xs font-bold shrink-0 disabled:opacity-40"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'pharmacies' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#172B35]">Verified Pharmacies</h2>
              <button
                type="button"
                onClick={detectGps}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E8F7F2] text-[#087653] text-xs font-bold"
              >
                <Navigation className="w-3.5 h-3.5" />
                {locLoading ? 'Locating...' : 'Near Me'}
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {PAKISTAN_CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCoords(null);
                    setSelectedCity(c);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                    !coords && selectedCity === c
                      ? 'bg-[#172B35] text-white'
                      : 'bg-white border border-slate-200 text-[#718096]'
                  }`}
                >
                  {c === 'ALL' ? 'All Cities' : c}
                </button>
              ))}
            </div>

            {catalogLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#159B72]" />
              </div>
            ) : (
              <div className="space-y-2.5">
                {pharmacies.map((ph) => (
                  <div
                    key={ph.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#172B35]">{ph.name}</h3>
                        <p className="text-xs text-[#718096]">
                          {ph.address}, {ph.city}
                        </p>
                      </div>
                      {ph.distance_km != null && (
                        <span className="text-[11px] font-bold text-[#087653] bg-[#E8F7F2] px-2 py-0.5 rounded-full shrink-0">
                          {ph.distance_km} km
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {ph.phone_number && (
                        <a
                          href={`tel:${ph.phone_number}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-[#172B35] text-xs font-bold"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#159B72]" />
                          Call
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCoords(null);
                          setSelectedCity(ph.city);
                          setActiveTab('search');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#159B72] text-white text-xs font-bold"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        View Medicines
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#172B35]">My Orders</h2>
              <button
                type="button"
                onClick={loadOrders}
                className="text-xs font-bold text-[#159B72] inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>

            {ordersLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#159B72]" />
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-slate-200">
                <Package className="w-8 h-8 text-[#718096] mx-auto mb-2 opacity-60" />
                <p className="text-sm font-bold text-[#172B35]">No orders yet</p>
                <p className="text-xs text-[#718096] mt-1">Browse nearby pharmacies to place your first order.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-[#172B35]">
                        {ord.order_number || `Order #${ord.id}`}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F7F2] text-[#087653]">
                        {ord.status}
                      </span>
                    </div>
                    {ord.pharmacy_name && (
                      <p className="text-xs text-[#718096]">{ord.pharmacy_name}</p>
                    )}
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-[#718096]">
                        {ord.order_type || 'DELIVERY'} • {ord.payment_method || 'COD'}
                      </span>
                      <span className="font-extrabold text-[#172B35]">Rs. {ord.total_amount}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-[#172B35]">Profile</h2>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
              <div>
                <p className="text-base font-extrabold text-[#172B35]">
                  {user?.first_name} {user?.last_name}
                </p>
                <p className="text-xs text-[#718096]">{user?.email}</p>
                <span className="inline-block mt-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F7F2] text-[#087653]">
                  {user?.role}
                </span>
              </div>
              {user?.city && (
                <p className="text-xs text-[#718096]">
                  Saved City: <strong className="text-[#172B35]">{user.city}</strong>
                </p>
              )}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <a
                  href="/?view=contact&pwa=0"
                  className="w-full py-2.5 rounded-xl bg-[#E8F7F2] text-[#087653] text-xs font-bold text-center"
                >
                  Contact Support (dispensarycare@gmail.com)
                </a>
                <a
                  href="/?pwa=0"
                  className="w-full py-2.5 rounded-xl bg-slate-100 text-[#0E3A5D] text-xs font-bold text-center"
                >
                  Open Full Website View
                </a>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full py-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Tab Navigation (matches Expo APK CustomerTabs) */}
      <nav
        aria-label="Mobile App Navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around z-30"
      >
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'search', label: 'Search', Icon: Search },
            { id: 'pharmacies', label: 'Pharmacies', Icon: Store },
            { id: 'orders', label: 'Orders', Icon: Package },
            { id: 'profile', label: 'Profile', Icon: UserIcon },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                active ? 'text-[#159B72]' : 'text-[#718096]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Medicine Detail Sheet */}
      {selectedMedicine && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-3xl p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#172B35]">{selectedMedicine.name}</h3>
                {selectedMedicine.generic_name && (
                  <p className="text-xs text-[#718096]">{selectedMedicine.generic_name}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedMedicine(null)}
                className="p-1.5 rounded-full bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#718096] space-y-1">
              <p>
                Pharmacy: <strong className="text-[#172B35]">{selectedMedicine.pharmacy_name}</strong> (
                {selectedMedicine.pharmacy_city})
              </p>
              {selectedMedicine.distance_km != null && (
                <p>Distance: {selectedMedicine.distance_km} km away</p>
              )}
              <p>
                Available Stock:{' '}
                <strong className="text-[#087653]">{selectedMedicine.available_stock} units</strong>
              </p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-lg font-extrabold text-[#087653]">
                {selectedMedicine.selling_price != null
                  ? `Rs. ${selectedMedicine.selling_price}`
                  : 'Out of stock'}
              </span>
              <button
                type="button"
                disabled={selectedMedicine.available_stock <= 0 || selectedMedicine.selling_price === null}
                onClick={() => {
                  handleAddMedicine(selectedMedicine);
                  setSelectedMedicine(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#159B72] text-white text-sm font-bold disabled:opacity-40"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOpenCustomerLogin={() => setIsCartOpen(false)}
        onNavigateOrders={() => {
          setIsCartOpen(false);
          setActiveTab('orders');
          loadOrders();
        }}
      />
    </div>
  );
};
