import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Shield, 
  Check, 
  X, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  Edit,
  History,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  Copy
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PharmacyEmployee } from '../types';

export const EmployeeManagement: React.FC = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<PharmacyEmployee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeSubTab, setActiveSubTab] = useState<'roster' | 'audit_log'>('roster');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editingEmployee, setEditingEmployee] = useState<PharmacyEmployee | null>(null);

  // Status & Feedback
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loadingAudit, setLoadingAudit] = useState<boolean>(false);
  const [auditFilter, setAuditFilter] = useState<string>('ALL');

  // Add Form State
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(true);
  const [newCanChangePassword, setNewCanChangePassword] = useState(true);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [permInventory, setPermInventory] = useState(true);
  const [permSales, setPermSales] = useState(true);
  const [permReports, setPermReports] = useState(false);
  const [permOrders, setPermOrders] = useState(true);
  const [permConfirmCalls, setPermConfirmCalls] = useState(true);
  const [selectedPresetRole, setSelectedPresetRole] = useState('CUSTOM');

  // Issued temporary credentials modal (shown once on creation or owner reset)
  const [issuedCreds, setIssuedCreds] = useState<{
    email: string;
    temporaryPassword: string;
    emailSent: boolean;
    title: string;
  } | null>(null);

  // Edit Form State
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRoleName, setEditRoleName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editCanChangePassword, setEditCanChangePassword] = useState(true);
  const [editPermInventory, setEditPermInventory] = useState(false);
  const [editPermSales, setEditPermSales] = useState(false);
  const [editPermReports, setEditPermReports] = useState(false);
  const [editPermOrders, setEditPermOrders] = useState(false);
  const [editPermConfirmCalls, setEditPermConfirmCalls] = useState(false);
  const [editIsActive, setEditIsActive] = useState(true);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    let pwd = '';
    for (let i = 0; i < 12; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(pwd);
    setShowNewPassword(true);
  };

  const applyRolePreset = (role: string, isEditing = false) => {
    let inv = false, sal = false, ord = false, rep = false, con = false, title = 'Custom Staff';

    if (role === 'MANAGER') {
      inv = true; sal = true; ord = true; rep = true; con = true;
      title = 'Operations Manager';
    } else if (role === 'PHARMACIST') {
      inv = true; sal = true; ord = true; rep = false; con = true;
      title = 'Licensed Pharmacist';
    } else if (role === 'CASHIER') {
      inv = false; sal = true; ord = false; rep = false; con = false;
      title = 'Counter Cashier';
    } else if (role === 'INVENTORY_MANAGER') {
      inv = true; sal = false; ord = false; rep = true; con = false;
      title = 'Inventory Controller';
    } else if (role === 'ORDER_HANDLER') {
      inv = false; sal = false; ord = true; rep = false; con = true;
      title = 'Order Dispatcher';
    }

    if (isEditing) {
      setEditRoleName(title);
      setEditPermInventory(inv);
      setEditPermSales(sal);
      setEditPermOrders(ord);
      setEditPermReports(rep);
      setEditPermConfirmCalls(con);
    } else {
      setSelectedPresetRole(role);
      setPermInventory(inv);
      setPermSales(sal);
      setPermOrders(ord);
      setPermReports(rep);
      setPermConfirmCalls(con);
    }
  };

  const isVerifiedPharmacy = user?.pharmacy?.is_verified;

  const fetchEmployees = async () => {
    if (!isVerifiedPharmacy) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<PharmacyEmployee[]>('/pharmacies/employees/');
      setEmployees(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load pharmacy employees.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setLoadingAudit(true);
      const res = await apiClient.get('/auth/audit-logs/');
      const results = res.data.results || res.data;
      if (Array.isArray(results)) {
        setAuditLogs(results);
      }
    } catch (err) {
      console.warn('Failed to load audit logs:', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    if (activeSubTab === 'audit_log') {
      fetchAuditLogs();
    }
  }, [isVerifiedPharmacy, activeSubTab]);

  const handleTogglePermission = async (employee: PharmacyEmployee, field: keyof PharmacyEmployee) => {
    try {
      const updatedValue = !employee[field];
      const res = await apiClient.patch(`/pharmacies/employees/${employee.id}/`, {
        [field]: updatedValue,
      });
      setEmployees(prev => prev.map(e => e.id === employee.id ? res.data : e));
      setSuccessMsg(`Updated permission '${String(field)}' for @${employee.username}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setError('Failed to update permission.');
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    let roleTitle = 'Custom Staff';
    if (selectedPresetRole === 'MANAGER') roleTitle = 'Operations Manager';
    else if (selectedPresetRole === 'PHARMACIST') roleTitle = 'Licensed Pharmacist';
    else if (selectedPresetRole === 'CASHIER') roleTitle = 'Counter Cashier';
    else if (selectedPresetRole === 'INVENTORY_MANAGER') roleTitle = 'Inventory Controller';
    else if (selectedPresetRole === 'ORDER_HANDLER') roleTitle = 'Order Dispatcher';

    try {
      const res = await apiClient.post('/pharmacies/employees/', {
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
        first_name: newFirstName.trim(),
        last_name: newLastName.trim(),
        phone_number: newPhone.trim(),
        role_name: roleTitle,
        can_manage_inventory: permInventory,
        can_process_sales: permSales,
        can_view_reports: permReports,
        can_manage_orders: permOrders,
        can_confirm_phone_orders: permConfirmCalls,
        can_change_password: newCanChangePassword,
      });
      setEmployees(prev => [res.data, ...prev]);
      setIsAddModalOpen(false);
      setIssuedCreds({
        email: res.data.email,
        temporaryPassword: res.data.temporary_password || newPassword,
        emailSent: Boolean(res.data.onboarding_email_sent),
        title: `Staff Account Created (${roleTitle})`,
      });
      setSuccessMsg(`Staff account for '${res.data.email}' created successfully.`);
      
      // Reset form
      setNewEmail('');
      setNewPassword('');
      setNewCanChangePassword(true);
      setNewFirstName('');
      setNewLastName('');
      setNewPhone('');
      setSelectedPresetRole('CUSTOM');
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Failed to create employee.';
      setError(msg || 'Failed to create employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (emp: PharmacyEmployee) => {
    setEditingEmployee(emp);
    setEditFirstName(emp.first_name || '');
    setEditLastName(emp.last_name || '');
    setEditPhone(emp.phone_number || '');
    setEditRoleName(emp.role_name || 'Staff');
    setEditPassword('');
    setEditPermInventory(emp.can_manage_inventory);
    setEditPermSales(emp.can_process_sales);
    setEditPermReports(emp.can_view_reports);
    setEditPermOrders(emp.can_manage_orders);
    setEditPermConfirmCalls(emp.can_confirm_phone_orders || false);
    setEditCanChangePassword(emp.can_change_password !== false);
    setEditIsActive(emp.is_active);
    setIsEditModalOpen(true);
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload: any = {
        first_name: editFirstName.trim(),
        last_name: editLastName.trim(),
        phone_number: editPhone.trim(),
        role_name: editRoleName.trim(),
        can_manage_inventory: editPermInventory,
        can_process_sales: editPermSales,
        can_view_reports: editPermReports,
        can_manage_orders: editPermOrders,
        can_confirm_phone_orders: editPermConfirmCalls,
        can_change_password: editCanChangePassword,
        is_active: editIsActive,
      };
      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }

      const res = await apiClient.patch(`/pharmacies/employees/${editingEmployee.id}/`, payload);
      setEmployees(prev => prev.map(e => e.id === editingEmployee.id ? res.data : e));
      setIsEditModalOpen(false);
      setEditingEmployee(null);
      setSuccessMsg(`Employee profile for '${res.data.username}' updated successfully.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Failed to update employee.';
      setError(msg || 'Failed to update employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActiveStatus = async (emp: PharmacyEmployee) => {
    const action = emp.is_active ? 'DEACTIVATE' : 'REACTIVATE';
    const label = emp.is_active ? 'deactivate' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${label} staff account '${emp.email}'?`)) return;
    try {
      const res = await apiClient.post(`/pharmacies/employees/${emp.id}/status/`, { action });
      setEmployees(prev => prev.map(e => e.id === emp.id ? res.data.employee : e));
      setSuccessMsg(res.data.message);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update staff account status.');
    }
  };

  const handleResetStaffCredentials = async (emp: PharmacyEmployee) => {
    if (!window.confirm(`Reset password for '${emp.email}' and send a credential reset email?`)) return;
    try {
      const res = await apiClient.post(`/pharmacies/employees/${emp.id}/reset-password/`);
      setEmployees(prev => prev.map(e => e.id === emp.id ? res.data.employee : e));
      setIssuedCreds({
        email: emp.email,
        temporaryPassword: res.data.temporary_password,
        emailSent: Boolean(res.data.email_sent),
        title: 'Staff Credentials Reset',
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to reset staff credentials.');
    }
  };

  const handleDeleteStaff = async (emp: PharmacyEmployee) => {
    if (!window.confirm(`Delete/archive staff account '${emp.email}'? They will no longer be able to sign in, while historical sales and orders remain preserved.`)) return;
    try {
      const res = await apiClient.post(`/pharmacies/employees/${emp.id}/status/`, {
        action: 'DELETE',
        confirm: true,
      });
      setEmployees(prev => prev.filter(e => e.id !== emp.id));
      setSuccessMsg(res.data.message);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to archive staff account.');
    }
  };

  if (!isVerifiedPharmacy) {
    return (
      <div className="bg-amber-50 rounded-2xl border border-amber-200 p-8 text-center space-y-3">
        <Shield className="w-12 h-12 text-amber-600 mx-auto" />
        <h3 className="text-lg font-bold text-amber-900">Pharmacy License Verification Pending</h3>
        <p className="text-sm text-amber-800 max-w-xl mx-auto leading-relaxed">
          Your pharmacy registration application is currently under review by the DispensaryCare Super Administrator.
          Subaccounts and employee RBAC management will activate once your drug license is approved.
        </p>
      </div>
    );
  }

  const activeEmployeesCount = employees.filter(e => e.is_active).length;
  const filteredAuditLogs = auditLogs.filter(log => {
    if (auditFilter === 'ALL') return true;
    return log.action?.includes(auditFilter) || log.target_type?.includes(auditFilter);
  });

  return (
    <div className="space-y-6">
      
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#087653] to-[#159B72] text-white flex items-center justify-center font-bold shadow-xs">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black text-[#172B35] tracking-tight">Staff & RBAC Delegation</h2>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#087653] border border-emerald-200">
                  {activeEmployeesCount} Active Staff
                </span>
              </div>
              <p className="text-xs text-[#718096]">
                Configure dedicated roles, assign granular permissions, and review security audit logs for <strong className="text-[#172B35]">{user?.pharmacy?.name}</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5 self-start sm:self-auto">
            <button
              onClick={() => { fetchEmployees(); if (activeSubTab === 'audit_log') fetchAuditLogs(); }}
              disabled={loading}
              className="p-2.5 text-[#718096] hover:text-[#172B35] bg-[#F7FAF9] border border-slate-200 rounded-xl hover:bg-slate-100 transition shadow-xs"
              title="Refresh Roster"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#159B72]' : ''}`} />
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Pharmacy Subaccount</span>
            </button>
          </div>
        </div>

        {/* View Switcher Tabs (Flex-wrap, zero horizontal scroll) */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('roster')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 ${
              activeSubTab === 'roster' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Employee Subaccounts Roster ({employees.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('audit_log')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 ${
              activeSubTab === 'audit_log' ? 'bg-[#172B35] text-white font-bold' : 'text-[#718096] hover:bg-slate-100'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Activity Audit Log</span>
          </button>
        </div>
      </div>

      {/* Alert Messages */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center space-x-2 shadow-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-[#087653] rounded-2xl text-xs flex items-center space-x-2 shadow-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* SUB-TAB 1: EMPLOYEE ROSTER */}
      {activeSubTab === 'roster' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-[#718096] text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#159B72] mb-2" />
              Loading pharmacy staff roster...
            </div>
          ) : employees.length === 0 ? (
            <div className="p-12 text-center text-[#718096] space-y-3">
              <Users className="w-12 h-12 text-slate-300 mx-auto" />
              <h4 className="font-bold text-[#172B35] text-sm">No Employee Subaccounts Created Yet</h4>
              <p className="text-xs text-[#718096] max-w-sm mx-auto">
                Delegate counter operations to your staff by creating subaccounts for Cashiers, Pharmacists, Inventory Controllers, and Order Handlers.
              </p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="mt-2 px-4 py-2 bg-[#159B72] text-white rounded-xl text-xs font-bold"
              >
                + Create First Staff Account
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              
              {/* Responsive Cards for each employee */}
              {employees.map((emp) => (
                <div key={emp.id} className="p-4 sm:p-5 hover:bg-[#F7FAF9]/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  
                  {/* Left: User Identity & Role Badge */}
                  <div className="space-y-1.5 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-sm text-[#172B35]">
                        {emp.first_name || emp.email} {emp.last_name || ''}
                      </span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        !emp.is_active || emp.account_status === 'DEACTIVATED'
                          ? 'bg-slate-100 text-slate-600'
                          : emp.account_status === 'PASSWORD_CHANGE_REQUIRED'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-[#087653] border border-emerald-200'
                      }`}>
                        {!emp.is_active || emp.account_status === 'DEACTIVATED'
                          ? 'Deactivated'
                          : emp.account_status === 'PASSWORD_CHANGE_REQUIRED'
                          ? 'Password Change Required'
                          : 'Active'}
                      </span>
                    </div>

                    <div className="text-xs text-[#718096] flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[#159B72]">{emp.email}</span>
                      {emp.can_change_password === false && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                          Password Locked
                        </span>
                      )}
                    </div>

                    {emp.phone_number && (
                      <div className="text-[11px] text-[#718096]">
                        Phone: <strong className="text-[#172B35]">{emp.phone_number}</strong>
                      </div>
                    )}

                    <div className="pt-1">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 inline-block">
                        Role: {emp.role_name || 'Staff Member'}
                      </span>
                    </div>
                  </div>

                  {/* Middle: Granular Permission Badges (Click to quick-toggle) */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      onClick={() => handleTogglePermission(emp, 'can_process_sales')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1 ${
                        emp.can_process_sales ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                      }`}
                      title="Toggle POS Billing Permission"
                    >
                      {emp.can_process_sales ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3" />}
                      <span>Counter POS</span>
                    </button>

                    <button
                      onClick={() => handleTogglePermission(emp, 'can_manage_inventory')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1 ${
                        emp.can_manage_inventory ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                      }`}
                      title="Toggle Inventory Management Permission"
                    >
                      {emp.can_manage_inventory ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3" />}
                      <span>Inventory & Stock</span>
                    </button>

                    <button
                      onClick={() => handleTogglePermission(emp, 'can_manage_orders')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1 ${
                        emp.can_manage_orders ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                      }`}
                      title="Toggle Order Packaging Permission"
                    >
                      {emp.can_manage_orders ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3" />}
                      <span>Orders Dispatch</span>
                    </button>

                    <button
                      onClick={() => handleTogglePermission(emp, 'can_confirm_phone_orders')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1 ${
                        emp.can_confirm_phone_orders ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-400'
                      }`}
                      title="Toggle Customer Phone Confirmation Permission"
                    >
                      {emp.can_confirm_phone_orders ? <Check className="w-3 h-3 text-amber-600" /> : <X className="w-3 h-3" />}
                      <span>Phone Confirmations</span>
                    </button>

                    <button
                      onClick={() => handleTogglePermission(emp, 'can_view_reports')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1 ${
                        emp.can_view_reports ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-slate-100 text-slate-400'
                      }`}
                      title="Toggle Financial P&L Access"
                    >
                      {emp.can_view_reports ? <Check className="w-3 h-3 text-purple-600" /> : <Lock className="w-3 h-3" />}
                      <span>P&L Reports</span>
                    </button>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => openEditModal(emp)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#172B35] hover:bg-slate-100 transition flex items-center space-x-1"
                    >
                      <Edit className="w-3.5 h-3.5 text-[#159B72]" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => handleResetStaffCredentials(emp)}
                      className="px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold transition flex items-center space-x-1"
                      title="Generate new temporary password and email staff"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Reset Password</span>
                    </button>

                    <button
                      onClick={() => handleToggleActiveStatus(emp)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 ${
                        emp.is_active 
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200' 
                          : 'bg-emerald-50 text-[#087653] hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      {emp.is_active ? <span>Deactivate</span> : <span>Reactivate</span>}
                    </button>

                    <button
                      onClick={() => handleDeleteStaff(emp)}
                      className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition"
                      title="Delete / Archive Staff Account"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>
              ))}

            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: ACTIVITY AUDIT LOG */}
      {activeSubTab === 'audit_log' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-[#172B35]">Pharmacy Staff Audit Trail</h3>
              <p className="text-xs text-[#718096]">Security and operational event log recording employee actions.</p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-[#718096]">Filter:</span>
              <select
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className="text-xs px-3 py-1.5 bg-[#F7FAF9] border border-slate-200 rounded-xl font-semibold"
              >
                <option value="ALL">All Event Types</option>
                <option value="EMPLOYEE">Staff Management (Created / Updated)</option>
                <option value="ORDER">Order Actions (Calls & Statuses)</option>
                <option value="STOCK">Stock & Batches</option>
                <option value="SALE">POS Sales</option>
              </select>
            </div>
          </div>

          {loadingAudit ? (
            <div className="p-8 text-center text-xs text-[#718096]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#159B72] mb-2" />
              Loading audit records...
            </div>
          ) : filteredAuditLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#718096]">
              No audit log entries matching filter "{auditFilter}".
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {filteredAuditLogs.map((log: any) => (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-[#172B35] font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100">
                        {log.action}
                      </span>
                      <span className="text-[11px] text-[#718096]">
                        Actor: <strong className="text-[#172B35]">@{log.username}</strong>
                      </span>
                      {log.target_type && (
                        <span className="text-[10px] text-slate-400">
                          Target: {log.target_type} #{log.target_id}
                        </span>
                      )}
                    </div>
                    {log.details && (
                      <div className="text-[11px] text-[#718096]">
                        {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                      </div>
                    )}
                  </div>

                  <div className="text-right text-[11px] text-[#718096] shrink-0">
                    <div>{new Date(log.created_at).toLocaleDateString()} {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    {log.ip_address && <span className="text-[10px] font-mono text-slate-400">IP: {log.ip_address}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 1. ADD EMPLOYEE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#172B35] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-black tracking-tight">Create Pharmacy Subaccount</h3>
                <p className="text-xs text-slate-300">Issue dedicated credentials with RBAC role preset</p>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="p-6 space-y-4">
              {/* Role Preset Selector */}
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Predefined Role Preset *</label>
                <select
                  value={selectedPresetRole}
                  onChange={(e) => applyRolePreset(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72] font-semibold cursor-pointer"
                >
                  <option value="CUSTOM">Custom Role (Select individual permissions below)</option>
                  <option value="MANAGER">Manager / In-Charge (Full operations, reports & calls)</option>
                  <option value="PHARMACIST">Pharmacist / Dispenser (Inventory, POS, orders & calls)</option>
                  <option value="CASHIER">Cashier / POS Operator (Fast counter sales checkout)</option>
                  <option value="INVENTORY_MANAGER">Inventory Manager (Stock batches, expiry alerts & suppliers)</option>
                  <option value="ORDER_HANDLER">Order Handler (Phone verification calls & packaging)</option>
                </select>
                <span className="text-[10px] text-[#718096] mt-1 block">
                  Selecting a role auto-configures recommended permissions below.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Staff Login Email *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="staff@pharmacy.com"
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#172B35]">Temporary Password *</label>
                  <button
                    type="button"
                    onClick={generateTempPassword}
                    className="text-[11px] font-bold text-[#159B72] hover:underline"
                  >
                    Generate Secure Password
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 characters (visible so you can share it)"
                    className="w-full text-xs px-3.5 py-2 pr-9 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72] font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    aria-label="Toggle temporary password visibility"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-[#718096] mt-1">
                  Staff will sign in using their <strong>Email Address</strong> and this password. An onboarding email is also sent automatically.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">First Name</label>
                  <input
                    type="text"
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    placeholder="Ali"
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Last Name</label>
                  <input
                    type="text"
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    placeholder="Ahmad"
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#159B72]"
                  />
                </div>
              </div>

              {/* Granular Permission Toggles */}
              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                <span className="font-bold text-[#172B35] block">Granted Permissions:</span>
                
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permSales}
                    onChange={(e) => setPermSales(e.target.checked)}
                    className="rounded text-[#159B72] focus:ring-[#159B72]"
                  />
                  <span className="text-[#172B35]">Counter POS Sales (Process walk-in sales & returns)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permInventory}
                    onChange={(e) => setPermInventory(e.target.checked)}
                    className="rounded text-[#159B72] focus:ring-[#159B72]"
                  />
                  <span className="text-[#172B35]">Inventory Management (Add & update stock/batches)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permOrders}
                    onChange={(e) => setPermOrders(e.target.checked)}
                    className="rounded text-[#159B72] focus:ring-[#159B72]"
                  />
                  <span className="text-[#172B35]">Marketplace Orders (Accept and pack online orders)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer text-amber-900 font-semibold">
                  <input
                    type="checkbox"
                    checked={permConfirmCalls}
                    onChange={(e) => setPermConfirmCalls(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span>Phone Confirmation Calls (Customer verification calls & atomic stock reservation)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer text-purple-900 font-semibold">
                  <input
                    type="checkbox"
                    checked={permReports}
                    onChange={(e) => setPermReports(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Financial Reports (P&L, gross margins, and expense records)</span>
                </label>

                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-[#172B35] mb-1.5">Staff Password Permission</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewCanChangePassword(true)}
                      className={`px-3 py-2 rounded-xl border text-left text-[11px] font-semibold transition ${
                        newCanChangePassword
                          ? 'bg-[#F0FDF8] border-[#159B72] text-[#087653]'
                          : 'bg-slate-50 border-slate-200 text-[#718096]'
                      }`}
                    >
                      Allow staff to change password
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewCanChangePassword(false)}
                      className={`px-3 py-2 rounded-xl border text-left text-[11px] font-semibold transition ${
                        !newCanChangePassword
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'bg-slate-50 border-slate-200 text-[#718096]'
                      }`}
                    >
                      Do not allow password change
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#718096] hover:bg-slate-100 rounded-xl transition font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Save Subaccount'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 2. EDIT EMPLOYEE MODAL */}
      {isEditModalOpen && editingEmployee && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#172B35] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-black tracking-tight">Edit Subaccount: @{editingEmployee.username}</h3>
                <p className="text-xs text-slate-300">Modify details, adjust RBAC permissions, or reset password</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEmployee} className="p-6 space-y-4">
              
              {/* Quick Preset Selector for Edit */}
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Apply Role Preset</label>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {['MANAGER', 'PHARMACIST', 'CASHIER', 'INVENTORY_MANAGER', 'ORDER_HANDLER'].map(code => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => applyRolePreset(code, true)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#159B72] hover:text-white text-[#718096] font-semibold text-[11px] transition"
                    >
                      Preset: {code.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">First Name</label>
                  <input
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Last Name</label>
                  <input
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Role Title / Designation</label>
                  <input
                    type="text"
                    value={editRoleName}
                    onChange={(e) => setEditRoleName(e.target.value)}
                    placeholder="e.g. Senior Cashier"
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B35] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white"
                  />
                </div>
              </div>

              {/* Reset Password */}
              <div>
                <label className="block text-xs font-bold text-[#172B35] mb-1">Reset Password (leave empty to keep current)</label>
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F7FAF9] focus:bg-white"
                />
              </div>

              {/* Status & Password Permission Toggles */}
              <div className="space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-bold text-[#172B35]">
                  <input
                    type="checkbox"
                    checked={editIsActive}
                    onChange={(e) => setEditIsActive(e.target.checked)}
                    className="rounded text-[#159B72]"
                  />
                  <span>Account Active & Permitted to Sign In</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer text-xs font-bold text-[#172B35]">
                  <input
                    type="checkbox"
                    checked={editCanChangePassword}
                    onChange={(e) => setEditCanChangePassword(e.target.checked)}
                    className="rounded text-[#159B72]"
                  />
                  <span>Allow Staff Member to Change Their Own Password</span>
                </label>
              </div>

              {/* Permissions */}
              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                <span className="font-bold text-[#172B35] block">Assigned Permissions:</span>
                
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPermSales}
                    onChange={(e) => setEditPermSales(e.target.checked)}
                    className="rounded text-[#159B72]"
                  />
                  <span className="text-[#172B35]">Counter POS Sales</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPermInventory}
                    onChange={(e) => setEditPermInventory(e.target.checked)}
                    className="rounded text-[#159B72]"
                  />
                  <span className="text-[#172B35]">Inventory Management</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPermOrders}
                    onChange={(e) => setEditPermOrders(e.target.checked)}
                    className="rounded text-[#159B72]"
                  />
                  <span className="text-[#172B35]">Marketplace Orders Packaging</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer text-amber-900 font-semibold">
                  <input
                    type="checkbox"
                    checked={editPermConfirmCalls}
                    onChange={(e) => setEditPermConfirmCalls(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span>Phone Confirmation Calls</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer text-purple-900 font-semibold">
                  <input
                    type="checkbox"
                    checked={editPermReports}
                    onChange={(e) => setEditPermReports(e.target.checked)}
                    className="rounded text-purple-600"
                  />
                  <span>Financial Reports & P&L</span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#718096] hover:bg-slate-100 rounded-xl transition font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Update Subaccount'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 3. ONE-TIME ISSUED CREDENTIALS MODAL */}
      {issuedCreds && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
            <div className="bg-[#172B35] px-6 py-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#159B72]" />
                <h3 className="text-base font-black">{issuedCreds.title}</h3>
              </div>
              <button onClick={() => setIssuedCreds(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <p className="text-[#718096] leading-relaxed">
                Share these login credentials with your staff member. For security, this temporary password is only shown once and cannot be retrieved later.
              </p>

              <div className="bg-[#F0FDF8] border border-[#159B72]/25 rounded-2xl p-4 space-y-2.5">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#087653] block">Login Email</span>
                  <span className="font-bold text-sm text-[#172B35]">{issuedCreds.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#159B72]/15">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#087653] block">Temporary Password</span>
                    <span className="font-mono font-bold text-sm text-[#172B35] select-all">{issuedCreds.temporaryPassword}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(issuedCreds.temporaryPassword)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#159B72] text-[11px] font-bold text-[#172B35] flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#159B72]" />
                    Copy
                  </button>
                </div>
              </div>

              <div className={`p-3 rounded-xl text-[11px] flex items-center gap-2 ${
                issuedCreds.emailSent ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}>
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>
                  {issuedCreds.emailSent
                    ? 'An onboarding email with portal instructions has been sent to the staff member.'
                    : 'Onboarding email could not be delivered right now. Please share these credentials directly.'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIssuedCreds(null)}
                className="w-full py-2.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white font-bold text-xs transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
