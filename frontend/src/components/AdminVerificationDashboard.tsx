import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Clock, FileText, ExternalLink, RefreshCw, AlertTriangle, Building, Search } from 'lucide-react';
import apiClient from '../api/client';
import type { PharmacyDetail } from '../types';

export const AdminVerificationDashboard: React.FC = () => {
  const [applications, setApplications] = useState<PharmacyDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchApplications = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const url = filterStatus === 'ALL' ? '/pharmacies/applications/' : `/pharmacies/applications/?status=${filterStatus}`;
      const res = await apiClient.get<PharmacyDetail[]>(url);
      setApplications(res.data);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to fetch pharmacy applications. Ensure you are signed in as Super Admin.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [filterStatus]);

  const handleVerify = async (id: number, action: 'APPROVE' | 'REJECT', reason?: string) => {
    setActionLoadingId(id);
    setFeedback(null);
    try {
      const payload: { action: string; rejection_reason?: string } = { action };
      if (action === 'REJECT') {
        payload.rejection_reason = reason || 'Documentation does not meet regulatory compliance requirements.';
      }

      const res = await apiClient.post(`/pharmacies/${id}/verify/`, payload);
      setFeedback({
        type: 'success',
        message: res.data.message || `Pharmacy application ${action.toLowerCase()}d successfully.`,
      });
      setRejectingId(null);
      setRejectionReason('');
      fetchApplications();
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(' ') : 'Action failed.';
      setFeedback({
        type: 'error',
        message: msg || 'Failed to process verification action.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredList = applications.filter((app) => 
    app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (app.license_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    app.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (app.owner_username && app.owner_username.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const pendingCount = applications.filter(a => a.verification_status === 'PENDING').length;

  return (
    <div className="space-y-6">
      
      {/* Dashboard Top Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-purple-100 text-purple-700 rounded-xl font-bold">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Pharmacy Licensing & Verification Center</h2>
              <p className="text-xs text-slate-500">Super Administrator Regulatory Compliance Dashboard</p>
            </div>
          </div>
        </div>

        {/* Action Controls & Counts */}
        <div className="flex items-center space-x-3">
          <div className="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl flex items-center space-x-2">
            <Clock className="w-4 h-4 text-amber-600 animate-spin" />
            <span className="text-xs font-bold text-amber-800">{pendingCount} Pending Reviews</span>
          </div>

          <button
            onClick={fetchApplications}
            disabled={loading}
            className="flex items-center space-x-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className={`p-4 rounded-xl text-xs font-medium border flex items-center space-x-2 ${
          feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex space-x-1 bg-slate-200 p-1 rounded-xl text-xs font-medium w-fit">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg transition ${filterStatus === st ? 'bg-white text-slate-900 font-bold shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, license #, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
          />
        </div>
      </div>

      {/* Applications Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-600 mb-2" />
          Loading pharmacy applications...
        </div>
      ) : filteredList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Building className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          No pharmacy applications found for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((pharmacy) => {
            const isPending = pharmacy.verification_status === 'PENDING';
            const isApproved = pharmacy.verification_status === 'APPROVED';
            const isRejected = pharmacy.verification_status === 'REJECTED';

            return (
              <div 
                key={pharmacy.id} 
                className={`bg-white rounded-2xl border shadow-sm p-5 space-y-4 transition ${
                  isPending ? 'border-amber-300 ring-1 ring-amber-100' : isApproved ? 'border-emerald-200' : 'border-slate-200 opacity-90'
                }`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{pharmacy.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{pharmacy.address}, {pharmacy.city}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                    isApproved 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                      : isPending 
                      ? 'bg-amber-50 text-amber-700 border-amber-200' 
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {pharmacy.verification_status}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="bg-slate-50 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">License Number</span>
                    <span className="font-mono font-semibold text-slate-800">{pharmacy.license_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Store Phone</span>
                    <span className="font-medium text-slate-800">{pharmacy.phone_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Proprietor / Owner</span>
                    <span className="font-medium text-slate-800">{pharmacy.owner_username || 'N/A'} ({pharmacy.owner_email})</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Operating Hours</span>
                    <span className="font-medium text-slate-800">{pharmacy.opening_time} — {pharmacy.closing_time}</span>
                  </div>
                </div>

                {/* License Document Preview Link */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center space-x-1.5 text-slate-600">
                    <FileText className="w-4 h-4 text-purple-600" />
                    <span>Regulatory Document:</span>
                  </div>
                  {pharmacy.license_document_url ? (
                    <a
                      href={pharmacy.license_document_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1 text-purple-600 hover:text-purple-700 font-semibold hover:underline"
                    >
                      <span>Inspect License Scan</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-slate-400 italic">No document file attached</span>
                  )}
                </div>

                {/* Rejection Reason display if rejected */}
                {isRejected && pharmacy.rejection_reason && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-100 text-xs text-rose-800 space-y-0.5">
                    <span className="font-bold text-[11px] block text-rose-900">Rejection Rationale:</span>
                    <p>{pharmacy.rejection_reason}</p>
                  </div>
                )}

                {/* Rejection Input Drawer */}
                {rejectingId === pharmacy.id && (
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 space-y-2 animate-in fade-in">
                    <label className="block text-xs font-bold text-rose-900">Reason for Rejection *</label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Specify deficiency in drug license scan, missing registration seal, or jurisdiction mismatch..."
                      className="w-full text-xs p-2 rounded-lg border border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                    />
                    <div className="flex justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => { setRejectingId(null); setRejectionReason(''); }}
                        className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded-lg transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={actionLoadingId === pharmacy.id || !rejectionReason.trim()}
                        onClick={() => handleVerify(pharmacy.id, 'REJECT', rejectionReason)}
                        className="px-3 py-1 text-xs bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg transition disabled:opacity-50"
                      >
                        {actionLoadingId === pharmacy.id ? 'Submitting...' : 'Confirm Rejection'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Buttons for Super Admin */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end space-x-2">
                  {!isApproved && (
                    <button
                      onClick={() => handleVerify(pharmacy.id, 'APPROVE')}
                      disabled={actionLoadingId === pharmacy.id}
                      className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Pharmacy</span>
                    </button>
                  )}

                  {!isRejected && rejectingId !== pharmacy.id && (
                    <button
                      onClick={() => { setRejectingId(pharmacy.id); setRejectionReason(''); }}
                      disabled={actionLoadingId === pharmacy.id}
                      className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-xl transition disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject Application</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
