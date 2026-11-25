import React, { useState, useEffect } from 'react';
import { X, Mail, ArrowRight, CheckCircle, AlertCircle, KeyRound } from 'lucide-react';
import apiClient from '../api/client';
import { BrandLogo } from './Navbar';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  portal: 'customer' | 'pharmacy';
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  portal,
}) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setMessage(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || cooldown > 0) return;

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await apiClient.post('/auth/password-reset/request/', {
        email: email.trim().toLowerCase(),
        portal,
      });
      setSent(true);
      setCooldown(res.data?.cooldown_seconds || 60);
      setMessage(
        res.data?.message ||
          'If an account with that email exists, we have sent a password reset link.'
      );
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (err.response?.data?.cooldown_remaining) {
        setCooldown(err.response.data.cooldown_remaining);
      }
      setError(detail || 'Unable to process your request right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden relative animate-scale-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="bg-gradient-to-r from-[#F0FDF8] to-[#EEF9F5] px-6 pt-6 pb-5 border-b border-slate-200/70">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#159B72]" />
            <h2 className="text-lg font-extrabold text-[#172B35]">Reset Your Password</h2>
          </div>
          <p className="text-xs text-[#718096] mt-1">
            Enter your registered {portal === 'pharmacy' ? 'pharmacy staff' : 'customer'} email address and we will send you a reset link.
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-3 rounded-xl text-xs flex items-start gap-2.5 leading-relaxed">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-base"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || cooldown > 0}
              className="w-full btn-primary py-3 rounded-xl text-sm disabled:opacity-50"
            >
              {loading ? (
                <span>Sending Reset Link...</span>
              ) : cooldown > 0 ? (
                <span>Request Again in {cooldown}s</span>
              ) : (
                <>
                  <span>{sent ? 'Resend Reset Link' : 'Send Password Reset Link'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
