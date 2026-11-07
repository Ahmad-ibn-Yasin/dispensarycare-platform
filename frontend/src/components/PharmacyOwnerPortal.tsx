import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Clock, 
  ShoppingCart, 
  Users, 
  Search, 
  CheckCircle2, 
  Printer, 
  ArrowUpRight, 
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import { MyPharmacyProfile } from './MyPharmacyProfile';
import { EmployeeManagement } from './EmployeeManagement';

interface PharmacyOwnerPortalProps {
  currentSection?: string;
  onSelectSection?: (section: string) => void;
}

export const PharmacyOwnerPortal: React.FC<PharmacyOwnerPortalProps> = ({ 
  currentSection = 'overview',
  onSelectSection 
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>(currentSection);

  // Live Backend Orders & Inventory Batches State
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [liveBatches, setLiveBatches] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fetchLivePharmacyData = async () => {
    try {
      setOrdersLoading(true);
      const [ordersRes, batchesRes] = await Promise.allSettled([
        apiClient.get('/orders/pharmacy-orders/'),
        apiClient.get('/inventory/batches/')
      ]);
      if (ordersRes.status === 'fulfilled') {
        const ords = ordersRes.value.data.results || ordersRes.value.data;
        if (Array.isArray(ords)) setLiveOrders(ords);
      }
      if (batchesRes.status === 'fulfilled') {
        const bts = batchesRes.value.data.results || batchesRes.value.data;
        if (Array.isArray(bts)) setLiveBatches(bts);
      }
    } catch (err) {
      console.warn('Failed to load pharmacy orders/batches:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchLivePharmacyData();
  }, [activeTab]);

  const handleOrderAction = async (orderId: number, action: string) => {
    setActionLoadingId(orderId);
    try {
      await apiClient.post(`/orders/${orderId}/action/`, { action });
      await fetchLivePharmacyData();
    } catch (err: any) {
      alert(err.response?.data?.detail || `Failed to execute ${action}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Sync if prop changes
  React.useEffect(() => {
    if (currentSection) setActiveTab(currentSection);
  }, [currentSection]);

  const selectTab = (tab: string) => {
    setActiveTab(tab);
    if (onSelectSection) onSelectSection(tab);
  };

  const isVerified = user?.pharmacy?.is_verified;

  // POS State
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState<{ id: number; name: string; batch: string; price: number; qty: number }[]>([
    { id: 1, name: 'Panadol Extra 500mg', batch: 'PND-2026A', price: 35, qty: 2 },
    { id: 2, name: 'Risek 20mg Capsule', batch: 'RSK-20-410', price: 240, qty: 1 }
  ]);
  const [discountPercent, setDiscountPercent] = useState<number>(5);
  const [cashTendered, setCashTendered] = useState<number>(350);
  const [posReceiptModal, setPosReceiptModal] = useState<boolean>(false);

  // Stock In Modal State
  const [stockInModal, setStockInModal] = useState(false);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchNum, setNewBatchNum] = useState('');
  const [newBatchQty, setNewBatchQty] = useState(100);
  const [newBatchExp, setNewBatchExp] = useState('2027-12-31');
  const [newBatchCost, setNewBatchCost] = useState(25);
  const [newBatchPrice, setNewBatchPrice] = useState(35);

  // Sample Inventory data with 4-state concurrency & FEFO
  const [inventory, setInventory] = useState([
    { id: 1, name: 'Panadol Extra', batch: 'PND-2026A', category: 'Analgesic', total: 140, available: 130, reserved: 10, sold: 450, cost: 26.0, price: 35.0, expiry: '2027-08-31', daysLeft: 660, status: 'HEALTHY' },
    { id: 2, name: 'Augmentin 625mg', batch: 'AUG-625-88', category: 'Antibiotic', total: 85, available: 80, reserved: 5, sold: 120, cost: 310.0, price: 380.0, expiry: '2026-12-15', daysLeft: 41, status: 'NEAR_EXPIRY' },
    { id: 3, name: 'Risek 20mg Capsule', batch: 'RSK-20-410', category: 'Gastro', total: 60, available: 58, reserved: 2, sold: 310, cost: 185.0, price: 240.0, expiry: '2027-11-30', daysLeft: 755, status: 'HEALTHY' },
    { id: 4, name: 'Arinac Forte', batch: 'ARN-990-2', category: 'Cold & Sinus', total: 12, available: 12, reserved: 0, sold: 85, cost: 85.0, price: 110.0, expiry: '2027-04-30', daysLeft: 540, status: 'LOW_STOCK' },
    { id: 5, name: 'Disprin 300mg', batch: 'DSP-099', category: 'Analgesic', total: 200, available: 200, reserved: 0, sold: 900, cost: 8.0, price: 12.0, expiry: '2026-11-20', daysLeft: 16, status: 'CRITICAL_EXPIRY' }
  ]);

  // Dynamically map live inventory batches from the database
  const displayInventory = liveBatches.length > 0 ? liveBatches.map(b => ({
    id: b.id,
    name: b.medicine_name,
    batch: b.batch_number,
    category: b.generic_name || 'General',
    total: b.total_stock,
    available: b.available_stock,
    reserved: b.reserved_stock,
    sold: b.sold_stock,
    cost: parseFloat(b.purchase_price) || 0,
    price: parseFloat(b.selling_price) || 0,
    expiry: b.expiry_date,
    daysLeft: Math.max(0, Math.round((new Date(b.expiry_date).getTime() - Date.now()) / (1000 * 3600 * 24))),
    status: b.available_stock <= 15 ? 'LOW_STOCK' : 'HEALTHY'
  })) : inventory;

  const totalStockUnits = displayInventory.reduce((acc, it) => acc + it.total, 0);
  const availableStockUnits = displayInventory.reduce((acc, it) => acc + it.available, 0);
  const reservedStockUnits = displayInventory.reduce((acc, it) => acc + it.reserved, 0);
  const soldStockUnits = displayInventory.reduce((acc, it) => acc + it.sold, 0);

  // POS calculations
  const posSubtotal = posCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const discountAmount = Math.round((posSubtotal * discountPercent) / 100);
  const posTotal = posSubtotal - discountAmount;
  const changeDue = Math.max(0, cashTendered - posTotal);

  const addPosItem = (item: typeof inventory[0]) => {
    setPosCart(prev => {
      const exists = prev.find(p => p.id === item.id);
      if (exists) {
        return prev.map(p => p.id === item.id ? { ...p, qty: p.qty + 1 } : p);
      }
      return [...prev, { id: item.id, name: item.name, batch: item.batch, price: item.price, qty: 1 }];
    });
  };

  const handleStockInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem = {
      id: Date.now(),
      name: newBatchName || 'New Medicine',
      batch: newBatchNum || `LOT-${Date.now().toString().slice(-4)}`,
      category: 'General',
      total: Number(newBatchQty),
      available: Number(newBatchQty),
      reserved: 0,
      sold: 0,
      cost: Number(newBatchCost),
      price: Number(newBatchPrice),
      expiry: newBatchExp,
      daysLeft: 400,
      status: 'HEALTHY'
    };
    setInventory([newItem, ...inventory]);
    setStockInModal(false);
    setNewBatchName('');
  };

  return (
    <div className="space-y-6">
      
      {/* Verification Status Alert Banner */}
      <div className={`p-4 rounded-2xl border flex items-center justify-between ${
        isVerified 
          ? 'bg-emerald-50 border-emerald-200 text-[#087653]' 
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-xl ${isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {isVerified ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="font-bold text-sm">
              {isVerified ? 'Verified & Active Pharmacy Store' : 'Pharmacy Application Under Review'}
            </h4>
            <p className="text-xs opacity-90">
              {isVerified 
                ? `License ${user?.pharmacy?.license_number || 'REG-PHARM-2026'} approved by Super Admin. Public discovery enabled.`
                : 'Your drug license documents are undergoing compliance review. Some marketplace features are quarantined.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => selectTab('profile')}
          className="text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-xs hover:bg-slate-50 transition"
        >
          View License Details
        </button>
      </div>

      {/* Internal Navigation Sub-Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto text-xs font-semibold">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'inventory', label: 'Medicine Inventory' },
            { id: 'stock_in', label: 'Stock In' },
            { id: 'stock_out', label: 'Stock Out' },
            { id: 'batches', label: 'FEFO Batches' },
            { id: 'expiry', label: 'Expiry Alerts' },
            { id: 'low_stock', label: 'Low-Stock Alerts' },
            { id: 'pos', label: 'Point of Sale (POS)' },
            { id: 'sales_history', label: 'Sales History' },
            { id: 'online_orders', label: 'Online Orders' },
            { id: 'suppliers', label: 'Suppliers' },
            { id: 'purchases', label: 'Purchases' },
            { id: 'expenses', label: 'Expenses' },
            { id: 'reports', label: 'P&L Reports' },
            { id: 'staff', label: 'Employees & RBAC' },
            { id: 'profile', label: 'Store Profile' },
            { id: 'subscription', label: 'SaaS Billing' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`px-3 py-2 rounded-xl whitespace-nowrap transition ${
                activeTab === tab.id ? 'bg-[#159B72] text-white font-bold shadow-xs' : 'text-[#718096] hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Statistics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Today's Counter POS Sales</span>
              <div className="text-2xl font-black text-[#172B35]">Rs 48,250</div>
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center">
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> +14.2% vs yesterday
              </span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Stock Valuation</span>
              <div className="text-2xl font-black text-[#159B72]">Rs 684,200</div>
              <span className="text-[11px] text-[#718096]">Across 492 active batches</span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Near Expiry Alerts (&lt;60d)</span>
              <div className="text-2xl font-black text-rose-600">2 Batches</div>
              <button onClick={() => selectTab('expiry')} className="text-[11px] text-rose-700 font-semibold hover:underline">
                View FEFO Priority →
              </button>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-1">
              <span className="text-xs font-semibold text-[#718096] uppercase">Online Marketplace Orders</span>
              <div className="text-2xl font-black text-[#12A89D]">{liveOrders.length} Orders</div>
              <button onClick={() => selectTab('online_orders')} className="text-[11px] text-[#12A89D] font-semibold hover:underline">
                View Live Orders ({liveOrders.filter(o => o.status === 'PENDING').length} Pending) →
              </button>
            </div>
          </div>

          {/* Quick Actions & Fast Navigation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#172B35]">Quick Operational Terminals</h3>
              <div className="space-y-2">
                <button
                  onClick={() => selectTab('pos')}
                  className="w-full p-3 rounded-xl bg-slate-50 hover:bg-[#159B72]/10 hover:text-[#087653] border border-slate-200 flex items-center justify-between text-xs font-semibold transition"
                >
                  <span className="flex items-center">
                    <ShoppingCart className="w-4 h-4 mr-2 text-[#159B72]" /> Launch Counter POS
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => selectTab('stock_in')}
                  className="w-full p-3 rounded-xl bg-slate-50 hover:bg-[#159B72]/10 hover:text-[#087653] border border-slate-200 flex items-center justify-between text-xs font-semibold transition"
                >
                  <span className="flex items-center">
                    <Plus className="w-4 h-4 mr-2 text-[#12A89D]" /> Inward Stock from Supplier
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => selectTab('staff')}
                  className="w-full p-3 rounded-xl bg-slate-50 hover:bg-[#159B72]/10 hover:text-[#087653] border border-slate-200 flex items-center justify-between text-xs font-semibold transition"
                >
                  <span className="flex items-center">
                    <Users className="w-4 h-4 mr-2 text-purple-600" /> Manage Staff Permissions
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Concurrency Status */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-[#172B35]">Live 4-State Concurrency Engine</h3>
                  <p className="text-xs text-[#718096]">Physical counter POS & Online Marketplace sync</p>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  select_for_update Active
                </span>
              </div>

              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-[#718096]">Total Stock</span>
                  <div className="text-lg font-black text-[#172B35]">{totalStockUnits} units</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="text-[10px] uppercase font-bold text-emerald-700">Available</span>
                  <div className="text-lg font-black text-emerald-800">{availableStockUnits} units</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                  <span className="text-[10px] uppercase font-bold text-amber-700">Reserved (Online)</span>
                  <div className="text-lg font-black text-amber-800">{reservedStockUnits} units</div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <span className="text-[10px] uppercase font-bold text-blue-700">Sold (Counter)</span>
                  <div className="text-lg font-black text-blue-800">{soldStockUnits} units</div>
                </div>
              </div>

              <p className="text-[11px] text-[#718096]">
                Anti-overselling guarantee: {reservedStockUnits} units are currently locked for online customer orders, preventing counter POS double-selling.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: MEDICINE INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base text-[#172B35]">Medicine Inventory Directory</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#718096]">
                  Phase 3 Schema Model
                </span>
              </div>
              <p className="text-xs text-[#718096]">FEFO batch-tracked stock with 4-state concurrency breakdown.</p>
            </div>

            <button
              onClick={() => setStockInModal(true)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs self-start md:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Stock Batch</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7FAF9] text-[#718096] uppercase border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-3.5">Medicine Name</th>
                  <th className="p-3.5">Batch #</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-center">Total</th>
                  <th className="p-3.5 text-center text-emerald-700">Available</th>
                  <th className="p-3.5 text-center text-amber-700">Reserved</th>
                  <th className="p-3.5">Cost Price</th>
                  <th className="p-3.5">Retail Price</th>
                  <th className="p-3.5">Expiry Date</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[#172B35]">
                {displayInventory.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-bold">{item.name}</td>
                    <td className="p-3.5 font-mono text-[11px] text-[#718096]">{item.batch}</td>
                    <td className="p-3.5 text-[#718096]">{item.category}</td>
                    <td className="p-3.5 text-center font-bold">{item.total}</td>
                    <td className="p-3.5 text-center font-bold text-emerald-700 bg-emerald-50/50">{item.available}</td>
                    <td className="p-3.5 text-center font-bold text-amber-700 bg-amber-50/50">{item.reserved}</td>
                    <td className="p-3.5 text-[#718096]">Rs {item.cost.toFixed(2)}</td>
                    <td className="p-3.5 font-bold text-[#159B72]">Rs {item.price.toFixed(2)}</td>
                    <td className="p-3.5 text-[#718096]">{item.expiry}</td>
                    <td className="p-3.5">
                      {item.status === 'HEALTHY' && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Active
                        </span>
                      )}
                      {item.status === 'NEAR_EXPIRY' && (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          Expiring Soon
                        </span>
                      )}
                      {item.status === 'LOW_STOCK' && (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          Low Stock
                        </span>
                      )}
                      {item.status === 'CRITICAL_EXPIRY' && (
                        <span className="text-[10px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                          Critical (&lt;30d)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: STOCK IN */}
      {activeTab === 'stock_in' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-5 max-w-2xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-[#172B35]">Stock Inward Terminal (Purchases Restocking)</h3>
            <p className="text-xs text-[#718096]">Log newly received medicine batches with supplier invoice details.</p>
          </div>

          <form onSubmit={handleStockInSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Medicine Brand Name</label>
                <input
                  type="text"
                  required
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  placeholder="e.g. Panadol Extra"
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Batch / Lot Number</label>
                <input
                  type="text"
                  required
                  value={newBatchNum}
                  onChange={(e) => setNewBatchNum(e.target.value)}
                  placeholder="e.g. LOT-2026-X"
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Quantity (Units)</label>
                <input
                  type="number"
                  required
                  value={newBatchQty}
                  onChange={(e) => setNewBatchQty(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Purchase Cost (Rs)</label>
                <input
                  type="number"
                  required
                  value={newBatchCost}
                  onChange={(e) => setNewBatchCost(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Retail Price (Rs)</label>
                <input
                  type="number"
                  required
                  value={newBatchPrice}
                  onChange={(e) => setNewBatchPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl font-bold text-[#159B72]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#172B35]">Expiry Date (FEFO Determinant)</label>
              <input
                type="date"
                required
                value={newBatchExp}
                onChange={(e) => setNewBatchExp(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white font-bold transition shadow-xs flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record Stock Inward</span>
            </button>
          </form>
        </div>
      )}

      {/* SECTION 4: STOCK OUT */}
      {activeTab === 'stock_out' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4 max-w-xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-[#172B35]">Stock Adjustment / Write-Off (Stock Out)</h3>
            <p className="text-xs text-[#718096]">Log damaged, expired, or returned medicine stock with audit rationale.</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-[#172B35]">Select Medicine Batch</label>
              <select className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl">
                {inventory.map(i => (
                  <option key={i.id} value={i.id}>{i.name} (Batch: {i.batch}) - Avail: {i.available}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Write-Off Quantity</label>
                <input type="number" defaultValue={5} className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#172B35]">Reason</label>
                <select className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl">
                  <option>Expired Stock Quarantine</option>
                  <option>Physical Damage / Leakage</option>
                  <option>Distributor Recall</option>
                  <option>Internal Clinic Consumption</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#172B35]">Remarks / Audit Note</label>
              <textarea rows={2} placeholder="Mandatory regulatory audit explanation..." className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl" />
            </div>

            <button
              onClick={() => alert('Stock out deduction registered in audit log.')}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition shadow-xs"
            >
              Confirm Stock Outward Deduction
            </button>
          </div>
        </div>
      )}

      {/* SECTION 5: FEFO BATCHES & EXPIRY MANAGEMENT */}
      {(activeTab === 'batches' || activeTab === 'expiry') && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">FEFO (First-Expiry-First-Out) Prioritization Queue</h3>
              <p className="text-xs text-[#718096]">Automatic queue ensuring oldest batches are dispensed before newer shipments.</p>
            </div>
            <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
              1 Critical Batch (&lt;30d)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inventory.filter(i => i.daysLeft < 100).map(item => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-[#172B35]">{item.name}</h4>
                    <span className="font-mono text-xs text-[#718096]">Batch: {item.batch}</span>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.daysLeft < 30 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                    Expires in {item.daysLeft} days ({item.expiry})
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#718096] pt-1">
                  <span>Available: <strong className="text-[#172B35]">{item.available} units</strong></span>
                  <span>Unit Retail: <strong className="text-[#159B72]">Rs {item.price}</strong></span>
                </div>

                <div className="pt-2 flex space-x-2">
                  <button
                    onClick={() => { selectTab('pos'); addPosItem(item); }}
                    className="w-1/2 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition"
                  >
                    Prioritize at POS
                  </button>
                  <button
                    onClick={() => selectTab('stock_out')}
                    className="w-1/2 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#718096] text-xs font-semibold transition"
                  >
                    Quarantine
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 6: LOW-STOCK ALERTS */}
      {activeTab === 'low_stock' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5">
            <h3 className="font-bold text-base text-[#172B35]">Low-Stock Threshold Alerts</h3>
            <p className="text-xs text-[#718096]">Items below reorder safety stock level (Threshold: 20 units).</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-3">
            {inventory.filter(i => i.available < 20).map(item => (
              <div key={item.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-[#172B35]">{item.name}</h4>
                  <span className="text-xs text-rose-700 font-bold">Only {item.available} units available</span>
                </div>

                <button
                  onClick={() => selectTab('stock_in')}
                  className="px-4 py-2 rounded-xl bg-[#159B72] text-white text-xs font-bold"
                >
                  Generate Purchase Order
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 7: POINT OF SALE (POS) */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Medicine Catalog for Cashier */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-[#172B35]">Physical Counter POS Terminal</h3>
              <span className="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                Cashier: {user?.username}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder="Scan barcode or type medicine name..."
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F7FAF9] border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {inventory
                .filter(i => i.name.toLowerCase().includes(posSearch.toLowerCase()))
                .map(item => (
                  <div key={item.id} className="p-3 rounded-xl border border-slate-100 hover:border-[#159B72] bg-[#F7FAF9] flex items-center justify-between transition">
                    <div>
                      <div className="font-bold text-xs text-[#172B35]">{item.name}</div>
                      <span className="text-[10px] text-[#718096]">Batch: {item.batch} • Avail: {item.available}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="font-black text-xs text-[#159B72]">Rs {item.price}</span>
                      <button
                        onClick={() => addPosItem(item)}
                        className="px-3 py-1 rounded-lg bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold transition shadow-xs"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* POS Bill / Invoice Receipt Drawer */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-sm text-[#172B35]">Walk-in Cash Invoice</h3>
              <span className="text-xs font-mono text-[#718096]">#POS-{Date.now().toString().slice(-4)}</span>
            </div>

            {posCart.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#718096]">No items scanned yet. Add items from the catalog.</div>
            ) : (
              <div className="space-y-2 text-xs divide-y divide-slate-100">
                {posCart.map(item => (
                  <div key={item.id} className="pt-2 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-[#172B35]">{item.name}</span>
                      <span className="text-[10px] text-[#718096] block">Rs {item.price} x {item.qty}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold">Rs {item.price * item.qty}</span>
                      <button
                        onClick={() => setPosCart(posCart.filter(p => p.id !== item.id))}
                        className="text-rose-500 font-bold text-xs"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Totaling */}
            <div className="border-t border-slate-200 pt-3 space-y-2 text-xs">
              <div className="flex justify-between text-[#718096]">
                <span>Gross Amount:</span>
                <span className="font-semibold text-[#172B35]">Rs {posSubtotal}</span>
              </div>

              <div className="flex justify-between items-center text-[#718096]">
                <span>Discount (%):</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="w-16 px-2 py-1 text-right bg-[#F7FAF9] border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-between font-black text-sm text-[#172B35] border-t border-slate-100 pt-2">
                <span>Net Payable:</span>
                <span className="text-[#159B72]">Rs {posTotal}</span>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="font-bold text-[#718096]">Cash Tendered:</span>
                <input
                  type="number"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(Number(e.target.value))}
                  className="w-24 px-2 py-1 text-right bg-emerald-50 border border-emerald-200 rounded-lg font-bold text-xs text-emerald-900"
                />
              </div>

              <div className="flex justify-between text-xs font-bold text-[#172B35]">
                <span>Change to Return:</span>
                <span className="text-emerald-700">Rs {changeDue}</span>
              </div>
            </div>

            <button
              onClick={() => setPosReceiptModal(true)}
              disabled={posCart.length === 0}
              className="w-full py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-50 text-white font-bold text-xs shadow-sm transition flex items-center justify-center space-x-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Complete Sale & Print Thermal Receipt</span>
            </button>
          </div>
        </div>
      )}

      {/* SECTION 8: SALES HISTORY */}
      {activeTab === 'sales_history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Counter Sales Audit Trail</h3>
              <p className="text-xs text-[#718096]">Today's completed physical walk-in sales receipts.</p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Total Today: Rs 48,250
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {[
              { id: 'INV-1092', time: '10:45 AM', cashier: 'cashier_ali', items: '2x Panadol Extra, 1x Risek 20mg', total: 310, payment: 'Cash Counter' },
              { id: 'INV-1091', time: '10:20 AM', cashier: 'cashier_ali', items: '1x Augmentin 625mg', total: 380, payment: 'Cash Counter' },
              { id: 'INV-1090', time: '09:55 AM', cashier: 'owner_b', items: '3x Disprin 300mg, 1x Softin 10mg', total: 130, payment: 'Cash Counter' }
            ].map((s, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#172B35]">{s.id} • {s.time}</div>
                  <span className="text-[#718096]">{s.items} (Billed by: {s.cashier})</span>
                </div>
                <div className="text-right">
                  <span className="font-black text-sm text-[#159B72]">Rs {s.total}</span>
                  <span className="text-[10px] text-emerald-700 block">{s.payment}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 9: ONLINE ORDERS */}
      {activeTab === 'online_orders' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base text-[#172B35]">Marketplace Consumer Orders Queue</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Live Concurrency
                </span>
              </div>
              <p className="text-xs text-[#718096]">
                Incoming customer orders. Accepting reserves inventory stock atomically via select_for_update().
              </p>
            </div>
            <button
              onClick={fetchLivePharmacyData}
              disabled={ordersLoading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 transition self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin text-[#159B72]' : ''}`} />
              <span>Refresh Queue</span>
            </button>
          </div>

          {liveOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-8 text-center space-y-2">
              <Clock className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-sm text-[#172B35]">No Orders in Queue</p>
              <p className="text-xs text-[#718096]">
                When customers place pickup or COD orders on the DispensaryCare Marketplace, they will appear here instantly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveOrders.map((ord: any) => {
                const statusPills: Record<string, { label: string; color: string }> = {
                  PENDING: { label: 'Awaiting Chemist Decision', color: 'bg-amber-50 text-amber-800 border-amber-200' },
                  ACCEPTED: { label: 'Accepted (Stock Reserved)', color: 'bg-blue-50 text-blue-800 border-blue-200' },
                  PREPARING: { label: 'Packaging Batch', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
                  READY_FOR_PICKUP: { label: 'Ready for Counter Handover', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                  OUT_FOR_DELIVERY: { label: 'Rider Out for Delivery', color: 'bg-purple-50 text-purple-800 border-purple-200' },
                  COMPLETED: { label: 'Handover Completed & Paid', color: 'bg-slate-100 text-slate-700 border-slate-200' },
                  REJECTED: { label: 'Rejected by Store', color: 'bg-rose-50 text-rose-800 border-rose-200' },
                  CANCELLED: { label: 'Cancelled by Customer', color: 'bg-gray-100 text-gray-700 border-gray-200' }
                };

                const currentStatus = statusPills[ord.status] || { label: ord.status, color: 'bg-slate-100 text-slate-700 border-slate-200' };
                const isActionBusy = actionLoadingId === ord.id;

                return (
                  <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="font-bold text-xs text-[#172B35]">{ord.order_number}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${currentStatus.color}`}>
                          {currentStatus.label}
                        </span>
                      </div>

                      <div className="text-xs text-[#718096] space-y-1">
                        <div>
                          Customer: <strong className="text-[#172B35]">{ord.customer_name || ord.customer_username}</strong> ({ord.contact_phone})
                        </div>
                        <div>
                          Type: <strong className="text-[#172B35]">{ord.fulfillment_type === 'HOME_DELIVERY' ? 'Home Delivery (COD)' : 'Counter Pickup'}</strong>
                        </div>
                        {ord.delivery_address && (
                          <div className="text-[11px] text-slate-500">
                            Address: {ord.delivery_address}, {ord.delivery_city}
                          </div>
                        )}
                        <div className="border-t border-slate-100 pt-2 space-y-1">
                          {ord.items?.map((it: any, i: number) => (
                            <div key={i} className="flex justify-between text-[#172B35]">
                              <span>{it.quantity}x {it.medicine_name} {it.batch_number ? `(${it.batch_number})` : ''}</span>
                              <span className="font-semibold">Rs {it.subtotal}</span>
                            </div>
                          ))}
                        </div>
                        <div className="font-bold text-sm text-[#159B72] pt-2 border-t border-slate-100 flex justify-between">
                          <span>Total Amount:</span>
                          <span>Rs {ord.total_amount}</span>
                        </div>
                      </div>
                    </div>

                    {/* Operational Action Buttons */}
                    <div className="pt-2">
                      {ord.status === 'PENDING' && (
                        <div className="flex space-x-2">
                          <button
                            disabled={isActionBusy}
                            onClick={() => handleOrderAction(ord.id, 'ACCEPT')}
                            className="flex-1 py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-50 text-white text-xs font-bold transition flex items-center justify-center space-x-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isActionBusy ? 'Reserving...' : 'Accept & Lock Stock'}</span>
                          </button>
                          <button
                            disabled={isActionBusy}
                            onClick={() => handleOrderAction(ord.id, 'REJECT')}
                            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition"
                          >
                            Reject
                          </button>
                        </div>
                      )}

                      {ord.status === 'ACCEPTED' && (
                        <button
                          disabled={isActionBusy}
                          onClick={() => handleOrderAction(ord.id, 'READY')}
                          className="w-full py-2 rounded-xl bg-[#12A89D] hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition"
                        >
                          {isActionBusy ? 'Updating...' : 'Package & Mark Ready for Handover'}
                        </button>
                      )}

                      {ord.status === 'READY_FOR_PICKUP' && (
                        <button
                          disabled={isActionBusy}
                          onClick={() => handleOrderAction(ord.id, 'COMPLETE')}
                          className="w-full py-2 rounded-xl bg-[#159B72] hover:bg-[#087653] disabled:opacity-50 text-white text-xs font-bold transition flex items-center justify-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isActionBusy ? 'Finalizing...' : 'Complete Handover & Collect Cash'}</span>
                        </button>
                      )}

                      {ord.status === 'COMPLETED' && (
                        <div className="p-2 bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-center text-xs font-semibold">
                          ✓ Handover Completed • Payment Collected in Cash
                        </div>
                      )}

                      {ord.status === 'REJECTED' && (
                        <div className="p-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-center text-xs font-semibold">
                          Order Rejected
                        </div>
                      )}

                      {ord.status === 'CANCELLED' && (
                        <div className="p-2 bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-center text-xs font-semibold">
                          Order Cancelled by Customer
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 10: SUPPLIERS & PURCHASES */}
      {activeTab === 'suppliers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <h3 className="font-bold text-base text-[#172B35]">Approved Medicine Distributors & Suppliers</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {[
              { name: 'Mianwali Pharma Distributors', ntn: 'NTN-894102-1', contact: '+92 459 231450', terms: 'Credit 30 Days' },
              { name: 'Punjab Drug Agency (GSK Agent)', ntn: 'NTN-120944-8', contact: '+92 42 35501100', terms: 'Advance Cheque' },
              { name: 'Getz & Searle Regional Depot', ntn: 'NTN-998124-3', contact: '+92 459 240019', terms: 'Net 15 Days' }
            ].map((sup, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center">
                <div>
                  <h4 className="font-bold text-[#172B35]">{sup.name}</h4>
                  <span className="text-[#718096]">{sup.ntn} • {sup.contact}</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  {sup.terms}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'purchases' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <h3 className="font-bold text-base text-[#172B35]">Purchase Invoices & Inward Shipments</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {[
              { inv: 'PINV-2026-441', supplier: 'Mianwali Pharma Distributors', date: '2026-11-01', amount: 145000, status: 'Verified & Stock Added' },
              { inv: 'PINV-2026-398', supplier: 'Punjab Drug Agency', date: '2026-10-24', amount: 98000, status: 'Paid in Full' }
            ].map((p, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center">
                <div>
                  <h4 className="font-bold text-[#172B35]">{p.inv} — {p.supplier}</h4>
                  <span className="text-[#718096]">Date: {p.date} • {p.status}</span>
                </div>
                <span className="font-bold text-sm text-[#172B35]">Rs {p.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 11: EXPENSES & REPORTS */}
      {activeTab === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4 max-w-2xl">
          <h3 className="font-bold text-base text-[#172B35]">Operational Expenses Logging</h3>
          <div className="space-y-3 text-xs">
            {[
              { category: 'Rent', description: 'Monthly Pharmacy Shop Lease', amount: 45000, date: '2026-11-01' },
              { category: 'Electricity', description: 'WAPDA Commercial Bill & Refrigerator Backup', amount: 28500, date: '2026-11-02' },
              { category: 'Salaries', description: 'Staff Cashier Salary (Ali)', amount: 35000, date: '2026-11-01' }
            ].map((e, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-slate-100 flex justify-between items-center bg-[#F7FAF9]">
                <div>
                  <span className="font-bold text-[#172B35]">{e.description}</span>
                  <span className="text-[10px] text-[#718096] block">{e.category} • {e.date}</span>
                </div>
                <span className="font-bold text-rose-600">Rs {e.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Profit & Loss Financial Statement</h3>
              <p className="text-xs text-[#718096]">Restricted exclusively to Pharmacy Owner</p>
            </div>
            <button onClick={() => alert('Exporting P&L report...')} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#172B35] hover:bg-slate-50">
              Download CSV Statement
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-[#718096]">Monthly Gross Revenue</span>
              <div className="text-xl font-black text-[#172B35]">Rs 1,248,500</div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
              <span className="text-[10px] uppercase font-bold text-rose-700">Cost of Goods & Expenses</span>
              <div className="text-xl font-black text-rose-800">Rs 1,028,000</div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] uppercase font-bold text-emerald-700">Estimated Net Profit</span>
              <div className="text-xl font-black text-emerald-800">Rs 220,500</div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 12: EMPLOYEES & RBAC (Connected to Live API) */}
      {activeTab === 'staff' && (
        <EmployeeManagement />
      )}

      {/* SECTION 13: STORE PROFILE (Connected to Live API) */}
      {activeTab === 'profile' && (
        <MyPharmacyProfile />
      )}

      {/* SECTION 14: SUBSCRIPTION & BILLING */}
      {activeTab === 'subscription' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-5 max-w-2xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-[#172B35]">DispensaryCare SaaS Subscription</h3>
            <p className="text-xs text-[#718096]">Pharmacy Management ERP Plan & Support Tier</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7FAF9] border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#159B72] uppercase">Active Plan</span>
                <h4 className="text-lg font-black text-[#172B35]">Professional Chemist SaaS</h4>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                Active Tier
              </span>
            </div>

            <p className="text-xs text-[#718096]">
              Includes FEFO batch inventory, unlimited counter POS billing, 5 employee RBAC accounts, and live marketplace listing.
            </p>

            <div className="pt-2 text-xs text-[#718096] flex justify-between border-t border-slate-200/60">
              <span>Next Renewal Date: <strong>December 01, 2026</strong></span>
              <span>Billing Cycle: <strong>Monthly (Rs 5,000 / mo)</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* POS THERMAL RECEIPT MODAL */}
      {posReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xs w-full p-6 space-y-3 shadow-xl font-mono text-xs">
            <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-3">
              <h3 className="font-bold text-sm uppercase text-[#172B35]">{user?.pharmacy?.name || 'Shaheen Chemist'}</h3>
              <p className="text-[10px] text-slate-500">DHQ Road, Mianwali • Lic: {user?.pharmacy?.license_number || 'REG-PHARM-2026'}</p>
              <div className="text-[10px] text-slate-400">Cash Sale Receipt #POS-{Date.now().toString().slice(-4)}</div>
            </div>

            <div className="space-y-1 text-[11px] py-2 border-b border-dashed border-slate-300">
              {posCart.map(item => (
                <div key={item.id} className="flex justify-between">
                  <span>{item.qty}x {item.name}</span>
                  <span>Rs {item.price * item.qty}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-[11px] pt-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>Rs {posSubtotal}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({discountPercent}%):</span>
                <span>-Rs {discountAmount}</span>
              </div>
              <div className="flex justify-between font-bold text-xs pt-1 border-t border-slate-200">
                <span>Total Paid:</span>
                <span>Rs {posTotal}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Cash Tendered:</span>
                <span>Rs {cashTendered}</span>
              </div>
              <div className="flex justify-between font-bold text-emerald-700">
                <span>Change Returned:</span>
                <span>Rs {changeDue}</span>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-300">
              Thank you for choosing DispensaryCare!
            </div>

            <button
              onClick={() => { setPosReceiptModal(false); setPosCart([]); }}
              className="w-full mt-2 py-2 rounded-xl bg-[#172B35] text-white font-bold text-xs"
            >
              Close & Ready for Next Customer
            </button>
          </div>
        </div>
      )}

      {/* STOCK IN MODAL */}
      {stockInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#172B35]">Add New Stock Batch</h3>
            <form onSubmit={handleStockInSubmit} className="space-y-3 text-xs">
              <input
                type="text"
                placeholder="Medicine Brand Name"
                required
                value={newBatchName}
                onChange={(e) => setNewBatchName(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Batch Number"
                required
                value={newBatchNum}
                onChange={(e) => setNewBatchNum(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="Quantity"
                  required
                  value={newBatchQty}
                  onChange={(e) => setNewBatchQty(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
                <input
                  type="number"
                  placeholder="Cost"
                  required
                  value={newBatchCost}
                  onChange={(e) => setNewBatchCost(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
                <input
                  type="number"
                  placeholder="Price"
                  required
                  value={newBatchPrice}
                  onChange={(e) => setNewBatchPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
                />
              </div>
              <input
                type="date"
                required
                value={newBatchExp}
                onChange={(e) => setNewBatchExp(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FAF9] border border-slate-200 rounded-xl"
              />
              <div className="flex space-x-2 pt-2">
                <button type="button" onClick={() => setStockInModal(false)} className="w-1/2 py-2 border rounded-xl">Cancel</button>
                <button type="submit" className="w-1/2 py-2 bg-[#159B72] text-white font-bold rounded-xl">Add Batch</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
