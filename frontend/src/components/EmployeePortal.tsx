import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Lock, 
  CheckCircle2, 
  Search, 
  Printer, 
  Clock,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

export const EmployeePortal: React.FC = () => {
  const { user } = useAuth();
  const perms = user?.permissions || {
    can_manage_inventory: false,
    can_process_sales: true,
    can_manage_orders: true,
    can_view_reports: false
  };

  // Determine initial active tab based on what's permitted
  const [activeTab, setActiveTab] = useState<string>('shift_overview');

  // Live Orders & Inventory Batches State
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [liveBatches, setLiveBatches] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const fetchStaffData = async () => {
    try {
      setLoadingOrders(true);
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
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, [activeTab]);

  const handleOrderAction = async (orderId: number, action: string) => {
    try {
      await apiClient.post(`/orders/${orderId}/action/`, { action });
      await fetchStaffData();
    } catch (err: any) {
      alert(err.response?.data?.detail || `Failed to execute ${action}`);
    }
  };

  // POS State for Cashier
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState<{ name: string; price: number; qty: number }[]>([
    { name: 'Panadol Extra 500mg', price: 35, qty: 1 }
  ]);
  const [cashTendered, setCashTendered] = useState<number>(50);
  const [receiptPrinted, setReceiptPrinted] = useState(false);

  const posTotal = posCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const changeDue = Math.max(0, cashTendered - posTotal);

  return (
    <div className="space-y-6">
      
      {/* Shift Header & Store Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shadow-xs">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black text-[#172B35]">Pharmacy Staff Terminal</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  Role: Employee / Cashier
                </span>
              </div>
              <p className="text-xs text-[#718096]">
                Assigned Store: <strong className="text-[#172B35]">{user?.pharmacy?.name || 'Shaheen Chemist'}</strong> • Cashier: <strong>{user?.username}</strong>
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-[#087653] border border-emerald-200 self-start sm:self-auto flex items-center">
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            <span>Active Shift Online</span>
          </div>
        </div>

        {/* Dynamic Navigation Tabs Generated From Permissions */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-3 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('shift_overview')}
            className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition ${
              activeTab === 'shift_overview' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
            }`}
          >
            Shift Overview & Roles
          </button>

          {/* POS tab visible if can_process_sales */}
          {perms.can_process_sales ? (
            <button
              onClick={() => setActiveTab('pos')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition ${
                activeTab === 'pos' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
              }`}
            >
              Counter POS Terminal
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('pos_restricted')}
              className="px-3.5 py-2 rounded-xl whitespace-nowrap text-slate-400 hover:text-slate-600 flex items-center"
              title="Restricted by Pharmacy Owner"
            >
              <Lock className="w-3 h-3 mr-1" />
              <span>POS (Restricted)</span>
            </button>
          )}

          {/* Inventory tab visible if can_manage_inventory */}
          {perms.can_manage_inventory ? (
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition ${
                activeTab === 'inventory' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
              }`}
            >
              Stock & Batch Lookup
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('inventory_restricted')}
              className="px-3.5 py-2 rounded-xl whitespace-nowrap text-slate-400 hover:text-slate-600 flex items-center"
              title="Restricted by Pharmacy Owner"
            >
              <Lock className="w-3 h-3 mr-1" />
              <span>Inventory (Restricted)</span>
            </button>
          )}

          {/* Online Orders tab visible if can_manage_orders */}
          {perms.can_manage_orders ? (
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition ${
                activeTab === 'orders' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
              }`}
            >
              Marketplace Order Packaging
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('orders_restricted')}
              className="px-3.5 py-2 rounded-xl whitespace-nowrap text-slate-400 hover:text-slate-600 flex items-center"
            >
              <Lock className="w-3 h-3 mr-1" />
              <span>Orders (Restricted)</span>
            </button>
          )}

          {/* Reports tab: generally restricted to owner */}
          {perms.can_view_reports ? (
            <button
              onClick={() => setActiveTab('reports')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition ${
                activeTab === 'reports' ? 'bg-[#159B72] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
              }`}
            >
              Store Reports
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('reports_restricted')}
              className="px-3.5 py-2 rounded-xl whitespace-nowrap text-slate-400 hover:text-slate-600 flex items-center"
            >
              <Lock className="w-3 h-3 mr-1 text-purple-400" />
              <span>Financial Reports (Restricted)</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. SHIFT OVERVIEW & PERMISSION MATRIX */}
      {activeTab === 'shift_overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
            <h3 className="font-bold text-base text-[#172B35]">Active Permissions Audit</h3>
            <p className="text-xs text-[#718096]">
              Your access is dynamically governed by owner-assigned RBAC permissions. Protected routes deny access to unauthorized operational areas.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className={`p-4 rounded-xl border text-xs ${perms.can_process_sales ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                <div className="font-bold flex items-center">
                  {perms.can_process_sales ? <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> : <Lock className="w-4 h-4 mr-1" />}
                  <span>Counter POS Sales</span>
                </div>
                <p className="text-[11px] mt-1 opacity-80">
                  {perms.can_process_sales ? 'Authorized to bill walk-in customers' : 'Restricted by Pharmacy Owner'}
                </p>
                {perms.can_process_sales && (
                  <button onClick={() => setActiveTab('pos')} className="mt-2 text-[11px] font-bold text-[#159B72] hover:underline block">
                    Open POS Terminal →
                  </button>
                )}
              </div>

              <div className={`p-4 rounded-xl border text-xs ${perms.can_manage_inventory ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                <div className="font-bold flex items-center">
                  {perms.can_manage_inventory ? <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> : <Lock className="w-4 h-4 mr-1" />}
                  <span>Inventory Management</span>
                </div>
                <p className="text-[11px] mt-1 opacity-80">
                  {perms.can_manage_inventory ? 'Authorized to adjust stock' : 'Restricted by Pharmacy Owner'}
                </p>
              </div>

              <div className={`p-4 rounded-xl border text-xs ${perms.can_manage_orders ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                <div className="font-bold flex items-center">
                  {perms.can_manage_orders ? <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> : <Lock className="w-4 h-4 mr-1" />}
                  <span>Online Orders Packaging</span>
                </div>
                <p className="text-[11px] mt-1 opacity-80">
                  {perms.can_manage_orders ? 'Authorized to prepare customer packages' : 'Restricted by Pharmacy Owner'}
                </p>
              </div>

              <div className={`p-4 rounded-xl border text-xs ${perms.can_view_reports ? 'bg-purple-50 border-purple-200 text-purple-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                <div className="font-bold flex items-center">
                  {perms.can_view_reports ? <CheckCircle2 className="w-4 h-4 mr-1 text-purple-600" /> : <Lock className="w-4 h-4 mr-1" />}
                  <span>Financial Statements</span>
                </div>
                <p className="text-[11px] mt-1 opacity-80">
                  {perms.can_view_reports ? 'Authorized to view profit & loss' : 'Restricted to Pharmacy Owner'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. CASHIER POS TERMINAL (If permitted) */}
      {activeTab === 'pos' && perms.can_process_sales && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <h3 className="font-bold text-base text-[#172B35]">Counter POS Quick Scanner</h3>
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

            <div className="space-y-2 text-xs">
              {[
                { name: 'Panadol Extra 500mg', price: 35, batch: 'PND-2026A', stock: 130 },
                { name: 'Augmentin 625mg Tablet', price: 380, batch: 'AUG-625-88', stock: 80 },
                { name: 'Risek 20mg Capsule', price: 240, batch: 'RSK-20-410', stock: 58 },
                { name: 'Arinac Forte', price: 110, batch: 'ARN-990-2', stock: 12 }
              ].filter(i => i.name.toLowerCase().includes(posSearch.toLowerCase())).map((item, idx) => (
                <div key={idx} className="p-3 bg-[#F7FAF9] rounded-xl flex items-center justify-between border border-slate-100">
                  <div>
                    <span className="font-bold text-[#172B35]">{item.name}</span>
                    <span className="text-[10px] text-[#718096] block">Batch: {item.batch} • {item.stock} in stock</span>
                  </div>
                  <button
                    onClick={() => setPosCart([...posCart, { name: item.name, price: item.price, qty: 1 }])}
                    className="px-3 py-1 bg-[#159B72] text-white rounded-lg text-xs font-bold"
                  >
                    + Add (Rs {item.price})
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
            <h3 className="font-bold text-base text-[#172B35]">Cash Bill</h3>
            <div className="space-y-2 text-xs divide-y divide-slate-100">
              {posCart.map((c, i) => (
                <div key={i} className="pt-2 flex justify-between">
                  <span>{c.qty}x {c.name}</span>
                  <span className="font-bold">Rs {c.price * c.qty}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between font-black text-sm">
                <span>Total Due:</span>
                <span className="text-[#159B72]">Rs {posTotal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Cash Tendered:</span>
                <input
                  type="number"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(Number(e.target.value))}
                  className="w-20 px-2 py-1 text-right bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-bold"
                />
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Change:</span>
                <span>Rs {changeDue}</span>
              </div>
            </div>

            <button
              onClick={() => { setReceiptPrinted(true); setPosCart([]); }}
              className="w-full py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-xs shadow-sm flex items-center justify-center space-x-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Complete Sale & Print</span>
            </button>

            {receiptPrinted && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Thermal receipt printed. Ready for next walk-in customer.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. PROTECTED ROUTE DENIAL CARDS */}
      {(activeTab === 'pos_restricted' || activeTab === 'inventory_restricted' || activeTab === 'orders_restricted' || activeTab === 'reports_restricted') && (
        <div className="bg-white rounded-2xl border border-rose-200 shadow-soft p-8 text-center space-y-4 max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-[#172B35]">Access Denied: Protected Route</h3>
          <p className="text-xs text-[#718096] leading-relaxed">
            {activeTab === 'reports_restricted' && 'Access to Financial Statements, Gross Margins, and Profit & Loss reports is strictly restricted to the Pharmacy Owner.'}
            {activeTab === 'pos_restricted' && 'Your account does not possess the "Can Process Sales" permission required to operate the counter POS terminal.'}
            {activeTab === 'inventory_restricted' && 'Your account does not possess the "Can Manage Inventory" permission required to modify medicine stock records.'}
            {activeTab === 'orders_restricted' && 'Your account does not possess the "Can Manage Orders" permission required to access marketplace order fulfillment.'}
          </p>
          <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
            To request permission adjustments, contact your store administrator (<strong>{user?.pharmacy?.name}</strong>).
          </div>
          <button
            onClick={() => setActiveTab('shift_overview')}
            className="px-5 py-2 rounded-xl bg-[#172B35] text-white font-bold text-xs"
          >
            Return to Shift Overview
          </button>
        </div>
      )}

      {/* 4. ONLINE ORDER PACKAGING (If permitted) */}
      {activeTab === 'orders' && perms.can_manage_orders && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Marketplace Consumer Orders Queue</h3>
              <p className="text-xs text-[#718096]">Pack incoming orders and fulfill counter handovers.</p>
            </div>
            <button
              onClick={fetchStaffData}
              disabled={loadingOrders}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin text-[#159B72]' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {liveOrders.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#718096]">
              No active customer orders currently in queue.
            </div>
          ) : (
            <div className="space-y-3">
              {liveOrders.map(ord => (
                <div key={ord.id} className="p-4 bg-[#F7FAF9] rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-[#172B35]">{ord.order_number}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {ord.status}
                      </span>
                    </div>
                    <div className="text-[#718096]">
                      Customer: <strong>{ord.customer_name || ord.customer_username}</strong> ({ord.contact_phone})
                    </div>
                    <div className="text-[#172B35] font-semibold">
                      {ord.items?.map((it: any) => `${it.quantity}x ${it.medicine_name}`).join(', ')}
                    </div>
                    <div className="text-xs font-bold text-[#159B72]">
                      Total Due: Rs {ord.total_amount} ({ord.fulfillment_type === 'HOME_DELIVERY' ? 'COD' : 'Pickup'})
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {ord.status === 'ACCEPTED' && (
                      <button
                        onClick={() => handleOrderAction(ord.id, 'READY')}
                        className="px-3.5 py-2 bg-[#12A89D] hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition"
                      >
                        Mark Packed & Ready
                      </button>
                    )}
                    {ord.status === 'READY_FOR_PICKUP' && (
                      <button
                        onClick={() => handleOrderAction(ord.id, 'COMPLETE')}
                        className="px-3.5 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl transition flex items-center space-x-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Complete Handover</span>
                      </button>
                    )}
                    {ord.status === 'COMPLETED' && (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                        Completed
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. INVENTORY LOOKUP (If permitted) */}
      {activeTab === 'inventory' && perms.can_manage_inventory && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Stock Batch Lookup</h3>
              <p className="text-xs text-[#718096]">Check active batch numbers, expiry dates, and shelf quantities.</p>
            </div>
            <span className="text-xs font-bold text-[#159B72] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              {liveBatches.length} Active Batches
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {liveBatches.length > 0 ? (
              liveBatches.map(b => (
                <div key={b.id} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between border border-slate-100">
                  <div>
                    <span className="font-bold text-[#172B35]">{b.medicine_name}</span>
                    <span className="text-[11px] text-[#718096] block">
                      Batch: {b.batch_number} • Exp: {b.expiry_date}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-700 text-sm block">{b.available_stock} units</span>
                    <span className="text-[10px] text-[#718096]">Retail: Rs {b.selling_price}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-[#718096]">No batches found.</div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
