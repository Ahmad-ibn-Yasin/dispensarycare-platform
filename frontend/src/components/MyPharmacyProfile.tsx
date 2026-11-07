import React, { useState, useEffect } from 'react';
import { Building, ShieldCheck, Clock, FileText, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PharmacyDetail } from '../types';

export const MyPharmacyProfile: React.FC = () => {
  const { refreshProfile } = useAuth();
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
  const [openingTime, setOpeningTime] = useState('08:00');
  const [closingTime, setClosingTime] = useState('23:00');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append('phone_number', phone);
    formData.append('email', email);
    formData.append('address', address);
    formData.append('city', city);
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
      setSuccessMsg('Pharmacy profile and compliance documentation updated.');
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
        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-600 mb-2" />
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
      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
        isApproved 
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
          : isPending 
          ? 'bg-amber-50 border-amber-200 text-amber-900' 
          : 'bg-rose-50 border-rose-200 text-rose-900'
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-xl font-bold ${
            isApproved ? 'bg-emerald-100 text-emerald-700' : isPending ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
          }`}>
            {isApproved ? <ShieldCheck className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div>
            <div className="font-bold text-sm">
              Regulatory Status: {pharmacy.verification_status}
            </div>
            <p className="text-xs opacity-85">
              {isApproved && "Your pharmacy is officially verified. Your products are live on the DispensaryCare Marketplace."}
              {isPending && "Your application is currently under review by the platform Super Administrator."}
              {isRejected && "Your application was rejected. Please review the deficiency and re-upload your valid license document below."}
            </p>
          </div>
        </div>

        <button
          onClick={() => setEditing(!editing)}
          className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border shadow-sm hover:bg-slate-50 transition"
        >
          {editing ? 'Cancel' : 'Edit Profile'}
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
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Profile View / Edit Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center space-x-2">
          <Building className="w-5 h-5 text-sky-600" />
          <span>Store Information & Contact Details</span>
        </h3>

        {!editing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Pharmacy Name</span>
              <span className="text-sm font-bold text-slate-900">{pharmacy.name}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Drug License Number</span>
              <span className="text-sm font-mono font-bold text-slate-900">{pharmacy.license_number}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Phone Contact</span>
              <span className="text-slate-800 font-medium">{pharmacy.phone_number}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Email Address</span>
              <span className="text-slate-800 font-medium">{pharmacy.email || 'Not configured'}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Operating Hours</span>
              <span className="text-slate-800 font-medium">{pharmacy.opening_time} to {pharmacy.closing_time}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Location / City</span>
              <span className="text-slate-800 font-medium">{pharmacy.address}, {pharmacy.city}</span>
            </div>

            {pharmacy.license_document_url && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 col-span-2 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-sky-600" />
                  <span className="font-semibold text-slate-800">Current License Document Scan</span>
                </div>
                <a
                  href={pharmacy.license_document_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-600 hover:text-sky-700 font-semibold hover:underline"
                >
                  View Uploaded File
                </a>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Opening Time</label>
                <input
                  type="time"
                  value={openingTime}
                  onChange={(e) => setOpeningTime(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Closing Time</label>
                <input
                  type="time"
                  value={closingTime}
                  onChange={(e) => setClosingTime(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Re-upload Drug License Document (PDF or Image)</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setLicenseFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl transition shadow-md disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        )}
      </div>

    </div>
  );
};
