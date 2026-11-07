import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Shield, Check, X, RefreshCw, AlertCircle, Trash2, CheckCircle } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PharmacyEmployee } from '../types';

export const EmployeeManagement: React.FC = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<PharmacyEmployee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New Employee Form State
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [permInventory, setPermInventory] = useState(true);
  const [permSales, setPermSales] = useState(true);
  const [permReports, setPermReports] = useState(false); // Restricted by default
  const [permOrders, setPermOrders] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  useEffect(() => {
    fetchEmployees();
  }, [isVerifiedPharmacy]);

  const handleTogglePermission = async (employee: PharmacyEmployee, field: keyof PharmacyEmployee) => {
    try {
      const updatedValue = !employee[field];
      const res = await apiClient.patch(`/pharmacies/employees/${employee.id}/`, {
        [field]: updatedValue,
      });
      setEmployees(prev => prev.map(e => e.id === employee.id ? res.data : e));
      setSuccessMsg(`Updated permission '${String(field)}' for ${employee.username}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setError('Failed to update permission.');
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient.post('/pharmacies/employees/', {
        username: newUsername,
        email: newEmail,
        password: newPassword,
        first_name: newFirstName,
        last_name: newLastName,
        phone_number: newPhone,
        can_manage_inventory: permInventory,
        can_process_sales: permSales,
        can_view_reports: permReports,
        can_manage_orders: permOrders,
      });
      setEmployees(prev => [res.data, ...prev]);
      setIsAddModalOpen(false);
      setSuccessMsg(`Employee account for '${newUsername}' created successfully.`);
      // Reset form
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewFirstName('');
      setNewLastName('');
      setNewPhone('');
      setPermReports(false);
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Failed to create employee.';
      setError(msg || 'Failed to create employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (id: number, username: string) => {
    if (!window.confirm(`Are you sure you want to deactivate employee '${username}'?`)) return;
    try {
      await apiClient.delete(`/pharmacies/employees/${id}/`);
      setEmployees(prev => prev.map(e => e.id === id ? { ...e, is_active: false } : e));
      setSuccessMsg(`Employee '${username}' has been deactivated.`);
    } catch (err) {
      setError('Failed to deactivate employee.');
    }
  };

  if (!isVerifiedPharmacy) {
    return (
      <div className="bg-amber-50 rounded-2xl border border-amber-200 p-8 text-center space-y-3">
        <Shield className="w-12 h-12 text-amber-600 mx-auto" />
        <h3 className="text-lg font-bold text-amber-900">Pharmacy Verification Pending</h3>
        <p className="text-sm text-amber-800 max-w-xl mx-auto leading-relaxed">
          Your pharmacy registration application is currently under review by the DispensaryCare Super Administrator.
          Staff accounts and employee permission management will become active once your drug license is approved.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-sky-100 text-sky-700 rounded-xl font-bold">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Pharmacy Staff & Permission Controls</h2>
              <p className="text-xs text-slate-500">{user?.pharmacy?.name} • Role-Based Staff Delegation</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchEmployees}
            disabled={loading}
            className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl shadow-md transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Pharmacy Employee</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Employees Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-600 mb-2" />
            Loading pharmacy employee roster...
          </div>
        ) : employees.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="font-semibold text-slate-700 text-sm">No Employees Registered Yet</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Add pharmacy staff members like sales counter cashiers, pharmacists, and delivery coordinators with restricted permissions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Staff Member</th>
                  <th className="py-3.5 px-4 text-center">Manage Inventory</th>
                  <th className="py-3.5 px-4 text-center">Counter POS Sales</th>
                  <th className="py-3.5 px-4 text-center">Financial Reports</th>
                  <th className="py-3.5 px-4 text-center">Manage Orders</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70 transition">
                    
                    {/* User info */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{emp.first_name || emp.username} {emp.last_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">@{emp.username} • {emp.email}</div>
                      {emp.phone_number && <div className="text-[11px] text-slate-400">{emp.phone_number}</div>}
                    </td>

                    {/* Permission: Inventory */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePermission(emp, 'can_manage_inventory')}
                        className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                          emp.can_manage_inventory ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                        }`}
                        title="Click to toggle permission"
                      >
                        {emp.can_manage_inventory ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                        <span>Inventory</span>
                      </button>
                    </td>

                    {/* Permission: Sales */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePermission(emp, 'can_process_sales')}
                        className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                          emp.can_process_sales ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                        }`}
                        title="Click to toggle permission"
                      >
                        {emp.can_process_sales ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                        <span>POS Sales</span>
                      </button>
                    </td>

                    {/* Permission: Reports (Sensitive) */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePermission(emp, 'can_view_reports')}
                        className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                          emp.can_view_reports ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-slate-100 text-slate-400'
                        }`}
                        title="Click to toggle permission"
                      >
                        {emp.can_view_reports ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                        <span>Financial P&L</span>
                      </button>
                    </td>

                    {/* Permission: Orders */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePermission(emp, 'can_manage_orders')}
                        className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                          emp.can_manage_orders ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                        }`}
                        title="Click to toggle permission"
                      >
                        {emp.can_manage_orders ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                        <span>Orders</span>
                      </button>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        emp.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {emp.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      {emp.is_active && (
                        <button
                          onClick={() => handleDeactivate(emp.id, emp.username)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                          title="Deactivate Employee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Employee Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-slate-900 px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Add Pharmacy Employee</h3>
                <p className="text-xs text-slate-400">Configure credentials and feature permissions</p>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="cashier_ali"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="ali@pharmacy.com"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                  <input
                    type="text"
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    placeholder="Ali"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    placeholder="Ahmad"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Granular Permission Toggles */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-800 block mb-2">Granted Feature Permissions:</span>
                <div className="space-y-2 text-xs">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permInventory}
                      onChange={(e) => setPermInventory(e.target.checked)}
                      className="rounded text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-slate-700">Inventory Management (Add & update stock/batches)</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permSales}
                      onChange={(e) => setPermSales(e.target.checked)}
                      className="rounded text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-slate-700">Counter POS Sales (Process walk-in bills and sales returns)</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permOrders}
                      onChange={(e) => setPermOrders(e.target.checked)}
                      className="rounded text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-slate-700">Marketplace Orders (Accept and pack online orders)</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer text-purple-900 font-medium">
                    <input
                      type="checkbox"
                      checked={permReports}
                      onChange={(e) => setPermReports(e.target.checked)}
                      className="rounded text-purple-600 focus:ring-purple-500"
                    />
                    <span>Financial Reports (Access sensitive P&L and expense statements)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {submitting ? 'Creating Employee...' : 'Save Employee'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
