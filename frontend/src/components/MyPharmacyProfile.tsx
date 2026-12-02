import React, { useState, useEffect } from 'react';
import { 
  Building, 
  ShieldCheck, 
  Clock, 
  FileText, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  MapPin,
  Navigation,
  ExternalLink
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PharmacyDetail } from '../types';
import { PharmacyLocationMap } from './PharmacyLocationMap';

export const MyPharmacyProfile: React.FC = () => {
  const { refreshProfile, logout } = useAuth();
  const [pharmacy, setPharmacy] = useState<PharmacyDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [editing, setEditing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form fields
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [openingTime, setOpeningTime] = useState('08:00');
  const [closingTime, setClosingTime] = useState('23:00');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [accountActionLoading, setAccountActionLoading] = useState(false);

  const handleOwnerAccountAction = async (action: 'DEACTIVATE' | 'DELETE') => {
    const confirmMsg =
      action === 'DELETE'
        ? 'Are you sure you want to delete/archive your Pharmacy Owner account? You will no longer be able to sign in, while all historical orders, sales, and inventory records will be safely preserved.'
        : 'Are you sure you want to deactivate your Pharmacy Owner account? Your store will be paused and you will not be able to sign in until reactivated.';
    if (!window.confirm(confirmMsg)) return;

    setAccountActionLoading(true);
    setError(null);
    try {
      await apiClient.post('/auth/owner-account/status/', {
        action,
        confirm: true,
      });
      logout();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update owner account status.');
    } finally {
      setAccountActionLoading(false);
    }
  };

  const fetchPharmacy = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<PharmacyDetail>('/pharmacies/my-pharmacy/');
      setPharmacy(res.data);
      setPhone(res.data.phone_number);
      setEmail(res.data.email || '');
      setAddress(res.data.address);
      setCity(res.data.city);
      setLatitude(res.data.latitude ?? 32.5833);
      setLongitude(res.data.longitude ?? 71.5333);
      setOpeningTime(res.data.opening_time?.slice(0, 5) || '08:00');
      setClosingTime(res.data.closing_time?.slice(0, 5) || '23:00');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load pharmacy profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacy();
  }, []);

  // GPS Geolocation Detection
  const handleDetectCurrentGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setDetectingGps(false);
        setSuccessMsg(`GPS coordinates detected: ${lat}, ${lng}. Click "Save Pin Location" to store.`);
      },
      (err) => {
        setDetectingGps(false);
        setError(`Failed to retrieve GPS location: ${err.message}. You can manually pick on the map below.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Quick preset Pakistani city locator
  const handleSelectPresetCity = (cName: string, cLat: number, cLng: number) => {
    setCity(cName);
    setLatitude(cLat);
    setLongitude(cLng);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    const formData = new FormData();
    formData.append('phone_number', phone);
    formData.append('email', email);
    formData.append('address', address);
    formData.append('city', city);
    if (latitude !== null && latitude !== undefined) {
      formData.append('latitude', latitude.toString());
    }
    if (longitude !== null && longitude !== undefined) {
      formData.append('longitude', longitude.toString());
    }
    formData.append('opening_time', `${openingTime}:00`);
    formData.append('closing_time', `${closingTime}:00`);
    if (licenseFile) {
      formData.append('license_document', licenseFile);
    }

    try {
      const res = await apiClient.patch('/pharmacies/my-pharmacy/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPharmacy(res.data);
      setEditing(false);
      setSuccessMsg('Pharmacy profile and shop coordinates successfully updated on DispensaryCare.');
      await refreshProfile();
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Update failed.';
      setError(msg || 'Failed to update pharmacy details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#159B72] mb-2" />
        Loading pharmacy details...
      </div>
    );
  }

  if (!pharmacy) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
        No pharmacy profile linked to your account.
      </div>
    );
  }

  const isApproved = pharmacy.verification_status === 'APPROVED';
  const isPending = pharmacy.verification_status === 'PENDING';
  const isRejected = pharmacy.verification_status === 'REJECTED';

  return (
    <div className="space-y-6">
      
      {/* Status Banner */}
      <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isApproved 
          ? 'bg-emerald-50/80 border-emerald-200 text-[#087653]' 
          : isPending 
          ? 'bg-amber-50/80 border-amber-200 text-amber-900' 
          : 'bg-rose-50/80 border-rose-200 text-rose-900'
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-xl font-bold ${
            isApproved ? 'bg-emerald-100 text-[#087653]' : isPending ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
          }`}>
            {isApproved ? <ShieldCheck className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
          </div>
          <div>
            <div className="font-black text-sm">
              Regulatory Verification Status: {pharmacy.verification_status}
            </div>
            <p className="text-xs opacity-90">
              {isApproved && "Your pharmacy is officially verified. Your products and shop location are live on the Marketplace."}
              {isPending && "Your application is currently under review by the platform Super Administrator."}
              {isRejected && "Your application was rejected. Please review the deficiency and re-upload your valid license document below."}
            </p>
          </div>
        </div>

        <button
          onClick={() => setEditing(!editing)}
          className="text-xs font-bold px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-xs hover:bg-slate-50 text-[#172B35] transition self-start sm:self-auto"
        >
          {editing ? 'Cancel Editing' : 'Edit Store & Location'}
        </button>
      </div>

      {isRejected && pharmacy.rejection_reason && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl text-xs text-rose-900">
          <span className="font-bold block mb-1">Administrator Rejection Reason:</span>
          <p>{pharmacy.rejection_reason}</p>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Profile View / Edit Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-[#172B35] text-base flex items-center space-x-2">
            <Building className="w-5 h-5 text-[#159B72]" />
            <span>Store Information & Contact Details</span>
          </h3>
          <span className="text-xs text-[#718096]">
            ID: #{pharmacy.id} • Registered Store
          </span>
        </div>

        {!editing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-[#718096] block">Pharmacy Name</span>
              <span className="text-sm font-bold text-[#172B35]">{pharmacy.name}</span>
            </div>

            <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-[#718096] block">Drug License Number</span>
              <span className="text-sm font-mono font-bold text-[#172B35]">{pharmacy.license_number}</span>
            </div>

            <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-[#718096] block">Phone Contact</span>
              <span className="text-[#172B35] font-semibold">{pharmacy.phone_number}</span>
            </div>

            <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-[#718096] block">Email Address</span>
              <span className="text-[#172B35] font-semibold">{pharmacy.email || 'Not configured'}</span>
            </div>

            <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-[#718096] block">Operating Hours</span>
              <span className="text-[#172B35] font-semibold">{pharmacy.opening_time} to {pharmacy.closing_time}</span>
            </div>

            <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-[#718096] block">Store Address & City</span>
              <span className="text-[#172B35] font-semibold">{pharmacy.address}, {pharmacy.city}</span>
            </div>

            {pharmacy.license_document_url && (
              <div className="p-3.5 bg-[#F7FAF9] rounded-xl border border-slate-100 md:col-span-2 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-[#159B72]" />
                  <span className="font-bold text-[#172B35]">Verified Drug License Document</span>
                </div>
                <a
                  href={pharmacy.license_document_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-[#159B72] hover:underline flex items-center space-x-1"
                >
                  <span>View Official Scan</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#172B35] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-[#F7FAF9] focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-[#172B35] mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-[#F7FAF9] focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#172B35] mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-[#F7FAF9] focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-[#172B35] mb-1">Street Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-[#F7FAF9] focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#172B35] mb-1">Opening Time</label>
                <input
                  type="time"
                  value={openingTime}
                  onChange={(e) => setOpeningTime(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-[#F7FAF9]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#172B35] mb-1">Closing Time</label>
                <input
                  type="time"
                  value={closingTime}
                  onChange={(e) => setClosingTime(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-[#F7FAF9]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#172B35] mb-1">Re-upload Drug License (If renewing or correcting deficiency)</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setLicenseFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#159B72]/10 file:text-[#087653] hover:file:bg-[#159B72]/20"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-[#718096] hover:bg-slate-100 rounded-xl font-bold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-[#159B72] hover:bg-[#087653] text-white font-bold rounded-xl transition shadow-xs disabled:opacity-50"
              >
                {submitting ? 'Saving Profile...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* SHOP LOCATION & OPENSTREETMAP DISCOVERY SECTION */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-[#172B35] text-base flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-rose-500" />
                <span>Shop Location & Geolocation Coordinates</span>
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                latitude && longitude ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800'
              }`}>
                {latitude && longitude ? 'GPS Configured' : 'GPS Location Not Set'}
              </span>
            </div>
            <p className="text-xs text-[#718096]">
              Used by customer location-based discovery to calculate distance and show directions.
            </p>
          </div>

          {/* Quick GPS Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetectCurrentGPS}
              disabled={detectingGps}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-[#159B72]/10 hover:text-[#087653] border border-slate-200 text-xs font-bold transition"
            >
              <Navigation className={`w-3.5 h-3.5 ${detectingGps ? 'animate-spin' : ''}`} />
              <span>{detectingGps ? 'Detecting GPS...' : 'Detect Current Location'}</span>
            </button>
          </div>
        </div>

        {/* Coordinate Display & Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-[#F7FAF9] rounded-xl border border-slate-100">
            <span className="text-[10px] font-bold uppercase text-[#718096] block">Latitude</span>
            <span className="font-mono font-bold text-sm text-[#172B35]">
              {latitude !== null ? latitude : 'Not Set'}
            </span>
          </div>

          <div className="p-3 bg-[#F7FAF9] rounded-xl border border-slate-100">
            <span className="text-[10px] font-bold uppercase text-[#718096] block">Longitude</span>
            <span className="font-mono font-bold text-sm text-[#172B35]">
              {longitude !== null ? longitude : 'Not Set'}
            </span>
          </div>

          <div className="p-3 bg-[#F7FAF9] rounded-xl border border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#718096] block">Quick City Preset</span>
              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectPresetCity('Mianwali', 32.5833, 71.5333)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-[10px] hover:border-[#159B72]"
                >
                  Mianwali
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPresetCity('Lahore', 31.5204, 74.3587)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-[10px] hover:border-[#159B72]"
                >
                  Lahore
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPresetCity('Islamabad', 33.6844, 73.0479)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-[10px] hover:border-[#159B72]"
                >
                  Islamabad
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tip Banner */}
        <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-[#087653] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 shrink-0 text-[#159B72]" />
            <span>
              <strong>Map Instruction:</strong> Click anywhere on the map below to accurately place your pharmacy's storefront marker.
            </span>
          </div>
          {latitude && longitude && (
            <button
              onClick={handleUpdate}
              disabled={submitting}
              className="px-3 py-1 bg-[#159B72] hover:bg-[#087653] text-white font-bold rounded-lg text-xs shrink-0 transition"
            >
              Save Pin Location
            </button>
          )}
        </div>

        {/* Interactive OpenStreetMap */}
        <PharmacyLocationMap
          centerLat={latitude ?? 32.5833}
          centerLng={longitude ?? 71.5333}
          zoom={14}
          pharmacies={latitude && longitude ? [{
            id: pharmacy.id,
            name: pharmacy.name,
            address: pharmacy.address,
            city: pharmacy.city,
            latitude: latitude,
            longitude: longitude,
            phone_number: pharmacy.phone_number
          }] : []}
          allowClickToPick={true}
          onSelectCoordinates={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
            setSuccessMsg(`Pin relocated to: ${lat}, ${lng}. Click "Save Pin Location" to confirm.`);
          }}
          height="380px"
        />
      </div>

      {/* 3. PHARMACY OWNER ACCOUNT MANAGEMENT */}
      <div className="bg-white rounded-2xl border border-rose-200/80 shadow-soft p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#172B35]">Owner Account Lifecycle</h3>
            <p className="text-xs text-[#718096] mt-0.5">
              Deactivate your owner account temporarily or archive it safely while preserving all historical pharmacy sales, orders, and inventory records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={accountActionLoading}
              onClick={() => handleOwnerAccountAction('DEACTIVATE')}
              className="px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition disabled:opacity-50"
            >
              Deactivate Account
            </button>
            <button
              type="button"
              disabled={accountActionLoading}
              onClick={() => handleOwnerAccountAction('DELETE')}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition disabled:opacity-50"
            >
              Delete / Archive Account
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};
