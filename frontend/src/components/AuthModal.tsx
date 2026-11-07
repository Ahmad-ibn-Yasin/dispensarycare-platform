import React, { useState } from 'react';
import { X, Lock, User as UserIcon, Building, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'login' | 'register_customer' | 'register_pharmacy';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialTab = 'login' }) => {
  const { login } = useAuth();
  const [tab, setTab] = useState<'login' | 'register_customer' | 'register_pharmacy'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Customer register form state
  const [custUsername, setCustUsername] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPassword, setCustPassword] = useState('');
  const [custPasswordConfirm, setCustPasswordConfirm] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custCity, setCustCity] = useState('');

  // Pharmacy owner register form state
  const [pharmOwnerUsername, setPharmOwnerUsername] = useState('');
  const [pharmOwnerEmail, setPharmOwnerEmail] = useState('');
  const [pharmOwnerPassword, setPharmOwnerPassword] = useState('');
  const [pharmOwnerPasswordConfirm, setPharmOwnerPasswordConfirm] = useState('');
  const [pharmOwnerName, setPharmOwnerName] = useState('');
  const [pharmName, setPharmName] = useState('');
  const [pharmLicenseNumber, setPharmLicenseNumber] = useState('');
  const [pharmLicenseFile, setPharmLicenseFile] = useState<File | null>(null);
  const [pharmPhone, setPharmPhone] = useState('');
  const [pharmCity, setPharmCity] = useState('');
  const [pharmAddress, setPharmAddress] = useState('');
  const [openingTime, setOpeningTime] = useState('08:00');
  const [closingTime, setClosingTime] = useState('23:00');

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post('/auth/login/', {
        username: loginUsername,
        password: loginPassword,
      });
      login(
        { access: res.data.access, refresh: res.data.refresh },
        res.data.user
      );
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (custPassword !== custPasswordConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post('/auth/register/customer/', {
        username: custUsername,
        email: custEmail,
        password: custPassword,
        password_confirm: custPasswordConfirm,
        first_name: custName,
        phone_number: custPhone,
        city: custCity,
      });
      login(
        { access: res.data.tokens.access, refresh: res.data.tokens.refresh },
        res.data.user
      );
      onClose();
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Registration failed.';
      setError(msg || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePharmacyRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pharmOwnerPassword !== pharmOwnerPasswordConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('username', pharmOwnerUsername);
    formData.append('email', pharmOwnerEmail);
    formData.append('password', pharmOwnerPassword);
    formData.append('password_confirm', pharmOwnerPasswordConfirm);
    formData.append('first_name', pharmOwnerName);
    formData.append('pharmacy_name', pharmName);
    formData.append('license_number', pharmLicenseNumber);
    if (pharmLicenseFile) {
      formData.append('license_document', pharmLicenseFile);
    }
    formData.append('store_phone', pharmPhone);
    formData.append('address', pharmAddress);
    formData.append('city', pharmCity);
    formData.append('opening_time', `${openingTime}:00`);
    formData.append('closing_time', `${closingTime}:00`);

    try {
      const res = await apiClient.post('/auth/register/pharmacy/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      login(
        { access: res.data.tokens.access, refresh: res.data.tokens.refresh },
        res.data.user
      );
      setSuccessMsg('Pharmacy registered successfully! Application submitted for Super Admin review.');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Pharmacy registration failed.';
      setError(msg || 'Pharmacy registration failed.');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Login helper for defense / evaluation
  const handleQuickDemoLogin = (role: UserRole) => {
    if (role === 'SUPERADMIN') {
      setLoginUsername('super_admin');
      setLoginPassword('AdminPass123!');
    } else if (role === 'PHARMACY_OWNER') {
      setLoginUsername('owner_b');
      setLoginPassword('OwnerPass123!');
    } else if (role === 'CUSTOMER') {
      setLoginUsername('regular_customer');
      setLoginPassword('CustomerPass123!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="bg-[#172B35] px-6 pt-6 pb-4 text-white">
          <h2 className="text-xl font-bold tracking-tight">Dispensary<span className="text-[#159B72]">Care</span> Authentication</h2>
          <p className="text-xs text-slate-300 mt-1">Role-Based Access Control & Multi-Tenant Security</p>

          {/* Navigation Tabs */}
          <div className="flex space-x-1 mt-4 bg-slate-800/80 p-1 rounded-xl text-xs font-medium">
            <button
              onClick={() => { setTab('login'); setError(null); }}
              className={`flex-1 py-1.5 rounded-lg transition ${tab === 'login' ? 'bg-[#159B72] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab('register_customer'); setError(null); }}
              className={`flex-1 py-1.5 rounded-lg transition ${tab === 'register_customer' ? 'bg-[#12A89D] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Customer Signup
            </button>
            <button
              onClick={() => { setTab('register_pharmacy'); setError(null); }}
              className={`flex-1 py-1.5 rounded-lg transition ${tab === 'register_pharmacy' ? 'bg-[#087653] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              Register Pharmacy
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-2 rounded-xl text-xs flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. Login Tab */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-md disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>

              {/* Demo Fast Login Pills */}
              <div className="pt-4 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 block mb-2 uppercase tracking-wider">Quick Fill Test Accounts:</span>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('SUPERADMIN')}
                    className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg font-medium hover:bg-purple-100 transition"
                  >
                    Super Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('PHARMACY_OWNER')}
                    className="px-2.5 py-1 bg-sky-50 text-sky-700 border border-sky-200 rounded-lg font-medium hover:bg-sky-100 transition"
                  >
                    Pharmacy Owner (Shaheen)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('CUSTOMER')}
                    className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-medium hover:bg-emerald-100 transition"
                  >
                    Customer
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* 2. Customer Registration Tab */}
          {tab === 'register_customer' && (
            <form onSubmit={handleCustomerRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    value={custUsername}
                    onChange={(e) => setCustUsername(e.target.value)}
                    placeholder="john_doe"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={custCity}
                    onChange={(e) => setCustCity(e.target.value)}
                    placeholder="Mianwali"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={custPassword}
                    onChange={(e) => setCustPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    value={custPasswordConfirm}
                    onChange={(e) => setCustPasswordConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-md disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Complete Customer Registration'}
              </button>
            </form>
          )}

          {/* 3. Pharmacy Owner & Store Registration Tab */}
          {tab === 'register_pharmacy' && (
            <form onSubmit={handlePharmacyRegister} className="space-y-3">
              <div className="p-3 bg-sky-50 rounded-xl border border-sky-100 text-[11px] text-sky-800 space-y-1">
                <span className="font-bold flex items-center"><Building className="w-3.5 h-3.5 mr-1" /> Pharmacy Owner Onboarding</span>
                <p>Registers your owner credentials and submits your pharmacy licensing for Super Admin verification.</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Username *</label>
                  <input
                    type="text"
                    required
                    value={pharmOwnerUsername}
                    onChange={(e) => setPharmOwnerUsername(e.target.value)}
                    placeholder="dr_ahmad"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={pharmOwnerName}
                    onChange={(e) => setPharmOwnerName(e.target.value)}
                    placeholder="Dr. Ahmad"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Email *</label>
                  <input
                    type="email"
                    required
                    value={pharmOwnerEmail}
                    onChange={(e) => setPharmOwnerEmail(e.target.value)}
                    placeholder="ahmad@pharmacy.com"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pharmacy Name *</label>
                  <input
                    type="text"
                    required
                    value={pharmName}
                    onChange={(e) => setPharmName(e.target.value)}
                    placeholder="Al-Shifa Medicose"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Drug License # *</label>
                  <input
                    type="text"
                    required
                    value={pharmLicenseNumber}
                    onChange={(e) => setPharmLicenseNumber(e.target.value)}
                    placeholder="DL-MIANWALI-2026-90"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Upload Drug License Document (PDF or Image)</label>
                <div className="relative border border-dashed border-slate-300 rounded-xl p-2.5 text-center hover:border-sky-400 transition bg-slate-50">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setPharmLicenseFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex items-center justify-center space-x-2 text-xs text-slate-600">
                    <Upload className="w-4 h-4 text-sky-600" />
                    <span>{pharmLicenseFile ? pharmLicenseFile.name : 'Click to select Drug License scan/PDF'}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Store Phone *</label>
                  <input
                    type="tel"
                    required
                    value={pharmPhone}
                    onChange={(e) => setPharmPhone(e.target.value)}
                    placeholder="+92 300 9876543"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={pharmCity}
                    onChange={(e) => setPharmCity(e.target.value)}
                    placeholder="Mianwali"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Store Address *</label>
                <input
                  type="text"
                  required
                  value={pharmAddress}
                  onChange={(e) => setPharmAddress(e.target.value)}
                  placeholder="Main Hospital Road, Near DHQ"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Opening Time</label>
                  <input
                    type="time"
                    value={openingTime}
                    onChange={(e) => setOpeningTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Closing Time</label>
                  <input
                    type="time"
                    value={closingTime}
                    onChange={(e) => setClosingTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={pharmOwnerPassword}
                    onChange={(e) => setPharmOwnerPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    value={pharmOwnerPasswordConfirm}
                    onChange={(e) => setPharmOwnerPasswordConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-md disabled:opacity-50"
              >
                {loading ? 'Submitting Application...' : 'Register Pharmacy Application'}
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
