import React, { useState } from 'react';
import {
  Building2,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './Navbar';
import { ForgotPasswordModal } from './ForgotPasswordModal';

interface PharmacyLoginProps {
  onSuccess: (role: string) => void;
  onNavigateRegisterPharmacy: () => void;
  onNavigateHome: () => void;
}

export const PharmacyLogin: React.FC<PharmacyLoginProps> = ({
  onSuccess,
  onNavigateRegisterPharmacy,
  onNavigateHome,
}) => {
  const { login, logout } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      setError('Please enter your username or email and your password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await apiClient.post('/auth/login/', {
        username: identifier,
        password: password,
      });

      const userRole = res.data.user.role;

      // Strictly allow only PHARMACY_OWNER and PHARMACY_EMPLOYEE
      if (userRole !== 'PHARMACY_OWNER' && userRole !== 'PHARMACY_EMPLOYEE') {
        if (userRole === 'CUSTOMER') {
          setError('This login is for pharmacy owners and staff. Please use the Customer Sign In page.');
        } else {
          setError('This portal is reserved for pharmacy owners and staff accounts.');
        }
        logout();
        setLoading(false);
        return;
      }

      login(
        { access: res.data.access, refresh: res.data.refresh },
        res.data.user
      );

      onSuccess(userRole);
    } catch (err: any) {
      const message =
        err.response?.data?.detail ||
        'We could not sign you in. Please check your username and password.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.25rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-hero page-enter">
      <div className="max-w-md w-full space-y-6">
        
        {/* Back Link */}
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#718096] hover:text-[#159B72] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        {/* Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-soft space-y-6">
          
          {/* Header */}
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <BrandLogo size="md" />
            </div>
            <div className="pt-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2 bg-[#159B72]/10 text-[#087653]">
                <Building2 className="w-3.5 h-3.5" />
                <span>Pharmacy Portal</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#172B35]">
                Pharmacy & Staff Sign In
              </h2>
              <p className="text-xs text-[#718096] max-w-xs mx-auto mt-1 leading-relaxed">
                Sign in to manage your pharmacy inventory, counter billing, staff, and online orders.
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                Staff Username or Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your username or email"
                  className="input-base"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#172B35]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-[11px] font-semibold text-[#159B72] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 rounded-xl text-sm disabled:opacity-50"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In to Pharmacy Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Registration link for Pharmacy Owners */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-[#718096]">
              Want to register your pharmacy?{' '}
              <button
                type="button"
                onClick={onNavigateRegisterPharmacy}
                className="font-bold text-[#159B72] hover:underline"
              >
                Register Your Pharmacy
              </button>
            </p>
          </div>

        </div>

      </div>

      <ForgotPasswordModal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        portal="pharmacy"
      />
    </div>
  );
};
