import React, { useState } from 'react';
import { 
  Building2, 
  ShoppingBag, 
  ShieldCheck, 
  Users, 
  LayoutDashboard, 
  Pill, 
  LogOut, 
  Home, 
  Menu, 
  X,
  ChevronRight,
  ShoppingCart,
  Package,
  CreditCard,
  FileText,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './Navbar';
import { SuperAdminPortal } from './SuperAdminPortal';
import { PharmacyOwnerPortal } from './PharmacyOwnerPortal';
import { EmployeePortal } from './EmployeePortal';
import { CustomerPortal } from './CustomerPortal';

interface DashboardLayoutProps {
  onNavigateHome: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ onNavigateHome }) => {
  const { user, role, logout } = useAuth();

  const isSuperAdmin = role === 'SUPERADMIN';
  const isOwner = role === 'PHARMACY_OWNER';
  const isEmployee = role === 'PHARMACY_EMPLOYEE';
  const isCustomer = role === 'CUSTOMER';

  const getInitialActiveMenu = () => {
    if (role === 'PHARMACY_EMPLOYEE') {
      const empRole = (user?.employee_role || '').toUpperCase();
      if (empRole === 'CASHIER') return 'pos';
      if (empRole === 'PHARMACIST') return 'fefo_batches';
      if (empRole === 'INVENTORY_MANAGER') return 'inventory';
      if (empRole === 'ORDER_HANDLER') return 'orders';
      if (empRole === 'MANAGER') return 'manager_overview';
      if (user?.permissions?.can_process_sales) return 'pos';
      if (user?.permissions?.can_manage_inventory) return 'inventory';
      if (user?.permissions?.can_manage_orders) return 'orders';
    }
    return 'overview';
  };

  const [activeMenu, setActiveMenu] = useState<string>(getInitialActiveMenu);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  const handleMenuSelect = (menu: string) => {
    setActiveMenu(menu);
    setMobileSidebarOpen(false);
  };

  // Render role-specific distinct workspace experience
  const renderWorkspace = () => {
    if (isSuperAdmin) {
      return (
        <SuperAdminPortal 
          currentSection={activeMenu} 
          onSelectSection={(sec) => setActiveMenu(sec)} 
        />
      );
    }

    if (isOwner) {
      return (
        <PharmacyOwnerPortal 
          currentSection={activeMenu} 
          onSelectSection={(sec) => setActiveMenu(sec)} 
        />
      );
    }

    if (isEmployee) {
      return (
        <EmployeePortal 
          activeSection={activeMenu}
          onSelectSection={(sec) => setActiveMenu(sec)}
        />
      );
    }

    // Default Customer Portal
    return <CustomerPortal />;
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex">
      
      {/* 1. DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 fixed inset-y-0 z-30">
        
        {/* Brand Header */}
        <div className="h-20 flex items-center px-5 border-b border-slate-100">
          <BrandLogo size="sm" onClick={onNavigateHome} />
        </div>

        {/* Navigation Menus Customized per Role */}
        <div className="flex-1 py-6 px-4 space-y-1 overflow-y-auto text-xs font-semibold">
          {(() => {
            const navContent = (
              <>
          
          {/* SUPER ADMIN NAVIGATION */}
          {isSuperAdmin && (
            <>
              <button
                onClick={() => handleMenuSelect('overview')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'overview' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Platform Overview</span>
              </button>

              <button
                onClick={() => handleMenuSelect('applications')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'applications' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>License Applications</span>
              </button>

              <button
                onClick={() => handleMenuSelect('pharmacies')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'pharmacies' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Registered Pharmacies</span>
              </button>

              <button
                onClick={() => handleMenuSelect('customers')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'customers' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Customers Directory</span>
              </button>

              <button
                onClick={() => handleMenuSelect('subscriptions')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'subscriptions' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>SaaS Subscriptions</span>
              </button>

              <button
                onClick={() => handleMenuSelect('reports')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'reports' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Platform Reports</span>
              </button>
            </>
          )}

          {/* PHARMACY OWNER NAVIGATION */}
          {isOwner && (
            <>
              <button
                onClick={() => handleMenuSelect('overview')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Pharmacy Overview</span>
              </button>

              <button
                onClick={() => handleMenuSelect('pos')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <ShoppingCart className="w-4 h-4 text-[#159B72]" />
                <span>Counter POS Terminal</span>
              </button>

              <button
                onClick={() => handleMenuSelect('inventory')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <Pill className="w-4 h-4 text-[#12A89D]" />
                <span>Medicine Inventory</span>
              </button>

              <button
                onClick={() => handleMenuSelect('batches')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'batches' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>FEFO Batches & Expiry</span>
              </button>

              <button
                onClick={() => handleMenuSelect('online_orders')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'online_orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <span>Marketplace Orders</span>
              </button>

              <button
                onClick={() => handleMenuSelect('staff')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'staff' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <Users className="w-4 h-4 text-purple-600" />
                <span>Staff & RBAC Roles</span>
              </button>

              <button
                onClick={() => handleMenuSelect('profile')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'profile' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Store & License Profile</span>
              </button>

              <button
                onClick={() => handleMenuSelect('reports')}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                  activeMenu === 'reports' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                }`}
              >
                <FileText className="w-4 h-4 text-purple-600" />
                <span>P&L Financial Reports</span>
              </button>
            </>
          )}

          {/* PHARMACY EMPLOYEE NAVIGATION TAILORED PER ROLE */}
          {isEmployee && (
            <>
              {/* CASHIER */}
              {(user?.employee_role?.toUpperCase() === 'CASHIER' || (!user?.employee_role && user?.permissions?.can_process_sales && !user?.permissions?.can_manage_inventory)) && (
                <>
                  <button
                    onClick={() => handleMenuSelect('pos')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4 text-[#159B72]" />
                    <span>Counter POS Terminal</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('sales_history')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'sales_history' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Shift Sales History</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('shift_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Role & Shift Info</span>
                  </button>
                </>
              )}

              {/* PHARMACIST */}
              {user?.employee_role?.toUpperCase() === 'PHARMACIST' && (
                <>
                  <button
                    onClick={() => handleMenuSelect('fefo_batches')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'fefo_batches' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Package className="w-4 h-4 text-emerald-600" />
                    <span>FEFO Batches & Expiry</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('orders')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-[#12A89D]" />
                    <span>Dispense Orders</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('shift_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Role & Shift Info</span>
                  </button>
                </>
              )}

              {/* INVENTORY MANAGER */}
              {user?.employee_role?.toUpperCase() === 'INVENTORY_MANAGER' && (
                <>
                  <button
                    onClick={() => handleMenuSelect('inventory')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Package className="w-4 h-4 text-emerald-600" />
                    <span>Stock Batches Roster</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('suppliers')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'suppliers' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Distributors & Suppliers</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('shift_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Role & Shift Info</span>
                  </button>
                </>
              )}

              {/* ORDER HANDLER */}
              {user?.employee_role?.toUpperCase() === 'ORDER_HANDLER' && (
                <>
                  <button
                    onClick={() => handleMenuSelect('orders')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    <span>Calls & Packaging</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('shift_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Role & Shift Info</span>
                  </button>
                </>
              )}

              {/* MANAGER */}
              {user?.employee_role?.toUpperCase() === 'MANAGER' && (
                <>
                  <button
                    onClick={() => handleMenuSelect('manager_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'manager_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#159B72]" />
                    <span>Operations Overview</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('orders')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    <span>Order Queue & Dispatch</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('inventory')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Package className="w-4 h-4 text-[#12A89D]" />
                    <span>Stock & Expiry Alerts</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('pos')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Counter POS</span>
                  </button>
                  <button
                    onClick={() => handleMenuSelect('shift_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Staff Shift Activity</span>
                  </button>
                </>
              )}

              {/* CUSTOM / FALLBACK */}
              {!['CASHIER', 'PHARMACIST', 'INVENTORY_MANAGER', 'ORDER_HANDLER', 'MANAGER'].includes(user?.employee_role?.toUpperCase() || '') && (
                <>
                  <button
                    onClick={() => handleMenuSelect('shift_overview')}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                      activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#159B72]" />
                    <span>Shift Overview</span>
                  </button>
                  {user?.permissions?.can_process_sales && (
                    <button
                      onClick={() => handleMenuSelect('pos')}
                      className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                        activeMenu === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                      }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Counter POS</span>
                    </button>
                  )}
                  {user?.permissions?.can_manage_inventory && (
                    <button
                      onClick={() => handleMenuSelect('inventory')}
                      className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                        activeMenu === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                      }`}
                    >
                      <Package className="w-4 h-4" />
                      <span>Inventory</span>
                    </button>
                  )}
                  {user?.permissions?.can_manage_orders && (
                    <button
                      onClick={() => handleMenuSelect('orders')}
                      className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition ${
                        activeMenu === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50 hover:text-[#172B35]'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Orders</span>
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {/* CUSTOMER NAVIGATION */}
          {isCustomer && (
            <>
              <button
                onClick={() => handleMenuSelect('overview')}
                className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl bg-[#159B72] text-white font-bold"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Medicine Marketplace</span>
              </button>
            </>
          )}

          {/* Common Navigation Links */}
          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={onNavigateHome}
              className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-[#718096] hover:bg-slate-50 hover:text-[#172B35] transition"
            >
              <Home className="w-4 h-4" />
              <span>Back to Website</span>
            </button>
          </div>
              </>
            );
            return navContent;
          })()}

        </div>

        {/* Sidebar Footer User info */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between">
          <div className="truncate">
            <div className="text-xs font-bold text-[#172B35] truncate">{user?.first_name || user?.username}</div>
            <div className="text-[10px] text-[#718096] truncate">{user?.email}</div>
          </div>
          <button
            onClick={logout}
            className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

      </aside>

      {/* 2. MOBILE DRAWER */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div 
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity" 
          />
          <div className="relative flex flex-col w-72 max-w-[80%] bg-white shadow-xl z-10">
            <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100">
              <BrandLogo size="sm" onClick={() => { onNavigateHome(); setMobileSidebarOpen(false); }} />
              <button onClick={() => setMobileSidebarOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 p-4 space-y-1.5 text-xs font-semibold overflow-y-auto">
              {isSuperAdmin && (
                <>
                  <button onClick={() => handleMenuSelect('overview')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'overview' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Platform Overview</button>
                  <button onClick={() => handleMenuSelect('applications')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'applications' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>License Applications</button>
                  <button onClick={() => handleMenuSelect('pharmacies')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'pharmacies' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Registered Pharmacies</button>
                  <button onClick={() => handleMenuSelect('customers')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'customers' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Customers Directory</button>
                  <button onClick={() => handleMenuSelect('subscriptions')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'subscriptions' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>SaaS Subscriptions</button>
                  <button onClick={() => handleMenuSelect('reports')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'reports' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Platform Reports</button>
                </>
              )}
              {isOwner && (
                <>
                  <button onClick={() => handleMenuSelect('overview')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Pharmacy Overview</button>
                  <button onClick={() => handleMenuSelect('pos')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Counter POS Terminal</button>
                  <button onClick={() => handleMenuSelect('inventory')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Medicine Inventory</button>
                  <button onClick={() => handleMenuSelect('batches')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'batches' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>FEFO Batches & Expiry</button>
                  <button onClick={() => handleMenuSelect('online_orders')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'online_orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Marketplace Orders</button>
                  <button onClick={() => handleMenuSelect('staff')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'staff' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Staff & RBAC Roles</button>
                  <button onClick={() => handleMenuSelect('profile')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'profile' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Store & License Profile</button>
                  <button onClick={() => handleMenuSelect('reports')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'reports' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>P&L Financial Reports</button>
                </>
              )}
              {isEmployee && (
                <>
                  {user?.permissions?.can_process_sales && <button onClick={() => handleMenuSelect('pos')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Counter POS</button>}
                  {user?.permissions?.can_manage_inventory && <button onClick={() => handleMenuSelect('inventory')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Inventory</button>}
                  {user?.permissions?.can_manage_orders && <button onClick={() => handleMenuSelect('orders')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Orders</button>}
                  <button onClick={() => handleMenuSelect('shift_overview')} className={`w-full text-left px-3 py-2.5 rounded-xl ${activeMenu === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-50'}`}>Role & Shift Info</button>
                </>
              )}
              {isCustomer && (
                <button onClick={() => handleMenuSelect('overview')} className="w-full text-left px-3 py-2.5 rounded-xl bg-[#159B72] text-white font-bold">Medicine Marketplace</button>
              )}
              <div className="pt-3 mt-3 border-t border-slate-100 space-y-1">
                <button onClick={() => { onNavigateHome(); setMobileSidebarOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-xl text-[#718096] hover:bg-slate-50">Back to Website</button>
                <button onClick={logout} className="w-full text-left px-3 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50">Sign Out</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. MAIN WORKSPACE CONTENT */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        
        {/* Top Navbar Header */}
        <header className="h-20 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20">
          
          <div className="flex items-center space-x-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="md:hidden p-2 rounded-xl text-[#718096] hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb path */}
            <div className="flex items-center space-x-2 text-xs font-medium text-[#718096] min-w-0">
              <span onClick={onNavigateHome} className="cursor-pointer hover:text-[#159B72] hidden sm:inline">DispensaryCare</span>
              <ChevronRight className="w-3 h-3 text-slate-400 hidden sm:inline shrink-0" />
              <span className="text-[#172B35] font-bold capitalize truncate">{activeMenu.replace('_', ' ')}</span>
            </div>

            {/* Associated Pharmacy Name for Owner & Staff */}
            {(isOwner || isEmployee) && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F0FDF8] border border-[#159B72]/20 text-[#087653] text-xs font-bold min-w-0 max-w-[145px] sm:max-w-[240px] lg:max-w-xs">
                <Building2 className="w-3.5 h-3.5 text-[#159B72] shrink-0" />
                <span className="truncate">
                  {user?.pharmacy?.name || 'Pharmacy Unassigned'}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onNavigateHome}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#172B35] transition hidden sm:inline-block"
            >
              Public Site
            </button>

            <button
              onClick={logout}
              className="flex items-center space-x-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

        </header>

        {/* Dynamic Page Content */}
        <main className="p-4 sm:p-8 flex-1 space-y-6">
          {renderWorkspace()}
        </main>

      </div>

    </div>
  );
};
