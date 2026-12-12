import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import apiClient from '../api/client';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [senderType, setSenderType] = useState<'CUSTOMER' | 'PHARMACY' | ''>('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim() || name.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!senderType) {
      setFeedback({ type: 'error', text: 'Please select whether you are a Customer or a Pharmacy.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/contact/', {
        name: name.trim(),
        email: email.trim(),
        sender_type: senderType,
        subject: subject.trim(),
        message: message.trim(),
        website,
      });
      setFeedback({
        type: 'success',
        text: res.data?.message || 'Thank you! Your message has been sent to dispensarycare@gmail.com.',
      });
      setName('');
      setEmail('');
      setSenderType('');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setFeedback({
        type: 'error',
        text: detail || 'We could not send your message right now. Please try again shortly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FB] py-12 px-4 sm:px-6 lg:px-8 page-enter">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E2ECF3] text-xs font-bold text-[#0E3A5D] mb-4 shadow-xs">
            <Mail className="w-3.5 h-3.5 text-[#159B72]" />
            <span>DispensaryCare Support Desk</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0E3A5D] tracking-tight">
            Get in <span className="text-[#159B72] italic font-bold">Touch</span> With Us
          </h1>
          <div className="w-16 h-1 bg-[#159B72] rounded-full mx-auto my-3" />
          <p className="text-sm sm:text-base text-[#64748B]">
            Questions about medicine availability, order support, or onboarding your pharmacy? Send us an enquiry, complaint, or suggestion.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-8 items-start">
          {/* Contact Information Sidebar */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-navy-clinical text-white rounded-3xl p-6 sm:p-7 shadow-soft space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-white">Direct Support Channels</h2>
                <p className="text-xs text-slate-300 mt-1">
                  All enquiries submitted here are routed directly to our support team with your email set as Reply-To.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4 text-[#12A89D]" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-300 font-semibold">Official Email</p>
                    <a
                      href="mailto:dispensarycare@gmail.com"
                      className="font-bold text-white hover:text-[#12A89D] transition break-all"
                    >
                      dispensarycare@gmail.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-[#12A89D]" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-300 font-semibold">Response Window</p>
                    <p className="font-semibold text-white">Within 24 hours (Mon – Sat)</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-[#12A89D]" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-300 font-semibold">Service Coverage</p>
                    <p className="font-semibold text-white">Verified Pharmacies Across Pakistan</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-200">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Protected against spam with rate limiting and secure SMTP delivery.</span>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-3 bg-white rounded-3xl p-6 sm:p-8 border border-[#E2ECF3] shadow-soft">
            <h2 className="text-xl font-extrabold text-[#0E3A5D] mb-1">Send a Message</h2>
            <p className="text-xs text-[#64748B] mb-6">
              Fields marked with <span className="text-red-500 font-bold">*</span> are required.
            </p>

            {feedback && (
              <div
                role="alert"
                className={`mb-5 p-4 rounded-2xl border flex items-start gap-2.5 text-sm font-medium ${
                  feedback.type === 'success'
                    ? 'bg-[#ECFDF5] border-[#159B72]/30 text-[#087653]'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Honeypot */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0E3A5D] mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tariq Mahmood"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2ECF3] bg-[#F4F8FB] text-sm text-[#172B35] outline-none focus:border-[#159B72] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0E3A5D] mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2ECF3] bg-[#F4F8FB] text-sm text-[#172B35] outline-none focus:border-[#159B72] focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0E3A5D] mb-1.5">
                  I am contacting as a <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSenderType('CUSTOMER')}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-bold transition ${
                      senderType === 'CUSTOMER'
                        ? 'bg-[#0E3A5D] text-white border-[#0E3A5D] shadow-xs'
                        : 'bg-[#F4F8FB] text-[#172B35] border-[#E2ECF3] hover:border-[#159B72]'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    <span>Customer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSenderType('PHARMACY')}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-bold transition ${
                      senderType === 'PHARMACY'
                        ? 'bg-[#159B72] text-white border-[#159B72] shadow-xs'
                        : 'bg-[#F4F8FB] text-[#172B35] border-[#E2ECF3] hover:border-[#159B72]'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Pharmacy</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0E3A5D] mb-1.5">
                  Topic / Subject <span className="text-[#64748B] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enquiry, complaint, or suggestion"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2ECF3] bg-[#F4F8FB] text-sm text-[#172B35] outline-none focus:border-[#159B72] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0E3A5D] mb-1.5">
                  Message <span className="text-[#64748B] font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your enquiry, complaint, or suggestion here..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2ECF3] bg-[#F4F8FB] text-sm text-[#172B35] outline-none focus:border-[#159B72] focus:bg-white transition resize-y"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#0E3A5D] hover:bg-[#0B2D48] text-white font-bold text-sm shadow-sm transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
