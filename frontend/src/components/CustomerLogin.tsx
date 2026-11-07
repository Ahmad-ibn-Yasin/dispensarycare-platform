import React, { useState } from 'react';
import { 
  ShoppingBag, 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  AlertCircle, 
  ArrowRight
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

interface CustomerLoginProps {
  onSuccess: () => void;
  onNavigateRegister: () => void;
  onNavigateHome: () => void;
}

export const CustomerLogin: React.FC<CustomerLoginProps> = ({
  onSuccess,
  onNavigateRegister,
  onNavigateHome,
}) => {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      setError('Please enter your username/email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await apiClient.post('/auth/login/', {
        username: identifier,
        password: password,
      });

      const userData = res.data.user;

      // Ensure customer login logs user in and redirects to customer dashboard
      login(
        { access: res.data.access, refresh: res.data.refresh },
        userData
      );

      onSuccess();
    } catch (err: any) {
      const message =
        err.response?.data?.detail ||
        'Invalid credentials. Please verify your username and password.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#F7FAF9] via-white to-[#F7FAF9]">
      <div className="max-w-md w-full space-y-8">
        
        {/* Back Link */}
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#718096] hover:text-[#159B72] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Public Website</span>
        </button>

        {/* Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/90 shadow-md shadow-slate-200/50 space-y-6">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#159B72]/10 border border-[#159B72]/20 flex items-center justify-center text-[#159B72] mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-[#172B35]">
              Customer Portal Login
            </h2>
            <p className="text-xs text-[#718096] max-w-sm mx-auto">
              Sign in to search local pharmacies, track your medicine orders, and view order receipts.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                Username or Email Address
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
                  placeholder="e.g. regular_customer or email@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#159B72] focus:border-transparent outline-hidden transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#172B35]">
                  Password
                </label>
                <span className="text-[11px] text-[#718096] hover:text-[#159B72] cursor-pointer">
                  Forgot password?
                </span>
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
                  placeholder="Enter your customer password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#159B72] focus:border-transparent outline-hidden transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Quick Demo Credential Pill */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-[#718096] flex items-center justify-between">
              <span>Demo Customer:</span>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('regular_customer');
                  setPassword('CustomerPass123!');
                }}
                className="font-bold text-[#159B72] hover:underline"
              >
                Auto-fill (regular_customer)
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-md shadow-[#159B72]/20 transition disabled:opacity-50"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In as Customer</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Register Link */}
          <div className="pt-4 border-t border-slate-100 text-center space-y-2">
            <p className="text-xs text-[#718096]">
              New to DispensaryCare?{' '}
              <button
                type="button"
                onClick={onNavigateRegister}
                className="font-bold text-[#159B72] hover:underline"
              >
                Create a Free Customer Account
              </button>
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};
