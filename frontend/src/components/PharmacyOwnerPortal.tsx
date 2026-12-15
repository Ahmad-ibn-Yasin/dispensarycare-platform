import React, { useEffect, useState, useMemo } from 'react';
import {
  Search, Plus, Trash2, Printer, RotateCcw,
  Download, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

type TabKey = 'billing' | 'overview' | 'orders' | 'inventory' | 'staff' | 'settings';
type InventorySubTab = 'medicines' | 'batches' | 'purchases' | 'expiry' | 'low_stock' | 'suppliers';
type BillingSubTab = 'queue_history' | 'returns';

const formatDateTime12h = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
};

export const PharmacyOwnerPortal: React.FC<{ onBackToWebsite?: () => void; currentSection?: string; onSelectSection?: (sec: any) => void }> = ({ currentSection }) => {
  const { user } = useAuth();
  const isOwner = user?.role === 'PHARMACY_OWNER';

  const activeTab: TabKey = (['billing', 'overview', 'orders', 'inventory', 'staff', 'settings'].includes(currentSection || '') ? currentSection : 'billing') as TabKey;

  // Pharmacy & Settings state
  const [pharmacy, setPharmacy] = useState<any>(null);
  const [pharmacyLoading, setPharmacyLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  // POS Billing state
  const [medicines, setMedicines] = useState<any[]>([]);
  const [posSearch, setPosSearch] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'JAZZCASH' | 'EASYPAISA' | 'BANK_TRANSFER'>('CASH');
  const [paymentRef, setPaymentRef] = useState('');
  const [billDiscount, setBillDiscount] = useState<string>('0');
  const [bills, setBills] = useState<any[]>([]);
  const [billSearch, setBillSearch] = useState('');
  const [returns, setReturns] = useState<any[]>([]);
  const [selectedBillForReturn, setSelectedBillForReturn] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnCondition, setReturnCondition] = useState<'GOOD' | 'OPENED' | 'DAMAGED' | 'EXPIRED'>('GOOD');
  const [returnQtys, setReturnQtys] = useState<Record<number, number>>({});
  const [previewBill, setPreviewBill] = useState<any | null>(null);
  const [billingSubTab, setBillingSubTab] = useState<BillingSubTab>('queue_history');
  const [printQueue, setPrintQueue] = useState<any[]>([]);
  const [editingMed, setEditingMed] = useState<any | null>(null);

  const loadPrintQueue = async () => {
    try {
      const res = await apiClient.get('/sales/print-queue/');
      setPrintQueue(res.data || []);
    } catch { /* ignore */ }
  };

  const removeFromPrintQueue = async (queueId: number) => {
    try {
      await apiClient.delete(`/sales/print-queue/${queueId}/`);
      loadPrintQueue();
    } catch { showToast('Failed to remove from queue.', 'error'); }
  };

  const markQueuePrinted = async (queueId: number) => {
    try {
      await apiClient.post(`/sales/print-queue/${queueId}/`);
      loadPrintQueue();
    } catch { /* ignore */ }
  };

  // Overview state
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'year' | 'custom'>('month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [overview, setOverview] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [newExpense, setNewExpense] = useState({ title: '', category: 'OTHER', amount: '', expense_date: new Date().toISOString().slice(0, 10) });

  // Orders state
  const [orders, setOrders] = useState<any[]>([]);

  // Inventory state
  const [invSubTab, setInvSubTab] = useState<InventorySubTab>('medicines');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [showAddMed, setShowAddMed] = useState(false);
  const [newMed, setNewMed] = useState({
    name: '', generic_name: '', brand: '', barcode: '', form: 'TABLET',
    strength_value: '', strength_unit: 'mg', stock_unit: 'Tablet',
    sale_unit_single: 'Tablet', sale_unit_pack: 'Strip', pack_size: 10,
    price_single: '', price_pack: '', show_price_online: true, min_stock_alert: 10,
  });
  const [newSupplier, setNewSupplier] = useState({ name: '', phone: '', email: '', address: '', license_number: '' });
  const [newPurchase, setNewPurchase] = useState({
    supplier_id: '', invoice_number: '', purchase_date: new Date().toISOString().slice(0, 10),
    medicine_id: '', batch_number: '', expiry_date: '', quantity: '', purchase_price: '', selling_price: '',
  });

  // Staff & Access state
  const [employees, setEmployees] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [newEmp, setNewEmp] = useState({ first_name: '', last_name: '', email: '', password: '', role_id: '' });
  const [newRole, setNewRole] = useState({
    name: '', can_process_sales: true, can_apply_discounts: false, can_process_returns: false,
    can_approve_restock: false, can_manage_inventory: true, can_manage_orders: true,
    can_view_reports: false, can_export_reports: false, can_manage_suppliers: false,
    can_manage_purchases: false, can_manage_employees: false, can_manage_settings: false,
  });

  const loadPharmacy = async () => {
    setPharmacyLoading(true);
    try {
      const res = await apiClient.get('/pharmacies/my-pharmacy/');
      setPharmacy(res.data);
    } catch {
      showToast('Failed to load store status.', 'error');
    } finally {
      setPharmacyLoading(false);
    }
  };

  const loadMedicines = async () => {
    try {
      const res = await apiClient.get('/inventory/medicines/');
      setMedicines(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch { /* ignore */ }
  };

  const loadBillsAndReturns = async () => {
    try {
      const [bRes, rRes] = await Promise.all([
        apiClient.get('/sales/bills/', { params: billSearch ? { search: billSearch } : {} }),
        apiClient.get('/sales/returns/'),
      ]);
      setBills(bRes.data || []);
      setReturns(rRes.data || []);
    } catch { /* ignore */ }
  };

  const loadOverview = async () => {
    try {
      const params: any = { period };
      if (period === 'custom' && customStart && customEnd) {
        params.start_date = customStart;
        params.end_date = customEnd;
      }
      const [ovRes, exRes] = await Promise.all([
        apiClient.get('/reports/overview/', { params }),
        apiClient.get('/expenses/'),
      ]);
      setOverview(ovRes.data);
      setExpenses(exRes.data || []);
    } catch { /* ignore */ }
  };

  const loadOrders = async () => {
    try {
      const res = await apiClient.get('/orders/pharmacy/');
      setOrders(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch { /* ignore */ }
  };

  const loadSuppliersPurchases = async () => {
    try {
      const [sRes, pRes] = await Promise.all([
        apiClient.get('/suppliers-purchases/suppliers/'),
        apiClient.get('/suppliers-purchases/purchases/'),
      ]);
      setSuppliers(sRes.data || []);
      setPurchases(pRes.data || []);
    } catch { /* ignore */ }
  };

  const loadStaffAndRoles = async () => {
    try {
      const [eRes, rRes] = await Promise.all([
        apiClient.get('/pharmacies/employees/'),
        apiClient.get('/pharmacies/roles/'),
      ]);
      setEmployees(Array.isArray(eRes.data) ? eRes.data : eRes.data?.results || []);
      setRoles(Array.isArray(rRes.data) ? rRes.data : rRes.data?.results || []);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    loadPharmacy();
    loadMedicines();
    loadBillsAndReturns();
    loadPrintQueue();
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') loadOverview();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'inventory') { loadMedicines(); loadSuppliersPurchases(); }
    if (activeTab === 'staff') loadStaffAndRoles();
  }, [activeTab, period]);

  const filteredPosMeds = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    if (!q) return medicines.slice(0, 12);
    return medicines.filter((m) =>
      (m.name || '').toLowerCase().includes(q) ||
      (m.generic_name || '').toLowerCase().includes(q) ||
      (m.brand || '').toLowerCase().includes(q) ||
      (m.barcode || '').toLowerCase().includes(q)
    ).slice(0, 20);
  }, [medicines, posSearch]);

  const addToCart = (med: any, unitType: 'single' | 'pack' = 'single') => {
    const firstBatch = (med.batches || []).find((b: any) => b.is_active && b.available_stock > 0);
    const avail = med.total_available_stock ?? firstBatch?.available_stock ?? 0;
    if (avail <= 0) return showToast('Medicine is out of stock.', 'error');
    const needed = unitType === 'pack' ? (med.pack_size || 1) : 1;
    if (avail < needed) return showToast(`Requested quantity exceeds available stock (Available: ${avail}).`, 'error');

    const defaultPrice = unitType === 'pack'
      ? Number(med.price_pack ?? (Number(med.price_single ?? firstBatch?.selling_price ?? 0) * (med.pack_size || 1)))
      : Number(med.price_single ?? firstBatch?.selling_price ?? 0);

    setCart((prev) => {
      const existing = prev.find((c) => c.medicine_id === med.id && c.unit_type === unitType);
      if (existing) {
        if ((existing.quantity + 1) * needed > avail) {
          showToast(`Requested quantity exceeds available stock (Available: ${avail}).`, 'error');
          return prev;
        }
        return prev.map((c) => c.medicine_id === med.id && c.unit_type === unitType ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, {
        medicine_id: med.id,
        name: med.name,
        unit_type: unitType,
        unit_label: unitType === 'pack' ? (med.sale_unit_pack || 'Pack') : (med.sale_unit_single || 'Unit'),
        quantity: 1,
        unit_price: defaultPrice,
        discount_amount: 0,
        available_stock: avail,
      }];
    });
  };

  const cartSubtotal = cart.reduce((s, i) => s + Math.max(0, i.unit_price * i.quantity - (i.discount_amount || 0)), 0);
  const cartTotal = Math.max(0, cartSubtotal - Number(billDiscount || 0));

  const finalizeBill = async () => {
    if (cart.length === 0) return showToast('Add at least one medicine to the bill.', 'error');
    if (paymentMethod !== 'CASH' && !paymentRef.trim()) {
      return showToast(`Transaction reference is required for ${paymentMethod}.`, 'error');
    }
    try {
      const res = await apiClient.post('/sales/bills/', {
        customer_name: customerName,
        customer_phone: customerPhone,
        payment_method: paymentMethod,
        payment_reference: paymentRef,
        discount_amount: Number(billDiscount || 0),
        items: cart.map((c) => ({
          medicine_id: c.medicine_id,
          unit_type: c.unit_type,
          quantity: c.quantity,
          unit_price: c.unit_price,
          discount_amount: c.discount_amount || 0,
        })),
      });
      setPreviewBill(res.data);
      loadPrintQueue();
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setPaymentRef('');
      setBillDiscount('0');
      showToast(`Bill ${res.data.bill_number} finalized and added to Print Queue!`);
      loadBillsAndReturns();
      loadMedicines();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to finalize bill.', 'error');
    }
  };

  const submitReturn = async () => {
    if (!selectedBillForReturn || !returnReason.trim()) {
      return showToast('Select a bill and enter a return reason.', 'error');
    }
    const items = Object.entries(returnQtys)
      .filter(([, q]) => Number(q) > 0)
      .map(([bill_item_id, quantity]) => ({ bill_item_id: Number(bill_item_id), quantity: Number(quantity) }));
    if (items.length === 0) return showToast('Select at least one item quantity to return.', 'error');
    try {
      const res = await apiClient.post('/sales/returns/', {
        original_bill_id: selectedBillForReturn.id,
        reason: returnReason,
        condition: returnCondition,
        items,
      });
      showToast(`Return ${res.data.return_number} recorded.`);
      setSelectedBillForReturn(null);
      setReturnReason('');
      setReturnQtys({});
      loadBillsAndReturns();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to record return.', 'error');
    }
  };

  const inspectReturn = async (returnId: number, decision: 'APPROVED_RESTOCK' | 'QUARANTINED' | 'DISPOSED') => {
    try {
      await apiClient.post(`/sales/returns/${returnId}/inspect/`, { inspection_status: decision });
      showToast(`Return marked as ${decision.replace('_', ' ')}.`);
      loadBillsAndReturns();
      loadMedicines();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Inspection failed.', 'error');
    }
  };

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    try {
      await apiClient.patch(`/orders/pharmacy/${orderId}/status/`, { status: newStatus });
      showToast(`Order updated to ${newStatus}.`);
      loadOrders();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to update order.', 'error');
    }
  };

  const createMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/inventory/medicines/', {
        ...newMed,
        strength: newMed.strength_value ? `${newMed.strength_value}${newMed.strength_unit}` : '',
        strength_value: newMed.strength_value || null,
        price_single: newMed.price_single || null,
        price_pack: newMed.price_pack || null,
      });
      showToast('Medicine added.');
      setShowAddMed(false);
      loadMedicines();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to add medicine.', 'error');
    }
  };

  const createSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/suppliers-purchases/suppliers/', newSupplier);
      setNewSupplier({ name: '', phone: '', email: '', address: '', license_number: '' });
      showToast('Supplier added.');
      loadSuppliersPurchases();
    } catch (err: any) { showToast(err?.response?.data?.detail || 'Failed to add supplier.', 'error'); }
  };

  const createPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/suppliers-purchases/purchases/', {
        supplier_id: newPurchase.supplier_id || null,
        invoice_number: newPurchase.invoice_number,
        purchase_date: newPurchase.purchase_date,
        items: [{
          medicine_id: Number(newPurchase.medicine_id),
          batch_number: newPurchase.batch_number,
          expiry_date: newPurchase.expiry_date,
          quantity: Number(newPurchase.quantity),
          purchase_price: Number(newPurchase.purchase_price),
          selling_price: Number(newPurchase.selling_price),
        }],
      });
      showToast('Purchase recorded & stock updated.');
      loadSuppliersPurchases();
      loadMedicines();
    } catch (err: any) { showToast(err?.response?.data?.detail || 'Failed to record purchase.', 'error'); }
  };

  const createExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/expenses/', newExpense);
      setNewExpense({ title: '', category: 'OTHER', amount: '', expense_date: new Date().toISOString().slice(0, 10) });
      showToast('Expense recorded.');
      loadOverview();
    } catch (err: any) { showToast(err?.response?.data?.detail || 'Failed to add expense.', 'error'); }
  };

  const createEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/pharmacies/employees/', newEmp);
      setNewEmp({ first_name: '', last_name: '', email: '', password: '', role_id: '' });
      showToast('Employee account created.');
      loadStaffAndRoles();
    } catch (err: any) { showToast(err?.response?.data?.detail || 'Failed to create employee.', 'error'); }
  };

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/pharmacies/roles/', newRole);
      showToast('Custom role created.');
      loadStaffAndRoles();
    } catch (err: any) { showToast(err?.response?.data?.detail || 'Failed to create role.', 'error'); }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pharmacy) return;
    setSettingsSaving(true);
    try {
      const res = await apiClient.patch('/pharmacies/my-pharmacy/', pharmacy);
      setPharmacy(res.data);
      showToast('Store settings saved.');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to save settings.', 'error');
    } finally {
      setSettingsSaving(false);
    }
  };

  const downloadCsv = (type: string) => {
    const base = (apiClient.defaults.baseURL || '/api').replace(/\/$/, '');
    window.open(`${base}/reports/export/?type=${type}`, '_blank');
  };

  return (
    <div className="text-[#172B35]">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white ${toast.type === 'error' ? 'bg-rose-600' : 'bg-[#159B72]'}`}>
          {toast.msg}
        </div>
      )}

      {/* Main Content */}
      <div className="space-y-6">
        {/* Live Pharmacy Availability Toggle */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 px-4 py-3">
          {pharmacyLoading || !pharmacy ? (
            <span className="text-xs font-semibold text-[#718096]">Loading store status...</span>
          ) : (
            <>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${(pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false)) ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span className={`text-sm font-bold ${(pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false)) ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {(pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false)) ? 'OPENED' : 'CLOSED'}
                  </span>
                  {pharmacy.is_manually_open !== null && pharmacy.is_manually_open !== undefined && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-[#718096]">Manual Override</span>
                  )}
                </div>
                <span className="text-[11px] text-[#718096]">Saved live store availability</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => setStatusModalOpen(true)}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold text-white transition disabled:opacity-50 ${
                    (pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false))
                      ? 'bg-[#159B72] hover:bg-[#087653]'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  Open / Close Store
                </button>
              </div>
            </>
          )}
        </div>

        {/* Open / Close Status Modal */}
        {statusModalOpen && pharmacy && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
              <h3 className="font-bold text-lg text-[#172B35]">Pharmacy Availability</h3>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className={`w-3 h-3 rounded-full ${(pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false)) ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <span className="text-sm font-bold">
                  Current Saved Status: {(pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false)) ? 'OPENED' : 'CLOSED'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={async () => {
                    setStatusUpdating(true);
                    try {
                      const res = await apiClient.patch('/pharmacies/my-pharmacy/', { is_manually_open: true });
                      setPharmacy(res.data);
                      setStatusModalOpen(false);
                      showToast('Pharmacy is now OPENED.');
                    } catch { showToast('Failed to update availability.', 'error'); }
                    finally { setStatusUpdating(false); }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#159B72] text-white text-sm font-bold hover:bg-[#087653] disabled:opacity-50"
                >
                  Set OPENED (Manual Override)
                </button>
                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={async () => {
                    setStatusUpdating(true);
                    try {
                      const res = await apiClient.patch('/pharmacies/my-pharmacy/', { is_manually_open: false });
                      setPharmacy(res.data);
                      setStatusModalOpen(false);
                      showToast('Pharmacy is now CLOSED.');
                    } catch { showToast('Failed to update availability.', 'error'); }
                    finally { setStatusUpdating(false); }
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 disabled:opacity-50"
                >
                  Set CLOSED (Manual Override)
                </button>
                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={async () => {
                    setStatusUpdating(true);
                    try {
                      const res = await apiClient.patch('/pharmacies/my-pharmacy/', { is_manually_open: null, manual_reopen_at: null });
                      setPharmacy(res.data);
                      setStatusModalOpen(false);
                      showToast('Following scheduled opening hours.');
                    } catch { showToast('Failed to reset override.', 'error'); }
                    finally { setStatusUpdating(false); }
                  }}
                  className="w-full py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                >
                  Follow Scheduled Hours
                </button>
              </div>
              <button type="button" onClick={() => setStatusModalOpen(false)} className="w-full py-2 text-xs text-[#718096] hover:text-[#172B35]">Cancel</button>
            </div>
          </div>
        )}

        {/* 1. BILLING (DEFAULT) */}
        {activeTab === 'billing' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold text-[#172B35]">Counter Billing</h1>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setBillingSubTab('queue_history')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${billingSubTab === 'queue_history' ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-200 text-[#172B35]'}`}
                >
                  Bill Queue / History ({printQueue.length})
                </button>
                <button
                  onClick={() => setBillingSubTab('returns')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${billingSubTab === 'returns' ? 'bg-rose-600 text-white' : 'bg-white border border-rose-200 text-rose-700'}`}
                >
                  Medicine Returns ({returns.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Left: Medicine Search & List */}
              <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    placeholder="Search medicine by name, brand, generic salt, or barcode..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>

                <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                  {filteredPosMeds.map((med) => {
                    const batch = (med.batches || []).find((b: any) => b.is_active && b.available_stock > 0);
                    const avail = med.total_available_stock ?? batch?.available_stock ?? 0;
                    const pSingle = med.price_single ?? batch?.selling_price;
                    return (
                      <div key={med.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm text-[#172B35]">{med.name} {med.strength ? <span className="text-xs text-[#718096]">({med.strength})</span> : null}</p>
                          <p className="text-xs text-[#718096]">
                            {med.generic_name} · Stock: <strong className={avail <= (med.min_stock_alert || 10) ? 'text-amber-600' : 'text-[#087653]'}>{avail}</strong>
                            {batch ? ` · Batch ${batch.batch_number} (Exp ${batch.expiry_date})` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            disabled={avail <= 0}
                            onClick={() => addToCart(med, 'single')}
                            className="px-3 py-1.5 rounded-lg bg-[#159B72] text-white text-xs font-semibold hover:bg-[#087653] disabled:opacity-40"
                          >
                            {pSingle ? `+Rs ${Number(pSingle).toFixed(1)}` : `+ ${med.sale_unit_single || 'Unit'}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Current Bill Cart */}
              <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <h2 className="font-bold text-lg">Current Bill</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {cart.length === 0 ? (
                    <p className="text-sm text-[#718096] text-center py-6">No items added yet.</p>
                  ) : cart.map((item, idx) => (
                    <div key={`${item.medicine_id}-${item.unit_type}`} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{item.name} ({item.unit_label})</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span>Qty:</span>
                          <input type="number" min={1} value={item.quantity} onChange={(e) => setCart(prev => prev.map((c, i) => i === idx ? { ...c, quantity: Math.max(1, Number(e.target.value)) } : c))} className="w-14 px-1.5 py-0.5 rounded border border-slate-200 bg-white" />
                          <span>Rs.</span>
                          <input type="number" min={0} value={item.unit_price} onChange={(e) => setCart(prev => prev.map((c, i) => i === idx ? { ...c, unit_price: Math.max(0, Number(e.target.value)) } : c))} className="w-16 px-1.5 py-0.5 rounded border border-slate-200 bg-white" />
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">Rs. {(item.unit_price * item.quantity).toFixed(2)}</p>
                        <button onClick={() => setCart(prev => prev.filter((_, i) => i !== idx))} className="text-rose-600 mt-1"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
                    <option value="CASH">Cash</option>
                    <option value="JAZZCASH">JazzCash</option>
                    <option value="EASYPAISA">Easypaisa</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                  </select>
                  <input type="number" min={0} value={billDiscount} onChange={(e) => setBillDiscount(e.target.value)} placeholder="Discount (Rs.)" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                {paymentMethod !== 'CASH' && (
                  <input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder={`${paymentMethod} Transaction Reference *`} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                )}

                <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100">
                  <span className="text-[#718096]">Subtotal: Rs. {cartSubtotal.toFixed(2)}</span>
                  <span className="text-lg font-bold text-[#087653]">Total: Rs. {cartTotal.toFixed(2)}</span>
                </div>

                <button onClick={finalizeBill} className="w-full py-3 rounded-xl bg-[#159B72] text-white font-semibold hover:bg-[#087653] transition">
                  Add to Print Queue
                </button>
              </div>
            </div>

            {/* Bill Preview Modal */}
            {previewBill && (
              <div className="bg-white rounded-2xl border-2 border-[#159B72] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg">Receipt: {previewBill.bill_number}</h3>
                  <div className="flex gap-2">
                    <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-[#159B72] text-white text-xs font-semibold flex items-center gap-1"><Printer className="w-3.5 h-3.5" /> Print</button>
                    <button onClick={() => setPreviewBill(null)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs">Close</button>
                  </div>
                </div>
                <p className="text-xs text-[#718096]">Customer: {previewBill.customer_name || 'Walk-in'} · Payment: {previewBill.payment_method} {previewBill.payment_reference ? `(${previewBill.payment_reference})` : ''}</p>
                <div className="text-xs divide-y divide-slate-100">
                  {previewBill.items?.map((i: any) => (
                    <div key={i.id} className="py-1.5 flex justify-between">
                      <span>{i.medicine_name} x{i.quantity} ({i.sale_unit})</span>
                      <span>Rs. {i.line_total}</span>
                    </div>
                  ))}
                </div>
                <p className="text-right font-bold text-sm">Total Paid: Rs. {previewBill.total_amount}</p>
              </div>
            )}

            {/* Print Queue */}
            {printQueue.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-lg">Print Queue ({printQueue.length})</h2>
                </div>
                <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto text-xs">
                  {printQueue.map((qb) => (
                    <div key={qb.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">{qb.bill_number}</span> · Rs. {qb.bill?.total_amount ?? 0} · {formatDateTime12h(qb.added_at)} · <span className="text-[#087653] font-semibold">{qb.status}</span>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => setPreviewBill(qb.bill)} className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">View</button>
                        <button onClick={() => { setPreviewBill(qb.bill); markQueuePrinted(qb.id); setTimeout(() => window.print(), 150); }} className="px-2.5 py-1 rounded-lg bg-[#159B72] text-white font-semibold">Print Now</button>
                        <button onClick={() => removeFromPrintQueue(qb.id)} className="px-2.5 py-1 rounded-lg text-rose-600 border border-rose-200 hover:bg-rose-50">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sequential Bill History & Returns */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-lg">Bill History</h2>
                  <div className="flex gap-2">
                    <input value={billSearch} onChange={(e) => setBillSearch(e.target.value)} placeholder="Search bill #, customer..." className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                    <button onClick={loadBillsAndReturns} className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold">Search</button>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {bills.map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold">{b.bill_number} · <span className="text-[#087653]">Rs. {b.total_amount}</span></p>
                        <p className="text-[#718096]">{b.customer_name || 'Walk-in'} · {b.payment_method} · {new Date(b.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => setPreviewBill(b)} className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">View/Print</button>
                        <button onClick={() => { setSelectedBillForReturn(b); setReturnQtys({}); }} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 flex items-center gap-1"><RotateCcw className="w-3 h-3" /> Return</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Returns History (Highlighted in Red/Pink) */}
              <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-3">
                <h2 className="font-bold text-lg text-rose-800">Medicine Returns</h2>
                {selectedBillForReturn && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
                    <p className="font-bold text-rose-900">Return from {selectedBillForReturn.bill_number}</p>
                    {selectedBillForReturn.items?.map((bi: any) => (
                      <div key={bi.id} className="flex items-center justify-between">
                        <span>{bi.medicine_name} (Sold: {bi.quantity}, Returned: {bi.returned_quantity})</span>
                        <input
                          type="number" min={0} max={bi.quantity - bi.returned_quantity}
                          value={returnQtys[bi.id] || 0}
                          onChange={(e) => setReturnQtys(prev => ({ ...prev, [bi.id]: Number(e.target.value) }))}
                          className="w-16 px-2 py-1 rounded border border-rose-200 bg-white"
                        />
                      </div>
                    ))}
                    <div className="grid grid-cols-2 gap-2">
                      <input value={returnReason} onChange={(e) => setReturnReason(e.target.value)} placeholder="Return reason *" className="px-2.5 py-1.5 rounded border border-rose-200 bg-white" />
                      <select value={returnCondition} onChange={(e) => setReturnCondition(e.target.value as any)} className="px-2.5 py-1.5 rounded border border-rose-200 bg-white">
                        <option value="GOOD">Good / Sealed</option>
                        <option value="OPENED">Opened</option>
                        <option value="DAMAGED">Damaged</option>
                        <option value="EXPIRED">Expired</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={submitReturn} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">Submit Return</button>
                      <button onClick={() => setSelectedBillForReturn(null)} className="px-3 py-1.5 rounded-lg border border-rose-200 bg-white">Cancel</button>
                    </div>
                  </div>
                )}

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {returns.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-rose-900">{r.return_number} (Bill {r.original_bill_number}) · Refund: Rs. {r.refund_amount}</p>
                        <p className="text-rose-700">{r.reason} · Condition: {r.condition} · Status: <strong>{r.inspection_status}</strong></p>
                      </div>
                      {r.inspection_status === 'PENDING' && (
                        <div className="flex gap-1.5">
                          <button onClick={() => inspectReturn(r.id, 'APPROVED_RESTOCK')} className="px-2 py-1 rounded bg-[#159B72] text-white font-semibold">Approve Restock</button>
                          <button onClick={() => inspectReturn(r.id, 'QUARANTINED')} className="px-2 py-1 rounded bg-amber-600 text-white font-semibold">Quarantine</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold">Overview & Analytics</h1>
              <div className="flex flex-wrap items-center gap-2">
                {(['today', 'week', 'month', 'year', 'custom'] as const).map((p) => (
                  <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${period === p ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-200'}`}>{p}</button>
                ))}
                {period === 'custom' && (
                  <>
                    <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2 py-1 rounded border text-xs" />
                    <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2 py-1 rounded border text-xs" />
                    <button onClick={loadOverview} className="px-3 py-1.5 rounded-lg bg-[#159B72] text-white text-xs font-semibold">Apply</button>
                  </>
                )}
                <button onClick={() => downloadCsv('inventory')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Export CSV</button>
              </div>
            </div>

            {overview && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    ['Total Sales', `Rs. ${overview.financials.total_sales}`],
                    ['Counter / Online', `Rs. ${overview.financials.counter_sales} / Rs. ${overview.financials.marketplace_sales}`],
                    ['Gross Profit', `Rs. ${overview.financials.gross_profit}`],
                    ['Net Profit', `Rs. ${overview.financials.net_profit}`],
                    ['Purchases', `Rs. ${overview.financials.purchases}`],
                    ['Expenses', `Rs. ${overview.financials.expenses}`],
                    ['Refunds & Discounts', `Rs. ${overview.financials.refunds} / Rs. ${overview.financials.discounts}`],
                    ['Stock Value', `Rs. ${overview.stock.stock_value} (${overview.stock.available_stock} units)`],
                  ].map(([label, val]) => (
                    <div key={label} className="bg-white rounded-2xl border border-slate-200/80 p-4">
                      <p className="text-xs text-[#718096]">{label}</p>
                      <p className="text-lg font-bold mt-1 text-[#172B35]">{val}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                    <h2 className="font-bold">Top Selling Medicines</h2>
                    {overview.top_medicines?.map((m: any) => (
                      <div key={m.name} className="flex justify-between text-sm py-1 border-b border-slate-100">
                        <span>{m.name}</span>
                        <span className="font-semibold">{m.qty_sold} sold · Rs. {m.revenue}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                    <h2 className="font-bold">Record Store Expense</h2>
                    <form onSubmit={createExpense} className="grid grid-cols-2 gap-2">
                      <input required value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} placeholder="Expense title" className="px-3 py-2 rounded-xl border text-xs" />
                      <input required type="number" value={newExpense.amount} onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })} placeholder="Amount (Rs.)" className="px-3 py-2 rounded-xl border text-xs" />
                      <select value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })} className="px-3 py-2 rounded-xl border text-xs">
                        <option value="RENT">Rent</option><option value="UTILITIES">Utilities</option><option value="SALARY">Salary</option><option value="OTHER">Other</option>
                      </select>
                      <button type="submit" className="px-3 py-2 rounded-xl bg-[#159B72] text-white text-xs font-semibold">Add Expense</button>
                    </form>
                    <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 text-xs">
                      {expenses.map((ex) => (
                        <div key={ex.id} className="py-1.5 flex justify-between">
                          <span>{ex.title} ({ex.category})</span>
                          <span className="font-semibold">Rs. {ex.amount}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* 3. ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Marketplace Orders</h1>
            <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
              {orders.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#718096]">No marketplace orders yet.</p>
              ) : orders.map((o) => (
                <div key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm">Order #{o.order_number || o.id} · Rs. {o.total_amount}</p>
                    <p className="text-xs text-[#718096]">{o.customer_name || o.customer_email} · {o.fulfillment_type} · Status: <strong>{o.status}</strong></p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED'].map((st) => (
                      <button key={st} onClick={() => updateOrderStatus(o.id, st)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs hover:bg-[#F0FDF8]">{st.replace(/_/g, ' ')}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. INVENTORY */}
        {activeTab === 'inventory' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold">Inventory Management</h1>
              <div className="flex flex-wrap gap-2">
                {(['medicines', 'batches', 'purchases', 'expiry', 'low_stock', 'suppliers'] as InventorySubTab[]).map((st) => (
                  <button key={st} onClick={() => setInvSubTab(st)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${invSubTab === st ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-200'}`}>{st.replace('_', ' ')}</button>
                ))}
                <button onClick={() => downloadCsv(invSubTab === 'batches' ? 'batches' : invSubTab === 'suppliers' ? 'suppliers' : invSubTab === 'purchases' ? 'purchases' : 'inventory')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> CSV</button>
              </div>
            </div>

            {invSubTab === 'medicines' && (
              <div className="space-y-4">
                <button onClick={() => setShowAddMed(!showAddMed)} className="px-4 py-2 rounded-xl bg-[#159B72] text-white text-sm font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add Medicine</button>
                {showAddMed && (
                  <form onSubmit={createMedicine} className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <input required value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} placeholder="Medicine Name *" className="px-3 py-2 rounded-xl border" />
                    <input required value={newMed.generic_name} onChange={(e) => setNewMed({ ...newMed, generic_name: e.target.value })} placeholder="Generic Name *" className="px-3 py-2 rounded-xl border" />
                    <input value={newMed.barcode} onChange={(e) => setNewMed({ ...newMed, barcode: e.target.value })} placeholder="Barcode (optional)" className="px-3 py-2 rounded-xl border" />
                    <input value={newMed.strength_value} onChange={(e) => setNewMed({ ...newMed, strength_value: e.target.value })} placeholder="Strength Value (optional)" className="px-3 py-2 rounded-xl border" />
                    <select value={newMed.strength_unit} onChange={(e) => setNewMed({ ...newMed, strength_unit: e.target.value })} className="px-3 py-2 rounded-xl border">
                      {['', 'mg', 'mcg', 'g', 'ml', 'L', 'IU', '%', 'mmol'].map((u) => <option key={u} value={u}>{u || 'No Unit'}</option>)}
                    </select>
                    <input value={newMed.sale_unit_single} onChange={(e) => setNewMed({ ...newMed, sale_unit_single: e.target.value })} placeholder="1x1 Unit (e.g. Tablet)" className="px-3 py-2 rounded-xl border" />
                    <input type="number" value={newMed.price_single} onChange={(e) => setNewMed({ ...newMed, price_single: e.target.value })} placeholder="1x1 Price (optional)" className="px-3 py-2 rounded-xl border" />
                    <input value={newMed.sale_unit_pack} onChange={(e) => setNewMed({ ...newMed, sale_unit_pack: e.target.value })} placeholder="1xN Pack Unit (e.g. Strip)" className="px-3 py-2 rounded-xl border" />
                    <input type="number" value={newMed.price_pack} onChange={(e) => setNewMed({ ...newMed, price_pack: e.target.value })} placeholder="1xN Price (optional)" className="px-3 py-2 rounded-xl border" />
                    <button type="submit" className="sm:col-span-3 py-2.5 rounded-xl bg-[#159B72] text-white font-semibold">Save Medicine</button>
                  </form>
                )}

                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[#718096] uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Medicine</th>
                        <th className="p-3">Formula</th>
                        <th className="p-3">Strength</th>
                        <th className="p-3">Stock</th>
                        <th className="p-3">Unit</th>
                        <th className="p-3">Price per Item</th>
                        <th className="p-3">Expiry</th>
                        <th className="p-3">Show Price to Customer</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medicines.map((m, idx) => {
                        const avail = m.total_available_stock ?? 0;
                        const firstBatch = (m.batches || []).find((b: any) => b.is_active) || (m.batches || [])[0];
                        const statusLabel = avail <= 0 ? 'Out of Stock' : avail <= (m.min_stock_alert || 10) ? 'Low Stock' : 'In Stock';
                        return (
                          <tr key={m.id} className="hover:bg-[#F0FDF8]/50">
                            <td className="p-3 text-[#718096]">{idx + 1}</td>
                            <td className="p-3 font-bold text-[#172B35]">{m.name}</td>
                            <td className="p-3 text-[#718096]">{m.generic_name || '—'}</td>
                            <td className="p-3">{m.strength || '—'}</td>
                            <td className="p-3 font-bold">{avail}</td>
                            <td className="p-3">{m.stock_unit || 'Unit'}</td>
                            <td className="p-3">{m.price_single ? `Rs.${m.price_single}` : '—'}</td>
                            <td className="p-3">{firstBatch ? firstBatch.expiry_date : '—'}</td>
                            <td className="p-3">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input type="checkbox" checked={m.show_price_online !== false} onChange={async () => { await apiClient.patch(`/inventory/medicines/${m.id}/`, { show_price_online: !(m.show_price_online !== false) }); loadMedicines(); }} />
                                <span>{m.show_price_online !== false ? 'Visible' : 'Hidden'}</span>
                              </label>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full font-semibold ${avail <= 0 ? 'bg-rose-50 text-rose-700' : avail <= (m.min_stock_alert || 10) ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{statusLabel}</span>
                            </td>
                            <td className="p-3">
                              <button onClick={() => setEditingMed({ ...m })} className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold">Edit</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {editingMed && (
                  <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-3 text-xs">
                      <h3 className="font-bold text-base">Edit Medicine: {editingMed.name}</h3>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input value={editingMed.name || ''} onChange={(e) => setEditingMed({ ...editingMed, name: e.target.value })} placeholder="Name" className="px-3 py-2 rounded-xl border" />
                        <input value={editingMed.generic_name || ''} onChange={(e) => setEditingMed({ ...editingMed, generic_name: e.target.value })} placeholder="Generic Name" className="px-3 py-2 rounded-xl border" />
                        <input value={editingMed.barcode || ''} onChange={(e) => setEditingMed({ ...editingMed, barcode: e.target.value })} placeholder="Barcode" className="px-3 py-2 rounded-xl border" />
                        <input type="number" min={1} value={editingMed.pack_size || 1} onChange={(e) => setEditingMed({ ...editingMed, pack_size: Number(e.target.value) })} placeholder="N / Pack Size" className="px-3 py-2 rounded-xl border" />
                        <input type="number" value={editingMed.price_single ?? ''} onChange={(e) => setEditingMed({ ...editingMed, price_single: e.target.value || null })} placeholder="1x1 Price" className="px-3 py-2 rounded-xl border" />
                        <input type="number" value={editingMed.price_pack ?? ''} onChange={(e) => setEditingMed({ ...editingMed, price_pack: e.target.value || null })} placeholder="1xN Price" className="px-3 py-2 rounded-xl border" />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setEditingMed(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
                        <button
                          onClick={async () => {
                            try {
                              await apiClient.patch(`/inventory/medicines/${editingMed.id}/`, {
                                name: editingMed.name,
                                generic_name: editingMed.generic_name,
                                barcode: editingMed.barcode,
                                pack_size: editingMed.pack_size,
                                price_single: editingMed.price_single,
                                price_pack: editingMed.price_pack,
                              });
                              showToast('Record updated successfully.');
                              setEditingMed(null);
                              loadMedicines();
                            } catch { showToast('Failed to save changes. Please try again.', 'error'); }
                          }}
                          className="px-4 py-2 rounded-xl bg-[#159B72] text-white font-semibold"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {invSubTab === 'suppliers' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <form onSubmit={createSupplier} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <input required value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} placeholder="Supplier Name *" className="px-3 py-2 rounded-xl border" />
                  <input value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-xl border" />
                  <input value={newSupplier.license_number} onChange={(e) => setNewSupplier({ ...newSupplier, license_number: e.target.value })} placeholder="License #" className="px-3 py-2 rounded-xl border" />
                  <button type="submit" className="px-3 py-2 rounded-xl bg-[#159B72] text-white font-semibold">Add Supplier</button>
                </form>
                <div className="divide-y divide-slate-100 text-sm">
                  {suppliers.map((s) => <div key={s.id} className="py-2 flex justify-between"><span>{s.name}</span><span className="text-xs text-[#718096]">{s.phone} · {s.license_number}</span></div>)}
                </div>
              </div>
            )}

            {invSubTab === 'purchases' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <form onSubmit={createPurchase} className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <select value={newPurchase.supplier_id} onChange={(e) => setNewPurchase({ ...newPurchase, supplier_id: e.target.value })} className="px-3 py-2 rounded-xl border">
                    <option value="">Direct / Walk-in</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select required value={newPurchase.medicine_id} onChange={(e) => setNewPurchase({ ...newPurchase, medicine_id: e.target.value })} className="px-3 py-2 rounded-xl border">
                    <option value="">Select Medicine *</option>
                    {medicines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <input required value={newPurchase.batch_number} onChange={(e) => setNewPurchase({ ...newPurchase, batch_number: e.target.value })} placeholder="Batch # *" className="px-3 py-2 rounded-xl border" />
                  <input required type="date" value={newPurchase.expiry_date} onChange={(e) => setNewPurchase({ ...newPurchase, expiry_date: e.target.value })} className="px-3 py-2 rounded-xl border" />
                  <input required type="number" value={newPurchase.quantity} onChange={(e) => setNewPurchase({ ...newPurchase, quantity: e.target.value })} placeholder="Qty *" className="px-3 py-2 rounded-xl border" />
                  <input required type="number" value={newPurchase.purchase_price} onChange={(e) => setNewPurchase({ ...newPurchase, purchase_price: e.target.value })} placeholder="Cost Price *" className="px-3 py-2 rounded-xl border" />
                  <input required type="number" value={newPurchase.selling_price} onChange={(e) => setNewPurchase({ ...newPurchase, selling_price: e.target.value })} placeholder="Sell Price *" className="px-3 py-2 rounded-xl border" />
                  <button type="submit" className="px-3 py-2 rounded-xl bg-[#159B72] text-white font-semibold">Record Purchase</button>
                </form>
                <div className="divide-y divide-slate-100 text-xs">
                  {purchases.map((p) => <div key={p.id} className="py-2 flex justify-between"><span>{p.supplier_name} · {p.purchase_date}</span><span className="font-bold">Rs. {p.total_amount}</span></div>)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. STAFF & ACCESS */}
        {activeTab === 'staff' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">Staff & Access Control</h1>
            {isOwner && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form onSubmit={createEmployee} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs">
                  <h2 className="font-bold text-base">Create Employee Account</h2>
                  <div className="grid grid-cols-2 gap-2">
                    <input required value={newEmp.first_name} onChange={(e) => setNewEmp({ ...newEmp, first_name: e.target.value })} placeholder="First Name *" className="px-3 py-2 rounded-xl border" />
                    <input required value={newEmp.last_name} onChange={(e) => setNewEmp({ ...newEmp, last_name: e.target.value })} placeholder="Last Name *" className="px-3 py-2 rounded-xl border" />
                    <input required type="email" value={newEmp.email} onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })} placeholder="Email *" className="px-3 py-2 rounded-xl border" />
                    <input required type="password" value={newEmp.password} onChange={(e) => setNewEmp({ ...newEmp, password: e.target.value })} placeholder="Password *" className="px-3 py-2 rounded-xl border" />
                  </div>
                  <select value={newEmp.role_id} onChange={(e) => setNewEmp({ ...newEmp, role_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border">
                    <option value="">Select Role</option>
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#159B72] text-white font-semibold">Create Employee</button>
                </form>

                <form onSubmit={createRole} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs">
                  <h2 className="font-bold text-base">Create Custom Role</h2>
                  <input required value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} placeholder="Role Name *" className="w-full px-3 py-2 rounded-xl border" />
                  <div className="grid grid-cols-2 gap-2">
                    {(['can_process_sales', 'can_apply_discounts', 'can_process_returns', 'can_approve_restock', 'can_manage_inventory', 'can_manage_orders', 'can_view_reports', 'can_export_reports', 'can_manage_suppliers', 'can_manage_purchases'] as const).map((perm) => (
                      <label key={perm} className="flex items-center gap-2">
                        <input type="checkbox" checked={newRole[perm]} onChange={(e) => setNewRole({ ...newRole, [perm]: e.target.checked })} />
                        <span className="capitalize">{perm.replace('can_', '').replace(/_/g, ' ')}</span>
                      </label>
                    ))}
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#12A89A] text-white font-semibold">Save Custom Role</button>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 divide-y divide-slate-100 text-sm">
              {employees.map((emp) => (
                <div key={emp.id} className="py-3 flex justify-between items-center">
                  <div>
                    <p className="font-bold">{emp.first_name} {emp.last_name} ({emp.email})</p>
                    <p className="text-xs text-[#718096]">Role: {emp.role_name || emp.role?.name || 'Staff'} · Status: {emp.is_active ? 'Active' : 'Inactive'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. SETTINGS */}
        {activeTab === 'settings' && pharmacy && (
          <form onSubmit={saveSettings} className="max-w-3xl bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Store Settings</h1>
              <span className="px-3 py-1 rounded-full bg-[#F0FDF8] text-[#087653] text-xs font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> License: {pharmacy.license_number} ({pharmacy.verification_status})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div><label className="text-xs text-[#718096]">Pharmacy Name</label><input value={pharmacy.name || ''} onChange={(e) => setPharmacy({ ...pharmacy, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="text-xs text-[#718096]">Phone</label><input value={pharmacy.phone || ''} onChange={(e) => setPharmacy({ ...pharmacy, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="text-xs text-[#718096]">Opening Time</label><input type="time" value={pharmacy.opening_time || '08:00:00'} onChange={(e) => setPharmacy({ ...pharmacy, opening_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="text-xs text-[#718096]">Closing Time</label><input type="time" value={pharmacy.closing_time || '23:00:00'} onChange={(e) => setPharmacy({ ...pharmacy, closing_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="text-xs text-[#718096]">Bill Prefix</label><input value={pharmacy.bill_prefix || 'BILL'} onChange={(e) => setPharmacy({ ...pharmacy, bill_prefix: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="text-xs text-[#718096]">Receipt Footer</label><input value={pharmacy.receipt_footer || ''} onChange={(e) => setPharmacy({ ...pharmacy, receipt_footer: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={pharmacy.default_show_price_online ?? true} onChange={(e) => setPharmacy({ ...pharmacy, default_show_price_online: e.target.checked })} />
              Show medicine prices online by default
            </label>

            {/* Delivery Settings & Charges */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h2 className="font-bold text-base">Delivery Settings & Charges</h2>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={pharmacy.delivery_enabled ?? true} onChange={(e) => setPharmacy({ ...pharmacy, delivery_enabled: e.target.checked })} />
                Enable home delivery for online orders
              </label>
              {pharmacy.delivery_enabled !== false && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-xs text-[#718096]">Delivery Fee Rule</label>
                    <select value={pharmacy.delivery_fee_type || 'FREE'} onChange={(e) => setPharmacy({ ...pharmacy, delivery_fee_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border">
                      <option value="FREE">Free Delivery</option>
                      <option value="FIXED">Fixed Charge</option>
                      <option value="DISTANCE">Distance-Based (per km)</option>
                      <option value="ORDER_VALUE">Order-Value Based</option>
                      <option value="AREA">Area-Based</option>
                    </select>
                  </div>
                  <div><label className="text-xs text-[#718096]">Fixed Fee (Rs.)</label><input type="number" min={0} value={pharmacy.delivery_fixed_fee ?? 0} onChange={(e) => setPharmacy({ ...pharmacy, delivery_fixed_fee: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
                  <div><label className="text-xs text-[#718096]">Per-km Fee (Rs.)</label><input type="number" min={0} value={pharmacy.delivery_per_km_fee ?? 0} onChange={(e) => setPharmacy({ ...pharmacy, delivery_per_km_fee: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
                  <div><label className="text-xs text-[#718096]">Minimum Order (Rs.)</label><input type="number" min={0} value={pharmacy.delivery_min_order ?? 0} onChange={(e) => setPharmacy({ ...pharmacy, delivery_min_order: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
                  <div><label className="text-xs text-[#718096]">Free Delivery Above (Rs.)</label><input type="number" min={0} value={pharmacy.delivery_free_above ?? ''} onChange={(e) => setPharmacy({ ...pharmacy, delivery_free_above: e.target.value || null })} className="w-full px-3 py-2 rounded-xl border" /></div>
                  <div><label className="text-xs text-[#718096]">Estimated Delivery Time</label><input value={pharmacy.delivery_estimated_time || '30-45 mins'} onChange={(e) => setPharmacy({ ...pharmacy, delivery_estimated_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
                  <div className="sm:col-span-2"><label className="text-xs text-[#718096]">Delivery Instructions</label><input value={pharmacy.delivery_instructions || ''} onChange={(e) => setPharmacy({ ...pharmacy, delivery_instructions: e.target.value })} placeholder="Optional delivery notes for customers" className="w-full px-3 py-2 rounded-xl border" /></div>
                </div>
              )}
            </div>

            <button disabled={settingsSaving} type="submit" className="px-6 py-2.5 rounded-xl bg-[#159B72] text-white font-semibold hover:bg-[#087653]">
              {settingsSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PharmacyOwnerPortal;
