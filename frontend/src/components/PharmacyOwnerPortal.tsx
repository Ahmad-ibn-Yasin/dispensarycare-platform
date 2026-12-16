import React, { useEffect, useState, useMemo } from 'react';
import {
  Search, Plus, Trash2, Printer, Download, ShieldCheck, Eye, EyeOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

type TabKey = 'billing' | 'overview' | 'orders' | 'inventory' | 'staff' | 'settings';
type InventorySubTab = 'medicines' | 'batches' | 'purchases' | 'expiry' | 'low_stock' | 'suppliers';

const formatDateTime12h = (iso?: string | null) => {
  if (!iso) return 'â€”';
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
  const [discountType, setDiscountType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [accountReceived, setAccountReceived] = useState<string>('');
  const [billSubmitting, setBillSubmitting] = useState(false);
  const [bills, setBills] = useState<any[]>([]);
  const [billSearch, setBillSearch] = useState('');
  const [returns, setReturns] = useState<any[]>([]);
  const [selectedBillForReturn, setSelectedBillForReturn] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnCondition, setReturnCondition] = useState<'GOOD' | 'OPENED' | 'DAMAGED' | 'EXPIRED'>('GOOD');
  const [returnQtys, setReturnQtys] = useState<Record<number, number>>({});
  const [previewBill, setPreviewBill] = useState<any | null>(null);
  const [billingModal, setBillingModal] = useState<'none' | 'bill_history' | 'return_history' | 'ledger' | 'daily_closing'>('none');
  const [ledgerData, setLedgerData] = useState<any>(null);
  const [closingData, setClosingData] = useState<any>(null);
  const [actualCashInput, setActualCashInput] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [editingMed, setEditingMed] = useState<any | null>(null);

  const loadLedger = async () => {
    try {
      const res = await apiClient.get('/sales/ledger/');
      setLedgerData(res.data);
    } catch { /* ignore */ }
  };

  const loadDailyClosing = async () => {
    try {
      const res = await apiClient.get('/sales/daily-closing/');
      setClosingData(res.data);
    } catch { /* ignore */ }
  };

  const print80mmReceipt = (bill: any) => {
    const win = window.open('', '_blank', 'width=340,height=600');
    if (!win) return;
    const rows = (bill.items || []).map((it: any, i: number) =>
      `<tr><td>${i + 1}</td><td>${it.medicine_name}</td><td style="text-align:right">${it.quantity}</td><td style="text-align:right">${Number(it.line_total).toFixed(2)}</td></tr>`
    ).join('');
    win.document.write(`<!doctype html><html><head><title>${bill.bill_number}</title><style>@page{size:80mm auto;margin:4mm}body{font-family:monospace;font-size:12px;width:72mm;margin:0 auto;color:#000}h2,p{margin:2px 0;text-align:center}table{width:100%;border-collapse:collapse;margin:6px 0}th,td{padding:2px 0;font-size:11px}th{border-bottom:1px dashed #000;text-align:left}.line{border-top:1px dashed #000;margin:4px 0}.row{display:flex;justify-content:space-between;font-size:11px}</style></head><body>
      <h2>${pharmacy?.name || 'DispensaryCare'}</h2>
      <p>${pharmacy?.phone_number || ''}</p>
      <p>${pharmacy?.address || ''}</p>
      <div class="line"></div>
      <div class="row"><span>Bill: ${bill.bill_number}</span><span>${formatDateTime12h(bill.created_at)}</span></div>
      ${bill.customer_name ? `<div class="row"><span>Patient: ${bill.customer_name}</span><span>${bill.customer_phone || ''}</span></div>` : ''}
      <table><thead><tr><th>#</th><th>Medicine</th><th style="text-align:right">Qty</th><th style="text-align:right">Price</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="line"></div>
      <div class="row"><span>Subtotal</span><span>Rs. ${Number(bill.subtotal).toFixed(2)}</span></div>
      <div class="row"><span>Discount</span><span>Rs. ${Number(bill.discount_amount).toFixed(2)}</span></div>
      <div class="row" style="font-weight:bold;font-size:13px"><span>Total</span><span>Rs. ${Number(bill.total_amount).toFixed(2)}</span></div>
      <div class="row"><span>Cash Received</span><span>Rs. ${Number(bill.cash_received || 0).toFixed(2)}</span></div>
      <div class="row"><span>Account Received</span><span>Rs. ${Number(bill.account_received || 0).toFixed(2)}</span></div>
      <div class="row"><span>Total Received</span><span>Rs. ${Number(bill.total_received || bill.total_amount).toFixed(2)}</span></div>
      <div class="row"><span>Change</span><span>Rs. ${Number(bill.change_amount || 0).toFixed(2)}</span></div>
      <div class="line"></div>
      <p>${pharmacy?.receipt_footer || 'Thank you!'}</p>
    </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 200);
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
  const [invSearch, setInvSearch] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK' | 'LOW_STOCK'>('ALL');
  const [invSort, setInvSort] = useState<'NAME' | 'MAX_FIRST' | 'MIN_FIRST'>('NAME');
  const [expiryFilter, setExpiryFilter] = useState<'ALL' | '30' | '60' | '90' | 'EXPIRED'>('ALL');
  const [movements, setMovements] = useState<any[]>([]);
  const [importCsvOpen, setImportCsvOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<any[]>([]);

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
  const [newEmp, setNewEmp] = useState({ first_name: '', last_name: '', email: '', password: '', role_name: '', role_id: '' });
  const [showNewEmpPw, setShowNewEmpPw] = useState(false);
  const [editingEmp, setEditingEmp] = useState<any | null>(null);
  const [resetPwEmp, setResetPwEmp] = useState<any | null>(null);
  const [resetPwVal, setResetPwVal] = useState('');
  const [resetPwConfirm, setResetPwConfirm] = useState('');
  const [showResetPw, setShowResetPw] = useState(false);
  const [showResetPwConfirm, setShowResetPwConfirm] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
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
      const res = await apiClient.get('/orders/pharmacy-orders/');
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
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') loadOverview();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'inventory') { loadMedicines(); loadSuppliersPurchases(); apiClient.get('/inventory/movements/').then(r => setMovements(Array.isArray(r.data) ? r.data : r.data?.results || [])).catch(() => {}); }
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
  const discVal = Number(billDiscount || 0);
  const computedDiscount = pharmacy?.allow_bill_discounts === false
    ? 0
    : (discountType === 'PERCENT' ? (cartSubtotal * discVal) / 100 : discVal);
  const cartTotal = Math.max(0, cartSubtotal - computedDiscount);
  const cashRecNum = Number(cashReceived || 0);
  const accRecNum = Number(accountReceived || 0);
  const totalRecNum = cashRecNum + accRecNum;
  const changeNum = Math.max(0, totalRecNum - cartTotal);

  const finalizeBill = async (shouldPrint: boolean) => {
    if (billSubmitting) return;
    if (cart.length === 0) return showToast('Add at least one medicine to the bill.', 'error');
    if (totalRecNum < cartTotal) {
      return showToast(`Total received (Rs. ${totalRecNum.toFixed(2)}) is less than bill total (Rs. ${cartTotal.toFixed(2)}).`, 'error');
    }
    setBillSubmitting(true);
    try {
      const res = await apiClient.post('/sales/bills/', {
        customer_name: customerName,
        customer_phone: customerPhone,
        payment_method: accRecNum > 0 && cashRecNum === 0 ? paymentMethod : 'CASH',
        payment_reference: paymentRef,
        discount_type: discountType,
        discount_value: discVal,
        discount_amount: computedDiscount,
        cash_received: cashRecNum,
        account_received: accRecNum,
        items: cart.map((c) => ({
          medicine_id: c.medicine_id,
          unit_type: c.unit_type,
          quantity: c.quantity,
          unit_price: c.unit_price,
          discount_amount: c.discount_amount || 0,
        })),
      });
      setPreviewBill(res.data);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setPaymentRef('');
      setBillDiscount('0');
      setCashReceived('');
      setAccountReceived('');
      showToast(`Bill ${res.data.bill_number} saved!`);
      loadBillsAndReturns();
      loadMedicines();
      if (shouldPrint) print80mmReceipt(res.data);
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to save bill.', 'error');
    } finally {
      setBillSubmitting(false);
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
      setNewEmp({ first_name: '', last_name: '', email: '', password: '', role_name: '', role_id: '' });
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
          ) : (() => {
            const isOpen = Boolean(pharmacy.is_currently_open ?? (pharmacy.is_manually_open !== false));
            return (
              <>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOpen}
                    disabled={statusUpdating}
                    onClick={async () => {
                      const nextVal = !isOpen;
                      setStatusUpdating(true);
                      try {
                        const res = await apiClient.patch('/pharmacies/my-pharmacy/', { is_manually_open: nextVal });
                        setPharmacy(res.data);
                        showToast(`Pharmacy is now ${res.data.is_currently_open ? 'OPENED' : 'CLOSED'}.`);
                      } catch {
                        showToast('Failed to update availability.', 'error');
                      } finally {
                        setStatusUpdating(false);
                      }
                    }}
                    className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 ${
                      isOpen ? 'bg-[#159B72]' : 'bg-rose-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                        isOpen ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="text-sm font-bold text-[#172B35]">OPEN</span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    <span className={`w-2 h-2 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    {isOpen ? 'OPENED' : 'CLOSED'}
                  </span>
                </div>
                {pharmacy.is_manually_open !== null && pharmacy.is_manually_open !== undefined && (
                  <button
                    type="button"
                    disabled={statusUpdating}
                    onClick={async () => {
                      setStatusUpdating(true);
                      try {
                        const res = await apiClient.patch('/pharmacies/my-pharmacy/', { is_manually_open: null, manual_reopen_at: null });
                        setPharmacy(res.data);
                        showToast('Following scheduled opening hours.');
                      } catch {
                        showToast('Failed to reset override.', 'error');
                      } finally {
                        setStatusUpdating(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                  >
                    Follow Schedule
                  </button>
                )}
              </>
            );
          })()}
        </div>

        {/* 1. BILLING (DEFAULT) */}
        {activeTab === 'billing' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold text-[#172B35]">Counter Billing</h1>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => { loadBillsAndReturns(); setBillingModal('bill_history'); }} className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50">
                  Bill History ({bills.length})
                </button>
                <button onClick={() => { loadBillsAndReturns(); setBillingModal('return_history'); }} className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100">
                  Return History ({returns.length})
                </button>
                <button onClick={() => { loadLedger(); setBillingModal('ledger'); }} className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50">
                  Cash & Account Ledger
                </button>
                <button onClick={() => { loadDailyClosing(); setBillingModal('daily_closing'); }} className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#159B72] text-white hover:bg-[#087653]">
                  Daily Closing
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
                            {med.generic_name} Â· Stock: <strong className={avail <= (med.min_stock_alert || 10) ? 'text-amber-600' : 'text-[#087653]'}>{avail}</strong>
                            {batch ? ` Â· Batch ${batch.batch_number} (Exp ${batch.expiry_date})` : ''}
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

                {pharmacy?.allow_bill_discounts !== false && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                    <select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
                      <option value="FIXED">Fixed Discount (Rs.)</option>
                      <option value="PERCENT">Percentage Discount (%)</option>
                    </select>
                    <input type="number" min={0} value={billDiscount} onChange={(e) => setBillDiscount(e.target.value)} placeholder="Discount" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                  <div>
                    <label className="text-[11px] text-[#718096]">Cash Received (Rs.)</label>
                    <input type="number" min={0} value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0.00" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#718096]">Account Received (Rs.)</label>
                    <input type="number" min={0} value={accountReceived} onChange={(e) => setAccountReceived(e.target.value)} placeholder="0.00" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                </div>
                {accRecNum > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
                      <option value="JAZZCASH">JazzCash</option>
                      <option value="EASYPAISA">Easypaisa</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                    </select>
                    <input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="Transaction Ref (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                )}

                <div className="space-y-1 text-xs pt-2 border-t border-slate-100">
                  <div className="flex justify-between"><span className="text-[#718096]">Subtotal</span><span>Rs. {cartSubtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-[#718096]">Discount</span><span>- Rs. {computedDiscount.toFixed(2)}</span></div>
                  <div className="flex justify-between text-base font-bold text-[#087653]"><span>Bill Total</span><span>Rs. {cartTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-[#718096]">Total Received</span><span>Rs. {totalRecNum.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-[#172B35]"><span>Change / Return</span><span>Rs. {changeNum.toFixed(2)}</span></div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button disabled={billSubmitting} onClick={() => finalizeBill(false)} className="w-full py-3 rounded-xl bg-slate-800 text-white font-semibold hover:bg-slate-900 transition disabled:opacity-50">
                    {billSubmitting ? 'Saving...' : 'Save'}
                  </button>
                  <button disabled={billSubmitting} onClick={() => finalizeBill(true)} className="w-full py-3 rounded-xl bg-[#159B72] text-white font-semibold hover:bg-[#087653] transition disabled:opacity-50">
                    {billSubmitting ? 'Saving...' : 'Print'}
                  </button>
                </div>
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
                <p className="text-xs text-[#718096]">Customer: {previewBill.customer_name || 'Walk-in'} Â· Payment: {previewBill.payment_method} {previewBill.payment_reference ? `(${previewBill.payment_reference})` : ''}</p>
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
            {/* Bill History Modal */}
            {billingModal === 'bill_history' && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg">Bill History</h2>
                    <button onClick={() => setBillingModal('none')} className="px-3 py-1 rounded-lg border text-xs">Close</button>
                  </div>
                  <div className="flex gap-2">
                    <input value={billSearch} onChange={(e) => setBillSearch(e.target.value)} placeholder="Search bill #, customer..." className="flex-1 px-3 py-2 rounded-xl border text-xs" />
                    <button onClick={loadBillsAndReturns} className="px-4 py-2 rounded-xl bg-[#159B72] text-white text-xs font-semibold">Search</button>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {bills.map((b) => (
                      <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold">{b.bill_number} · <span className="text-[#087653]">Rs. {b.total_amount}</span> · <span className="px-2 py-0.5 rounded-full bg-slate-100">{b.status}</span></p>
                          <p className="text-[#718096]">{b.customer_name || 'Walk-in'} · {b.created_by_name} · {formatDateTime12h(b.created_at)}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => print80mmReceipt(b)} className="px-2.5 py-1 rounded-lg bg-[#159B72] text-white font-semibold">Print</button>
                          {b.status !== 'CANCELLED' && (
                            <>
                              <button onClick={() => { setSelectedBillForReturn(b); setReturnQtys({}); setBillingModal('return_history'); }} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">Return</button>
                              <button onClick={async () => {
                                const reason = window.prompt('Reason for cancelling this bill?');
                                if (!reason) return;
                                try {
                                  await apiClient.post(`/sales/bills/${b.id}/cancel/`, { reason });
                                  showToast(`Bill ${b.bill_number} cancelled.`);
                                  loadBillsAndReturns();
                                  loadMedicines();
                                } catch (err: any) { showToast(err?.response?.data?.detail || 'Cancel failed.', 'error'); }
                              }} className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600">Cancel</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Return History Modal */}
            {billingModal === 'return_history' && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg text-rose-800">Return History</h2>
                    <button onClick={() => setBillingModal('none')} className="px-3 py-1 rounded-lg border text-xs">Close</button>
                  </div>
                  {selectedBillForReturn && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
                      <p className="font-bold text-rose-900">Return from {selectedBillForReturn.bill_number}</p>
                      {selectedBillForReturn.items?.map((bi: any) => (
                        <div key={bi.id} className="flex items-center justify-between">
                          <span>{bi.medicine_name} (Sold: {bi.quantity}, Returned: {bi.returned_quantity})</span>
                          <input type="number" min={0} max={bi.quantity - bi.returned_quantity} value={returnQtys[bi.id] || 0} onChange={(e) => setReturnQtys(prev => ({ ...prev, [bi.id]: Number(e.target.value) }))} className="w-16 px-2 py-1 rounded border bg-white" />
                        </div>
                      ))}
                      <div className="grid grid-cols-2 gap-2">
                        <input value={returnReason} onChange={(e) => setReturnReason(e.target.value)} placeholder="Return reason *" className="px-2.5 py-1.5 rounded border bg-white" />
                        <select value={returnCondition} onChange={(e) => setReturnCondition(e.target.value as any)} className="px-2.5 py-1.5 rounded border bg-white">
                          <option value="GOOD">Good / Sealed</option><option value="OPENED">Opened</option><option value="DAMAGED">Damaged</option><option value="EXPIRED">Expired</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={submitReturn} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">Submit Return</button>
                        <button onClick={() => setSelectedBillForReturn(null)} className="px-3 py-1.5 rounded-lg border bg-white">Cancel</button>
                      </div>
                    </div>
                  )}
                  <div className="space-y-2 text-xs">
                    {returns.map((r) => (
                      <div key={r.id} className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-rose-900">{r.return_number} (Bill {r.original_bill_number}) · Refund: Rs. {r.refund_amount}</p>
                          <p className="text-rose-700">{r.reason} · {r.condition} · <strong>{r.inspection_status}</strong> · {formatDateTime12h(r.created_at)}</p>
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
            )}

            {/* Cash & Account Ledger Modal */}
            {billingModal === 'ledger' && ledgerData && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg">Cash & Account Ledger</h2>
                    <button onClick={() => setBillingModal('none')} className="px-3 py-1 rounded-lg border text-xs">Close</button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><p className="text-[#718096]">Cash Balance</p><p className="text-base font-bold text-emerald-800">Rs. {ledgerData.cash.balance}</p></div>
                    <div className="p-3 rounded-xl bg-sky-50 border border-sky-200"><p className="text-[#718096]">Account Balance</p><p className="text-base font-bold text-sky-800">Rs. {ledgerData.account.balance}</p></div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><p className="text-[#718096]">Overall Balance</p><p className="text-base font-bold text-[#172B35]">Rs. {ledgerData.overall.balance}</p></div>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {ledgerData.entries?.map((e: any) => (
                      <div key={e.id} className="py-2 flex justify-between">
                        <span><strong>{e.channel}</strong> · {e.description} ({formatDateTime12h(e.created_at)})</span>
                        <span className={e.entry_type === 'ADDITION' ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>{e.entry_type === 'ADDITION' ? '+' : '-'} Rs. {e.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Daily Closing Modal */}
            {billingModal === 'daily_closing' && closingData && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg">Daily Closing ({closingData.today.closing_date})</h2>
                    <button onClick={() => setBillingModal('none')} className="px-3 py-1 rounded-lg border">Close</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-slate-50">Opening Cash: <strong>Rs. {closingData.today.opening_cash}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50">Expected Cash: <strong>Rs. {closingData.today.expected_cash}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50">Cash Additions: <strong>Rs. {closingData.today.cash_additions}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50">Account Balance: <strong>Rs. {closingData.today.account_balance}</strong></div>
                  </div>
                  <div className="space-y-2">
                    <input type="number" value={actualCashInput} onChange={(e) => setActualCashInput(e.target.value)} placeholder="Actual Physical Cash Counted (Rs.)" className="w-full px-3 py-2 rounded-xl border" />
                    <input value={closingNotes} onChange={(e) => setClosingNotes(e.target.value)} placeholder="Closing notes (optional)" className="w-full px-3 py-2 rounded-xl border" />
                    <button onClick={async () => {
                      try {
                        await apiClient.post('/sales/daily-closing/', { actual_cash: Number(actualCashInput || 0), notes: closingNotes });
                        showToast('Daily closing recorded.');
                        setActualCashInput(''); setClosingNotes('');
                        loadDailyClosing();
                      } catch { showToast('Failed to record daily closing.', 'error'); }
                    }} className="w-full py-2.5 rounded-xl bg-[#159B72] text-white font-semibold">Submit Daily Closing</button>
                  </div>
                </div>
              </div>
            )}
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
                <button onClick={() => setImportCsvOpen(true)} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold">Import CSV</button>
                <button onClick={() => downloadCsv('inventory')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Export CSV</button>
              </div>
            </div>

                        {overview?.period && (
              <div className="px-4 py-2.5 rounded-xl bg-[#F0FDF8] border border-[#159B72]/20 text-xs font-semibold text-[#087653] flex items-center justify-between">
                <span>Showing {period.toUpperCase()} records: {overview.period.start_date} to {overview.period.end_date}</span>
                <span>Low Stock: {overview.stock.low_stock_count} · Out of Stock: {overview.stock.out_of_stock_count} · Expiring Soon: {overview.stock.expiring_soon_count}</span>
              </div>
            )}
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
                        <span className="font-semibold">{m.qty_sold} sold Â· Rs. {m.revenue}</span>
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
                    <p className="font-bold text-sm">Order #{o.order_number || o.id} Â· Rs. {o.total_amount}</p>
                    <p className="text-xs text-[#718096]">{o.customer_name || o.customer_email} Â· {o.fulfillment_type} Â· Status: <strong>{o.status}</strong></p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['ACCEPT', 'PREPARE', 'READY', 'COMPLETE', 'CANCEL'].map((st) => (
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
                {[
                  { key: 'medicines', label: 'All Medicines' },
                  { key: 'purchases', label: 'Batches & Purchases' },
                  { key: 'expiry', label: 'Expiry' },
                  { key: 'history', label: 'Stock History' },
                  { key: 'suppliers', label: 'Suppliers' },
                ].map((st) => (
                  <button key={st.key} onClick={() => setInvSubTab(st.key as any)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${invSubTab === st.key ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-200'}`}>{st.label}</button>
                ))}
                <button onClick={() => setImportCsvOpen(true)} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold">Import CSV</button>
                <button onClick={() => downloadCsv(invSubTab === 'expiry' ? 'batches' : invSubTab === 'suppliers' ? 'suppliers' : invSubTab === 'purchases' ? 'purchases' : 'inventory')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Export CSV</button>
              </div>
            </div>

            {invSubTab === 'medicines' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => setShowAddMed(!showAddMed)} className="px-4 py-2 rounded-xl bg-[#159B72] text-white text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add Medicine</button>
                  <input value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Search name, formula, batch..." className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border bg-white text-xs" />
                  <select value={invStatusFilter} onChange={(e) => setInvStatusFilter(e.target.value as any)} className="px-3 py-2 rounded-xl border bg-white text-xs">
                    <option value="ALL">All Status</option>
                    <option value="IN_STOCK">In Stock</option>
                    <option value="LOW_STOCK">Low Stock</option>
                    <option value="OUT_OF_STOCK">Out of Stock</option>
                  </select>
                  <select value={invSort} onChange={(e) => setInvSort(e.target.value as any)} className="px-3 py-2 rounded-xl border bg-white text-xs">
                    <option value="NAME">Sort: Name</option>
                    <option value="MAX_FIRST">Stock: Maximum First</option>
                    <option value="MIN_FIRST">Stock: Minimum First</option>
                  </select>
                </div>

                {showAddMed && (
                  <form onSubmit={createMedicine} className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <input required value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} placeholder="Medicine Name *" className="px-3 py-2 rounded-xl border" />
                    <input value={newMed.generic_name} onChange={(e) => setNewMed({ ...newMed, generic_name: e.target.value })} placeholder="Formula (optional)" className="px-3 py-2 rounded-xl border" />
                    <input value={newMed.strength_value} onChange={(e) => setNewMed({ ...newMed, strength_value: e.target.value })} placeholder="Strength (optional)" className="px-3 py-2 rounded-xl border" />
                    <select value={newMed.strength_unit} onChange={(e) => setNewMed({ ...newMed, strength_unit: e.target.value })} className="px-3 py-2 rounded-xl border">
                      {['', 'mg', 'mcg', 'g', 'ml', 'L', 'IU', '%', 'mmol'].map((u) => <option key={u} value={u}>{u || 'N/A'}</option>)}
                    </select>
                    <input value={newMed.sale_unit_single} onChange={(e) => setNewMed({ ...newMed, sale_unit_single: e.target.value })} placeholder="Unit (e.g. Tablet)" className="px-3 py-2 rounded-xl border" />
                    <input type="number" value={newMed.price_single} onChange={(e) => setNewMed({ ...newMed, price_single: e.target.value })} placeholder="Selling Price *" className="px-3 py-2 rounded-xl border" />
                    <button type="submit" className="sm:col-span-3 py-2.5 rounded-xl bg-[#159B72] text-white font-semibold">Save Medicine</button>
                  </form>
                )}

                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[#718096] uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Name</th>
                        <th className="p-3">Formula</th>
                        <th className="p-3">Strength</th>
                        <th className="p-3">Batch</th>
                        <th className="p-3">Selling Price</th>
                        <th className="p-3">Expiry</th>
                        <th className="p-3">Total Quantity</th>
                        <th className="p-3">Show Price</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medicines
                        .filter((m) => {
                          const q = invSearch.trim().toLowerCase();
                          const avail = m.total_available_stock ?? 0;
                          const matchesQ = !q || (m.name || '').toLowerCase().includes(q) || (m.generic_name || '').toLowerCase().includes(q) || (m.batches || []).some((b: any) => (b.batch_number || '').toLowerCase().includes(q));
                          const matchesStatus =
                            invStatusFilter === 'ALL' ||
                            (invStatusFilter === 'IN_STOCK' && avail > 0) ||
                            (invStatusFilter === 'OUT_OF_STOCK' && avail <= 0) ||
                            (invStatusFilter === 'LOW_STOCK' && avail > 0 && avail <= (m.min_stock_alert || 10));
                          return matchesQ && matchesStatus;
                        })
                        .sort((a, b) => {
                          if (invSort === 'MAX_FIRST') return (b.total_available_stock ?? 0) - (a.total_available_stock ?? 0);
                          if (invSort === 'MIN_FIRST') return (a.total_available_stock ?? 0) - (b.total_available_stock ?? 0);
                          return (a.name || '').localeCompare(b.name || '');
                        })
                        .map((m, idx) => {
                          const avail = m.total_available_stock ?? 0;
                          const firstBatch = (m.batches || []).find((b: any) => b.is_active) || (m.batches || [])[0];
                          const statusLabel = avail <= 0 ? 'Out of Stock' : avail <= (m.min_stock_alert || 10) ? 'Low Stock' : 'In Stock';
                          return (
                            <tr key={m.id} className="hover:bg-[#F0FDF8]/50">
                              <td className="p-3 text-[#718096]">{idx + 1}</td>
                              <td className="p-3 font-bold text-[#172B35]">{m.name}</td>
                              <td className="p-3 text-[#718096]">{m.generic_name || 'N/A'}</td>
                              <td className="p-3">{m.strength || 'N/A'}</td>
                              <td className="p-3">{firstBatch?.batch_number || 'N/A'}</td>
                              <td className="p-3">{m.price_single ? `Rs.${m.price_single}` : (firstBatch?.selling_price ? `Rs.${firstBatch.selling_price}` : '—')}</td>
                              <td className="p-3">{firstBatch ? firstBatch.expiry_date : '—'}</td>
                              <td className="p-3 font-bold">{avail} {m.stock_unit || ''}</td>
                              <td className="p-3">
                                <input type="checkbox" checked={m.show_price_online !== false} onChange={async () => { await apiClient.patch(`/inventory/medicines/${m.id}/`, { show_price_online: !(m.show_price_online !== false) }); loadMedicines(); }} />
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
                        <input value={editingMed.generic_name || ''} onChange={(e) => setEditingMed({ ...editingMed, generic_name: e.target.value })} placeholder="Formula" className="px-3 py-2 rounded-xl border" />
                        <input value={editingMed.strength || ''} onChange={(e) => setEditingMed({ ...editingMed, strength: e.target.value })} placeholder="Strength" className="px-3 py-2 rounded-xl border" />
                        <input type="number" value={editingMed.price_single ?? ''} onChange={(e) => setEditingMed({ ...editingMed, price_single: e.target.value || null })} placeholder="Selling Price" className="px-3 py-2 rounded-xl border" />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setEditingMed(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
                        <button onClick={async () => {
                          try {
                            await apiClient.patch(`/inventory/medicines/${editingMed.id}/`, {
                              name: editingMed.name, generic_name: editingMed.generic_name,
                              strength: editingMed.strength, price_single: editingMed.price_single,
                            });
                            showToast('Record updated successfully.');
                            setEditingMed(null);
                            loadMedicines();
                          } catch { showToast('Failed to save changes. Please try again.', 'error'); }
                        }} className="px-4 py-2 rounded-xl bg-[#159B72] text-white font-semibold">Save Changes</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {invSubTab === 'expiry' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {(['ALL', '30', '60', '90', 'EXPIRED'] as const).map((ef) => (
                    <button key={ef} onClick={() => setExpiryFilter(ef)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${expiryFilter === ef ? 'bg-[#159B72] text-white' : 'bg-white border border-slate-200'}`}>
                      {ef === 'ALL' ? 'All' : ef === 'EXPIRED' ? 'Expired' : `${ef} Days`}
                    </button>
                  ))}
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[#718096] uppercase border-b border-slate-200">
                      <tr><th className="p-3">#</th><th className="p-3">Medicine</th><th className="p-3">Batch</th><th className="p-3">Expiry Date</th><th className="p-3">Remaining Qty</th><th className="p-3">Purchase Cost</th><th className="p-3">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medicines
                        .flatMap((m) => (m.batches || []).filter((b: any) => b.available_stock > 0).map((b: any) => ({ ...b, medicine_name: m.name })))
                        .filter((b) => {
                          const days = Math.ceil((new Date(b.expiry_date).getTime() - Date.now()) / 86400000);
                          if (expiryFilter === 'EXPIRED') return days < 0;
                          if (expiryFilter === '30') return days >= 0 && days <= 30;
                          if (expiryFilter === '60') return days >= 0 && days <= 60;
                          if (expiryFilter === '90') return days >= 0 && days <= 90;
                          return true;
                        })
                        .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime())
                        .map((b, i) => {
                          const days = Math.ceil((new Date(b.expiry_date).getTime() - Date.now()) / 86400000);
                          return (
                            <tr key={b.id} className="hover:bg-[#F0FDF8]/50">
                              <td className="p-3">{i + 1}</td>
                              <td className="p-3 font-bold">{b.medicine_name}</td>
                              <td className="p-3">{b.batch_number}</td>
                              <td className="p-3">{b.expiry_date}</td>
                              <td className="p-3 font-bold">{b.available_stock}</td>
                              <td className="p-3">Rs. {b.purchase_price}</td>
                              <td className="p-3"><span className={`px-2 py-0.5 rounded-full font-semibold ${days < 0 ? 'bg-rose-50 text-rose-700' : days <= 30 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{days < 0 ? 'Expired' : `${days}d left`}</span></td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

                        {invSubTab === ('history' as any) && (
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[#718096] uppercase border-b border-slate-200">
                    <tr><th className="p-3">Date/Time</th><th className="p-3">Medicine / Batch</th><th className="p-3">Type</th><th className="p-3">Change</th><th className="p-3">Balance After</th><th className="p-3">Reference / Notes</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((mv) => (
                      <tr key={mv.id} className="hover:bg-[#F0FDF8]/50">
                        <td className="p-3 text-[#718096]">{formatDateTime12h(mv.created_at)}</td>
                        <td className="p-3 font-bold">{mv.medicine_name || 'Medicine'} ({mv.batch_number || '—'})</td>
                        <td className="p-3">{mv.movement_type}</td>
                        <td className={`p-3 font-bold ${mv.quantity >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{mv.quantity >= 0 ? `+${mv.quantity}` : mv.quantity}</td>
                        <td className="p-3 font-semibold">{mv.balance_after}</td>
                        <td className="p-3 text-[#718096]">{mv.reference_id} {mv.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {importCsvOpen && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base">Import Medicines CSV</h3>
                    <button onClick={() => {
                      const blob = new Blob(['name,generic_name,strength,stock_unit,price_single,show_price_online\nPanadol,Paracetamol,500mg,Tablet,10,true\n'], { type: 'text/csv' });
                      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'medicines_template.csv'; a.click();
                    }} className="px-3 py-1 rounded-lg border text-xs font-semibold">Download Template</button>
                  </div>
                  <input type="file" accept=".csv" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = String(reader.result || '').trim();
                      const lines = text.split(/\r?\n/).slice(1).filter(Boolean);
                      setCsvRows(lines.map((ln) => {
                        const [name, generic_name, strength, stock_unit, price_single, show_price_online] = ln.split(',').map(s => s?.trim() || '');
                        return { name, generic_name, strength, stock_unit: stock_unit || 'Tablet', price_single: price_single || null, show_price_online: show_price_online !== 'false' };
                      }));
                    };
                    reader.readAsText(file);
                  }} className="w-full" />
                  {csvRows.length > 0 && <p className="text-[#087653] font-semibold">Ready to import {csvRows.length} rows.</p>}
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { setImportCsvOpen(false); setCsvRows([]); }} className="px-4 py-2 rounded-xl border">Cancel</button>
                    <button onClick={async () => {
                      let ok = 0;
                      for (const r of csvRows) {
                        if (!r.name) continue;
                        try { await apiClient.post('/inventory/medicines/', r); ok++; } catch { /* skip */ }
                      }
                      showToast(`Imported ${ok} medicines.`);
                      setImportCsvOpen(false); setCsvRows([]); loadMedicines();
                    }} className="px-4 py-2 rounded-xl bg-[#159B72] text-white font-semibold">Import</button>
                  </div>
                </div>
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
                  <h2 className="font-bold text-base">Add Staff Account</h2>
                  <div className="grid grid-cols-2 gap-2">
                    <input required value={newEmp.first_name} onChange={(e) => setNewEmp({ ...newEmp, first_name: e.target.value })} placeholder="First Name *" className="px-3 py-2 rounded-xl border" />
                    <input value={newEmp.last_name} onChange={(e) => setNewEmp({ ...newEmp, last_name: e.target.value })} placeholder="Last Name (optional)" className="px-3 py-2 rounded-xl border" />
                    <input required type="email" value={newEmp.email} onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })} placeholder="Email *" className="px-3 py-2 rounded-xl border" />
                    <div className="relative">
                      <input required type={showNewEmpPw ? 'text' : 'password'} value={newEmp.password} onChange={(e) => setNewEmp({ ...newEmp, password: e.target.value })} placeholder="Password *" className="w-full px-3 py-2 pr-9 rounded-xl border" />
                      <button type="button" onClick={() => setShowNewEmpPw(!showNewEmpPw)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                        {showNewEmpPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <input required value={newEmp.role_name} onChange={(e) => setNewEmp({ ...newEmp, role_name: e.target.value })} placeholder="Role Name * (e.g. Cashier, Pharmacist)" className="w-full px-3 py-2 rounded-xl border" />
                  <div className="flex flex-wrap gap-1.5">
                    {['Manager', 'Pharmacist', 'Cashier', 'Inventory Manager', 'Sales Assistant', 'Custom Role'].map((sug) => (
                      <button key={sug} type="button" onClick={() => setNewEmp({ ...newEmp, role_name: sug })} className="px-2.5 py-1 rounded-full bg-[#F0FDF8] text-[#087653] border border-[#159B72]/20 hover:bg-[#159B72] hover:text-white transition">
                        {sug}
                      </button>
                    ))}
                  </div>
                  <select value={newEmp.role_id} onChange={(e) => setNewEmp({ ...newEmp, role_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border">
                    <option value="">Assign Saved Role Permissions (optional)</option>
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#159B72] text-white font-semibold">Add Staff Account</button>
                </form>

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (selectedRoleId) {
                    try {
                      await apiClient.patch(`/pharmacies/roles/${selectedRoleId}/`, newRole);
                      showToast('Role updated.');
                      loadStaffAndRoles();
                    } catch (err: any) { showToast(err?.response?.data?.detail || 'Failed to update role.', 'error'); }
                  } else {
                    createRole(e);
                  }
                }} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-base">Select Roles</h2>
                    <select value={selectedRoleId} onChange={(e) => {
                      const rid = e.target.value;
                      setSelectedRoleId(rid);
                      const found = roles.find((r) => String(r.id) === rid);
                      if (found) setNewRole({ ...newRole, ...found });
                      else setNewRole({ ...newRole, name: '' });
                    }} className="px-2.5 py-1.5 rounded-lg border">
                      <option value="">+ New Custom Role</option>
                      {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                  <input required value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} placeholder="Role Name *" className="w-full px-3 py-2 rounded-xl border" />
                  <div className="grid grid-cols-2 gap-2">
                    {(['can_process_sales', 'can_apply_discounts', 'can_process_returns', 'can_approve_restock', 'can_manage_inventory', 'can_manage_orders', 'can_view_reports', 'can_export_reports', 'can_manage_suppliers', 'can_manage_purchases', 'can_manage_employees', 'can_manage_settings'] as const).map((perm) => (
                      <label key={perm} className="flex items-center gap-2">
                        <input type="checkbox" checked={Boolean((newRole as any)[perm])} onChange={(e) => setNewRole({ ...newRole, [perm]: e.target.checked })} />
                        <span className="capitalize">{perm.replace('can_', '').replace(/_/g, ' ')}</span>
                      </label>
                    ))}
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#12A89A] text-white font-semibold">
                    {selectedRoleId ? 'Update Selected Role' : 'Save Custom Role'}
                  </button>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[#718096] uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Staff Member</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Account</th>
                    <th className="p-3">Session</th>
                    <th className="p-3">Last Login</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-[#F0FDF8]/50">
                      <td className="p-3">
                        <p className="font-bold text-[#172B35]">{emp.first_name} {emp.last_name}</p>
                        <p className="text-[#718096]">{emp.email}</p>
                      </td>
                      <td className="p-3 font-semibold">{emp.role_name || emp.role?.name || 'Staff'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${emp.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {emp.is_active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1 font-semibold ${emp.last_login ? 'text-emerald-700' : 'text-slate-500'}`}>
                          <span className={`w-2 h-2 rounded-full ${emp.last_login ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          {emp.last_login ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="p-3 text-[#718096]">{formatDateTime12h(emp.last_login)}</td>
                      <td className="p-3 flex flex-wrap gap-1.5">
                        {isOwner && (
                          <>
                            <button onClick={() => setEditingEmp({ ...emp })} className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">Edit</button>
                            <button onClick={() => { setResetPwEmp(emp); setResetPwVal(''); setResetPwConfirm(''); setShowResetPw(false); setShowResetPwConfirm(false); }} className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">Reset PW</button>
                            <button onClick={async () => {
                              try {
                                await apiClient.post(`/pharmacies/employees/${emp.id}/status/`, { is_active: !emp.is_active });
                                showToast(`Account ${emp.is_active ? 'deactivated' : 'activated'}.`);
                                loadStaffAndRoles();
                              } catch { showToast('Status update failed.', 'error'); }
                            }} className="px-2.5 py-1 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50">
                              {emp.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button onClick={async () => {
                              if (!window.confirm(`Permanently delete ${emp.email}? Historical bills and audit logs will be preserved.`)) return;
                              try {
                                await apiClient.delete(`/pharmacies/employees/${emp.id}/`);
                                showToast('Employee account deleted.');
                                loadStaffAndRoles();
                              } catch { showToast('Delete failed.', 'error'); }
                            }} className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50">Delete</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {editingEmp && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-3 text-xs">
                  <h3 className="font-bold text-base">Edit Staff & Permissions: {editingEmp.email}</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={editingEmp.first_name || ''} onChange={(e) => setEditingEmp({ ...editingEmp, first_name: e.target.value })} placeholder="First Name" className="px-3 py-2 rounded-xl border" />
                    <input value={editingEmp.last_name || ''} onChange={(e) => setEditingEmp({ ...editingEmp, last_name: e.target.value })} placeholder="Last Name" className="px-3 py-2 rounded-xl border" />
                  </div>
                  <input value={editingEmp.email || ''} onChange={(e) => setEditingEmp({ ...editingEmp, email: e.target.value })} placeholder="Email" className="w-full px-3 py-2 rounded-xl border" />
                  <input value={editingEmp.role_name || ''} onChange={(e) => setEditingEmp({ ...editingEmp, role_name: e.target.value })} placeholder="Role Name" className="w-full px-3 py-2 rounded-xl border" />
                  <div className="pt-2 border-t border-slate-100">
                    <p className="font-semibold mb-2">Individual Account Permissions</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(['can_process_sales', 'can_apply_discounts', 'can_manage_inventory', 'can_inward_stock', 'can_outward_stock', 'can_view_reports', 'can_manage_orders', 'can_confirm_phone_orders', 'can_manage_employees', 'can_manage_settings'] as const).map((perm) => (
                        <label key={perm} className="flex items-center gap-2">
                          <input type="checkbox" checked={Boolean(editingEmp[perm])} onChange={(e) => setEditingEmp({ ...editingEmp, [perm]: e.target.checked })} />
                          <span className="capitalize">{perm.replace('can_', '').replace(/_/g, ' ')}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={() => setEditingEmp(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
                    <button onClick={async () => {
                      try {
                        await apiClient.patch(`/pharmacies/employees/${editingEmp.id}/`, {
                          first_name: editingEmp.first_name, last_name: editingEmp.last_name,
                          email: editingEmp.email, role_name: editingEmp.role_name,
                          can_process_sales: Boolean(editingEmp.can_process_sales),
                          can_apply_discounts: Boolean(editingEmp.can_apply_discounts),
                          can_manage_inventory: Boolean(editingEmp.can_manage_inventory),
                          can_inward_stock: Boolean(editingEmp.can_inward_stock),
                          can_outward_stock: Boolean(editingEmp.can_outward_stock),
                          can_view_reports: Boolean(editingEmp.can_view_reports),
                          can_manage_orders: Boolean(editingEmp.can_manage_orders),
                          can_confirm_phone_orders: Boolean(editingEmp.can_confirm_phone_orders),
                          can_manage_employees: Boolean(editingEmp.can_manage_employees),
                          can_manage_settings: Boolean(editingEmp.can_manage_settings),
                        });
                        showToast('Staff details & permissions updated.');
                        setEditingEmp(null);
                        loadStaffAndRoles();
                      } catch (err: any) { showToast(err?.response?.data?.detail || 'Update failed.', 'error'); }
                    }} className="px-4 py-2 rounded-xl bg-[#159B72] text-white font-semibold">Save</button>
                  </div>
                </div>
              </div>
            )}

            {resetPwEmp && (
              <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs">
                  <h3 className="font-bold text-base">Reset Password: {resetPwEmp.email}</h3>
                  <div className="relative">
                    <input type={showResetPw ? 'text' : 'password'} value={resetPwVal} onChange={(e) => setResetPwVal(e.target.value)} placeholder="New Password (min 8 chars)" className="w-full px-3 py-2.5 pr-9 rounded-xl border" />
                    <button type="button" onClick={() => setShowResetPw(!showResetPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                      {showResetPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="relative">
                    <input type={showResetPwConfirm ? 'text' : 'password'} value={resetPwConfirm} onChange={(e) => setResetPwConfirm(e.target.value)} placeholder="Confirm New Password" className="w-full px-3 py-2.5 pr-9 rounded-xl border" />
                    <button type="button" onClick={() => setShowResetPwConfirm(!showResetPwConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                      {showResetPwConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setResetPwEmp(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
                    <button onClick={async () => {
                      if (resetPwVal.length < 8) return showToast('Password must be at least 8 characters.', 'error');
                      if (resetPwVal !== resetPwConfirm) return showToast('Passwords do not match.', 'error');
                      try {
                        await apiClient.post(`/pharmacies/employees/${resetPwEmp.id}/reset-password/`, { new_password: resetPwVal });
                        showToast('Password reset successful.');
                        setResetPwEmp(null);
                      } catch (err: any) { showToast(err?.response?.data?.detail || 'Password reset failed.', 'error'); }
                    }} className="px-4 py-2 rounded-xl bg-[#159B72] text-white font-semibold">Save Password</button>
                  </div>
                </div>
              </div>
            )}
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
              <input type="checkbox" checked={pharmacy.allow_bill_discounts ?? true} onChange={(e) => setPharmacy({ ...pharmacy, allow_bill_discounts: e.target.checked })} />
              Allow discounts on Counter Billing
            </label>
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




