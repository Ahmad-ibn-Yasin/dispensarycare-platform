import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Lock, 
  CheckCircle2, 
  Search, 
  Printer, 
  Clock,
  RefreshCw,
  ShoppingCart,
  ShoppingBag,
  Package,
  Phone,
  PhoneCall,
  AlertTriangle,
  Plus,
  Minus,
  Trash2,
  FileText,
  Building2,
  Check,
  X,
  Pill
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

interface EmployeePortalProps {
  activeSection?: string;
  onSelectSection?: (section: string) => void;
}

export const EmployeePortal: React.FC<EmployeePortalProps> = ({ 
  activeSection, 
  onSelectSection 
}) => {
  const { user } = useAuth();
  const perms = user?.permissions || {
    can_manage_inventory: false,
    can_process_sales: true,
    can_manage_orders: true,
    can_view_reports: false,
    can_confirm_phone_orders: false,
  };

  const employeeRole = (user?.employee_role || 'CUSTOM').toUpperCase();

  // Determine initial tab based on role and permissions
  const getInitialTab = () => {
    if (activeSection) return activeSection;
    if (employeeRole === 'CASHIER') return 'pos';
    if (employeeRole === 'PHARMACIST') return 'fefo_batches';
    if (employeeRole === 'INVENTORY_MANAGER') return 'inventory';
    if (employeeRole === 'ORDER_HANDLER') return 'orders';
    if (employeeRole === 'MANAGER') return 'manager_overview';
    if (perms.can_process_sales) return 'pos';
    if (perms.can_manage_inventory) return 'inventory';
    if (perms.can_manage_orders) return 'orders';
    return 'shift_overview';
  };

  const [activeTab, setActiveTab] = useState<string>(getInitialTab);

  useEffect(() => {
    if (activeSection) {
      setActiveTab(activeSection);
    }
  }, [activeSection]);

  const selectTab = (tab: string) => {
    setActiveTab(tab);
    if (onSelectSection) onSelectSection(tab);
  };

  // Live Orders & Batches Data State
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [liveBatches, setLiveBatches] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Phone Confirmation Call Modal State
  const [callingOrderId, setCallingOrderId] = useState<number | null>(null);
  const [callOutcome, setCallOutcome] = useState<string>('CONFIRMED');
  const [callNotes, setCallNotes] = useState<string>('');

  // POS State for Cashier
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState<{ id: number; name: string; batch: string; price: number; qty: number; maxStock: number }[]>([
    { id: 1, name: 'Panadol Extra 500mg', batch: 'PND-2026A', price: 35, qty: 2, maxStock: 130 },
    { id: 2, name: 'Risek 20mg Capsule', batch: 'RSK-20-410', price: 240, qty: 1, maxStock: 58 }
  ]);
  const [cashTendered, setCashTendered] = useState<number>(350);
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [lastCompletedSale, setLastCompletedSale] = useState<any>(null);
  const [salesHistory, setSalesHistory] = useState<any[]>([
    { id: 'REC-901', time: '10:15 AM', items: '2x Panadol Extra', total: 70, method: 'Cash' },
    { id: 'REC-902', time: '10:42 AM', items: '1x Augmentin 625mg', total: 380, method: 'Cash' }
  ]);

  // Inward Stock Modal State for Inventory Manager
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [inwardMedicineName, setInwardMedicineName] = useState('');
  const [inwardBatchNum, setInwardBatchNum] = useState('');
  const [inwardQuantity, setInwardQuantity] = useState(100);
  const [inwardCost, setInwardCost] = useState(25);
  const [inwardPrice, setInwardPrice] = useState(35);
  const [inwardExpiry, setInwardExpiry] = useState('2027-12-31');
  const [inwardSupplier, setInwardSupplier] = useState('OBS Healthcare Pakistan');
  const [inwardSubmitting, setInwardSubmitting] = useState(false);

  // Fetch live backend orders and inventory batches
  const fetchStaffData = async () => {
    try {
      setLoadingData(true);
      const [ordRes, batRes] = await Promise.allSettled([
        apiClient.get('/orders/pharmacy-orders/'),
        apiClient.get('/inventory/batches/')
      ]);
      if (ordRes.status === 'fulfilled') {
        const ords = ordRes.value.data.results || ordRes.value.data;
        if (Array.isArray(ords)) setLiveOrders(ords);
      }
      if (batRes.status === 'fulfilled') {
        const bts = batRes.value.data.results || batRes.value.data;
        if (Array.isArray(bts)) setLiveBatches(bts);
      }
    } catch (err) {
      console.warn('Failed to fetch employee portal data:', err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, [activeTab]);

  // Order Actions
  const handleOrderAction = async (orderId: number, action: string) => {
    setActionLoadingId(orderId);
    try {
      await apiClient.post(`/orders/${orderId}/action/`, { action });
      await fetchStaffData();
    } catch (err: any) {
      alert(err.response?.data?.detail || `Failed to execute ${action}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRecordCallOutcome = async (orderId: number) => {
    setActionLoadingId(orderId);
    try {
      await apiClient.post(`/orders/${orderId}/record-call/`, {
        call_outcome: callOutcome,
        call_notes: callNotes.trim()
      });
      setCallingOrderId(null);
      setCallNotes('');
      await fetchStaffData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to record phone call outcome.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // POS Calculations
  const rawSubtotal = posCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const calculatedDiscount = discountType === 'percent' 
    ? Math.round((rawSubtotal * discountValue) / 100)
    : Math.min(rawSubtotal, discountValue);
  const netPayable = Math.max(0, rawSubtotal - calculatedDiscount);
  const changeDue = Math.max(0, cashTendered - netPayable);

  const addPosItem = (item: { id: number; name: string; batch: string; price: number; maxStock: number }) => {
    const existing = posCart.find(i => i.id === item.id);
    if (existing) {
      setPosCart(posCart.map(i => i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
    } else {
      setPosCart([...posCart, { ...item, qty: 1 }]);
    }
  };

  const updatePosQty = (id: number, delta: number) => {
    setPosCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, Math.min(item.maxStock, item.qty + delta));
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const removePosItem = (id: number) => {
    setPosCart(posCart.filter(i => i.id !== id));
  };

  const handleCompleteSale = () => {
    if (posCart.length === 0) return;
    const saleRecord = {
      receiptNumber: `REC-${Date.now().toString().slice(-4)}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString(),
      cashier: user?.first_name || user?.username || 'Cashier',
      pharmacyName: user?.pharmacy?.name || 'Shaheen Chemist',
      licenseNumber: user?.pharmacy?.license_number || 'DL-RWP-2026-001',
      phone: user?.pharmacy?.phone_number || '+92 51 2277889',
      items: [...posCart],
      rawSubtotal,
      discount: calculatedDiscount,
      netPayable,
      cashTendered,
      changeDue
    };

    setLastCompletedSale(saleRecord);
    setSalesHistory([
      {
        id: saleRecord.receiptNumber,
        time: saleRecord.time,
        items: `${posCart.length} item(s) (${posCart[0]?.name})`,
        total: netPayable,
        method: 'Cash'
      },
      ...salesHistory
    ]);

    setReceiptModalOpen(true);
    setPosCart([]);
    setDiscountValue(0);
  };

  // Inward stock submission
  const handleInwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInwardSubmitting(true);
    try {
      await apiClient.post('/inventory/batches/', {
        medicine_name: inwardMedicineName,
        batch_number: inwardBatchNum,
        initial_quantity: inwardQuantity,
        expiry_date: inwardExpiry,
        cost_price: inwardCost,
        selling_price: inwardPrice,
        supplier_name: inwardSupplier
      });
      setInwardModalOpen(false);
      setInwardMedicineName('');
      setInwardBatchNum('');
      await fetchStaffData();
      alert('Stock batch received and recorded successfully.');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to record stock batch.');
    } finally {
      setInwardSubmitting(false);
    }
  };

  // Fallback demo batches if database has none
  const catalogBatches = liveBatches.length > 0 ? liveBatches : [
    { id: 101, medicine_name: 'Panadol Extra 500mg', batch_number: 'PND-2026A', available_stock: 130, selling_price: 35, cost_price: 25, expiry_date: '2027-08-31', days_left: 648, category: 'Analgesic' },
    { id: 102, medicine_name: 'Augmentin 625mg Tablet', batch_number: 'AUG-625-88', available_stock: 80, selling_price: 380, cost_price: 310, expiry_date: '2026-12-15', days_left: 24, category: 'Antibiotic' },
    { id: 103, medicine_name: 'Risek 20mg Capsule', batch_number: 'RSK-20-410', available_stock: 58, selling_price: 240, cost_price: 185, expiry_date: '2027-11-30', days_left: 739, category: 'Gastroenterology' },
    { id: 104, medicine_name: 'Arinac Forte', batch_number: 'ARN-990-2', available_stock: 12, selling_price: 110, cost_price: 85, expiry_date: '2027-04-30', days_left: 525, category: 'Cold & Sinus' },
    { id: 105, medicine_name: 'Disprin 300mg Soluble', batch_number: 'DSP-099', available_stock: 200, selling_price: 12, cost_price: 8, expiry_date: '2026-11-28', days_left: 7, category: 'Cardiovascular / Pain' },
    { id: 106, medicine_name: 'Brufen 400mg', batch_number: 'BRF-400-01', available_stock: 150, selling_price: 45, cost_price: 32, expiry_date: '2028-01-15', days_left: 785, category: 'Analgesic' },
    { id: 107, medicine_name: 'Flagyl 400mg', batch_number: 'FLG-400-92', available_stock: 75, selling_price: 60, cost_price: 45, expiry_date: '2027-06-20', days_left: 576, category: 'Antibiotic' },
    { id: 108, medicine_name: 'Calpol 120mg Syrup', batch_number: 'CAL-120-19', available_stock: 45, selling_price: 95, cost_price: 72, expiry_date: '2027-03-10', days_left: 474, category: 'Pediatric' }
  ];

  const filteredCatalog = catalogBatches.filter(b => 
    b.medicine_name?.toLowerCase().includes(posSearch.toLowerCase()) ||
    b.batch_number?.toLowerCase().includes(posSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* 1. TOP SHIFT BANNER & ROLE BADGE */}
      <div className="bg-white rounded-3xl border border-[#DCE7F0] shadow-soft p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1E4356] to-[#159B72] text-white flex items-center justify-center font-bold shadow-xs">
              {employeeRole === 'CASHIER' && <ShoppingCart className="w-6 h-6" />}
              {employeeRole === 'PHARMACIST' && <Pill className="w-6 h-6" />}
              {employeeRole === 'INVENTORY_MANAGER' && <Package className="w-6 h-6" />}
              {employeeRole === 'ORDER_HANDLER' && <PhoneCall className="w-6 h-6" />}
              {employeeRole === 'MANAGER' && <Building2 className="w-6 h-6" />}
              {employeeRole === 'CUSTOM' && <Users className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black text-[#172B35] tracking-tight">
                  {employeeRole === 'CASHIER' && 'Cashier Billing & POS Terminal'}
                  {employeeRole === 'PHARMACIST' && 'Pharmacist Dispensing & FEFO Portal'}
                  {employeeRole === 'INVENTORY_MANAGER' && 'Inventory Control & Stock Receipt'}
                  {employeeRole === 'ORDER_HANDLER' && 'Online Order Dispatch & Phone Verification'}
                  {employeeRole === 'MANAGER' && 'Operations Management Console'}
                  {employeeRole === 'CUSTOM' && 'Pharmacy Staff Terminal'}
                </h2>
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {user?.role_name || employeeRole.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-[#718096]">
                Assigned Store: <strong className="text-[#172B35]">{user?.pharmacy?.name || 'Shaheen Chemist'}</strong> • Logged In Operator: <strong>@{user?.username}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5 self-start sm:self-auto">
            <button
              onClick={fetchStaffData}
              disabled={loadingData}
              className="p-2 text-[#718096] hover:text-[#172B35] bg-[#F7FAF9] border border-slate-200 rounded-xl hover:bg-slate-100 transition shadow-xs"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin text-[#159B72]' : ''}`} />
            </button>
            <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-[#087653] border border-emerald-200 flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1.5" />
              <span>Shift Online</span>
            </div>
          </div>
        </div>

        {/* Dynamic Navigation Tabs (Flex-wrap, zero horizontal scroll) */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
          
          {/* CASHIER TABS */}
          {employeeRole === 'CASHIER' && (
            <>
              <button
                onClick={() => selectTab('pos')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Counter POS Terminal</span>
              </button>

              <button
                onClick={() => selectTab('sales_history')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'sales_history' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Shift Sales History ({salesHistory.length})</span>
              </button>

              <button
                onClick={() => selectTab('shift_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Role & Permissions</span>
              </button>
            </>
          )}

          {/* PHARMACIST TABS */}
          {employeeRole === 'PHARMACIST' && (
            <>
              <button
                onClick={() => selectTab('fefo_batches')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'fefo_batches' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>FEFO Batches & Expiry Countdown</span>
              </button>

              <button
                onClick={() => selectTab('orders')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Dispense Customer Orders ({liveOrders.length})</span>
              </button>

              <button
                onClick={() => selectTab('shift_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Role & Permissions</span>
              </button>
            </>
          )}

          {/* INVENTORY MANAGER TABS */}
          {employeeRole === 'INVENTORY_MANAGER' && (
            <>
              <button
                onClick={() => selectTab('inventory')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Stock Batches Roster ({catalogBatches.length})</span>
              </button>

              <button
                onClick={() => setInwardModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#159B72] text-white font-bold transition flex items-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Inward Stock Receipt</span>
              </button>

              <button
                onClick={() => selectTab('suppliers')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'suppliers' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Pharmaceutical Distributors</span>
              </button>

              <button
                onClick={() => selectTab('shift_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Role & Permissions</span>
              </button>
            </>
          )}

          {/* ORDER HANDLER TABS */}
          {employeeRole === 'ORDER_HANDLER' && (
            <>
              <button
                onClick={() => selectTab('orders')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Verification Calls & Packaging ({liveOrders.length})</span>
              </button>

              <button
                onClick={() => selectTab('shift_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Role & Permissions</span>
              </button>
            </>
          )}

          {/* MANAGER TABS */}
          {employeeRole === 'MANAGER' && (
            <>
              <button
                onClick={() => selectTab('manager_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'manager_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Operations Overview</span>
              </button>

              <button
                onClick={() => selectTab('orders')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Order Calls & Dispatch ({liveOrders.length})</span>
              </button>

              <button
                onClick={() => selectTab('inventory')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Stock & Expiry Alerts</span>
              </button>

              <button
                onClick={() => selectTab('pos')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Counter POS</span>
              </button>

              <button
                onClick={() => selectTab('shift_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Staff Shift Activity</span>
              </button>
            </>
          )}

          {/* CUSTOM ROLE TABS */}
          {employeeRole === 'CUSTOM' && (
            <>
              <button
                onClick={() => selectTab('shift_overview')}
                className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                  activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Shift & Permissions</span>
              </button>

              {perms.can_process_sales ? (
                <button
                  onClick={() => selectTab('pos')}
                  className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                    activeTab === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                  }`}
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Counter POS</span>
                </button>
              ) : (
                <button
                  onClick={() => selectTab('pos_restricted')}
                  className="px-3.5 py-2 rounded-xl text-slate-400 hover:text-slate-600 flex items-center space-x-1"
                >
                  <Lock className="w-3 h-3" />
                  <span>POS (Restricted)</span>
                </button>
              )}

              {perms.can_manage_inventory ? (
                <button
                  onClick={() => selectTab('inventory')}
                  className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                    activeTab === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Inventory</span>
                </button>
              ) : (
                <button
                  onClick={() => selectTab('inventory_restricted')}
                  className="px-3.5 py-2 rounded-xl text-slate-400 hover:text-slate-600 flex items-center space-x-1"
                >
                  <Lock className="w-3 h-3" />
                  <span>Inventory (Restricted)</span>
                </button>
              )}

              {perms.can_manage_orders ? (
                <button
                  onClick={() => selectTab('orders')}
                  className={`px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 ${
                    activeTab === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Orders</span>
                </button>
              ) : (
                <button
                  onClick={() => selectTab('orders_restricted')}
                  className="px-3.5 py-2 rounded-xl text-slate-400 hover:text-slate-600 flex items-center space-x-1"
                >
                  <Lock className="w-3 h-3" />
                  <span>Orders (Restricted)</span>
                </button>
              )}
            </>
          )}

        </div>
      </div>

      {/* =========================================================================
          SECTION 1: CASHIER POS BILLING TERMINAL
          ========================================================================= */}
      {activeTab === 'pos' && perms.can_process_sales && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left 7 Cols: Quick Search & Medicine Selection */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Search and Barcode Input */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-[#172B35]">Medicine Scanner & Search</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#087653] border border-emerald-200">
                  Barcode Scanner Ready
                </span>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  placeholder="Scan medicine barcode or type medicine / batch name..."
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                />
              </div>

              {/* Quick Add Presets for Top Fast-Selling Medicines */}
              <div className="pt-2">
                <span className="text-[11px] font-bold text-[#718096] block mb-1.5">Fast-Billing Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 101, name: 'Panadol Extra 500mg', batch: 'PND-2026A', price: 35, maxStock: 130 },
                    { id: 102, name: 'Augmentin 625mg Tablet', batch: 'AUG-625-88', price: 380, maxStock: 80 },
                    { id: 103, name: 'Risek 20mg Capsule', batch: 'RSK-20-410', price: 240, maxStock: 58 },
                    { id: 104, name: 'Arinac Forte', batch: 'ARN-990-2', price: 110, maxStock: 12 },
                    { id: 105, name: 'Disprin 300mg', batch: 'DSP-099', price: 12, maxStock: 200 },
                    { id: 106, name: 'Brufen 400mg', batch: 'BRF-400-01', price: 45, maxStock: 150 }
                  ].map(item => (
                    <button
                      key={item.id}
                      onClick={() => addPosItem(item)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#159B72] hover:text-white text-[#172B35] text-xs font-semibold transition"
                    >
                      + {item.name.split(' ')[0]} (Rs {item.price})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Catalog Item Results */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-[#172B35]">Stock Batches Available ({filteredCatalog.length})</span>
                <span className="text-[10px] text-[#718096]">FEFO Ordered</span>
              </div>

              <div className="space-y-2 text-xs max-h-96 overflow-y-auto pr-1">
                {filteredCatalog.map(item => (
                  <div key={item.id} className="p-3 bg-[#F7FAF9] rounded-xl flex items-center justify-between border border-slate-100 hover:border-slate-200 transition">
                    <div className="space-y-0.5">
                      <div className="font-bold text-[#172B35] flex items-center space-x-1.5">
                        <span>{item.medicine_name}</span>
                        {item.days_left && item.days_left < 30 && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700">
                            Expiring in {item.days_left}d
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#718096] flex items-center space-x-2">
                        <span className="font-mono">Batch: {item.batch_number}</span>
                        <span>•</span>
                        <span>Exp: {item.expiry_date}</span>
                        <span>•</span>
                        <span className="font-bold text-emerald-700">{item.available_stock} in stock</span>
                      </div>
                    </div>

                    <button
                      onClick={() => addPosItem({
                        id: item.id,
                        name: item.medicine_name,
                        batch: item.batch_number,
                        price: item.selling_price,
                        maxStock: item.available_stock
                      })}
                      className="px-3 py-1.5 bg-[#159B72] hover:bg-[#087653] text-white rounded-xl text-xs font-bold transition shadow-xs"
                    >
                      + Add (Rs {item.selling_price})
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right 5 Cols: Active Billing Cart & Checkout Controls */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-[#172B35]">Counter Bill</h3>
                <span className="text-[10px] text-[#718096]">Walk-in Cash Sale</span>
              </div>
              {posCart.length > 0 && (
                <button
                  onClick={() => setPosCart([])}
                  className="text-[11px] text-rose-600 hover:underline font-semibold"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {posCart.length === 0 ? (
              <div className="py-12 text-center text-[#718096] text-xs space-y-2">
                <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto" />
                <p>Scan barcode or select medicines from the left to start billing.</p>
              </div>
            ) : (
              <div className="space-y-3">
                
                {/* Item List */}
                <div className="space-y-2 text-xs divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {posCart.map(item => (
                    <div key={item.id} className="pt-2 flex items-center justify-between">
                      <div className="space-y-0.5 max-w-[180px]">
                        <div className="font-bold text-[#172B35] truncate">{item.name}</div>
                        <div className="text-[10px] text-[#718096]">Rs {item.price} each • Batch {item.batch}</div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                          <button
                            onClick={() => updatePosQty(item.id, -1)}
                            className="p-1 hover:bg-slate-100 text-slate-500"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-bold text-xs">{item.qty}</span>
                          <button
                            onClick={() => updatePosQty(item.id, 1)}
                            className="p-1 hover:bg-slate-100 text-slate-500"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="font-bold text-xs w-14 text-right">Rs {item.price * item.qty}</span>

                        <button
                          onClick={() => removePosItem(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Subtotal & Discount Controls */}
                <div className="pt-3 border-t border-slate-200 space-y-2.5 text-xs">
                  <div className="flex justify-between text-[#718096]">
                    <span>Subtotal:</span>
                    <span className="font-bold text-[#172B35]">Rs {rawSubtotal}</span>
                  </div>

                  {/* Discount Input */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#718096]">Discount:</span>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => setDiscountType(discountType === 'percent' ? 'fixed' : 'percent')}
                        className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-[#172B35] border border-slate-200"
                      >
                        {discountType === 'percent' ? '%' : 'PKR'}
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={discountValue || ''}
                        onChange={(e) => setDiscountValue(Number(e.target.value))}
                        placeholder="0"
                        className="w-16 px-2 py-1 text-right bg-[#F7FAF9] border border-slate-200 rounded-lg font-bold text-xs"
                      />
                    </div>
                  </div>

                  {calculatedDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold text-[11px]">
                      <span>Discount Applied:</span>
                      <span>- Rs {calculatedDiscount}</span>
                    </div>
                  )}

                  {/* Net Payable in Prominent Display */}
                  <div className="p-3 bg-[#F7FAF9] rounded-xl border border-slate-200 flex justify-between items-center">
                    <span className="font-black text-sm text-[#172B35]">Net Payable:</span>
                    <span className="font-black text-xl text-[#159B72]">Rs {netPayable}</span>
                  </div>

                  {/* Cash Received with Quick Presets */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#172B35]">Cash Tendered:</span>
                      <input
                        type="number"
                        value={cashTendered || ''}
                        onChange={(e) => setCashTendered(Number(e.target.value))}
                        className="w-24 px-2.5 py-1 text-right bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-black text-emerald-900"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1 justify-end">
                      {[50, 100, 500, 1000].map(amt => (
                        <button
                          key={amt}
                          onClick={() => setCashTendered(amt)}
                          className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold text-[#172B35]"
                        >
                          Rs {amt}
                        </button>
                      ))}
                      <button
                        onClick={() => setCashTendered(netPayable)}
                        className="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-[10px] font-bold text-[#087653]"
                      >
                        Exact
                      </button>
                    </div>
                  </div>

                  {/* Change Due Display */}
                  <div className="flex justify-between items-center p-2 rounded-xl bg-emerald-50/70 text-emerald-800 text-xs font-bold">
                    <span>Change Due:</span>
                    <span className="font-mono text-sm font-black">Rs {changeDue}</span>
                  </div>

                </div>

                {/* Complete Sale Button */}
                <button
                  onClick={handleCompleteSale}
                  className="w-full py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-xs shadow-xs flex items-center justify-center space-x-2 transition"
                >
                  <Printer className="w-4 h-4" />
                  <span>Complete Sale & Print Receipt</span>
                </button>

              </div>
            )}
          </div>

        </div>
      )}

      {/* =========================================================================
          SECTION 2: ONLINE ORDER DISPATCH & PHONE CONFIRMATION CALLS
          ========================================================================= */}
      {activeTab === 'orders' && perms.can_manage_orders && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Marketplace Consumer Orders</h3>
              <p className="text-xs text-[#718096]">
                Verify orders via customer phone call before confirming, pack items, and dispatch.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 self-start sm:self-auto">
              {liveOrders.length} Orders in Queue
            </span>
          </div>

          {liveOrders.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#718096] space-y-2">
              <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No active marketplace orders in queue.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {liveOrders.map(ord => (
                <div key={ord.id} className="p-4 bg-[#F7FAF9] rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  {/* Left: Customer & Items */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-[#172B35] font-mono text-sm">{ord.order_number}</span>
                      <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                        ord.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        ord.status === 'ACCEPTED' ? 'bg-blue-100 text-blue-800' :
                        ord.status === 'READY_FOR_PICKUP' ? 'bg-teal-100 text-teal-800' :
                        ord.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {ord.status}
                      </span>
                      <span className="text-[10px] font-semibold text-[#718096]">
                        {ord.fulfillment_type === 'HOME_DELIVERY' ? 'Home Delivery (COD)' : 'In-Store Pickup (Cash)'}
                      </span>
                    </div>

                    <div className="text-[#172B35] font-medium flex items-center space-x-2">
                      <span>Customer: <strong>{ord.customer_name || ord.customer_username}</strong></span>
                      <span>•</span>
                      <a 
                        href={`tel:${ord.contact_phone}`} 
                        className="font-bold text-[#159B72] hover:underline flex items-center space-x-1"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{ord.contact_phone}</span>
                      </a>
                    </div>

                    <div className="text-[11px] text-[#718096]">
                      Delivery Address: {ord.delivery_address || 'Counter Pickup'} ({ord.delivery_city})
                    </div>

                    <div className="text-[#172B35] font-semibold text-xs">
                      Items: {ord.items?.map((it: any) => `${it.quantity}x ${it.medicine_name}`).join(', ')}
                    </div>

                    <div className="text-xs font-black text-[#159B72]">
                      Total Due: Rs {ord.total_amount} (Cash on Handover)
                    </div>
                  </div>

                  {/* Right: Stage-Specific Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    
                    {/* Stage 1: PENDING requires phone call verification */}
                    {ord.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => setCallingOrderId(ord.id)}
                          className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition flex items-center space-x-1.5 shadow-xs"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Conduct Phone Call</span>
                        </button>

                        <button
                          onClick={() => handleOrderAction(ord.id, 'ACCEPT')}
                          disabled={actionLoadingId === ord.id}
                          className="px-3 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl transition shadow-xs"
                        >
                          Accept Directly
                        </button>

                        <button
                          onClick={() => handleOrderAction(ord.id, 'REJECT')}
                          disabled={actionLoadingId === ord.id}
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {/* Stage 2: ACCEPTED -> Package & Ready */}
                    {ord.status === 'ACCEPTED' && (
                      <button
                        onClick={() => handleOrderAction(ord.id, 'READY')}
                        disabled={actionLoadingId === ord.id}
                        className="px-4 py-2 bg-[#12A89D] hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center space-x-1.5"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Mark Packed & Ready</span>
                      </button>
                    )}

                    {/* Stage 3: READY_FOR_PICKUP -> Complete Handover */}
                    {ord.status === 'READY_FOR_PICKUP' && (
                      <button
                        onClick={() => handleOrderAction(ord.id, 'COMPLETE')}
                        disabled={actionLoadingId === ord.id}
                        className="px-4 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Complete Handover & Collect Cash</span>
                      </button>
                    )}

                    {/* Stage 4: COMPLETED */}
                    {ord.status === 'COMPLETED' && (
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl flex items-center space-x-1">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Order Completed</span>
                      </span>
                    )}

                  </div>

                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          SECTION 3: PHARMACIST FEFO BATCHES & EXPIRY COUNTDOWN
          ========================================================================= */}
      {(activeTab === 'fefo_batches' || activeTab === 'inventory') && perms.can_manage_inventory && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">FEFO Batch Stock & Expiry Tracking</h3>
              <p className="text-xs text-[#718096]">
                First-Expiry-First-Out dispensation model with four-state inventory tracking.
              </p>
            </div>

            {employeeRole === 'INVENTORY_MANAGER' && (
              <button
                onClick={() => setInwardModalOpen(true)}
                className="px-3.5 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl transition flex items-center space-x-1.5 shadow-xs self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Receive Inward Stock</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {catalogBatches.map(b => (
              <div key={b.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-sm text-[#172B35]">{b.medicine_name}</span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-[#718096]">
                      Batch: {b.batch_number}
                    </span>
                    {b.category && (
                      <span className="text-[10px] text-[#718096] bg-[#F7FAF9] px-2 py-0.5 rounded-full border border-slate-200">
                        {b.category}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#718096] flex items-center space-x-3">
                    <span>Expiry: <strong className="text-[#172B35]">{b.expiry_date}</strong></span>
                    <span>•</span>
                    <span className={`font-bold ${b.days_left && b.days_left < 30 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {b.days_left ? `${b.days_left} days remaining` : 'Active'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-4 self-end sm:self-auto text-right">
                  <div>
                    <span className="font-black text-sm text-emerald-700 block">{b.available_stock} units</span>
                    <span className="text-[10px] text-[#718096]">Retail: Rs {b.selling_price}</span>
                  </div>

                  {employeeRole === 'CASHIER' && (
                    <button
                      onClick={() => {
                        selectTab('pos');
                        addPosItem({
                          id: b.id,
                          name: b.medicine_name,
                          batch: b.batch_number,
                          price: b.selling_price,
                          maxStock: b.available_stock
                        });
                      }}
                      className="px-2.5 py-1.5 bg-[#159B72] text-white text-xs font-bold rounded-lg shadow-xs"
                    >
                      Bill Item
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 4: OPERATIONS MANAGER OVERVIEW
          ========================================================================= */}
      {activeTab === 'manager_overview' && employeeRole === 'MANAGER' && (
        <div className="space-y-6">
          
          {/* Telemetry Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft">
              <span className="text-xs text-[#718096] font-semibold block">Today's Orders</span>
              <span className="text-2xl font-black text-[#172B35]">{liveOrders.length}</span>
              <span className="text-[10px] text-emerald-700 font-bold block mt-1">Marketplace Active</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft">
              <span className="text-xs text-[#718096] font-semibold block">Pending Calls</span>
              <span className="text-2xl font-black text-amber-600">
                {liveOrders.filter(o => o.status === 'PENDING').length}
              </span>
              <span className="text-[10px] text-amber-700 font-bold block mt-1">Verification Required</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft">
              <span className="text-xs text-[#718096] font-semibold block">Batches Tracked</span>
              <span className="text-2xl font-black text-[#159B72]">{catalogBatches.length}</span>
              <span className="text-[10px] text-emerald-700 font-bold block mt-1">FEFO Concurrency</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft">
              <span className="text-xs text-[#718096] font-semibold block">Staff Subaccounts</span>
              <span className="text-2xl font-black text-blue-600">5</span>
              <span className="text-[10px] text-blue-700 font-bold block mt-1">Shaheen Chemist</span>
            </div>
          </div>

          {/* Manager Action Items */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <h3 className="font-bold text-base text-[#172B35]">Urgent Operational Directives</h3>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-amber-900 font-semibold">
                    {liveOrders.filter(o => o.status === 'PENDING').length} marketplace orders are waiting for phone confirmation.
                  </span>
                </div>
                <button
                  onClick={() => selectTab('orders')}
                  className="px-3 py-1 bg-amber-600 text-white rounded-lg font-bold"
                >
                  Open Order Queue →
                </button>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-emerald-900 font-semibold">
                    All FEFO inventory batches are compliant. Next batch expiry in 7 days (Disprin 300mg).
                  </span>
                </div>
                <button
                  onClick={() => selectTab('inventory')}
                  className="px-3 py-1 bg-[#159B72] text-white rounded-lg font-bold"
                >
                  View Batches →
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* =========================================================================
          SECTION 5: SHIFT OVERVIEW & PERMISSION AUDIT
          ========================================================================= */}
      {activeTab === 'shift_overview' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-[#172B35]">Role & Granted Permissions Matrix</h3>
            <p className="text-xs text-[#718096]">
              Your subaccount operates under strict multi-tenant pharmacy isolation with owner-managed RBAC permissions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            
            <div className={`p-4 rounded-xl border text-xs ${perms.can_process_sales ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
              <div className="font-bold flex items-center">
                {perms.can_process_sales ? <Check className="w-4 h-4 mr-1 text-emerald-600" /> : <Lock className="w-4 h-4 mr-1" />}
                <span>Counter POS Sales</span>
              </div>
              <p className="text-[11px] mt-1 opacity-80">
                {perms.can_process_sales ? 'Authorized to bill walk-in customers' : 'Restricted by Pharmacy Owner'}
              </p>
              {perms.can_process_sales && (
                <button onClick={() => selectTab('pos')} className="mt-2 text-[11px] font-bold text-[#159B72] hover:underline block">
                  Open POS Terminal →
                </button>
              )}
            </div>

            <div className={`p-4 rounded-xl border text-xs ${perms.can_manage_inventory ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
              <div className="font-bold flex items-center">
                {perms.can_manage_inventory ? <Check className="w-4 h-4 mr-1 text-emerald-600" /> : <Lock className="w-4 h-4 mr-1" />}
                <span>Inventory & Batches</span>
              </div>
              <p className="text-[11px] mt-1 opacity-80">
                {perms.can_manage_inventory ? 'Authorized to manage stock and FEFO' : 'Restricted by Pharmacy Owner'}
              </p>
            </div>

            <div className={`p-4 rounded-xl border text-xs ${perms.can_manage_orders ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
              <div className="font-bold flex items-center">
                {perms.can_manage_orders ? <Check className="w-4 h-4 mr-1 text-emerald-600" /> : <Lock className="w-4 h-4 mr-1" />}
                <span>Online Orders Packaging</span>
              </div>
              <p className="text-[11px] mt-1 opacity-80">
                {perms.can_manage_orders ? 'Authorized to fulfill online orders' : 'Restricted by Pharmacy Owner'}
              </p>
            </div>

            <div className={`p-4 rounded-xl border text-xs ${perms.can_confirm_phone_orders ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
              <div className="font-bold flex items-center">
                {perms.can_confirm_phone_orders ? <Check className="w-4 h-4 mr-1 text-amber-600" /> : <Lock className="w-4 h-4 mr-1" />}
                <span>Phone Confirmation Calls</span>
              </div>
              <p className="text-[11px] mt-1 opacity-80">
                {perms.can_confirm_phone_orders ? 'Authorized to call customers & lock stock' : 'Restricted by Pharmacy Owner'}
              </p>
            </div>

          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-[#718096]">
            Store Owner Settings and SaaS Billing are strictly restricted to the Pharmacy Owner. To request permission changes, contact your store administrator.
          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 6: DISTRIBUTORS & SUPPLIERS DIRECTORY
          ========================================================================= */}
      {activeTab === 'suppliers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-[#172B35]">Authorized Pharmaceutical Distributors</h3>
            <p className="text-xs text-[#718096]">Licensed medicine supply partners for Shaheen Chemist.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[
              { name: 'OBS Healthcare Pakistan', contact: '+92 51 4433221', address: 'I-9 Industrial Area, Islamabad', rep: 'Tariq Mehmood' },
              { name: 'GlaxoSmithKline Distribution Hub', contact: '+92 51 2288990', address: 'Westridge Rawalpindi', rep: 'Zahid Khan' },
              { name: 'Searle Pharma Logistics', contact: '+92 51 5566778', address: 'Saddar, Rawalpindi', rep: 'Farhan Ali' },
              { name: 'Getz Pharma Supply Depot', contact: '+92 51 3344556', address: 'G.T. Road, Rawalpindi', rep: 'Nasir Iqbal' }
            ].map((sup, idx) => (
              <div key={idx} className="p-4 bg-[#F7FAF9] rounded-xl border border-slate-200 space-y-1">
                <span className="font-bold text-[#172B35] text-sm block">{sup.name}</span>
                <span className="text-[11px] text-[#718096] block">Representative: {sup.rep} • {sup.contact}</span>
                <span className="text-[11px] text-[#718096] block">Depot: {sup.address}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 7: SHIFT SALES HISTORY (Cashier)
          ========================================================================= */}
      {activeTab === 'sales_history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Shift Sales Register</h3>
              <p className="text-xs text-[#718096]">Logged counter transactions for current cashier shift.</p>
            </div>
            <span className="font-bold text-xs text-[#159B72] bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
              Total: Rs {salesHistory.reduce((sum, s) => sum + s.total, 0)}
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {salesHistory.map(sale => (
              <div key={sale.id} className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#172B35] font-mono">{sale.id}</span>
                  <span className="text-[#718096] ml-2">{sale.time} • {sale.items}</span>
                </div>
                <div className="font-bold text-[#159B72] text-sm">
                  Rs {sale.total} <span className="text-[10px] text-[#718096] font-normal">({sale.method})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          PROTECTED ROUTE ACCESS DENIED CARDS
          ========================================================================= */}
      {(activeTab === 'pos_restricted' || activeTab === 'inventory_restricted' || activeTab === 'orders_restricted') && (
        <div className="bg-white rounded-2xl border border-rose-200 shadow-soft p-8 text-center space-y-4 max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-[#172B35]">Access Denied: Protected Route</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            {activeTab === 'pos_restricted' && 'Your account does not possess the "Can Process Sales" permission required to operate the counter POS terminal.'}
            {activeTab === 'inventory_restricted' && 'Your account does not possess the "Can Manage Inventory" permission required to modify medicine stock records.'}
            {activeTab === 'orders_restricted' && 'Your account does not possess the "Can Manage Orders" permission required to access marketplace order fulfillment.'}
          </p>
          <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
            To request permission adjustments, contact your store administrator (<strong>{user?.pharmacy?.name}</strong>).
          </div>
          <button
            onClick={() => selectTab('shift_overview')}
            className="px-5 py-2 rounded-xl bg-[#172B35] text-white font-bold text-xs"
          >
            Return to Shift Overview
          </button>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: PHONE CALL CONFIRMATION DIALOG
          ========================================================================= */}
      {callingOrderId !== null && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#172B35] px-6 py-4 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <PhoneCall className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-black">Customer Verification Call</h3>
              </div>
              <button onClick={() => setCallingOrderId(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {(() => {
                const ord = liveOrders.find(o => o.id === callingOrderId);
                if (!ord) return null;
                return (
                  <>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1">
                      <div className="font-bold text-[#172B35] text-sm">{ord.customer_name || ord.customer_username}</div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[#718096]">Dial Number:</span>
                        <a 
                          href={`tel:${ord.contact_phone}`} 
                          className="font-black text-[#159B72] text-sm hover:underline flex items-center space-x-1"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{ord.contact_phone}</span>
                        </a>
                      </div>
                      <div className="text-[11px] text-[#718096]">
                        Order #{ord.order_number} • Total Due: Rs {ord.total_amount}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-[#172B35] mb-1">Call Outcome *</label>
                      <select
                        value={callOutcome}
                        onChange={(e) => setCallOutcome(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-[#F7FAF9] font-semibold cursor-pointer"
                      >
                        <option value="CONFIRMED">Customer Confirmed Order (Accept & Reserve Stock)</option>
                        <option value="UNREACHABLE">Customer Unreachable / No Answer</option>
                        <option value="BUSY">Phone Busy / Retry Later</option>
                        <option value="WRONG_NUMBER">Wrong Phone Number / Invalid User</option>
                        <option value="CANCELLED">Customer Requested Order Cancellation</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#172B35] mb-1">Call Notes / Verification Details</label>
                      <textarea
                        rows={3}
                        value={callNotes}
                        onChange={(e) => setCallNotes(e.target.value)}
                        placeholder="e.g. Confirmed delivery address in G-9. Customer ready with cash."
                        className="w-full p-2.5 text-xs border border-slate-200 rounded-xl bg-[#F7FAF9]"
                      />
                    </div>

                    <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                      <button
                        onClick={() => setCallingOrderId(null)}
                        className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleRecordCallOutcome(ord.id)}
                        disabled={actionLoadingId === ord.id}
                        className="px-5 py-2 bg-[#159B72] hover:bg-[#087653] text-white font-bold rounded-xl shadow-xs transition"
                      >
                        {actionLoadingId === ord.id ? 'Recording...' : 'Submit Call Result'}
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: INWARD STOCK RECEIPT (Inventory Manager)
          ========================================================================= */}
      {inwardModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#172B35] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-black">Inward Medicine Stock Receipt</h3>
                <p className="text-xs text-slate-300">Add new batch with FEFO expiration tracking</p>
              </div>
              <button onClick={() => setInwardModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInwardSubmit} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#172B35] mb-1">Medicine Name *</label>
                <input
                  type="text"
                  required
                  value={inwardMedicineName}
                  onChange={(e) => setInwardMedicineName(e.target.value)}
                  placeholder="e.g. Panadol Extra 500mg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#172B35] mb-1">Batch Number *</label>
                  <input
                    type="text"
                    required
                    value={inwardBatchNum}
                    onChange={(e) => setInwardBatchNum(e.target.value)}
                    placeholder="PND-2027B"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#172B35] mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={inwardQuantity}
                    onChange={(e) => setInwardQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#172B35] mb-1">Purchase Cost (Rs) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={inwardCost}
                    onChange={(e) => setInwardCost(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#172B35] mb-1">Retail Price (Rs) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={inwardPrice}
                    onChange={(e) => setInwardPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#172B35] mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={inwardExpiry}
                    onChange={(e) => setInwardExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#172B35] mb-1">Supplier / Distributor</label>
                  <input
                    type="text"
                    value={inwardSupplier}
                    onChange={(e) => setInwardSupplier(e.target.value)}
                    placeholder="OBS Healthcare"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9]"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInwardModalOpen(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inwardSubmitting}
                  className="px-5 py-2 bg-[#159B72] hover:bg-[#087653] text-white font-bold rounded-xl shadow-xs transition"
                >
                  {inwardSubmitting ? 'Recording...' : 'Add Stock Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: PRINTABLE THERMAL RECEIPT MODAL (POS)
          ========================================================================= */}
      {receiptModalOpen && lastCompletedSale && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#172B35] px-6 py-4 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-black">Thermal Cash Receipt</h3>
              </div>
              <button onClick={() => setReceiptModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Receipt Paper */}
            <div className="p-6 space-y-4 font-mono text-xs bg-[#F7FAF9]">
              <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="font-black text-sm text-[#172B35] tracking-tight">{lastCompletedSale.pharmacyName}</div>
                <div className="text-[10px] text-slate-500">License: {lastCompletedSale.licenseNumber}</div>
                <div className="text-[10px] text-slate-500">Phone: {lastCompletedSale.phone}</div>
                <div className="text-[10px] text-slate-500">{lastCompletedSale.date} • {lastCompletedSale.time}</div>
                <div className="text-[10px] text-[#159B72] font-bold">Receipt #: {lastCompletedSale.receiptNumber}</div>
              </div>

              {/* Item Lines */}
              <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3">
                {lastCompletedSale.items.map((it: any, idx: number) => (
                  <div key={idx} className="flex justify-between">
                    <span>{it.qty}x {it.name.slice(0, 18)}</span>
                    <span className="font-bold">Rs {it.price * it.qty}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>Rs {lastCompletedSale.rawSubtotal}</span>
                </div>
                {lastCompletedSale.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount:</span>
                    <span>- Rs {lastCompletedSale.discount}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-sm pt-1">
                  <span>NET TOTAL:</span>
                  <span className="text-[#159B72]">Rs {lastCompletedSale.netPayable}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cash Paid:</span>
                  <span>Rs {lastCompletedSale.cashTendered}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-800">
                  <span>Change Given:</span>
                  <span>Rs {lastCompletedSale.changeDue}</span>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-500 space-y-1 pt-1">
                <div>Cashier: @{lastCompletedSale.cashier}</div>
                <div>Thank you for choosing DispensaryCare!</div>
                <div className="tracking-widest font-black text-slate-400">|||| ||||| ||||||| ||||</div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 flex justify-end space-x-2">
              <button
                onClick={() => setReceiptModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => { window.print(); setReceiptModalOpen(false); }}
                className="px-4 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center space-x-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Bill</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
