import React, { useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import apiClient from '../api/client';
import { BrandLogo } from './Navbar';

interface ResetPasswordPageProps {
  uid: string;
  token: string;
  onNavigateHome: () => void;
  onNavigateCustomerLogin: () => void;
  onNavigatePharmacyLogin: () => void;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({
  uid,
  token,
  onNavigateHome,
  onNavigateCustomerLogin,
  onNavigatePharmacyLogin,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !token) {
      setError('This password reset link is incomplete or invalid.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Your passwords do not match. Please check and try again.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await apiClient.post('/auth/password-reset/confirm/', {
        uid,
        token,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      });
      setSuccess(true);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.detail) {
        setError(data.detail);
      } else if (data && typeof data === 'object') {
        const firstErr = Object.values(data).flat().join(' ');
        setError(firstErr || 'Could not reset your password. Please request a new link.');
      } else {
        setError('Could not reset your password. Please request a new link.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.25rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-hero page-enter">
      <div className="max-w-md w-full space-y-6">
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#718096] hover:text-[#159B72] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-soft space-y-6">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <BrandLogo size="md" />
            </div>
            <div className="pt-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2 bg-[#159B72]/10 text-[#087653]">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Password Recovery</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#172B35]">
                {success ? 'Password Updated' : 'Choose a New Password'}
              </h2>
              <p className="text-xs text-[#718096] max-w-xs mx-auto mt-1 leading-relaxed">
                {success
                  ? 'Your password has been changed successfully. You can now sign in.'
                  : 'Enter a strong new password (at least 8 characters) for your DispensaryCare account.'}
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>You can now sign in with your new password.</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onNavigateCustomerLogin}
                  className="btn-primary py-3 rounded-xl text-xs"
                >
                  Customer Sign In
                </button>
                <button
                  type="button"
                  onClick={onNavigatePharmacyLogin}
                  className="btn-secondary py-3 rounded-xl text-xs"
                >
                  Pharmacy Portal
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="input-base pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your new password"
                    className="input-base"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 rounded-xl text-sm disabled:opacity-50"
              >
                {loading ? (
                  <span>Updating Password...</span>
                ) : (
                  <>
                    <span>Update Password</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
