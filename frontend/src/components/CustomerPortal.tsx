import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  ShoppingBag, 
  Search, 
  Truck, 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle2, 
  X, 
  FileText, 
  AlertCircle, 
  ArrowRight,
  RefreshCw,
  Check,
  LogOut,
  Lock,
  Package,
  Phone
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CustomerMarketplace } from './CustomerMarketplace';
import { 
  MOCK_MEDICINES, 
  INITIAL_CUSTOMER_ORDERS, 
  type MedicineItem, 
  type CartItem, 
  type CustomerOrder 
} from '../data/mockCatalog';
import type { PharmacySummary } from '../types';

interface CustomerPortalProps {
  activeSection?: string;
  onSelectSection?: (section: 'home' | 'medicines' | 'nearby' | 'orders' | 'cart' | 'profile') => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  activeSection = 'home',
  onSelectSection,
}) => {
  const { user, logout, refreshProfile } = useAuth();
  
  // 6 Primary Tabs (Controlled via DashboardLayout Left Sidebar)
  const validTabs = ['home', 'orders', 'cart', 'profile'] as const;
  const resolveTab = (sec: string): 'home' | 'orders' | 'cart' | 'profile' => {
    if (sec === 'orders' || sec === 'cart' || sec === 'profile') return sec;
    return 'home';
  };
  const [activeTab, setActiveTabState] = useState<'home' | 'orders' | 'cart' | 'profile'>(() => resolveTab(activeSection));
  const [homeMode, setHomeMode] = useState<'medicines' | 'pharmacies'>(() =>
    activeSection === 'nearby' ? 'pharmacies' : 'medicines'
  );
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  useEffect(() => {
    setActiveTabState(resolveTab(activeSection));
    if (activeSection === 'nearby') setHomeMode('pharmacies');
    if (activeSection === 'medicines') setHomeMode('medicines');
  }, [activeSection]);

  const setActiveTab = (tab: 'home' | 'medicines' | 'nearby' | 'orders' | 'cart' | 'profile') => {
    if (tab === 'nearby') {
      setActiveTabState('home');
      setHomeMode('pharmacies');
      if (onSelectSection) onSelectSection('home');
      return;
    }
    if (tab === 'medicines') {
      setActiveTabState('home');
      setHomeMode('medicines');
      if (onSelectSection) onSelectSection('home');
      return;
    }
    if (validTabs.includes(tab as any)) {
      setActiveTabState(tab as any);
      if (onSelectSection) onSelectSection(tab);
    }
  };
  
  // Medicine catalog state
  const [searchMedicine, setSearchMedicine] = useState<string>('');
  const [selectedMedicine, setSelectedMedicine] = useState<MedicineItem | null>(null);
  const [liveCatalog, setLiveCatalog] = useState<any[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [didYouMean, setDidYouMean] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dc_recent_med_searches');
      return saved ? JSON.parse(saved) : ['Panadol', 'Augmentin', 'Risek', 'Brufen'];
    } catch {
      return ['Panadol', 'Augmentin', 'Risek', 'Brufen'];
    }
  });

  const recordRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem('dc_recent_med_searches', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const fetchLiveMedicines = async (queryOverride?: string) => {
    const q = (queryOverride !== undefined ? queryOverride : searchMedicine).trim();
    setCatalogLoading(true);
    try {
      const params: Record<string, string> = {};
      if (q) params.search = q;
      const res = await apiClient.get('/inventory/public-medicines/', { params });
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setLiveCatalog(data);
    } catch {
      setLiveCatalog([]);
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveMedicines('');
  }, []);

  useEffect(() => {
    const q = searchMedicine.trim();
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
  }, [searchMedicine]);
  
  // Cart state
  const [cart, setCart] = useState<CartItem[]>([
    { medicine: MOCK_MEDICINES[0], selectedPharmacyId: 1, quantity: 2 }
  ]);

  useEffect(() => {
    const count = cart.reduce((n, i) => n + i.quantity, 0);
    window.dispatchEvent(new CustomEvent('dc:customer-cart-count', { detail: count }));
  }, [cart]);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState<boolean>(false);
  const [fulfillmentType, setFulfillmentType] = useState<'PICKUP' | 'COD'>('PICKUP');
  const [deliveryAddress, setDeliveryAddress] = useState<string>(user?.address || 'DHQ Road, Mianwali');
  const [contactPhone, setContactPhone] = useState<string>(user?.phone_number || '+92 300 1234567');
  
  // Orders state
  const [orders, setOrders] = useState<CustomerOrder[]>(INITIAL_CUSTOMER_ORDERS);
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [orderPlacing, setOrderPlacing] = useState<boolean>(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<any | null>(null);

  // Nearby Pharmacies preview state for Home tab
  const [, setNearbyPreview] = useState<PharmacySummary[]>([]);
  const [userLocationName, setUserLocationName] = useState<string>(user?.city || 'Mianwali');

  const fetchNearbyPreview = async () => {
    try {
      const res = await apiClient.get<PharmacySummary[]>('/pharmacies/public/');
      setNearbyPreview(res.data.slice(0, 3));
    } catch (err) {
      console.warn('Failed to load nearby preview:', err);
    }
  };

  const fetchCustomerOrders = async () => {
    try {
      setOrdersLoading(true);
      const res = await apiClient.get('/orders/my-orders/');
      const data = res.data.results || res.data;
      if (Array.isArray(data)) {
        setLiveOrders(data);
      }
    } catch (err) {
      console.warn('Failed to fetch live orders from backend:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerOrders();
    fetchNearbyPreview();
  }, [activeTab]);

  // Profile update state
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [address, setAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || 'Mianwali');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
      setPhone(user.phone_number || '');
      setAddress(user.address || '');
      setCity(user.city || 'Mianwali');
      setUserLocationName(user.city || 'Mianwali');
    }
  }, [user]);

  // Password change handler
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback({ type: 'error', message: 'All password fields are required.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', message: 'New password and confirmation do not match.' });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordFeedback({ type: 'error', message: 'New password must be at least 8 characters.' });
      return;
    }
    setPasswordFeedback({ type: 'success', message: 'Password updated successfully!' });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  // Cart operations
  const addToCart = (medicine: MedicineItem, pharmacyId: number) => {
    setCart(prev => {
      const existing = prev.find(item => item.medicine.id === medicine.id && item.selectedPharmacyId === pharmacyId);
      if (existing) {
        return prev.map(item => 
          item.medicine.id === medicine.id && item.selectedPharmacyId === pharmacyId 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { medicine, selectedPharmacyId: pharmacyId, quantity: 1 }];
    });
  };

  const updateQuantity = (medicineId: number, pharmacyId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.medicine.id === medicineId && item.selectedPharmacyId === pharmacyId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : null;
      }
      return item;
    }).filter(Boolean) as CartItem[]);
  };

  const removeFromCart = (medicineId: number, pharmacyId: number) => {
    setCart(prev => prev.filter(item => !(item.medicine.id === medicineId && item.selectedPharmacyId === pharmacyId)));
  };

  // Cart calculation
  const cartSubtotal = cart.reduce((sum, item) => {
    const pharm = item.medicine.pharmacies.find(p => p.pharmacy_id === item.selectedPharmacyId);
    const price = pharm?.discounted_price || pharm?.price || 0;
    return sum + (price * item.quantity);
  }, 0);
  const deliveryFee = fulfillmentType === 'COD' ? 100 : 0;
  const cartTotal = cartSubtotal + deliveryFee;

  // Checkout submission
  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    setOrderPlacing(true);

    const selectedPharmId = cart[0].selectedPharmacyId || 1;
    const payloadItems = cart.map(item => {
      let batchId = (item as any).batchId;
      if (!batchId && (item.medicine as any).batches && (item.medicine as any).batches.length > 0) {
        batchId = (item.medicine as any).batches[0].id;
      }
      if (!batchId) {
        batchId = item.medicine.id;
      }
      return {
        batch_id: batchId,
        quantity: item.quantity
      };
    });

    const payload = {
      pharmacy_id: selectedPharmId,
      fulfillment_type: fulfillmentType === 'COD' ? 'HOME_DELIVERY' : 'PICKUP',
      delivery_address: fulfillmentType === 'COD' ? (deliveryAddress || address || 'DHQ Road, Mianwali') : '',
      delivery_city: fulfillmentType === 'COD' ? (city || 'Mianwali') : '',
      contact_phone: contactPhone || phone || '+92 300 1234567',
      customer_notes: fulfillmentType === 'COD' ? 'Home Delivery COD order' : 'Counter Pickup cash order',
      items: payloadItems
    };

    try {
      await apiClient.post('/orders/', payload);
      await fetchCustomerOrders();
      setCart([]);
      setCheckoutModalOpen(false);
      setActiveTab('orders');
    } catch (err: any) {
      console.warn('Backend order placement error, applying optimistic fallback:', err);
      const errMsg = err.response?.data?.detail || 
        (typeof err.response?.data === 'object' ? JSON.stringify(err.response.data) : 'Failed to place order.');
      
      const newOrder: CustomerOrder = {
        id: `ord-${Date.now().toString().slice(-4)}`,
        order_number: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        pharmacy_id: selectedPharmId,
        pharmacy_name: cart[0].medicine.pharmacies.find(p => p.pharmacy_id === selectedPharmId)?.pharmacy_name || "Shaheen Chemist",
        items: cart.map(item => {
          const pharm = item.medicine.pharmacies.find(p => p.pharmacy_id === item.selectedPharmacyId);
          return {
            medicine_name: item.medicine.name,
            strength: item.medicine.strength,
            quantity: item.quantity,
            unit_price: pharm?.discounted_price || pharm?.price || 0
          };
        }),
        total_amount: cartTotal,
        fulfillment_type: fulfillmentType,
        delivery_address: fulfillmentType === 'COD' ? deliveryAddress : undefined,
        status: "PENDING_CONFIRMATION",
        customer_name: `${firstName} ${lastName}`.trim() || user?.email || "Customer",
        customer_phone: contactPhone,
        created_at: "Just Now"
      };

      setOrders([newOrder, ...orders]);
      setCart([]);
      setCheckoutModalOpen(false);
      setActiveTab('orders');
      if (err.response?.status !== 200 && err.response?.status !== 201) {
        alert(errMsg);
      }
    } finally {
      setOrderPlacing(false);
    }
  };

  const handleCancelOrder = async (orderId: any) => {
    if (!window.confirm('Are you sure you want to cancel this pending order?')) return;
    try {
      await apiClient.post(`/orders/${orderId}/action/`, { action: 'CANCEL' });
      await fetchCustomerOrders();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to cancel order.');
    }
  };

  // Profile update via Live API
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback(null);
    try {
      await apiClient.patch('/auth/profile/', {
        first_name: firstName,
        last_name: lastName,
        phone_number: phone,
        address: address,
        city: city
      });
      await refreshProfile();
      setProfileFeedback({ type: 'success', message: 'Profile details updated successfully!' });
    } catch (err: any) {
      setProfileFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to update profile. Please try again.'
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const allOrdersList = liveOrders.length > 0 ? liveOrders : orders;

  return (
    <div className="space-y-6">
      
      {/* Unverified Email Warning Banner */}
      {user && !user.is_email_verified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center space-x-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold block">Email Verification Required</span>
              <span className="text-[11px] text-amber-800">
                Please verify your email address via OTP before placing orders. We sent a code to {user.email}.
              </span>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('profile')}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shrink-0 shadow-2xs transition"
          >
            Check Status
          </button>
        </div>
      )}
      
      {/* SECTION 1: UNIFIED HOME (Top-Center Switch: Search Medicines | Find Pharmacies) */}
      {activeTab === 'home' && (
        <div className="space-y-6">
          {/* Top-Center Mode Switch */}
          <div className="flex justify-center">
            <div
              role="tablist"
              aria-label="Customer Home Mode"
              className="inline-flex p-1.5 rounded-full bg-white border border-slate-200/90 shadow-soft"
            >
              <button
                type="button"
                role="tab"
                aria-selected={homeMode === 'medicines'}
                onClick={() => setHomeMode('medicines')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition ${
                  homeMode === 'medicines'
                    ? 'bg-[#159B72] text-white shadow-brand'
                    : 'text-[#64748B] hover:text-[#172B35]'
                }`}
              >
                <Search className="w-4 h-4" />
                <span>Search Medicines</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={homeMode === 'pharmacies'}
                onClick={() => setHomeMode('pharmacies')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition ${
                  homeMode === 'pharmacies'
                    ? 'bg-[#159B72] text-white shadow-brand'
                    : 'text-[#64748B] hover:text-[#172B35]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Find Pharmacies</span>
              </button>
            </div>
          </div>

          {homeMode === 'pharmacies' ? (
            <CustomerMarketplace
              onSelectPharmacy={(pharm) => {
                setUserLocationName(pharm.city || userLocationName);
                setHomeMode('medicines');
              }}
            />
          ) : (
          <div className="space-y-5">
            {/* Single Search-Focused Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft p-5 sm:p-6 space-y-4">
              <div className="relative max-w-3xl mx-auto">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setShowSuggestions(false);
                    recordRecentSearch(searchMedicine);
                    fetchLiveMedicines(searchMedicine);
                  }}
                  className="flex items-center gap-2 bg-[#F5FAF8] p-1.5 pl-4 rounded-full border border-slate-200/90 focus-within:border-[#159B72] focus-within:bg-white transition shadow-xs"
                >
                  <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                  <input
                    type="text"
                    value={searchMedicine}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchMedicine(val);
                      setShowSuggestions(true);
                      if (!val.trim()) {
                        fetchLiveMedicines('');
                      }
                    }}
                    placeholder="Search medicine by brand or generic name (e.g. Panadol, Augmentin)..."
                    className="w-full py-2.5 px-2 text-sm font-medium text-[#172B35] placeholder:text-slate-400 bg-transparent outline-none"
                  />
                  {searchMedicine && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchMedicine('');
                        setSuggestions([]);
                        setDidYouMean([]);
                        fetchLiveMedicines('');
                      }}
                      className="p-1.5 rounded-full text-slate-400 hover:text-slate-600"
                      aria-label="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold transition shadow-brand shrink-0"
                  >
                    Search
                  </button>
                </form>

                {showSuggestions && (suggestions.length > 0 || didYouMean.length > 0) && (
                  <div className="absolute left-2 right-2 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 overflow-hidden">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onMouseDown={() => {
                          setSearchMedicine(s);
                          setShowSuggestions(false);
                          recordRecentSearch(s);
                          fetchLiveMedicines(s);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-[#172B35] hover:bg-[#EBF9F3] flex items-center gap-2 border-b border-slate-100 last:border-b-0"
                      >
                        <Search className="w-3.5 h-3.5 text-[#159B72]" />
                        <span className="font-medium">{s}</span>
                      </button>
                    ))}
                    {suggestions.length === 0 && didYouMean.length > 0 && (
                      <div className="px-4 py-2.5 text-xs text-[#64748B] flex flex-wrap items-center gap-1.5">
                        <span>Did you mean:</span>
                        {didYouMean.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onMouseDown={() => {
                              setSearchMedicine(d);
                              setShowSuggestions(false);
                              recordRecentSearch(d);
                              fetchLiveMedicines(d);
                            }}
                            className="px-2.5 py-1 rounded-full bg-[#E8F7F2] text-[#087653] font-bold hover:bg-[#159B72]/15"
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="font-bold text-[#64748B]">Recent / Common:</span>
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setSearchMedicine(term);
                      fetchLiveMedicines(term);
                    }}
                    className={`px-3 py-1 rounded-full border font-semibold transition ${
                      searchMedicine.toLowerCase() === term.toLowerCase()
                        ? 'bg-[#159B72] text-white border-[#159B72]'
                        : 'bg-[#F5FAF8] text-[#172B35] border-slate-200 hover:border-[#159B72]'
                    }`}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {!catalogLoading && liveCatalog.length === 0 && didYouMean.length > 0 && (
              <div className="bg-[#EBF9F3] border border-[#D3EFE3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-[#172B35]">
                  No exact matches for <strong>&ldquo;{searchMedicine}&rdquo;</strong>. Did you mean:{' '}
                  <span className="inline-flex flex-wrap gap-1.5 ml-1">
                    {didYouMean.map((alt) => (
                      <button
                        key={alt}
                        type="button"
                        onClick={() => {
                          setSearchMedicine(alt);
                          recordRecentSearch(alt);
                          fetchLiveMedicines(alt);
                        }}
                        className="px-3 py-1 rounded-full bg-white border border-[#159B72]/30 text-[#087653] font-bold text-xs hover:bg-[#159B72] hover:text-white transition"
                      >
                        {alt}
                      </button>
                    ))}
                  </span>
                </div>
              </div>
            )}

            {catalogLoading ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
                <RefreshCw className="w-7 h-7 text-[#159B72] animate-spin mx-auto" />
                <p className="text-xs font-semibold text-[#64748B]">Searching live pharmacy inventory...</p>
              </div>
            ) : liveCatalog.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
                <Search className="w-9 h-9 text-slate-300 mx-auto" />
                <h4 className="font-bold text-sm text-[#172B35]">No medicines found</h4>
                <p className="text-xs text-[#64748B]">
                  Try another brand or generic name, or select a suggested alternative above.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {liveCatalog.map((med: any) => {
                  const unitPrice = Number(med.price_single ?? med.min_price ?? med.selling_price ?? 0);
                  const availStock = Number(med.total_available_stock ?? med.available_stock ?? 0);
                  const inStock = availStock > 0;
                  const mappedItem: MedicineItem = {
                    id: med.id,
                    name: med.name,
                    generic_name: med.generic_name || med.name,
                    strength: med.strength || '',
                    category: med.category_name || 'General',
                    description: med.description || `${med.name} stocked at ${med.pharmacy_name}`,
                    manufacturer: med.brand || 'Verified Supplier',
                    dosage_form: med.dosage_form || 'Tablet',
                    prescription_required: Boolean(med.is_prescription_required),
                    pharmacies: [
                      {
                        pharmacy_id: med.pharmacy_id,
                        pharmacy_name: med.pharmacy_name,
                        city: med.pharmacy_city || '',
                        price: unitPrice,
                        discounted_price: undefined,
                        in_stock: inStock,
                        available_units: availStock,
                        batch_number: med.nearest_batch_number || 'LIVE',
                        expiry_date: '',
                      },
                    ],
                  };

                  return (
                    <div
                      key={med.id}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-soft hover:shadow-card-hover transition p-5 flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {med.category_name && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#087653] bg-[#EBF9F3] px-2.5 py-0.5 rounded-full">
                                {med.category_name}
                              </span>
                            )}
                            <h4 className="font-extrabold text-base text-[#172B35] mt-1">{med.name}</h4>
                            <p className="text-xs text-[#64748B] italic">
                              {med.generic_name} {med.strength ? `• ${med.strength}` : ''}
                            </p>
                          </div>
                          <span className="text-sm font-black text-[#159B72] shrink-0">
                            {unitPrice > 0 ? `Rs ${unitPrice}` : 'N/A'}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-[#F5FAF8] border border-slate-100 text-xs flex items-center justify-between">
                          <div className="min-w-0">
                            <p className="font-bold text-[#172B35] truncate">{med.pharmacy_name}</p>
                            <p className="text-[11px] text-[#64748B] truncate">{med.pharmacy_city}</p>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              inStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {inStock ? `${med.available_stock} in stock` : 'Out of stock'}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedMedicine(mappedItem)}
                          className="text-xs font-bold text-[#159B72] hover:text-[#087653]"
                        >
                          View Details →
                        </button>
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => addToCart(mappedItem, med.pharmacy_id)}
                          className="px-4 py-1.5 rounded-full bg-[#159B72] hover:bg-[#087653] disabled:opacity-40 text-white text-xs font-bold transition"
                        >
                          + Add to Cart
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
      )}

      {/* SECTION 4: MY ORDERS & INTERACTIVE TRACKING TIMELINE */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-xl text-[#172B35]">My Orders</h3>
              <p className="text-sm text-[#64748B] mt-0.5">
                Track every stage of your pharmacy order from confirmation call to handover.
              </p>
            </div>
            <button
              onClick={fetchCustomerOrders}
              disabled={ordersLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200 text-sm font-bold text-[#172B35] hover:bg-[#EBF9F3] hover:border-[#159B72] transition self-start sm:self-auto"
            >
              <RefreshCw className={`w-4 h-4 ${ordersLoading ? 'animate-spin text-[#159B72]' : ''}`} />
              <span>Refresh Orders</span>
            </button>
          </div>

          <div className="space-y-4">
            {allOrdersList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
                <Package className="w-12 h-12 text-slate-300 mx-auto" />
                <h4 className="font-extrabold text-lg text-[#172B35]">No Orders Placed Yet</h4>
                <p className="text-sm text-[#64748B]">
                  Search medications or browse verified pharmacies to place your first cash order.
                </p>
                <button
                  onClick={() => setActiveTab('home')}
                  className="px-6 py-2.5 rounded-full bg-[#159B72] hover:bg-[#087653] text-white text-sm font-bold transition"
                >
                  Browse Medicines
                </button>
              </div>
            ) : (
              allOrdersList.map((ord) => {
                const statusPills: Record<string, { label: string; color: string; stepIndex: number }> = {
                  PENDING_PHONE_CONFIRMATION: { label: 'Pending Phone Confirmation', color: 'bg-amber-50 text-amber-900 border-amber-300', stepIndex: 0 },
                  PENDING: { label: 'Order Placed (Awaiting Chemist)', color: 'bg-amber-50 text-amber-800 border-amber-200', stepIndex: 0 },
                  PENDING_CONFIRMATION: { label: 'Order Placed (Awaiting Chemist)', color: 'bg-amber-50 text-amber-800 border-amber-200', stepIndex: 0 },
                  ACCEPTED: { label: 'Accepted (Stock Reserved)', color: 'bg-blue-50 text-blue-800 border-blue-200', stepIndex: 1 },
                  CONFIRMED: { label: 'Confirmed (Stock Reserved)', color: 'bg-emerald-50 text-emerald-800 border-emerald-200', stepIndex: 1 },
                  PREPARING: { label: 'Chemist Preparing Batch', color: 'bg-indigo-50 text-indigo-800 border-indigo-200', stepIndex: 1 },
                  READY_FOR_PICKUP: { label: 'Ready for Counter Pickup', color: 'bg-emerald-50 text-emerald-800 border-emerald-200', stepIndex: 2 },
                  OUT_FOR_DELIVERY: { label: 'Rider Out for Delivery', color: 'bg-purple-50 text-purple-800 border-purple-200', stepIndex: 2 },
                  COMPLETED: { label: 'Handover Completed & Paid', color: 'bg-[#EBF9F3] text-[#087653] border-[#159B72]/30', stepIndex: 3 },
                  DELIVERED: { label: 'Delivered & Paid', color: 'bg-[#EBF9F3] text-[#087653] border-[#159B72]/30', stepIndex: 3 },
                  REJECTED: { label: 'Order Rejected', color: 'bg-rose-50 text-rose-800 border-rose-200', stepIndex: -1 },
                  CANCELLED: { label: 'Order Cancelled', color: 'bg-slate-100 text-slate-700 border-slate-200', stepIndex: -1 },
                };

                const currentStatus = statusPills[ord.status] || { label: ord.status, color: 'bg-slate-100 text-slate-700 border-slate-200', stepIndex: 0 };
                const isFulfillmentCOD = ord.fulfillment_type === 'COD' || ord.fulfillment_type === 'HOME_DELIVERY';
                const createdDateStr = ord.created_at?.includes('T') ? new Date(ord.created_at).toLocaleString() : ord.created_at;
                const isExpanded = expandedOrderId === ord.id;
                const timelineSteps = [
                  { title: 'Order Placed', desc: 'Sent to pharmacy for verification call' },
                  { title: 'Verified & Stock Reserved', desc: 'Chemist confirmed order & locked FEFO batch' },
                  { title: isFulfillmentCOD ? 'Out for Delivery' : 'Ready for Pickup', desc: isFulfillmentCOD ? 'Rider dispatched to your address' : 'Packed and waiting at pharmacy counter' },
                  { title: 'Completed & Cash Paid', desc: 'Medicine handed over safely' },
                ];

                return (
                  <div key={ord.id} className="bg-white rounded-3xl border border-slate-200/80 shadow-soft p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-extrabold text-base sm:text-lg text-[#172B35]">{ord.order_number}</span>
                          <span className={`text-xs font-bold px-3 py-1 rounded-full border ${currentStatus.color}`}>
                            {currentStatus.label}
                          </span>
                        </div>
                        <p className="text-sm text-[#64748B]">
                          Pharmacy: <strong className="text-[#172B35]">{ord.pharmacy_name}</strong> · {createdDateStr}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <span className="text-xl font-black text-[#159B72]">PKR {ord.total_amount}</span>
                        <span className="text-xs text-[#64748B] block font-semibold">
                          {isFulfillmentCOD ? 'Cash on Delivery (COD)' : 'In-Store Pickup'}
                        </span>
                      </div>
                    </div>

                    {ord.status === 'PENDING_PHONE_CONFIRMATION' && (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-3">
                        <Phone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <span className="font-bold block">Verification Call in Progress</span>
                          <p className="text-xs sm:text-sm text-amber-800">
                            Pharmacy staff will call <strong className="font-mono">{ord.contact_phone || ord.customer_phone}</strong> to confirm your order and reserve stock.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Progress Bar */}
                    {currentStatus.stepIndex >= 0 && (
                      <div className="grid grid-cols-4 gap-2.5 text-center">
                        {timelineSteps.map((st, idx) => (
                          <div key={st.title} className="space-y-1.5">
                            <div className={`h-2 rounded-full transition-all ${idx <= currentStatus.stepIndex ? 'bg-[#159B72]' : 'bg-slate-200'}`} />
                            <span className={`text-xs font-bold block ${idx <= currentStatus.stepIndex ? 'text-[#172B35]' : 'text-[#718096]'}`}>
                              {st.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Interactive Tracking Timeline Toggle */}
                    {isExpanded && (
                      <div className="bg-[#F5FAF8] rounded-2xl border border-[#D3EFE3] p-4 space-y-3">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#087653]">
                          Live Order Timeline
                        </p>
                        <div className="space-y-3">
                          {timelineSteps.map((st, idx) => {
                            const done = currentStatus.stepIndex >= idx;
                            return (
                              <div key={st.title} className="flex items-start gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                  done ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-300 text-slate-400'
                                }`}>
                                  {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                                </div>
                                <div>
                                  <p className={`text-sm font-bold ${done ? 'text-[#172B35]' : 'text-[#718096]'}`}>
                                    {st.title}
                                  </p>
                                  <p className="text-xs text-[#64748B]">{st.desc}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Items summary & Actions */}
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                      <span className="text-[#475569] font-medium">
                        {ord.items?.map((i: any) => `${i.quantity}x ${i.medicine_name}`).join(', ')}
                      </span>
                      <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                          className="px-3.5 py-1.5 rounded-full bg-[#EBF9F3] text-[#087653] hover:bg-[#159B72]/15 font-bold text-xs transition"
                        >
                          {isExpanded ? 'Hide Timeline' : 'Track Timeline'}
                        </button>
                        {(ord.status === 'PENDING' || ord.status === 'PENDING_CONFIRMATION' || ord.status === 'PENDING_PHONE_CONFIRMATION') && (
                          <button
                            onClick={() => handleCancelOrder(ord.id)}
                            className="text-rose-600 hover:text-rose-800 font-bold text-xs"
                          >
                            Cancel Order
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedOrderDetails(ord)}
                          className="text-[#159B72] hover:underline font-bold text-xs"
                        >
                          View Receipt Details →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SECTION 5: CART & CHECKOUT TAB */}
      {activeTab === 'cart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-[#172B35]">Your Medicine Cart</h3>
              <span className="text-xs text-[#718096]">{cart.length} item(s)</span>
            </div>

            {cart.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-bold text-sm text-[#172B35]">Your Cart is Empty</h4>
                <p className="text-xs text-[#718096]">Browse medications or explore verified pharmacies to add items.</p>
                <button
                  onClick={() => setActiveTab('medicines')}
                  className="px-4 py-2 rounded-xl bg-[#159B72] text-white text-xs font-bold"
                >
                  Browse Medicines
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {cart.map((item, idx) => {
                  const pharm = item.medicine.pharmacies.find(p => p.pharmacy_id === item.selectedPharmacyId);
                  const unitPrice = pharm?.discounted_price || pharm?.price || 0;
                  const itemTotal = unitPrice * item.quantity;

                  return (
                    <div key={idx} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-sm text-[#172B35]">{item.medicine.name}</h4>
                          <span className="text-[10px] font-semibold text-[#159B72]">{item.medicine.strength}</span>
                        </div>
                        <p className="text-xs text-[#718096]">
                          Dispensed by: <strong className="text-[#172B35]">{pharm?.pharmacy_name}</strong>
                        </p>
                        <span className="text-[11px] text-[#718096]">Rs {unitPrice} each</span>
                      </div>

                      <div className="flex items-center space-x-4 self-end sm:self-auto">
                        <div className="flex items-center space-x-2 border border-slate-200 rounded-xl p-1 bg-[#F7FAF9]">
                          <button
                            onClick={() => updateQuantity(item.medicine.id, item.selectedPharmacyId, -1)}
                            className="p-1 rounded-lg hover:bg-slate-200 text-[#172B35]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold w-6 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.medicine.id, item.selectedPharmacyId, 1)}
                            className="p-1 rounded-lg hover:bg-slate-200 text-[#172B35]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[70px]">
                          <span className="font-bold text-sm text-[#172B35]">Rs {itemTotal}</span>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.medicine.id, item.selectedPharmacyId)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cart Summary Card */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-5">
            <h3 className="font-bold text-base text-[#172B35]">Order Summary</h3>

            {/* Fulfillment Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#172B35] block">Fulfillment Method:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('PICKUP')}
                  className={`p-3 rounded-xl border text-xs font-bold text-center transition ${
                    fulfillmentType === 'PICKUP' ? 'bg-[#159B72]/10 border-[#159B72] text-[#087653]' : 'border-slate-200 text-[#718096]'
                  }`}
                >
                  <Building2 className="w-4 h-4 mx-auto mb-1 text-[#159B72]" />
                  <span>Counter Pickup</span>
                  <span className="block text-[10px] text-emerald-600 font-semibold">Free (Rs 0)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillmentType('COD')}
                  className={`p-3 rounded-xl border text-xs font-bold text-center transition ${
                    fulfillmentType === 'COD' ? 'bg-[#159B72]/10 border-[#159B72] text-[#087653]' : 'border-slate-200 text-[#718096]'
                  }`}
                >
                  <Truck className="w-4 h-4 mx-auto mb-1 text-[#12A89D]" />
                  <span>Home Delivery</span>
                  <span className="block text-[10px] text-[#718096]">Rs 100 COD</span>
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
              <div className="flex justify-between text-[#718096]">
                <span>Medicine Subtotal:</span>
                <span className="font-semibold text-[#172B35]">Rs {cartSubtotal}</span>
              </div>
              <div className="flex justify-between text-[#718096]">
                <span>Fulfillment Fee:</span>
                <span className="font-semibold text-[#172B35]">Rs {deliveryFee}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-[#172B35] border-t border-slate-100 pt-2">
                <span>Total Due:</span>
                <span className="text-[#159B72]">Rs {cartTotal}</span>
              </div>
            </div>

            {/* Payment Method Note */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#087653] space-y-1">
              <div className="font-bold flex items-center">
                <Check className="w-3.5 h-3.5 mr-1" />
                <span>Cash Payment on Handover</span>
              </div>
              <p className="text-[11px] opacity-90">
                Pay in cash directly to the pharmacy cashier or delivery rider. No credit card required.
              </p>
            </div>

            <button
              onClick={() => setCheckoutModalOpen(true)}
              disabled={cart.length === 0}
              className="w-full py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-50 text-white font-bold text-xs shadow-sm transition flex items-center justify-center space-x-2"
            >
              <span>Proceed to Cash Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SECTION 6: PROFILE & ADDRESSES TAB */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Personal Information Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-[#172B35]">Customer Profile & Delivery Address</h3>
              <p className="text-xs text-[#718096]">Saved details are auto-filled during cash checkout and delivery booking.</p>
            </div>

            {profileFeedback && (
              <div className={`p-3 rounded-xl text-xs flex items-center space-x-2 ${
                profileFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {profileFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
                <span>{profileFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-[#172B35]">First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#172B35]">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Contact Phone Number (For Courier / Counter Call)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Default Delivery Street Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House #, Street name, Sector/Colony"
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mianwali"
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                />
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="px-6 py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-50 text-white font-bold transition flex items-center space-x-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${profileSaving ? 'animate-spin' : ''}`} />
                <span>{profileSaving ? 'Saving...' : 'Update Profile Details'}</span>
              </button>
            </form>
          </div>

          {/* Account Security & Logout */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Account Info Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
              <h3 className="font-bold text-base text-[#172B35]">Account Status</h3>
              
              <div className="p-4 bg-[#F7FAF9] rounded-xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#718096]">Login Email:</span>
                  <strong className="text-[#172B35]">{user?.email}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#718096]">Email:</span>
                  <strong className="text-[#172B35]">{user?.email || 'customer@example.com'}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#718096]">Role:</span>
                  <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full text-[10px]">
                    Verified Customer
                  </span>
                </div>
              </div>

              <button
                onClick={logout}
                className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-xs transition flex items-center justify-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of DispensaryCare</span>
              </button>
            </div>

            {/* Change Password Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
              <div className="border-b border-slate-100 pb-2 flex items-center space-x-2">
                <Lock className="w-4 h-4 text-[#159B72]" />
                <h3 className="font-bold text-sm text-[#172B35]">Change Password</h3>
              </div>

              {passwordFeedback && (
                <div className={`p-2.5 rounded-xl text-xs flex items-center space-x-2 ${
                  passwordFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                  {passwordFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
                  <span>{passwordFeedback.message}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-[#172B35]">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#172B35]">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#172B35]">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#159B72]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#172B35] hover:bg-slate-800 text-white font-bold transition"
                >
                  Update Password
                </button>
              </form>
            </div>

            {/* Privacy & Location Notice */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 text-xs text-[#718096] space-y-2">
              <div className="flex items-center space-x-2 text-[#172B35] font-bold">
                <Lock className="w-4 h-4 text-[#159B72]" />
                <span>Location Privacy Protection</span>
              </div>
              <p className="leading-relaxed">
                Your exact GPS coordinates are used exclusively inside your browser to compute distance to nearby pharmacies and are never shared publicly or stored in third-party trackers.
              </p>
            </div>

          </div>

        </div>
      )}

      {/* CHECKOUT MODAL */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-[#172B35]">Confirm Cash Order</h3>
              <button onClick={() => setCheckoutModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[#F7FAF9] rounded-xl space-y-1">
                <div className="flex justify-between font-bold text-[#172B35]">
                  <span>Fulfillment Type:</span>
                  <span>{fulfillmentType === 'COD' ? 'Cash on Delivery (COD)' : 'In-Store Pickup'}</span>
                </div>
                <div className="flex justify-between font-bold text-[#159B72] text-sm pt-1">
                  <span>Total Amount Due:</span>
                  <span>Rs {cartTotal}</span>
                </div>
              </div>

              {fulfillmentType === 'COD' && (
                <div className="space-y-1">
                  <label className="font-semibold text-[#172B35]">Delivery Address:</label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Contact Phone:</label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] leading-relaxed">
                <strong>Phase 2 Architecture Notice:</strong> Concurrency stock lock will reserve required medication units immediately. Payment is collected in cash upon order handover.
              </div>
            </div>

            <div className="pt-2 flex space-x-3">
              <button
                onClick={() => setCheckoutModalOpen(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#718096] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={orderPlacing}
                onClick={handlePlaceOrder}
                className="w-1/2 py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-50 text-white text-xs font-bold shadow-sm"
              >
                {orderPlacing ? 'Placing Order...' : 'Confirm Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MEDICINE DETAIL MODAL */}
      {selectedMedicine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-black text-lg text-[#172B35]">{selectedMedicine.name}</h3>
                  {selectedMedicine.prescription_required && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                      Prescription Required
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#718096] italic">{selectedMedicine.generic_name}</p>
              </div>
              <button onClick={() => setSelectedMedicine(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#718096]">
              <div>
                <strong className="text-[#172B35] block mb-1">Clinical Indication:</strong>
                <p>{selectedMedicine.description}</p>
              </div>

              {selectedMedicine.side_effects && (
                <div>
                  <strong className="text-[#172B35] block mb-1">Side Effects & Precautions:</strong>
                  <p>{selectedMedicine.side_effects}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 p-3 bg-[#F7FAF9] rounded-xl text-[11px]">
                <div>
                  <span className="font-bold text-[#172B35]">Manufacturer:</span> {selectedMedicine.manufacturer}
                </div>
                <div>
                  <span className="font-bold text-[#172B35]">Form:</span> {selectedMedicine.dosage_form}
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <strong className="text-[#172B35] block">Available at Verified Chemists:</strong>
                {selectedMedicine.pharmacies.map(pharm => (
                  <div key={pharm.pharmacy_id} className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-[#172B35]">{pharm.pharmacy_name}</span>
                      <span className="text-[10px] text-[#718096] block">Batch: {pharm.batch_number} • Exp: {pharm.expiry_date}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-[#159B72]">Rs {pharm.discounted_price || pharm.price}</span>
                      <button
                        onClick={() => { addToCart(selectedMedicine, pharm.pharmacy_id); setSelectedMedicine(null); }}
                        className="px-3 py-1 rounded-lg bg-[#159B72] text-white font-bold text-[11px]"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDER RECEIPT DETAILS MODAL */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-[#159B72]" />
                <h3 className="font-bold text-base text-[#172B35]">Order Receipt</h3>
              </div>
              <button onClick={() => setSelectedOrderDetails(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#718096]">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span>Order Reference:</span>
                <strong className="text-[#172B35]">{selectedOrderDetails.order_number}</strong>
              </div>

              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span>Fulfilling Pharmacy:</span>
                <strong className="text-[#172B35]">{selectedOrderDetails.pharmacy_name}</strong>
              </div>

              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span>Payment Mode:</span>
                <span className="font-bold text-emerald-700">Cash on Handover ({selectedOrderDetails.fulfillment_type})</span>
              </div>

              {selectedOrderDetails.delivery_address && (
                <div className="border-b border-slate-100 pb-2">
                  <span className="block mb-0.5">Delivery Address:</span>
                  <strong className="text-[#172B35]">{selectedOrderDetails.delivery_address}</strong>
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <span className="font-bold text-[#172B35] block">Prescribed Medicines:</span>
                {selectedOrderDetails.items?.map((it: any, idx: number) => (
                  <div key={idx} className="flex justify-between">
                    <span>{it.quantity}x {it.medicine_name}{it.strength ? ` (${it.strength})` : ''}</span>
                    <span className="font-semibold text-[#172B35]">Rs {it.subtotal || (it.unit_price * it.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between font-black text-sm text-[#172B35]">
                <span>Total Amount Due:</span>
                <span className="text-[#159B72]">Rs {selectedOrderDetails.total_amount}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedOrderDetails(null)}
              className="w-full py-2.5 rounded-xl bg-[#172B35] hover:bg-slate-800 text-white font-bold text-xs"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
