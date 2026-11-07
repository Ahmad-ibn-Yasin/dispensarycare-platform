import React, { useState } from 'react';
import { 
  Building2, 
  ShieldCheck, 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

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
  const [activeTab, setActiveTab] = useState<'pharmacy' | 'admin'>('pharmacy');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTabChange = (tab: 'pharmacy' | 'admin') => {
    setActiveTab(tab);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      setError('Please provide your username/email and password.');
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

      // STRICT SECURITY CHECK FOR ADMINISTRATOR TAB:
      // If user logs in via the Administrator tab, verify backend role is SUPERADMIN
      if (activeTab === 'admin') {
        if (userRole !== 'SUPERADMIN') {
          // Deny access and do not store tokens
          setError('Access Denied: This portal is restricted to Platform Super Administrators. Your account role is ' + userRole + '.');
          logout();
          setLoading(false);
          return;
        }
      }

      // If user logs in via Pharmacy / Employee tab, check if they are owner or employee
      if (activeTab === 'pharmacy') {
        if (userRole !== 'PHARMACY_OWNER' && userRole !== 'PHARMACY_EMPLOYEE') {
          // If a customer attempts to sign in here, notify them clearly
          if (userRole === 'CUSTOMER') {
            setError('Notice: This portal is reserved for Pharmacy Owners and Staff. Customers should use the Customer Login portal.');
            logout();
            setLoading(false);
            return;
          }
        }
      }

      // Successful authentication with authorized role
      login(
        { access: res.data.access, refresh: res.data.refresh },
        res.data.user
      );

      onSuccess(userRole);
    } catch (err: any) {
      const message =
        err.response?.data?.detail ||
        'Authentication failed. Please verify your credentials.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#F7FAF9] via-white to-[#F7FAF9]">
      <div className="max-w-md w-full space-y-6">
        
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
          
          {/* Two-Option Tab Selector at Top */}
          <div className="p-1 bg-slate-100 rounded-2xl flex items-center">
            <button
              type="button"
              onClick={() => handleTabChange('pharmacy')}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'pharmacy'
                  ? 'bg-white text-[#172B35] shadow-xs'
                  : 'text-[#718096] hover:text-[#172B35]'
              }`}
            >
              <Building2 className={`w-4 h-4 ${activeTab === 'pharmacy' ? 'text-[#159B72]' : ''}`} />
              <span>Pharmacy / Employee</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('admin')}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'admin'
                  ? 'bg-white text-[#172B35] shadow-xs'
                  : 'text-[#718096] hover:text-[#172B35]'
              }`}
            >
              <ShieldCheck className={`w-4 h-4 ${activeTab === 'admin' ? 'text-purple-600' : ''}`} />
              <span>Administrator</span>
            </button>
          </div>

          {/* Heading & Subtitle depending on tab */}
          <div className="text-center space-y-1.5">
            <div className={`mx-auto w-12 h-12 rounded-2xl flex items-center justify-center mb-2 ${
              activeTab === 'pharmacy'
                ? 'bg-[#159B72]/10 text-[#159B72] border border-[#159B72]/20'
                : 'bg-purple-100 text-purple-700 border border-purple-200'
            }`}>
              {activeTab === 'pharmacy' ? (
                <Building2 className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <h2 className="text-xl font-black tracking-tight text-[#172B35]">
              {activeTab === 'pharmacy'
                ? 'Pharmacy Staff & Owner Login'
                : 'Platform Administration Login'}
            </h2>
            <p className="text-xs text-[#718096] max-w-xs mx-auto">
              {activeTab === 'pharmacy'
                ? 'Access inventory management, counter POS, sales billing, and staff operations.'
                : 'Restricted to Platform Super Administrators for pharmacy verification and compliance.'}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start space-x-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                {activeTab === 'pharmacy' ? 'Staff Username or Email' : 'Super Admin Username'}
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
                  placeholder={activeTab === 'pharmacy' ? 'e.g. owner_b or cashier_ali' : 'e.g. super_admin'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#159B72] focus:border-transparent outline-hidden transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                Password
              </label>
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

            {/* Quick Demo Autofill Helper for Testing */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-[#718096] space-y-1">
              <div className="font-semibold text-slate-600">Quick Demo Credentials:</div>
              <div className="flex flex-wrap gap-1.5">
                {activeTab === 'pharmacy' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIdentifier('owner_b');
                        setPassword('OwnerPass123!');
                      }}
                      className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-[#159B72] font-semibold text-[#159B72] transition"
                    >
                      Owner (owner_b)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIdentifier('cashier_ali');
                        setPassword('CashierPass123!');
                      }}
                      className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-[#159B72] font-semibold text-[#159B72] transition"
                    >
                      Cashier (cashier_ali)
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('super_admin');
                      setPassword('AdminPass123!');
                    }}
                    className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-purple-600 font-semibold text-purple-700 transition"
                  >
                    Super Admin (super_admin)
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center space-x-2 py-3 rounded-xl text-white text-xs font-bold shadow-md transition disabled:opacity-50 ${
                activeTab === 'pharmacy'
                  ? 'bg-[#159B72] hover:bg-[#087653] shadow-[#159B72]/20'
                  : 'bg-purple-700 hover:bg-purple-800 shadow-purple-600/20'
              }`}
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>
                    {activeTab === 'pharmacy'
                      ? 'Sign In to Pharmacy Portal'
                      : 'Sign In as Administrator'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Registration link for Pharmacy Owners */}
          {activeTab === 'pharmacy' && (
            <div className="pt-4 border-t border-slate-100 text-center space-y-2">
              <p className="text-xs text-[#718096]">
                Are you a licensed pharmacy owner?{' '}
                <button
                  type="button"
                  onClick={onNavigateRegisterPharmacy}
                  className="font-bold text-[#159B72] hover:underline"
                >
                  Register Your Pharmacy
                </button>
              </p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
