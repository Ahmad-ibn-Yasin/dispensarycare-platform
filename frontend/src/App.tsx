import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { PublicHome } from './components/PublicHome';
import { FindMedicinePage } from './components/FindMedicinePage';
import { FindPharmacyPage } from './components/FindPharmacyPage';
import { DashboardLayout } from './components/DashboardLayout';
import { CustomerLogin } from './components/CustomerLogin';
import { PharmacyLogin } from './components/PharmacyLogin';
import { AdminLogin } from './components/AdminLogin';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import { SplashIntro } from './components/SplashIntro';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { PwaManager } from './components/PwaManager';
import { PwaMobileShell } from './components/PwaMobileShell';
import { ContactPage } from './components/ContactPage';
import { isStandalonePwa } from './utils/pwa';
import {
  AboutPage,
  PharmacyPMSPage,
  HowItWorksPage,
} from './components/PublicPages';

const AppContent: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [standaloneMode] = useState<boolean>(() => isStandalonePwa());

  // Track current navigation view
  const [currentView, setCurrentView] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.replace(/\/+$/, '') || '/';
      if (path === '/admin-login') {
        return 'admin_login';
      }
      if (path === '/reset-password') {
        return 'reset_password';
      }
      if (path === '/contact') {
        return 'contact';
      }
      if (window.location.search.includes('view=dashboard')) {
        return 'dashboard';
      }
      if (window.location.search.includes('view=medicines') || window.location.search.includes('search=')) {
        return 'medicines';
      }
      if (window.location.search.includes('view=contact')) {
        return 'contact';
      }
      if (path !== '/') {
        return 'not_found';
      }
    }
    return 'home';
  });

  // Medicine search query passed from Homepage -> Find Medicine
  const [medicineSearchQuery, setMedicineSearchQuery] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('search') || '';
    }
    return '';
  });

  // Extract uid & token for password reset route
  const resetParams = (() => {
    if (typeof window === 'undefined') return { uid: '', token: '' };
    const sp = new URLSearchParams(window.location.search);
    return {
      uid: sp.get('uid') || '',
      token: sp.get('token') || '',
    };
  })();

  // Branded opening animation (once per session on public landing)
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path === '/admin-login' || path === '/reset-password' || window.location.search.includes('view=dashboard')) {
      return false;
    }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return !sessionStorage.getItem('dc_intro_seen');
  });

  const handleSplashComplete = () => {
    try {
      sessionStorage.setItem('dc_intro_seen', '1');
    } catch {
      // ignore storage errors
    }
    setShowSplash(false);
  };

  // Modal for registration workflows (Customer & Pharmacy Owner)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialTab, setAuthModalInitialTab] = useState<
    'login' | 'register_customer' | 'register_pharmacy'
  >('register_customer');

  // Cart Drawer state
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  const handleOpenRegistration = (tab: 'register_customer' | 'register_pharmacy') => {
    setAuthModalInitialTab(tab);
    setIsAuthModalOpen(true);
  };

  const handleSearchMedicine = (query: string) => {
    const clean = query.trim();
    setMedicineSearchQuery(clean);
    if (typeof window !== 'undefined') {
      const nextUrl = clean
        ? `/?view=medicines&search=${encodeURIComponent(clean)}`
        : '/?view=medicines';
      window.history.pushState(null, '', nextUrl);
    }
    setCurrentView('medicines');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: string) => {
    if (view === 'register') {
      handleOpenRegistration('register_customer');
      return;
    }
    if (typeof window !== 'undefined' && view !== 'admin_login' && view !== 'reset_password') {
      if (view === 'medicines') {
        const nextUrl = medicineSearchQuery
          ? `/?view=medicines&search=${encodeURIComponent(medicineSearchQuery)}`
          : '/?view=medicines';
        window.history.pushState(null, '', nextUrl);
      } else if (view === 'contact') {
        if (!window.location.search.includes('view=contact')) {
          window.history.pushState(null, '', '/?view=contact');
        }
      } else if (window.location.pathname !== '/' || window.location.search) {
        window.history.pushState(null, '', '/');
      }
    }
    if (view === 'dashboard') {
      if (!isAuthenticated) {
        setCurrentView('customer_login');
      } else {
        setCurrentView('dashboard');
      }
    } else {
      setCurrentView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Render view body
  const renderViewContent = () => {
    // 1. Logged in dashboard view
    if (currentView === 'dashboard' && isAuthenticated) {
      return <DashboardLayout onNavigateHome={() => handleNavigate('home')} />;
    }

    // 2. Dedicated Customer Login Page
    if (currentView === 'customer_login') {
      return (
        <CustomerLogin
          onSuccess={() => {
            setCurrentView('dashboard');
          }}
          onNavigateRegister={() => handleOpenRegistration('register_customer')}
          onNavigateHome={() => handleNavigate('home')}
        />
      );
    }

    // 3. Dedicated Pharmacy & Staff Login Page
    if (currentView === 'pharmacy_login') {
      return (
        <PharmacyLogin
          onSuccess={() => {
            setCurrentView('dashboard');
          }}
          onNavigateRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          onNavigateHome={() => handleNavigate('home')}
        />
      );
    }

    // 4. Separate Administrative Login Route (/admin-login)
    if (currentView === 'admin_login') {
      return (
        <AdminLogin
          onSuccess={() => {
            window.history.pushState(null, '', '/');
            setCurrentView('dashboard');
          }}
          onNavigateHome={() => handleNavigate('home')}
        />
      );
    }

    // 4B. Password Reset Route (/reset-password?uid=...&token=...)
    if (currentView === 'reset_password') {
      return (
        <ResetPasswordPage
          uid={resetParams.uid}
          token={resetParams.token}
          onNavigateHome={() => handleNavigate('home')}
          onNavigateCustomerLogin={() => handleNavigate('customer_login')}
          onNavigatePharmacyLogin={() => handleNavigate('pharmacy_login')}
        />
      );
    }

    // 5. Public Content Pages
    switch (currentView) {
      case 'medicines':
      case 'marketplace':
        return (
          <FindMedicinePage
            initialQuery={medicineSearchQuery}
            onOpenCustomerLogin={() => handleNavigate('customer_login')}
            onOpenCart={() => setIsCartOpen(true)}
          />
        );
      case 'pharmacies':
        return (
          <FindPharmacyPage
            onNavigate={handleNavigate}
            onOpenRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'for_pharmacies':
        return (
          <PharmacyPMSPage
            onRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'how_it_works':
        return (
          <HowItWorksPage
            onRegisterCustomer={() => handleOpenRegistration('register_customer')}
            onRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'contact':
        return <ContactPage />;
      case 'about':
        return (
          <AboutPage
            onRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'not_found':
        return (
          <div className="min-h-[calc(100vh-4.25rem)] flex items-center justify-center px-4 py-16 bg-[#F7FAF9]">
            <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-8 text-center space-y-4">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#F0FDF8] text-[#159B72] text-2xl font-extrabold">
                404
              </div>
              <h1 className="text-2xl font-extrabold text-[#172B35]">Page Not Found</h1>
              <p className="text-sm text-[#64748B]">
                The page you requested does not exist or may have been moved.
              </p>
              <button
                onClick={() => handleNavigate('home')}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-sm font-semibold transition"
              >
                Back to Home
              </button>
            </div>
          </div>
        );
      case 'home':
      default:
        return (
          <PublicHome
            onOpenCustomerLogin={() => handleNavigate('customer_login')}
            onOpenPharmacyLogin={() => handleNavigate('pharmacy_login')}
            onNavigate={handleNavigate}
            onSearchMedicine={handleSearchMedicine}
            onNavigateDashboard={() => handleNavigate('dashboard')}
            onOpenCart={() => setIsCartOpen(true)}
          />
        );
    }
  };

  const hidePublicNavbar =
    (currentView === 'dashboard' && isAuthenticated) ||
    currentView === 'admin_login';

  if (standaloneMode && currentView !== 'admin_login' && currentView !== 'reset_password') {
    return (
      <>
        <PwaMobileShell />
        <PwaManager />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172B35] font-sans antialiased selection:bg-[#159B72]/20 selection:text-[#087653]">
      {showSplash && <SplashIntro onComplete={handleSplashComplete} />}
      {hidePublicNavbar ? (
        renderViewContent()
      ) : (
        <>
          <Navbar
            onOpenCustomerLogin={() => handleNavigate('customer_login')}
            onOpenPharmacyLogin={() => handleNavigate('pharmacy_login')}
            onOpenRegister={() => handleOpenRegistration('register_customer')}
            onNavigate={handleNavigate}
            currentView={currentView}
            onToggleCart={() => setIsCartOpen(true)}
          />
          {renderViewContent()}
        </>
      )}

      {/* Auth Modal for Customer Registration and Pharmacy Owner Onboarding */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialTab={authModalInitialTab}
      />

      {/* Slide-out Shopping Cart & Order Placement Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOpenCustomerLogin={() => {
          setIsCartOpen(false);
          handleNavigate('customer_login');
        }}
        onNavigateOrders={() => {
          setIsCartOpen(false);
          handleNavigate('dashboard');
        }}
      />

      {/* PWA update banner */}
      <PwaManager />

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
};

export default App;
