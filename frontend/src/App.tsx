import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { PublicHome } from './components/PublicHome';
import { DashboardLayout } from './components/DashboardLayout';
import { CustomerLogin } from './components/CustomerLogin';
import { PharmacyLogin } from './components/PharmacyLogin';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { 
  AboutPage, 
  PharmacyPMSPage, 
  MarketplacePage, 
  HowItWorksPage 
} from './components/PublicPages';

const AppContent: React.FC = () => {
  const { isAuthenticated } = useAuth();
  
  // Track current navigation view
  const [currentView, setCurrentView] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('view=dashboard')) {
      return 'dashboard';
    }
    return 'home';
  });

  // Modal for registration workflows (Customer & Pharmacy Owner license upload)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialTab, setAuthModalInitialTab] = useState<'login' | 'register_customer' | 'register_pharmacy'>('register_customer');

  // Cart Drawer state
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  const handleOpenRegistration = (tab: 'register_customer' | 'register_pharmacy') => {
    setAuthModalInitialTab(tab);
    setIsAuthModalOpen(true);
  };

  const handleNavigate = (view: string) => {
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

    // 3. Dedicated Pharmacy & Administrator Login Page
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

    // 4. Public Content Pages
    switch (currentView) {
      case 'for_pharmacies':
        return (
          <PharmacyPMSPage
            onRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'marketplace':
      case 'medicines':
        return (
          <MarketplacePage
            onRegisterCustomer={() => handleOpenRegistration('register_customer')}
          />
        );
      case 'how_it_works':
        return (
          <HowItWorksPage
            onRegisterCustomer={() => handleOpenRegistration('register_customer')}
            onRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'about':
        return (
          <AboutPage
            onRegisterPharmacy={() => handleOpenRegistration('register_pharmacy')}
          />
        );
      case 'home':
      default:
        return (
          <PublicHome 
            onOpenCustomerLogin={() => handleNavigate('customer_login')}
            onOpenPharmacyLogin={() => handleNavigate('pharmacy_login')}
            onNavigate={handleNavigate}
            onNavigateDashboard={() => handleNavigate('dashboard')} 
            onOpenCart={() => setIsCartOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172B35] font-sans antialiased selection:bg-[#159B72]/20 selection:text-[#087653]">
      
      {/* If inside dashboard, DashboardLayout handles its own header & sidebar */}
      {currentView === 'dashboard' && isAuthenticated ? (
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
