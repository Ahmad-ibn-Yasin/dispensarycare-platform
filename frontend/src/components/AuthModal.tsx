import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  User as UserIcon,
  Building2,
  AlertCircle,
  CheckCircle,
  Phone,
  Mail,
  MapPin,
  KeyRound,
  ArrowRight,
  Upload,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './Navbar';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'login' | 'register_customer' | 'register_pharmacy';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'register_customer',
}) => {
  const { login } = useAuth();
  const [tab, setTab] = useState<'register_customer' | 'register_pharmacy' | 'otp_verify'>(
    initialTab === 'register_pharmacy' ? 'register_pharmacy' : 'register_customer'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sync tab when modal opens or initialTab changes
  useEffect(() => {
    if (isOpen) {
      setTab(initialTab === 'register_pharmacy' ? 'register_pharmacy' : 'register_customer');
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialTab]);

  // Customer register form state
  const [custFullName, setCustFullName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custCity, setCustCity] = useState('Mianwali');
  const [custArea, setCustArea] = useState('');
  const [custPassword, setCustPassword] = useState('');
  const [custPasswordConfirm, setCustPasswordConfirm] = useState('');

  // OTP Verification state
  const [otpCode, setOtpCode] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState<number>(0);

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
  const [pharmCity, setPharmCity] = useState('Mianwali');
  const [pharmAddress, setPharmAddress] = useState('');
  const [openingTime, setOpeningTime] = useState('08:00');
  const [closingTime, setClosingTime] = useState('23:00');

  // Cooldown countdown
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [resendCooldown]);

  if (!isOpen) return null;

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (custPassword !== custPasswordConfirm) {
      setError('Your passwords do not match. Please check and try again.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post('/auth/register/customer/', {
        full_name: custFullName.trim(),
        email: custEmail.trim().toLowerCase(),
        phone_number: custPhone.trim(),
        city: custCity.trim(),
        area: custArea.trim(),
        password: custPassword,
        password_confirm: custPasswordConfirm,
      });

      if (res.data.requires_otp) {
        setOtpEmail(res.data.email || custEmail.trim().toLowerCase());
        setTab('otp_verify');
        if (res.data.email_sent === false) {
          setResendCooldown(0);
          setError(res.data.message || 'Account created, but we could not send the verification email. Please click Send Again.');
        } else {
          setResendCooldown(60);
          setSuccessMsg('Verification code sent to your email! Please enter it below to activate your account.');
        }
      } else if (res.data.tokens) {
        login(
          { access: res.data.tokens.access, refresh: res.data.tokens.refresh },
          res.data.user
        );
        onClose();
      }
    } catch (err: any) {
      const errData = err.response?.data;
      const msg =
        typeof errData === 'object'
          ? Object.values(errData).flat().join(' ')
          : 'Could not create your account. Please check your details and try again.';
      setError(msg || 'Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length < 4) {
      setError('Please enter the 6-digit code sent to your email.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post('/auth/verify-otp/', {
        email: otpEmail,
        otp: otpCode.trim(),
      });

      if (res.data.tokens) {
        login(
          { access: res.data.tokens.access, refresh: res.data.tokens.refresh },
          res.data.user
        );
        setSuccessMsg('Email verified! Welcome to DispensaryCare.');
        setTimeout(() => onClose(), 800);
      } else {
        setSuccessMsg('Email verified! You can now sign in.');
        setTimeout(() => onClose(), 1000);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'That code is invalid or expired. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.post('/auth/resend-otp/', { email: otpEmail });
      setResendCooldown(res.data.cooldown_seconds || 60);
      setSuccessMsg('We sent a new verification code to your email.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not resend the code right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  const handlePharmacyRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pharmOwnerPassword !== pharmOwnerPasswordConfirm) {
      setError('Your passwords do not match. Please check and try again.');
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
      if (res.data.requires_otp) {
        setOtpEmail(res.data.email || pharmOwnerEmail.trim().toLowerCase());
        setTab('otp_verify');
        if (res.data.email_sent === false) {
          setResendCooldown(0);
          setError(res.data.message || 'Pharmacy registered, but we could not send the verification email. Please click Send Again.');
        } else {
          setResendCooldown(60);
          setSuccessMsg(
            res.data.message ||
              'Pharmacy registered! Please enter the 6-digit verification code sent to your email. Your pharmacy application remains pending admin review.'
          );
        }
      } else {
        login(
          { access: res.data.tokens.access, refresh: res.data.tokens.refresh },
          res.data.user
        );
        setSuccessMsg('Your pharmacy has been registered and submitted for verification!');
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch (err: any) {
      const errData = err.response?.data;
      const msg =
        typeof errData === 'object'
          ? Object.values(errData).flat().join(' ')
          : 'Could not register your pharmacy. Please check your details and try again.';
      setError(msg || 'Pharmacy registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const isPharmacy = tab === 'register_pharmacy';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden relative animate-scale-in">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#F0FDF8] to-[#EEF9F5] px-6 pt-6 pb-5 border-b border-slate-200/70">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#172B35]">
            {tab === 'otp_verify'
              ? 'Verify Your Email'
              : isPharmacy
              ? 'Register Your Pharmacy'
              : 'Create a Free Customer Account'}
          </h2>
          <p className="text-xs text-[#718096] mt-1">
            {tab === 'otp_verify'
              ? 'One quick step to activate your account.'
              : isPharmacy
              ? 'Enter your owner details and drug sale licence to join DispensaryCare.'
              : 'Order medicines from verified local pharmacies and track your orders.'}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3.5 py-2.5 rounded-xl text-xs flex items-start gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. Customer Registration */}
          {tab === 'register_customer' && (
            <form onSubmit={handleCustomerRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Full Name *</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={custFullName}
                    onChange={(e) => setCustFullName(e.target.value)}
                    placeholder="e.g. Hamza Khan"
                    className="input-base"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-base"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Phone Number *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={custPhone}
                      onChange={(e) => setCustPhone(e.target.value)}
                      placeholder="03001234567"
                      className="input-base"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">City *</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={custCity}
                      onChange={(e) => setCustCity(e.target.value)}
                      placeholder="e.g. Mianwali"
                      className="input-base"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Neighbourhood / Area (Optional)</label>
                <input
                  type="text"
                  value={custArea}
                  onChange={(e) => setCustArea(e.target.value)}
                  placeholder="e.g. PAF Colony or DHQ Road"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={custPassword}
                      onChange={(e) => setCustPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="input-base"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={custPasswordConfirm}
                      onChange={(e) => setCustPasswordConfirm(e.target.value)}
                      placeholder="Repeat password"
                      className="input-base"
                    />
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#718096] pt-1">
                We'll send a 6-digit code to your email to verify your account.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 rounded-xl text-sm disabled:opacity-50"
              >
                {loading ? (
                  <span>Creating Account...</span>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* 2. Email OTP Verification Screen */}
          {tab === 'otp_verify' && (
            <form onSubmit={handleVerifyOTP} className="space-y-4 py-2 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#159B72]/10 text-[#159B72] flex items-center justify-center">
                <KeyRound className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="font-extrabold text-base text-[#172B35]">Check Your Email</h3>
                <p className="text-xs text-[#718096]">
                  Enter the 6-digit code we sent to <strong className="text-[#172B35]">{otpEmail}</strong>
                </p>
              </div>

              <div className="max-w-xs mx-auto">
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="• • • • • •"
                  className="w-full tracking-widest text-center text-2xl font-bold font-mono py-2.5 rounded-xl border-2 border-[#159B72] focus:ring-2 focus:ring-[#159B72]/30 outline-none"
                />
                <span className="text-[11px] text-slate-400 mt-1.5 block">Code expires in 5 minutes</span>
              </div>

              <button
                type="submit"
                disabled={loading || otpCode.length < 4}
                className="w-full btn-primary py-3 rounded-xl text-sm disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>

              <div className="pt-2 text-xs text-[#718096] flex items-center justify-center gap-2">
                <span>Didn't get the email?</span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleResendOTP}
                  className="font-bold text-[#159B72] hover:underline disabled:text-slate-400"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Send Again'}
                </button>
              </div>
            </form>
          )}

          {/* 3. Pharmacy Owner & Store Registration */}
          {tab === 'register_pharmacy' && (
            <form onSubmit={handlePharmacyRegister} className="space-y-3.5">
              <div className="p-3 bg-[#F0FDF8] rounded-xl border border-[#159B72]/20 text-xs text-[#087653] flex items-start gap-2.5">
                <Building2 className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  Fill in your owner account details and pharmacy licence below. Our team reviews applications within 24 hours.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    value={pharmOwnerUsername}
                    onChange={(e) => setPharmOwnerUsername(e.target.value)}
                    placeholder="e.g. dr_tariq"
                    className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={pharmOwnerName}
                    onChange={(e) => setPharmOwnerName(e.target.value)}
                    placeholder="e.g. Tariq Shaheen"
                    className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={pharmOwnerEmail}
                    onChange={(e) => setPharmOwnerEmail(e.target.value)}
                    placeholder="owner@pharmacy.com"
                    className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={pharmOwnerPassword}
                    onChange={(e) => setPharmOwnerPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    value={pharmOwnerPasswordConfirm}
                    onChange={(e) => setPharmOwnerPasswordConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <span className="text-[11px] font-bold text-[#718096] uppercase tracking-wider block">
                  Pharmacy Details
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">Pharmacy Name *</label>
                    <input
                      type="text"
                      required
                      value={pharmName}
                      onChange={(e) => setPharmName(e.target.value)}
                      placeholder="e.g. Shaheen Chemist"
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">Drug Sale Licence No. *</label>
                    <input
                      type="text"
                      required
                      value={pharmLicenseNumber}
                      onChange={(e) => setPharmLicenseNumber(e.target.value)}
                      placeholder="e.g. DL-MWI-2026-001"
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">Store Phone *</label>
                    <input
                      type="tel"
                      required
                      value={pharmPhone}
                      onChange={(e) => setPharmPhone(e.target.value)}
                      placeholder="03001234567"
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={pharmCity}
                      onChange={(e) => setPharmCity(e.target.value)}
                      placeholder="Mianwali"
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={pharmAddress}
                      onChange={(e) => setPharmAddress(e.target.value)}
                      placeholder="Main Hospital Road"
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">Opening Time</label>
                    <input
                      type="time"
                      value={openingTime}
                      onChange={(e) => setOpeningTime(e.target.value)}
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">Closing Time</label>
                    <input
                      type="time"
                      value={closingTime}
                      onChange={(e) => setClosingTime(e.target.value)}
                      className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">
                    Upload Drug Licence Document (PDF or Image)
                  </label>
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-[#159B72] hover:bg-[#F0FDF8] cursor-pointer transition text-xs text-[#718096]">
                    <Upload className="w-4 h-4 text-[#159B72] shrink-0" />
                    <span className="truncate">
                      {pharmLicenseFile ? pharmLicenseFile.name : 'Choose a PDF or image file...'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => setPharmLicenseFile(e.target.files ? e.target.files[0] : null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 rounded-xl text-sm disabled:opacity-50"
              >
                {loading ? 'Submitting Application...' : 'Submit Pharmacy Registration'}
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
