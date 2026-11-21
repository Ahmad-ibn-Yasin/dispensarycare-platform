import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Building2, 
  ShoppingBag, 
  ShieldCheck, 
  ArrowRight, 
  Pill, 
  Clock, 
  TrendingUp, 
  ChevronDown, 
  Truck, 
  Search, 
  MapPin, 
  Compass, 
  Plus, 
  Phone, 
  Check, 
  Layers,
  Languages,
  ExternalLink,
  AlertCircle,
  X
} from 'lucide-react';
import apiClient from '../api/client';
import { useCart } from '../context/CartContext';
import { PharmacyLocationMap } from './PharmacyLocationMap';
import type { PharmacySummary } from '../types';

interface PublicHomeProps {
  onOpenCustomerLogin: () => void;
  onOpenPharmacyLogin: () => void;
  onNavigate: (view: string) => void;
  onNavigateDashboard?: () => void;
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
  batches: Array<{
    id: number;
    batch_number: string;
    expiry_date: string;
    selling_price: string;
    available_stock: number;
  }>;
}

export const PublicHome: React.FC<PublicHomeProps> = ({ 
  onOpenCustomerLogin, 
  onOpenPharmacyLogin, 
  onNavigate,
  onOpenCart
}) => {
  const { addToCart, totalItems } = useCart();

  // Language state (English / Urdu)
  const [lang, setLang] = useState<'en' | 'ur'>('en');

  // Search tabs: 'medicine' vs 'pharmacy'
  const [searchTab, setSearchTab] = useState<'medicine' | 'pharmacy'>('medicine');

  // Medicine search inputs
  const [medicineQuery, setMedicineQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Pharmacy search inputs
  const [pharmacyQuery, setPharmacyQuery] = useState('');
  const [selectedPharmacyArea, setSelectedPharmacyArea] = useState('ALL');
  const [distanceRadius, setDistanceRadius] = useState<number>(0); // 0 = all
  const [pharmacyViewMode, setPharmacyViewMode] = useState<'list' | 'map'>('list');

  // Live Backend Data
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  
  const [loadingMedicines, setLoadingMedicines] = useState(false);
  const [loadingPharmacies, setLoadingPharmacies] = useState(false);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  // Selected medicine for comparison modal
  const [selectedMedDetail, setSelectedMedDetail] = useState<PublicMedicine | null>(null);

  // Geolocation
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'detecting' | 'granted' | 'denied'>('idle');

  // FAQ Accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Translations dictionary
  const t = {
    en: {
      badge: 'DRAP Licensed Pharmacies • Community Healthcare',
      heroHeading1: 'Find Your Medicine or',
      heroHeading2: 'Nearby Pharmacy',
      heroSubtitle: 'Search real-time medicine stock, compare chemist prices across Pakistan, and place orders for counter pickup or cash on delivery.',
      tabMedicine: 'Option 1: Find Medicine',
      tabPharmacy: 'Option 2: Find Pharmacy',
      medInputPlaceholder: 'Type medicine name, generic formula (e.g. Panadol, Augmentin, Brufen)...',
      pharmInputPlaceholder: 'Type pharmacy name (e.g. Shaheen Chemist, Khyber)...',
      allCities: 'All Cities',
      allAreas: 'All Areas',
      useGps: 'Use My Current Location',
      gpsDetecting: 'Detecting GPS...',
      gpsActive: 'Nearby GPS Active',
      searchBtn: 'Search',
      popularMeds: 'Popular Medicines:',
      trackOrderLink: 'Already ordered? Track your order',
      trustDrap: '100% DRAP Licensed',
      trustDrapSub: 'Verified Chemist Stores',
      trustCall: 'Phone Call Verified',
      trustCallSub: 'Confirmed Before Dispatch',
      trustStock: 'Real-Time Stock',
      trustStockSub: 'FEFO Batch Tracking',
      trustCash: 'Zero Online Fees',
      trustCashSub: 'Cash On Handover (Pickup / COD)',
      nearbyPharmaciesHeading: 'Pharmacies Near You',
      nearbyPharmaciesSub: 'Discover approved DRAP-licensed pharmacies in your locality with live stock.',
      viewMap: 'Map View',
      viewList: 'List View',
      getDirections: 'Get Directions',
      callPharmacy: 'Call Pharmacy',
      openHours: 'Hours',
      categoriesHeading: 'Simple Medicine Categories',
      categoriesSub: 'Click any therapeutic category to view available medicines and compare prices.',
      allMeds: 'All Medicines',
      catalogBadge: 'Live Price Comparison',
      availableMedsHeading: 'Available Medicines & Chemist Prices',
      availableMedsSub: 'Prices and availability synced directly with local pharmacies\' active inventory.',
      chemistPrice: 'Chemist Price',
      addToCart: 'Add to Cart',
      compareDetails: 'Compare & Details',
      howItWorksHeading: 'How DispensaryCare Works for You',
      howItWorksSub: 'Get your prescribed medicines in 3 simple, safe steps.',
      step1Title: '1. Search Your Medicine',
      step1Desc: 'Type the medicine brand or generic salt to see which local chemists have it in stock.',
      step2Title: '2. Select Best Chemist',
      step2Desc: 'Compare prices between pharmacies and choose in-store pickup or home delivery.',
      step3Title: '3. Receive Confirmation Call',
      step3Desc: 'The qualified pharmacy staff calls your phone to confirm the order before reserving stock.',
      trustSectionHeading: 'Patient Safety & Honest Service',
      trust1Title: 'Verified Drug Licenses',
      trust1Desc: 'Every pharmacy is inspected and approved by platform administrators.',
      trust2Title: 'No Account Needed to Search',
      trust2Desc: 'Browse and compare prices freely without registering or entering personal details.',
      trust3Title: 'Cash on Handover',
      trust3Desc: 'Pay cash only when receiving your medicine at the counter or doorstep. No online cards.',
      pharmacyOwnerHeading: 'Are You a Pharmacy Owner?',
      pharmacyOwnerSub: 'Upgrade your store with cloud POS, FEFO expiry management, and reach more patients in your town.',
      registerPharmBtn: 'Register Your Pharmacy',
      pharmLoginBtn: 'Pharmacy Owner Login',
      distFilterAll: 'All Distances',
      distFilter5: 'Within 5 km',
      distFilter10: 'Within 10 km',
      distFilter25: 'Within 25 km',
    },
    ur: {
      badge: 'تصدیق شدہ فارمیسی • آسان اور محفوظ صحت کی دیکھ بھال',
      heroHeading1: 'اپنی مطلوبہ دوا یا',
      heroHeading2: 'قریبی فارمیسی تلاش کریں',
      heroSubtitle: 'اپنے شہر یا قریبی میڈیکل اسٹورز پر ادویات کی دستیابی اور قیمتیں چیک کریں اور کاؤنٹر سے لیں یا گھر پر منگوائیں۔',
      tabMedicine: 'آپشن ۱: دوا تلاش کریں',
      tabPharmacy: 'آپشن ۲: فارمیسی تلاش کریں',
      medInputPlaceholder: 'دوا کا نام یا فارمولا لکھیں (مثلاً پیناڈول، آگمنٹن، بروفن)...',
      pharmInputPlaceholder: 'فارمیسی یا میڈیکل اسٹور کا نام لکھیں (مثلاً شاہین کیمسٹ)...',
      allCities: 'تمام شہر',
      allAreas: 'تمام علاقے',
      useGps: 'میری لوکیشن استعمال کریں (GPS)',
      gpsDetecting: 'لوکیشن تلاش جاری ہے...',
      gpsActive: 'قریبی لوکیشن فعال ہے',
      searchBtn: 'تلاش کریں',
      popularMeds: 'عام ادویات:',
      trackOrderLink: 'کیا آپ آرڈر دے چکے ہیں؟ اسٹیٹس چیک کریں',
      trustDrap: '۱۰۰٪ لائسنس یافتہ فارمیسی',
      trustDrapSub: 'حکومتی قواعد کے مطابق تصدیق شدہ',
      trustCall: 'فون پر تصدیق',
      trustCallSub: 'دوا بھیجنے سے پہلے کال کی جائے گی',
      trustStock: 'موجودہ اسٹاک',
      trustStockSub: 'ایکسپائری کی مکمل جانچ',
      trustCash: 'نقد ادائیگی (Cash)',
      trustCashSub: 'دوا ملنے پر کیش ادا کریں',
      nearbyPharmaciesHeading: 'آپ کے قریبی میڈیکل اسٹورز',
      nearbyPharmaciesSub: 'اپنے قریبی لائسنس یافتہ میڈیکل اسٹورز کا پتہ، رابطہ اور فاصلہ دیکھیں۔',
      viewMap: 'نقشہ دیکھیں',
      viewList: 'فہرست دیکھیں',
      getDirections: 'راستہ دیکھیں',
      callPharmacy: 'کال کریں',
      openHours: 'اوقات',
      categoriesHeading: 'آسان کیٹیگریز',
      categoriesSub: 'کسی بھی بیماری یا کیٹیگری پر کلک کر کے متعلقہ ادویات دیکھیں۔',
      allMeds: 'تمام ادویات',
      catalogBadge: 'فارمیسی ریٹ کا موازنہ',
      availableMedsHeading: 'موجود ادویات اور مختلف فارمیسیوں کے ریٹ',
      availableMedsSub: 'ایک ہی دوا کی مختلف میڈیکل اسٹورز پر قیمت کا براہ راست موازنہ کریں۔',
      chemistPrice: 'فارمیسی قیمت',
      addToCart: 'کارٹ میں شامل کریں',
      compareDetails: 'تفصیل اور قیمت موازنہ',
      howItWorksHeading: 'ڈسپنسری کیئر کیسے کام کرتا ہے؟',
      howItWorksSub: 'محفوظ اور آسان طریقے سے دوا حاصل کرنے کے ۳ مراحل۔',
      step1Title: '۱. دوا تلاش کریں',
      step1Desc: 'دوا کا نام لکھیں اور دیکھیں کن کن قریبی میڈیکل اسٹورز پر دستیاب ہے۔',
      step2Title: '۲. مناسب فارمیسی منتخب کریں',
      step2Desc: 'قیمت اور فاصلہ دیکھ کر مناسب ترین فارمیسی کا انتخاب کریں۔',
      step3Title: '۳. فون کال پر آرڈر کی تصدیق',
      step3Desc: 'آرڈر پیک کرنے سے پہلے فارمیسی کا عملہ آپ کے نمبر پر تصدیقی کال کرے گا۔',
      trustSectionHeading: 'مریضوں کا تحفظ اور شفافیت',
      trust1Title: 'مکمل طور پر تصدیق شدہ فارمیسی',
      trust1Desc: 'صرف مستند ڈرگ سیل لائسنس رکھنے والے اسٹورز ہی رجسٹر کیے جاتے ہیں۔',
      trust2Title: 'سرچ کے لیے لاگ ان کی ضرورت نہیں',
      trust2Desc: 'بغیر اکاونٹ بنائے یا لاگ ان کیے آزادانہ طور پر قیمتیں اور اسٹاک چیک کریں۔',
      trust3Title: 'کیش آن ڈیلیوری / کاؤنٹر ادائیگی',
      trust3Desc: 'دوا ملنے کے بعد نقد رقم ادا کریں۔ کسی آن لائن کارڈ کی ضرورت نہیں۔',
      pharmacyOwnerHeading: 'کیا آپ فارمیسی یا میڈیکل اسٹور کے مالک ہیں؟',
      pharmacyOwnerSub: 'اپنے اسٹور کو کلاؤڈ پی او ایس اور ایکسپائری مینیجمنٹ کے ساتھ ڈیجیٹل بنائیں اور نئے مریضوں تک رسائی حاصل کریں۔',
      registerPharmBtn: 'اپنی فارمیسی رجسٹر کریں',
      pharmLoginBtn: 'فارمیسی لاگ ان',
      distFilterAll: 'تمام فاصلے',
      distFilter5: '5 کلومیٹر کے اندر',
      distFilter10: '10 کلومیٹر کے اندر',
      distFilter25: '25 کلومیٹر کے اندر',
    }
  }[lang];

  // Detect GPS Location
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
        setGeoStatus('granted');
      },
      () => setGeoStatus('denied'),
      { timeout: 7000 }
    );
  }, []);

  // Fetch Categories
  const fetchCategories = async () => {
    try {
      const res = await apiClient.get('/inventory/categories/');
      const data = res.data.results || res.data;
      if (Array.isArray(data)) setCategories(data);
    } catch (err) {
      console.warn('Failed to fetch categories:', err);
    }
  };

  // Fetch Public Medicines
  const fetchMedicines = async () => {
    setLoadingMedicines(true);
    try {
      const params = new URLSearchParams();
      if (medicineQuery.trim()) params.append('search', medicineQuery.trim());
      if (selectedCity !== 'ALL') params.append('city', selectedCity);
      if (selectedCategory !== 'ALL') params.append('category', selectedCategory);

      const res = await apiClient.get(`/inventory/public-medicines/?${params.toString()}`);
      const data = res.data.results || res.data;
      if (Array.isArray(data)) setMedicines(data);
    } catch (err) {
      console.warn('Failed to fetch public medicines:', err);
    } finally {
      setLoadingMedicines(false);
    }
  };

  // Fetch Verified Pharmacies
  const fetchPharmacies = async () => {
    setLoadingPharmacies(true);
    try {
      const params = new URLSearchParams();
      if (selectedCity !== 'ALL') params.append('city', selectedCity);
      if (pharmacyQuery.trim()) params.append('search', pharmacyQuery.trim());
      if (selectedPharmacyArea !== 'ALL') params.append('area', selectedPharmacyArea);
      if (distanceRadius > 0) params.append('radius', distanceRadius.toString());
      if (userCoords) {
        params.append('lat', userCoords.lat.toString());
        params.append('lng', userCoords.lng.toString());
      }
      const res = await apiClient.get(`/pharmacies/public/?${params.toString()}`);
      const data = res.data.results || res.data;
      if (Array.isArray(data)) {
        // Enforce approved and active pharmacies only
        setPharmacies(data.filter(p => p.verification_status === 'APPROVED' && p.is_active));
      }
    } catch (err) {
      console.warn('Failed to fetch pharmacies:', err);
    } finally {
      setLoadingPharmacies(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchPharmacies();
  }, [userCoords, selectedCity, selectedPharmacyArea, distanceRadius]);

  useEffect(() => {
    fetchMedicines();
  }, [selectedCategory, selectedCity]);

  const handleMedicineSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMedicines();
  };

  const handlePharmacySearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPharmacies();
  };

  const handleAddToCart = (med: PublicMedicine) => {
    const activeBatch = med.batches && med.batches.length > 0 ? med.batches[0] : null;
    if (!activeBatch) {
      alert('This medicine batch is currently unavailable.');
      return;
    }

    addToCart(
      {
        medicineId: med.id,
        medicineName: `${med.name} ${med.strength ? `(${med.strength})` : ''}`,
        genericName: med.generic_name,
        brand: med.brand,
        strength: med.strength,
        pharmacyId: med.pharmacy_id,
        pharmacyName: med.pharmacy_name,
        pharmacyCity: med.pharmacy_city,
        pharmacyAddress: med.pharmacy_address,
        pharmacyPhone: med.pharmacy_phone,
        batchId: activeBatch.id,
        batchNumber: activeBatch.batch_number,
        price: parseFloat(activeBatch.selling_price) || med.min_price || 0,
        maxStock: activeBatch.available_stock || med.total_available_stock || 1,
      },
      1
    );

    setAddedNotice(`Added "${med.name}" to cart!`);
    setTimeout(() => setAddedNotice(null), 3000);
  };

  // Find all chemist listings for the same medicine to compare
  const sameMedicineListings = useMemo(() => {
    if (!selectedMedDetail) return [];
    return medicines.filter(
      m => m.name.toLowerCase().trim() === selectedMedDetail.name.toLowerCase().trim() ||
           (m.generic_name.toLowerCase().trim() === selectedMedDetail.generic_name.toLowerCase().trim() &&
            m.strength.toLowerCase().trim() === selectedMedDetail.strength.toLowerCase().trim())
    );
  }, [selectedMedDetail, medicines]);

  return (
    <div className={`bg-[#F7FAF9] text-[#172B35] ${lang === 'ur' ? 'font-sans' : 'font-sans'}`}>

      {/* Floating Add-to-Cart Notification */}
      {addedNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#172B35] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center space-x-3 border border-[#159B72]/30 animate-in slide-in-from-bottom-5">
          <div className="w-7 h-7 rounded-full bg-[#159B72] flex items-center justify-center text-white">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold">{addedNotice}</div>
            {onOpenCart && (
              <div className="text-[11px] text-[#159B72] cursor-pointer hover:underline" onClick={onOpenCart}>
                View Cart ({totalItems} items) &rarr;
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          1. HERO SECTION: BILINGUAL CUSTOMER DISCOVERY (HIGHEST PRIORITY)
          ===================================================================== */}
      <section className="relative overflow-hidden pt-8 pb-14 lg:pt-12 lg:pb-20 bg-gradient-to-b from-[#F0FDF8] via-[#F7FAF9] to-[#F7FAF9]">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#159B72]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-10 w-80 h-80 bg-[#12A89D]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
          
          {/* Top Trust Badge + Language Switcher */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="inline-flex items-center space-x-2 bg-white px-4 py-1.5 rounded-full border border-[#159B72]/20 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#159B72] animate-pulse" />
              <span className="text-xs font-bold text-[#087653] uppercase tracking-wide">
                {t.badge}
              </span>
            </div>

            {/* Language Toggle Button */}
            <button
              onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-[#159B72] rounded-xl text-xs font-bold text-[#172B35] shadow-xs transition"
              title="Toggle English / اردو"
            >
              <Languages className="w-4 h-4 text-[#159B72]" />
              <span>{lang === 'en' ? 'اردو میں دیکھیں (Urdu)' : 'View in English'}</span>
            </button>
          </div>

          {/* Main Headline & Supporting Text */}
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#172B35] leading-tight">
              {t.heroHeading1} <span className="text-[#159B72]">{t.heroHeading2}</span>
            </h1>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
              {t.heroSubtitle}
            </p>
          </div>

          {/* DUAL SEARCH CONTAINER (Clearly separated option 1 and option 2) */}
          <div className="max-w-4xl mx-auto bg-white p-4 sm:p-5 rounded-3xl shadow-soft border border-slate-200/90 space-y-4">
            
            {/* Two Clearly Separated Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100/80 rounded-2xl">
              <button
                type="button"
                onClick={() => setSearchTab('medicine')}
                className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                  searchTab === 'medicine'
                    ? 'bg-[#159B72] text-white shadow-sm'
                    : 'text-[#718096] hover:text-[#172B35] hover:bg-white/60'
                }`}
              >
                <Pill className="w-4 h-4" />
                <span className="truncate">{t.tabMedicine}</span>
              </button>

              <button
                type="button"
                onClick={() => setSearchTab('pharmacy')}
                className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                  searchTab === 'pharmacy'
                    ? 'bg-[#159B72] text-white shadow-sm'
                    : 'text-[#718096] hover:text-[#172B35] hover:bg-white/60'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span className="truncate">{t.tabPharmacy}</span>
              </button>
            </div>

            {/* OPTION 1: FIND MEDICINE FORM */}
            {searchTab === 'medicine' && (
              <form onSubmit={handleMedicineSearchSubmit} className="space-y-3">
                <div className="flex flex-col md:flex-row items-center gap-2.5">
                  
                  {/* Medicine Search Field */}
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                    <input
                      type="text"
                      value={medicineQuery}
                      onChange={(e) => setMedicineQuery(e.target.value)}
                      placeholder={t.medInputPlaceholder}
                      className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#159B72] focus:bg-white transition"
                    />
                  </div>

                  {/* City Selection */}
                  <div className="relative w-full md:w-44">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full pl-10 pr-8 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#159B72] appearance-none cursor-pointer"
                    >
                      <option value="ALL">{t.allCities}</option>
                      <option value="Mianwali">Mianwali</option>
                      <option value="Lahore">Lahore</option>
                      <option value="Islamabad">Islamabad</option>
                      <option value="Rawalpindi">Rawalpindi</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-4 pointer-events-none" />
                  </div>

                  {/* Search Button */}
                  <button
                    type="submit"
                    className="w-full md:w-auto px-7 py-3 rounded-2xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-xs shadow-md shadow-[#159B72]/20 transition flex items-center justify-center space-x-2 shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{t.searchBtn}</span>
                  </button>
                </div>

                {/* Popular Medicine Suggestions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#718096]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-500">{t.popularMeds}</span>
                    {['Panadol 500mg', 'Augmentin 625mg', 'Brufen 400mg', 'Softin 10mg', 'Risek 20mg', 'Glucophage 500mg'].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setMedicineQuery(term);
                          fetchMedicines();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#159B72]/10 hover:text-[#087653] transition font-medium"
                      >
                        {term}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onOpenCustomerLogin}
                    className="text-[#159B72] hover:text-[#087653] font-semibold hover:underline inline-flex items-center space-x-1 ml-auto"
                  >
                    <span>{t.trackOrderLink}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </form>
            )}

            {/* OPTION 2: FIND PHARMACY FORM */}
            {searchTab === 'pharmacy' && (
              <form onSubmit={handlePharmacySearchSubmit} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  
                  {/* Pharmacy Name Search */}
                  <div className="relative md:col-span-4 w-full">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                    <input
                      type="text"
                      value={pharmacyQuery}
                      onChange={(e) => setPharmacyQuery(e.target.value)}
                      placeholder={t.pharmInputPlaceholder}
                      className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#159B72] focus:bg-white transition"
                    />
                  </div>

                  {/* City Selection */}
                  <div className="relative md:col-span-3 w-full">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full pl-10 pr-8 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#159B72] appearance-none cursor-pointer"
                    >
                      <option value="ALL">{t.allCities}</option>
                      <option value="Mianwali">Mianwali</option>
                      <option value="Lahore">Lahore</option>
                      <option value="Islamabad">Islamabad</option>
                      <option value="Rawalpindi">Rawalpindi</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-4 pointer-events-none" />
                  </div>

                  {/* Area Selection */}
                  <div className="relative md:col-span-2 w-full">
                    <select
                      value={selectedPharmacyArea}
                      onChange={(e) => setSelectedPharmacyArea(e.target.value)}
                      className="w-full px-3 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#159B72] appearance-none cursor-pointer"
                    >
                      <option value="ALL">{t.allAreas}</option>
                      <option value="DHQ Hospital Road">DHQ Road</option>
                      <option value="Kachehri Bazar">Kachehri</option>
                      <option value="PAF Road">PAF Road</option>
                      <option value="Gulberg">Gulberg</option>
                      <option value="Blue Area">Blue Area</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-4 pointer-events-none" />
                  </div>

                  {/* Use My Location GPS Button */}
                  <div className="md:col-span-2 w-full">
                    <button
                      type="button"
                      onClick={detectLocation}
                      disabled={geoStatus === 'detecting'}
                      className="w-full px-2 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-[#718096] hover:text-[#159B72] hover:bg-slate-50 transition flex items-center justify-center space-x-1"
                      title="Detect GPS location"
                    >
                      <Compass className={`w-3.5 h-3.5 ${geoStatus === 'detecting' ? 'animate-spin text-[#159B72]' : ''}`} />
                      <span className="truncate">
                        {geoStatus === 'detecting' ? t.gpsDetecting : geoStatus === 'granted' ? t.gpsActive : t.useGps}
                      </span>
                    </button>
                  </div>

                  {/* Submit Button */}
                  <div className="md:col-span-1 w-full">
                    <button
                      type="submit"
                      className="w-full py-3 rounded-2xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-xs shadow-md shadow-[#159B72]/20 transition flex items-center justify-center"
                      title={t.searchBtn}
                    >
                      <Search className="w-4 h-4" />
                    </button>
                  </div>

                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#718096]">
                  <span className="font-semibold text-slate-500">Popular Hubs:</span>
                  {['DHQ Hospital Road', 'Kachehri Bazar', 'PAF Road', 'Gulberg Lahore', 'Blue Area Islamabad'].map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setPharmacyQuery(area);
                        fetchPharmacies();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#159B72]/10 hover:text-[#087653] transition font-medium"
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </form>
            )}

          </div>

          {/* Micro Trust Proof Bar */}
          <div className="pt-2 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-white/70 rounded-2xl border border-slate-200/60 shadow-2xs">
              <div className="font-black text-lg text-[#172B35]">{t.trustDrap}</div>
              <div className="text-[11px] text-[#718096]">{t.trustDrapSub}</div>
            </div>
            <div className="p-3 bg-white/70 rounded-2xl border border-slate-200/60 shadow-2xs">
              <div className="font-black text-lg text-[#159B72]">{t.trustCall}</div>
              <div className="text-[11px] text-[#718096]">{t.trustCallSub}</div>
            </div>
            <div className="p-3 bg-white/70 rounded-2xl border border-slate-200/60 shadow-2xs">
              <div className="font-black text-lg text-[#12A89D]">{t.trustStock}</div>
              <div className="text-[11px] text-[#718096]">{t.trustStockSub}</div>
            </div>
            <div className="p-3 bg-white/70 rounded-2xl border border-slate-200/60 shadow-2xs">
              <div className="font-black text-lg text-[#172B35]">{t.trustCash}</div>
              <div className="text-[11px] text-[#718096]">{t.trustCashSub}</div>
            </div>
          </div>

        </div>
      </section>

      {/* =====================================================================
          2. SIMPLE INSTRUCTIONS: 3-STEP VISUAL GUIDE (PROMINENT FOR ORDINARY USERS)
          ===================================================================== */}
      <section className="py-12 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider block">
              Easy 3-Step Ordering
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#172B35] tracking-tight">
              {t.howItWorksHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[#718096]">
              {t.howItWorksSub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Step 1 */}
            <div className="bg-[#F7FAF9] rounded-3xl p-6 border border-slate-200/90 space-y-3 relative">
              <div className="w-12 h-12 rounded-2xl bg-[#159B72]/15 text-[#087653] flex items-center justify-center font-black text-lg">
                1
              </div>
              <h3 className="font-bold text-base text-[#172B35]">{t.step1Title}</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                {t.step1Desc}
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-[#F7FAF9] rounded-3xl p-6 border border-slate-200/90 space-y-3 relative">
              <div className="w-12 h-12 rounded-2xl bg-[#12A89D]/15 text-[#12A89D] flex items-center justify-center font-black text-lg">
                2
              </div>
              <h3 className="font-bold text-base text-[#172B35]">{t.step2Title}</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                {t.step2Desc}
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-[#F7FAF9] rounded-3xl p-6 border border-slate-200/90 space-y-3 relative">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-black text-lg">
                3
              </div>
              <h3 className="font-bold text-base text-[#172B35]">{t.step3Title}</h3>
              <p className="text-xs text-[#718096] leading-relaxed">
                {t.step3Desc}
              </p>
            </div>

          </div>

          {/* Prominent Call Notice Banner */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center space-x-3 text-xs text-amber-900">
            <Phone className="w-5 h-5 text-amber-600 shrink-0" />
            <p>
              <strong>Important Safety Requirement:</strong> Every order requires a phone confirmation call from the licensed pharmacist before stock is reserved and packed.
            </p>
          </div>

        </div>
      </section>

      {/* =====================================================================
          3. PHARMACIES NEAR YOU (WITH MAP/LIST TOGGLE & DISTANCE FILTER)
          ===================================================================== */}
      <section className="py-14 bg-[#F7FAF9] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider block">
                Verified Community Chemists
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#172B35] tracking-tight">
                {t.nearbyPharmaciesHeading}
              </h2>
              <p className="text-xs text-[#718096] mt-1">
                {t.nearbyPharmaciesSub}
              </p>
            </div>

            {/* Controls: Radius + GPS + Map/List Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              
              {/* Distance Radius Filter */}
              <select
                value={distanceRadius}
                onChange={(e) => setDistanceRadius(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#172B35]"
              >
                <option value={0}>{t.distFilterAll}</option>
                <option value={5}>{t.distFilter5}</option>
                <option value={10}>{t.distFilter10}</option>
                <option value={25}>{t.distFilter25}</option>
              </select>

              {/* View Mode Toggle */}
              <div className="flex items-center p-1 bg-white border border-slate-200 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPharmacyViewMode('list')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    pharmacyViewMode === 'list' ? 'bg-[#159B72] text-white' : 'text-[#718096]'
                  }`}
                >
                  {t.viewList}
                </button>
                <button
                  type="button"
                  onClick={() => setPharmacyViewMode('map')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    pharmacyViewMode === 'map' ? 'bg-[#159B72] text-white' : 'text-[#718096]'
                  }`}
                >
                  {t.viewMap}
                </button>
              </div>

            </div>
          </div>

          {/* Pharmacy View Body */}
          {loadingPharmacies ? (
            <div className="py-12 text-center text-xs text-[#718096] space-y-2">
              <div className="w-8 h-8 mx-auto border-2 border-[#159B72] border-t-transparent rounded-full animate-spin" />
              <span>Loading registered pharmacies...</span>
            </div>
          ) : pharmacies.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
              <Building2 className="w-8 h-8 mx-auto text-slate-300" />
              <div className="font-bold text-sm text-[#172B35]">No Pharmacies Found</div>
              <p className="text-xs text-[#718096]">No approved pharmacies match your selected location filter.</p>
            </div>
          ) : pharmacyViewMode === 'map' ? (
            <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-soft">
              <PharmacyLocationMap
                pharmacies={pharmacies}
                userLocation={userCoords}
                height="480px"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pharmacies.map((pharm) => (
                <div
                  key={pharm.id}
                  className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-soft hover:border-[#159B72] transition space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-[#159B72]/15 text-[#087653] flex items-center justify-center font-bold">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-[#172B35] leading-snug">{pharm.name}</h4>
                          <span className="text-[11px] text-[#718096]">{pharm.city}{pharm.area ? ` • ${pharm.area}` : ''}</span>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                        DRAP Verified
                      </span>
                    </div>

                    <p className="text-xs text-[#718096] flex items-start space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{pharm.address}</span>
                    </p>

                    {pharm.distance_text && (
                      <div className="text-[11px] font-semibold text-[#159B72] bg-emerald-50/70 px-2 py-1 rounded-lg inline-block">
                        📍 {pharm.distance_text}
                      </div>
                    )}

                    <div className="text-[11px] text-slate-500 flex items-center space-x-2 pt-1">
                      <Clock className="w-3 h-3 text-[#159B72]" />
                      <span>
                        {pharm.opening_time ? `${pharm.opening_time.slice(0, 5)} - ${pharm.closing_time?.slice(0, 5)}` : '08:00 - 23:00'}
                      </span>
                    </div>

                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={`tel:${pharm.phone_number}`}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#172B35] hover:text-[#159B72] hover:bg-slate-50 transition flex items-center space-x-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#159B72]" />
                      <span>{t.callPharmacy}</span>
                    </a>

                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pharm.name} ${pharm.address} ${pharm.city}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition flex items-center space-x-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t.getDirections}</span>
                    </a>
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>
      </section>

      {/* =====================================================================
          4. THERAPEUTIC MEDICINE CATEGORIES (ACTUAL DB DATA)
          ===================================================================== */}
      <section className="py-12 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider block">
                {t.categoriesHeading}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#172B35] tracking-tight">
                {t.categoriesHeading}
              </h2>
              <p className="text-xs text-[#718096] mt-1">
                {t.categoriesSub}
              </p>
            </div>
            
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setMedicineQuery('');
                fetchMedicines();
              }}
              className="text-xs font-bold text-[#159B72] hover:underline self-start sm:self-auto"
            >
              Reset Filters & Show All
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                fetchMedicines();
              }}
              className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                selectedCategory === 'ALL'
                  ? 'bg-[#159B72] text-white border-[#159B72] shadow-md shadow-[#159B72]/20 font-bold'
                  : 'bg-[#F7FAF9] border-slate-200 hover:border-[#159B72]/40 text-[#172B35]'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center mb-2">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold leading-tight">{t.allMeds}</div>
                <div className={`text-[10px] mt-0.5 ${selectedCategory === 'ALL' ? 'text-white/80' : 'text-slate-400'}`}>
                  Full Catalog
                </div>
              </div>
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    fetchMedicines();
                  }}
                  className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#159B72] text-white border-[#159B72] shadow-md shadow-[#159B72]/20 font-bold'
                      : 'bg-[#F7FAF9] border-slate-200 hover:border-[#159B72]/40 text-[#172B35]'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-white text-[#159B72] shadow-2xs'
                  }`}>
                    <Pill className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-tight line-clamp-1">{cat.name}</div>
                    <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                      {cat.medicine_count} available
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

        </div>
      </section>

      {/* =====================================================================
          5. AVAILABLE MEDICINES & PRICE COMPARISON GRID
          ===================================================================== */}
      <section className="py-14 bg-[#F7FAF9] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-[#087653] uppercase tracking-wider block">
                {t.catalogBadge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#172B35] tracking-tight">
                {t.availableMedsHeading}
              </h2>
              <p className="text-xs text-[#718096] mt-1">
                {t.availableMedsSub}
              </p>
            </div>
            {onOpenCart && totalItems > 0 && (
              <button
                onClick={onOpenCart}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#159B72] text-white text-xs font-bold shadow-xs hover:bg-[#087653] transition self-start sm:self-auto"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Open Cart ({totalItems})</span>
              </button>
            )}
          </div>

          {loadingMedicines ? (
            <div className="py-16 text-center text-xs text-[#718096] space-y-2">
              <div className="w-8 h-8 mx-auto border-2 border-[#159B72] border-t-transparent rounded-full animate-spin" />
              <span>Fetching live medicine stock...</span>
            </div>
          ) : medicines.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <Pill className="w-10 h-10 mx-auto text-slate-300" />
              <h4 className="font-bold text-base text-[#172B35]">No Medicines Found</h4>
              <p className="text-xs text-[#718096] max-w-sm mx-auto">
                No active medicines match your search criteria. Try selecting another city or clearing your search.
              </p>
              <button
                onClick={() => {
                  setMedicineQuery('');
                  setSelectedCity('ALL');
                  setSelectedCategory('ALL');
                  fetchMedicines();
                }}
                className="px-4 py-2 rounded-xl bg-[#159B72] text-white text-xs font-bold"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {medicines.map((med) => {
                const isOutOfStock = med.availability_status === 'OUT_OF_STOCK';
                const isLimited = med.availability_status === 'LIMITED_STOCK';

                return (
                  <div
                    key={`${med.id}-${med.pharmacy_id}`}
                    className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-soft hover:border-[#159B72]/40 transition space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      
                      {/* Top Badges */}
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#159B72]/10 text-[#087653] uppercase tracking-wide">
                          {med.category_name || 'General'}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isOutOfStock 
                            ? 'bg-rose-50 text-rose-700 border-rose-200' 
                            : isLimited 
                              ? 'bg-amber-50 text-amber-800 border-amber-200' 
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}>
                          {isOutOfStock ? 'Out of Stock' : isLimited ? 'Limited Stock' : 'In Stock'}
                        </span>
                      </div>

                      {/* Title & Generic Formula */}
                      <div>
                        <h3 className="font-black text-base text-[#172B35] leading-snug">{med.name}</h3>
                        <p className="text-xs text-[#718096] mt-0.5">
                          {med.generic_name} {med.strength ? `• ${med.strength}` : ''} ({med.form})
                        </p>
                        {med.brand && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Manufacturer: {med.brand}
                          </div>
                        )}
                      </div>

                      {/* Stocking Pharmacy Details */}
                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#172B35] flex items-center">
                            <Building2 className="w-3.5 h-3.5 mr-1 text-[#159B72]" />
                            {med.pharmacy_name}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100/60 px-1.5 py-0.5 rounded">
                            Verified
                          </span>
                        </div>
                        <div className="text-[11px] text-[#718096]">
                          {med.pharmacy_address}, {med.pharmacy_city}
                        </div>
                      </div>

                    </div>

                    {/* Bottom Pricing & Actions */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">{t.chemistPrice}</div>
                        <div className="font-black text-base text-[#159B72]">
                          PKR {med.min_price ? med.min_price.toFixed(2) : '35.00'}
                        </div>
                      </div>

                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedMedDetail(med)}
                          className="px-3 py-2 rounded-xl border border-slate-200 text-[#172B35] hover:text-[#159B72] hover:bg-slate-50 text-xs font-bold transition"
                          title="Compare with other pharmacies"
                        >
                          {t.compareDetails}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAddToCart(med)}
                          disabled={isOutOfStock}
                          className="px-3.5 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-40 text-white text-xs font-bold shadow-xs transition flex items-center space-x-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t.addToCart}</span>
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>
      </section>

      {/* =====================================================================
          6. MEDICINE DETAIL & MULTI-CHEMIST COMPARISON MODAL
          ===================================================================== */}
      {selectedMedDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 my-8">
            
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#159B72]/10 text-[#087653] uppercase">
                  {selectedMedDetail.category_name || 'Medicine SKU'}
                </span>
                <h3 className="text-xl font-black text-[#172B35] mt-1">{selectedMedDetail.name}</h3>
                <p className="text-xs text-[#718096]">
                  Generic: <strong>{selectedMedDetail.generic_name}</strong> • {selectedMedDetail.strength} ({selectedMedDetail.form})
                </p>
              </div>

              <button
                onClick={() => setSelectedMedDetail(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Description & Indications */}
            {selectedMedDetail.description && (
              <div className="p-3 bg-slate-50 rounded-2xl text-xs text-[#718096] leading-relaxed">
                <span className="font-bold text-[#172B35] block mb-1">Clinical Indications:</span>
                {selectedMedDetail.description}
              </div>
            )}

            {/* Multi-Chemist Comparison Table */}
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-[#172B35] flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[#159B72]" />
                <span>Pharmacies Stocking This Medicine</span>
              </h4>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {sameMedicineListings.map((listing) => (
                  <div
                    key={`${listing.id}-${listing.pharmacy_id}`}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-[#F7FAF9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#172B35]">{listing.pharmacy_name}</div>
                      <div className="text-[11px] text-[#718096]">
                        {listing.pharmacy_address}, {listing.pharmacy_city}
                      </div>
                      <div className="text-[10px] text-emerald-700 mt-0.5 font-semibold">
                        Available Stock: {listing.total_available_stock} units
                      </div>
                    </div>

                    <div className="text-right space-y-1.5 shrink-0">
                      <div className="font-black text-sm text-[#159B72]">
                        PKR {listing.min_price ? listing.min_price.toFixed(2) : '35.00'}
                      </div>
                      <button
                        onClick={() => {
                          handleAddToCart(listing);
                          setSelectedMedDetail(null);
                        }}
                        className="px-3 py-1.5 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl transition"
                      >
                        Select & Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedMedDetail(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#172B35]"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* =====================================================================
          7. PATIENT SAFETY & CASH PAYMENT COMPLIANCE (TRUST SECTION)
          ===================================================================== */}
      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="max-w-3xl mx-auto text-center space-y-2">
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider block">
              Safety & Regulation
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#172B35] tracking-tight">
              {t.trustSectionHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#718096]">
            
            <div className="p-6 rounded-3xl bg-[#F7FAF9] border border-slate-200/80 space-y-2.5">
              <Building2 className="w-6 h-6 text-[#159B72]" />
              <h4 className="font-bold text-sm text-[#172B35]">{t.trust1Title}</h4>
              <p className="leading-relaxed">
                {t.trust1Desc}
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F7FAF9] border border-slate-200/80 space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[#12A89D]" />
              <h4 className="font-bold text-sm text-[#172B35]">{t.trust2Title}</h4>
              <p className="leading-relaxed">
                {t.trust2Desc}
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F7FAF9] border border-slate-200/80 space-y-2.5">
              <Truck className="w-6 h-6 text-[#087653]" />
              <h4 className="font-bold text-sm text-[#172B35]">{t.trust3Title}</h4>
              <p className="leading-relaxed">
                {t.trust3Desc}
              </p>
            </div>

          </div>

          {/* Medical Advice Disclaimer */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-[11px] leading-relaxed flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p>
              <strong>Medical Disclaimer:</strong> DispensaryCare is an inventory and prescription fulfillment platform. Always consult a certified medical practitioner or qualified physician before using any pharmaceutical drugs. Prescriptions are checked upon pharmacist phone call.
            </p>
          </div>

        </div>
      </section>

      {/* =====================================================================
          8. DEDICATED PHARMACY OWNER SECTION (B2B PMS)
          ===================================================================== */}
      <section className="py-16 bg-gradient-to-b from-[#172B35] to-[#0D1C24] text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#159B72]/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-10">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-[#159B72] uppercase tracking-wider bg-[#159B72]/20 px-3.5 py-1.5 rounded-full border border-[#159B72]/30">
              For Pharmacy Owners & Chemist Chains
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
              {t.pharmacyOwnerHeading}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed font-light">
              {t.pharmacyOwnerSub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-slate-800/60 rounded-3xl p-6 border border-slate-700 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#159B72]/20 text-[#159B72] flex items-center justify-center font-bold">
                <Pill className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-white">Batch FEFO & Expiry Defense</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Automatic alerts ensure you dispense earliest-expiring stock first and eliminate dead inventory write-offs.
              </p>
            </div>

            <div className="bg-slate-800/60 rounded-3xl p-6 border border-slate-700 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#12A89D]/20 text-[#12A89D] flex items-center justify-center font-bold">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-white">Fast Counter POS & Cash Billing</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Barcode-ready counter POS with real-time stock deduction, percentage discounts, change calculation, and printable thermal receipts.
              </p>
            </div>

            <div className="bg-slate-800/60 rounded-3xl p-6 border border-slate-700 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Phone className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-white">Phone-Confirmed Marketplace Orders</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Receive online orders from local patients. Conduct phone verification, record call outcomes, and atomically reserve stock upon confirmation.
              </p>
            </div>

          </div>

          {/* Registration Banner CTA */}
          <div className="bg-gradient-to-r from-[#087653] to-[#159B72] rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2 text-center sm:text-left">
              <h3 className="text-2xl font-black text-white">Ready to register your pharmacy?</h3>
              <p className="text-xs text-emerald-100 max-w-xl">
                Submit your drug license for platform verification. Start with a 14-day free trial on our Professional Chemist SaaS plan.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto shrink-0">
              <button
                onClick={() => onNavigate('for_pharmacies')}
                className="px-6 py-3.5 rounded-xl bg-white text-[#172B35] font-bold text-xs hover:bg-slate-100 transition shadow-md"
              >
                Learn More About PMS
              </button>
              <button
                onClick={onOpenPharmacyLogin}
                className="px-6 py-3.5 rounded-xl bg-[#172B35] text-white font-bold text-xs hover:bg-slate-900 transition shadow-md"
              >
                {t.pharmLoginBtn}
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* =====================================================================
          9. FREQUENTLY ASKED QUESTIONS
          ===================================================================== */}
      <section className="py-16 bg-[#F7FAF9] border-t border-slate-200/70">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#172B35] tracking-tight">Frequently Asked Questions</h2>
            <p className="text-xs text-[#718096]">Answers to common questions about DispensaryCare for patients and pharmacy owners.</p>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "Do I need an account to search for medicines or compare pharmacy prices?",
                a: "No! DispensaryCare allows guests to freely search medicine names, compare chemist prices, check batch availability, and find pharmacy locations without logging in. You only need to create an account when placing an order so we can confirm your phone number."
              },
              {
                q: "Why must I verify my email with an OTP code?",
                a: "To protect patients and pharmacies against spam and fake orders, all customers must verify their email address with a 6-digit one-time password (OTP) sent to their inbox."
              },
              {
                q: "Why does the pharmacy call me before fulfilling my order?",
                a: "In compliance with healthcare safety standards, pharmacy staff call your confirmed phone number to verify prescription instructions, discuss dosage, and confirm your availability for counter pickup or COD delivery."
              },
              {
                q: "What payment methods are supported?",
                a: "DispensaryCare strictly operates on a Cash on Handover model: you pay cash directly to the chemist at the store counter or to the delivery rider upon arrival. There are zero online payment fees."
              },
              {
                q: "How do independent pharmacies join DispensaryCare?",
                a: "Pharmacy owners can click 'Register Your Pharmacy', provide store location details, and upload their valid Drug Sale License document. Once approved by our platform administrator, you can immediately manage inventory and receive orders."
              }
            ].map((faq, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left font-bold text-xs text-[#172B35] flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180 text-[#159B72]' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 pt-1 text-xs text-[#718096] leading-relaxed border-t border-slate-100">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

    </div>
  );
};
