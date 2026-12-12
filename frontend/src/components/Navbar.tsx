import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  User as UserIcon, 
  LogOut, 
  LayoutDashboard,
  Menu, 
  X, 
  ShoppingCart,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface NavbarProps {
  onOpenCustomerLogin: () => void;
  onOpenPharmacyLogin: () => void;
  onOpenRegister?: () => void;
  onNavigate: (view: string) => void;
  currentView: string;
  onToggleCart?: () => void;
}

// DispensaryCare brand logo component
export const BrandLogo: React.FC<{ onClick?: () => void; size?: 'sm' | 'md' | 'lg'; dark?: boolean }> = ({ onClick, size = 'md', dark = false }) => {
  const sizes = {
    sm: { box: 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl p-1', title: 'text-sm sm:text-base', sub: 'text-[10px]' },
    md: { box: 'w-10 h-10 sm:w-12 sm:h-12 rounded-2xl p-1', title: 'text-lg sm:text-xl', sub: 'text-[11px]' },
    lg: { box: 'w-16 h-16 sm:w-20 sm:h-20 rounded-3xl p-2', title: 'text-xl sm:text-2xl', sub: 'text-xs' },
  }[size];

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 ${onClick ? 'cursor-pointer select-none group' : ''}`}
    >
      {/* Actual project PNG logo */}
      <div className={`${sizes.box} bg-white border border-[#159B72]/20 shadow-xs shrink-0 flex items-center justify-center transition-transform ${onClick ? 'group-hover:scale-105' : ''} duration-200`}>
        <img
          src="/assets/logo.png"
          alt="DispensaryCare Logo"
          className="w-full h-full object-contain object-center"
        />
      </div>
      {/* Wordmark */}
      <div className="flex flex-col leading-none">
        <span className={`${sizes.title} font-extrabold tracking-tight ${dark ? 'text-white' : 'text-[#172B35]'} leading-none`} style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Dispensary<span className="text-[#159B72]">Care</span>
        </span>
        <span className={`${sizes.sub} ${dark ? 'text-slate-300' : 'text-[#718096]'} font-medium mt-1 hidden sm:block`}>
          Your Health, Our Care
        </span>
      </div>
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenCustomerLogin, 
  onOpenPharmacyLogin, 
  onNavigate, 
  currentView,
  onToggleCart
}) => {
  const { user, role, isAuthenticated, logout } = useAuth();
  const { totalItems } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [howDropdownOpen, setHowDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Add shadow on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setHowDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const isActive = (id: string) => {
    if (id === 'how_it_works') {
      return currentView === 'how_it_works' || currentView === 'for_pharmacies';
    }
    return currentView === id;
  };

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/60 transition-shadow duration-200 ${
        scrolled ? 'shadow-sm shadow-slate-200/60' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[68px]">
          
          {/* LEFT: Brand Logo */}
          <BrandLogo onClick={() => handleNavClick('home')} size="md" />

          {/* CENTER: Navigation Links (Home, How It Works dropdown, Contact) */}
          <nav className="hidden lg:flex items-center gap-2">
            <button
              onClick={() => handleNavClick('home')}
              className={`relative px-4 py-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                isActive('home') ? 'text-[#159B72] font-bold' : 'text-[#172B35] hover:text-[#159B72]'
              }`}
            >
              Home
              {isActive('home') && (
                <span className="absolute bottom-0.5 left-4 right-4 h-0.5 bg-[#159B72] rounded-full" />
              )}
            </button>

            <div
              className="relative"
              onMouseEnter={() => setHowDropdownOpen(true)}
              onMouseLeave={() => setHowDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setHowDropdownOpen((o) => !o)}
                className={`relative inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                  isActive('how_it_works') ? 'text-[#159B72] font-bold' : 'text-[#172B35] hover:text-[#159B72]'
                }`}
              >
                <span>How It Works</span>
                <ChevronDown className="w-3.5 h-3.5" />
                {isActive('how_it_works') && (
                  <span className="absolute bottom-0.5 left-4 right-4 h-0.5 bg-[#159B72] rounded-full" />
                )}
              </button>

              {howDropdownOpen && (
                <div className="absolute left-0 top-full pt-1 w-44 z-50">
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg py-1.5 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleNavClick('how_it_works')}
                      className="w-full text-left px-4 py-2.5 text-sm font-semibold text-[#172B35] hover:bg-[#EBF9F3] hover:text-[#087653] transition"
                    >
                      For Customers
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('for_pharmacies')}
                      className="w-full text-left px-4 py-2.5 text-sm font-semibold text-[#172B35] hover:bg-[#EBF9F3] hover:text-[#087653] transition"
                    >
                      For Pharmacies
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => handleNavClick('contact')}
              className={`relative px-4 py-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                isActive('contact') ? 'text-[#159B72] font-bold' : 'text-[#172B35] hover:text-[#159B72]'
              }`}
            >
              Contact
              {isActive('contact') && (
                <span className="absolute bottom-0.5 left-4 right-4 h-0.5 bg-[#159B72] rounded-full" />
              )}
            </button>
          </nav>

          {/* RIGHT: Cart + Auth */}
          <div className="flex items-center gap-2.5 shrink-0">
            
            {/* Cart */}
            {onToggleCart && (
              <button
                onClick={onToggleCart}
                className="relative p-2 text-[#172B35] hover:text-[#159B72] transition-all duration-150"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                  {totalItems}
                </span>
              </button>
            )}

            {isAuthenticated && user ? (
              /* Logged-in state */
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-brand transition-all duration-150"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </button>
                <div className="hidden md:flex flex-col items-end leading-none">
                  <span className="text-xs font-bold text-[#172B35]">{user.first_name || user.username}</span>
                  <span className="text-[10px] text-[#159B72] font-semibold uppercase tracking-wide mt-0.5">
                    {role === 'PHARMACY_OWNER' ? 'Pharmacy Owner' : role === 'PHARMACY_EMPLOYEE' ? 'Staff' : role === 'SUPERADMIN' ? 'Admin' : 'Customer'}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all duration-150"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Logged-out state */
              <div className="flex items-center gap-2">
                {/* Customer Sign In */}
                <button
                  onClick={onOpenCustomerLogin}
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#159B72] hover:bg-[#087653] text-white shadow-brand transition-all duration-150 whitespace-nowrap"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Customer Sign In</span>
                </button>

                {/* Pharmacy Sign In — Owners & Employees */}
                <button
                  onClick={onOpenPharmacyLogin}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-[#172B35] border border-slate-300 transition-all duration-150 whitespace-nowrap"
                  title="Sign in for Pharmacy Owners & Staff"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#159B72] shrink-0" />
                  <span className="hidden sm:inline">Pharmacy Sign In</span>
                  <span className="sm:hidden">Pharmacy</span>
                </button>
              </div>
            )}

            {/* Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all duration-150"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white animate-fade-in">
          {/* Nav links */}
          <div className="px-4 py-3 space-y-1">
            <button
              onClick={() => handleNavClick('home')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive('home') ? 'bg-[#159B72]/10 text-[#087653] font-bold' : 'text-[#64748B] hover:bg-slate-50 hover:text-[#172B35]'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => handleNavClick('how_it_works')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                currentView === 'how_it_works' ? 'bg-[#159B72]/10 text-[#087653] font-bold' : 'text-[#64748B] hover:bg-slate-50 hover:text-[#172B35]'
              }`}
            >
              How It Works — For Customers
            </button>
            <button
              onClick={() => handleNavClick('for_pharmacies')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                currentView === 'for_pharmacies' ? 'bg-[#159B72]/10 text-[#087653] font-bold' : 'text-[#64748B] hover:bg-slate-50 hover:text-[#172B35]'
              }`}
            >
              How It Works — For Pharmacies
            </button>
            <button
              onClick={() => handleNavClick('contact')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive('contact') ? 'bg-[#159B72]/10 text-[#087653] font-bold' : 'text-[#64748B] hover:bg-slate-50 hover:text-[#172B35]'
              }`}
            >
              Contact
            </button>
          </div>

          {/* Mobile auth actions */}
          <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2">
            {!isAuthenticated ? (
              <>
                <button
                  onClick={() => { onOpenCustomerLogin(); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-[#172B35] border border-slate-200 hover:border-[#159B72]/40"
                >
                  <UserIcon className="w-4 h-4 text-[#159B72]" />
                  <span>Customer Sign In</span>
                </button>
                <button
                  onClick={() => { onOpenPharmacyLogin(); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-[#087653] to-[#159B72] text-white shadow-brand"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Pharmacy Portal (Owners & Staff)</span>
                </button>
              </>
            ) : (
              <div className="space-y-2">
                <div className="px-2 py-1 text-xs text-[#718096]">
                  Signed in as <strong className="text-[#172B35]">{user?.first_name || user?.username}</strong>
                </div>
                <button
                  onClick={() => { onNavigate('dashboard'); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-[#159B72] text-white"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Open Dashboard</span>
                </button>
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
