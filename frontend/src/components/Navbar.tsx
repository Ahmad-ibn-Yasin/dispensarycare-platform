import React, { useState } from 'react';
import { 
  Pill, 
  Building2, 
  User as UserIcon, 
  LogOut, 
  LayoutDashboard,
  Menu, 
  X, 
  ExternalLink,
  ShoppingBag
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

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenCustomerLogin, 
  onOpenPharmacyLogin, 
  onOpenRegister,
  onNavigate, 
  currentView,
  onToggleCart
}) => {
  const { user, role, isAuthenticated, logout } = useAuth();
  const { totalItems } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'medicines', label: 'Find Medicine' },
    { id: 'marketplace', label: 'Find Pharmacy' },
    { id: 'how_it_works', label: 'How It Works' },
    { id: 'for_pharmacies', label: 'For Pharmacy Owners' },
  ];

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          
          {/* LEFT: Logo, Brand Name & Tagline */}
          <div 
            onClick={() => handleNavClick('home')}
            className="flex items-center space-x-3 cursor-pointer select-none group shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#087653] via-[#159B72] to-[#12A89D] flex items-center justify-center shadow-sm text-white font-bold transition group-hover:scale-105 duration-200">
              <Pill className="w-5 h-5 transform -rotate-45" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-[#172B35] leading-none">
                Dispensary<span className="text-[#159B72]">Care</span>
              </span>
              <span className="text-[11px] text-[#718096] font-medium tracking-tight mt-0.5 hidden sm:block">
                HealthTech SaaS & Marketplace
              </span>
            </div>
          </div>

          {/* CENTER: Navigation Links (Strictly on one horizontal line) */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2 text-sm font-semibold text-[#172B35]">
            {navItems.map((item) => {
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3.5 py-2 rounded-lg transition text-xs font-semibold whitespace-nowrap ${
                    isActive
                      ? 'text-[#159B72] font-bold bg-[#159B72]/10 border-b-2 border-[#159B72]'
                      : 'text-[#718096] hover:text-[#172B35] hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* RIGHT: Cart Drawer trigger + Customer & Pharmacy Login CTAs */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            
            {/* Shopping Cart Pill Button with Live Badge */}
            {onToggleCart && (
              <button
                onClick={onToggleCart}
                className="relative p-2.5 rounded-xl border border-slate-200/90 hover:border-[#159B72] text-[#172B35] hover:text-[#159B72] hover:bg-[#159B72]/5 transition flex items-center"
                title="View Shopping Cart"
              >
                <ShoppingBag className="w-4 h-4" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4.5 h-4.5 px-1 bg-[#159B72] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs animate-in zoom-in-75">
                    {totalItems}
                  </span>
                )}
              </button>
            )}

            {isAuthenticated && user ? (
              <div className="flex items-center space-x-2 sm:space-x-3">
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-xs transition"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </button>

                <div className="hidden md:block text-right">
                  <div className="text-xs font-bold text-[#172B35] leading-none">{user.first_name || user.username}</div>
                  <div className="text-[10px] text-[#159B72] font-semibold uppercase mt-0.5">{role?.replace('_', ' ')}</div>
                </div>

                <button
                  onClick={logout}
                  className="p-2 text-[#718096] hover:text-rose-600 rounded-xl hover:bg-slate-100 transition"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2 sm:space-x-2.5">
                {/* Create Account Button */}
                {onOpenRegister && (
                  <button
                    onClick={onOpenRegister}
                    className="hidden sm:flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#087653] hover:text-[#159B72] hover:bg-[#159B72]/10 transition whitespace-nowrap"
                  >
                    <span>Create Account</span>
                  </button>
                )}

                {/* Customer Login Button */}
                <button
                  onClick={onOpenCustomerLogin}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#172B35] hover:text-[#159B72] hover:bg-[#159B72]/5 border border-slate-200/90 transition shadow-2xs whitespace-nowrap"
                >
                  <UserIcon className="w-3.5 h-3.5 text-[#159B72]" />
                  <span>Customer Login</span>
                </button>

                {/* Pharmacy Login Button */}
                <button
                  onClick={onOpenPharmacyLogin}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#159B72] hover:bg-[#087653] text-white shadow-xs transition whitespace-nowrap"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Pharmacy Login</span>
                </button>
              </div>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-100 space-y-1 bg-white">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
                  currentView === item.id 
                    ? 'bg-[#159B72]/10 text-[#087653] font-bold' 
                    : 'text-[#718096] hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="pt-3 border-t border-slate-100 space-y-2 px-2">
              {!isAuthenticated ? (
                <>
                  {onOpenRegister && (
                    <button
                      onClick={() => { onOpenRegister(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold text-white bg-[#087653] hover:bg-[#159B72]"
                    >
                      <span>Create Account</span>
                    </button>
                  )}
                  <button
                    onClick={() => { onOpenCustomerLogin(); setMobileMenuOpen(false); }}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold text-[#172B35] border border-slate-200"
                  >
                    <UserIcon className="w-4 h-4 text-[#159B72]" />
                    <span>Customer Login</span>
                  </button>
                  <button
                    onClick={() => { onOpenPharmacyLogin(); setMobileMenuOpen(false); }}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold bg-[#159B72] text-white"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Pharmacy Login</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { onNavigate('dashboard'); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold bg-[#159B72] text-white"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Open Dashboard</span>
                </button>
              )}

              <a
                href="/api/docs/"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-3 py-2 text-xs text-[#718096] hover:text-[#159B72]"
              >
                <span>Swagger API Documentation</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

      </div>
    </header>
  );
};
