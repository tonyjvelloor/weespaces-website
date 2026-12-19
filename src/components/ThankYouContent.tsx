'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fireRazorpayPurchaseConversion } from '@/lib/tracking';
import {
  CheckCircle2,
  ArrowRight,
  Calendar,
  Phone,
  FileCheck2,
  MessageCircle,
  ShieldCheck,
  Upload,
  Loader2,
} from 'lucide-react';

const DESIGNATIONS = [
  'Managing Director',
  'Director',
  'Partner',
  'Designated Partner',
  'Proprietor / Authorized Signatory',
] as const;

const ADDRESS_PROOF_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Voter ID Card',
  'Driving Licence',
  'Passport',
] as const;

export default function ThankYouContent() {
  const searchParams = useSearchParams();
  const isPaid = searchParams.get('paid') === 'true';
  const orderId = searchParams.get('order_id') || '';
  const paymentId = searchParams.get('payment_id') || '';
  const city = searchParams.get('city') || 'Kerala';
  const amount = searchParams.get('amount') || '';
  const paymentType = searchParams.get('payment_type') || 'full';
  const balance = searchParams.get('balance') || '0';
  const nameParam = searchParams.get('name') || '';
  const emailParam = searchParams.get('email') || '';
  const phoneParam = searchParams.get('phone') || '';
  const companyParam = searchParams.get('company') || '';
  const gstinParam = searchParams.get('gstin') || '';
  const purpose = searchParams.get('purpose') || 'GST / MCA Registration';

  const isBookingHold = paymentType === 'booking_hold';

  // 8 Documentation Fields
  const [signatoryName, setSignatoryName] = useState(nameParam);
  const [notRegisteredYet, setNotRegisteredYet] = useState(false);
  const [legalEntityName, setLegalEntityName] = useState(companyParam);
  const [designation, setDesignation] = useState<string>(DESIGNATIONS[0]);
  const [addressProofType, setAddressProofType] = useState<string>(ADDRESS_PROOF_TYPES[0]);
  const [addressProofDoc, setAddressProofDoc] = useState<File | null>(null);
  const [kycEmail, setKycEmail] = useState(emailParam);
  const [kycPhone, setKycPhone] = useState(phoneParam);
  const [coreServices, setCoreServices] = useState('');
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);

  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycSubmitted, setKycSubmitted] = useState(false);
  const [balancePaymentUrl, setBalancePaymentUrl] = useState('');
  const [kycError, setKycError] = useState('');

  useEffect(() => {
    if (!isPaid || !paymentId) return;
    const numericAmount = Number(amount) || (isBookingHold ? 1999 : 12390);
    fireRazorpayPurchaseConversion({
      orderId: orderId || paymentId,
      paymentId,
      value: numericAmount,
      city,
      purpose,
    });
  }, [isPaid, orderId, paymentId, amount, isBookingHold, city, purpose]);

  const docsWhatsappMsg = encodeURIComponent(
    `Hi WeeSpaces Documentation Department,\n\nI have completed my Virtual Office payment!\n• 1. Official Name: ${signatoryName || 'Client'}\n• 2. Company Name: ${notRegisteredYet ? 'Not Registered' : legalEntityName || 'Not Registered'}\n• 3. Designation: ${designation}\n• 4. Address Proof: ${addressProofType}\n• 5. Email: ${kycEmail || 'N/A'}\n• 6. Mobile: ${kycPhone || 'N/A'}\n• 7. Core Services: ${coreServices || purpose}\n• Hub: ${city}\n• Payment ID: ${paymentId}\n• Order ID: ${orderId}\n\nAttaching my Address Proof & Payment Screenshot for NDC & Agreement drafting.`
  );

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setKycError('');

    const finalCompanyName = notRegisteredYet ? 'Not Registered' : legalEntityName.trim() || 'Not Registered';
    if (!signatoryName.trim() || !kycEmail.trim() || !kycPhone.trim() || !coreServices.trim()) {
      setKycError(
        'Please complete Client Official Name, Email ID, Mobile Number, and Company Core Services / Nature of Work.'
      );
      return;
    }

    setKycSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('orderId', orderId);
      formData.append('paymentId', paymentId);
      formData.append('city', city);
      formData.append('signatoryName', signatoryName.trim());
      formData.append('legalEntityName', finalCompanyName);
      formData.append('designation', designation);
      formData.append('addressProofType', addressProofType);
      formData.append('email', kycEmail.trim());
      formData.append('phone', kycPhone.trim());
      formData.append('coreServices', coreServices.trim());
      formData.append('gstin', gstinParam);
      formData.append('paymentType', paymentType);
      formData.append('balanceInr', balance);
      if (addressProofDoc) formData.append('addressProofDoc', addressProofDoc);
      if (paymentScreenshot) formData.append('paymentScreenshot', paymentScreenshot);

      const res = await fetch('/api/razorpay/submit-kyc', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setKycError(data.error || 'Could not submit details. Please share directly with Documentation Dept (+91 99464 46333).');
      } else {
        setKycSubmitted(true);
        if (data.balancePaymentUrl) {
          setBalancePaymentUrl(data.balancePaymentUrl);
        }
      }
    } catch {
      setKycError('Network error submitting details. Please call or WhatsApp Documentation Dept at +91 99464 46333.');
    } finally {
      setKycSubmitting(false);
    }
  };

  if (isPaid) {
    return (
      <div className="bg-navy min-h-screen font-sans pb-24 pt-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-3xl text-center">
          <div className="bg-navy-light/50 border border-emerald-400/30 rounded-3xl p-6 sm:p-8 md:p-12 shadow-2xl relative overflow-hidden mt-8">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/15 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center">
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-5 border border-emerald-400/30">
                <CheckCircle2 className="w-11 h-11 text-emerald-400" />
              </div>

              <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-widest mb-4">
                <ShieldCheck className="w-4 h-4" />{' '}
                {isBookingHold ? 'Priority Price-Lock Confirmed' : 'Razorpay Payment Confirmed'}
              </div>

              <h1 className="text-3xl md:text-5xl font-black text-white mb-4">
                Welcome to WeeSpaces {city}!
              </h1>

              <p className="text-base md:text-lg text-white/80 mb-7 leading-relaxed max-w-xl mx-auto">
                Submit your documentation details below so our Documentation Department can process your Accounts NDC and issue your{' '}
                <strong className="text-accent">Draft Agreement within 2 working days</strong>.
              </p>

              {/* Official Payment Receipt Box */}
              <div className="w-full max-w-lg bg-white/5 border border-white/15 rounded-2xl p-5 text-left text-sm space-y-2 mb-7">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-white/60">Payment ID</span>
                  <span className="font-mono font-bold text-white">{paymentId || 'Verified'}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-white/60">Order Reference</span>
                  <span className="font-mono font-bold text-white">{orderId || 'Confirmed'}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-white/60">Hub Location</span>
                  <span className="font-bold text-accent">{city}</span>
                </div>
                {amount && (
                  <div className={`flex justify-between ${isBookingHold && Number(balance) > 0 ? 'border-b border-white/10 pb-2' : ''}`}>
                    <span className="text-white/60">
                      {isBookingHold ? 'Price-Lock Token Paid' : 'Total Paid (incl. 18% GST)'}
                    </span>
                    <span className="font-black text-emerald-400">
                      ₹{Number(amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                {isBookingHold && Number(balance) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Balance on KYC Approval</span>
                    <span className="font-bold text-amber-300">
                      ₹{Number(balance).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
              </div>

              {/* Direct Documentation Department Call Banner */}
              <div className="w-full max-w-lg bg-amber-500/15 border border-amber-400/40 rounded-2xl p-4 mb-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-accent">
                    Paid Customers · Documentation Department
                  </div>
                  <div className="text-sm text-white font-semibold mt-0.5">
                    Need help or want to confirm directly? Call{' '}
                    <span className="font-mono font-black text-white">+91 99464 46333</span>
                  </div>
                </div>
                <a
                  href="tel:+919946446333"
                  className="bg-accent hover:bg-accent-light text-navy font-black px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0"
                >
                  <Phone className="w-3.5 h-3.5" /> Call +91 99464 46333
                </a>
              </div>

              {/* 8-Field Post-Payment Documentation Form */}
              <div className="w-full max-w-lg bg-white text-navy rounded-2xl p-6 text-left shadow-xl mb-8">
                {kycSubmitted ? (
                  <div className="text-center py-4 space-y-3">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                    <h3 className="text-xl font-black text-navy">Documentation Details Submitted!</h3>
                    <p className="text-sm text-gray-600">
                      Thank you, <strong>{signatoryName}</strong>. Our Documentation Department has received your details for{' '}
                      <strong>{notRegisteredYet ? 'Not Registered' : legalEntityName}</strong> and will share your{' '}
                      <strong>draft agreement for approval within 2 working days</strong>.
                    </p>
                    <p className="text-xs text-gray-500">
                      Direct Documentation Helpline:{' '}
                      <a href="tel:+919946446333" className="font-bold text-navy underline">
                        +91 99464 46333
                      </a>
                    </p>
                    {balancePaymentUrl && isBookingHold && Number(balance) > 0 && (
                      <div className="pt-2">
                        <a
                          href={balancePaymentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-light text-navy font-black px-5 py-3 rounded-xl text-sm shadow-md transition-colors"
                        >
                          Pay Remaining ₹{Number(balance).toLocaleString('en-IN')} Now
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mb-1">
                      <Upload className="w-5 h-5 text-accent" />
                      <h3 className="text-lg font-black text-navy">
                        Virtual Office Documentation Details
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 mb-4">
                      Draft agreement for your approval will be provided within <strong>2 working days</strong> of receiving these details.
                    </p>

                    <form onSubmit={handleKycSubmit} className="space-y-3">
                      {/* 1. Client Full Official Name */}
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          1. Client Full Official Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Full Official Name (as on ID Proof)"
                          value={signatoryName}
                          onChange={(e) => setSignatoryName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                        />
                      </div>

                      {/* 2. Company Registered Name */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-gray-600">
                            2. Company Registered Name
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-navy cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notRegisteredYet}
                              onChange={(e) => setNotRegisteredYet(e.target.checked)}
                              className="rounded border-gray-300"
                            />
                            Not registered yet
                          </label>
                        </div>
                        <input
                          type="text"
                          disabled={notRegisteredYet}
                          placeholder={notRegisteredYet ? 'Marked as: Not Registered' : 'Registered Entity / Trade Name'}
                          value={notRegisteredYet ? 'Not Registered' : legalEntityName}
                          onChange={(e) => setLegalEntityName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none disabled:opacity-60"
                        />
                      </div>

                      {/* 3. Client Designation */}
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          3. Client Designation *
                        </label>
                        <select
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-semibold focus:bg-white focus:border-navy outline-none"
                        >
                          {DESIGNATIONS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 4. Client Address Proof */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                        <label className="block text-[11px] font-bold text-gray-600">
                          4. Client Address Proof (Aadhaar / PAN / Voter ID / Driving Licence / Passport) *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={addressProofType}
                            onChange={(e) => setAddressProofType(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold focus:border-navy outline-none"
                          >
                            {ADDRESS_PROOF_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <label className="block bg-white border border-dashed border-slate-300 rounded-lg p-2 text-center cursor-pointer hover:border-navy">
                            <span className="block text-[11px] font-bold text-navy truncate">
                              {addressProofDoc ? `✓ ${addressProofDoc.name}` : `+ Upload ${addressProofType} (≤2MB)`}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="hidden"
                              onChange={(e) => setAddressProofDoc(e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                      </div>

                      {/* 5. Email ID & 6. Mobile Number */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-600 mb-1">
                            5. Email ID *
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="Official Email ID"
                            value={kycEmail}
                            onChange={(e) => setKycEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-600 mb-1">
                            6. Mobile Number *
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="Mobile Number"
                            value={kycPhone}
                            onChange={(e) => setKycPhone(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                          />
                        </div>
                      </div>

                      {/* 7. Company Core Services / Nature of Work */}
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          7. Company Core Services / Nature of Work *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., IT Consulting, E-Commerce Trading, Logistics, Marketing Agency"
                          value={coreServices}
                          onChange={(e) => setCoreServices(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                        />
                      </div>

                      {/* 8. Payment Screenshot (for Documentation NDC from Accounts Dept) */}
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          8. Payment Screenshot <span className="font-normal text-gray-400">(for Accounts NDC clearance)</span>
                        </label>
                        <label className="block bg-slate-50 border border-dashed border-slate-300 rounded-xl p-3 text-center cursor-pointer hover:border-navy">
                          <span className="block text-xs font-bold text-navy truncate">
                            {paymentScreenshot
                              ? `✓ ${paymentScreenshot.name}`
                              : '+ Upload Payment Screenshot / Razorpay Receipt (≤2MB)'}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={(e) => setPaymentScreenshot(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>

                      {kycError && (
                        <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                          {kycError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={kycSubmitting}
                        className="w-full bg-navy hover:bg-navy/90 text-white font-black py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {kycSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Submitting Documentation...
                          </>
                        ) : (
                          <>
                            <FileCheck2 className="w-4 h-4 text-accent" /> Submit Details &amp; Request Draft Agreement
                          </>
                        )}
                      </button>

                      <p className="text-[11px] text-center text-gray-500 pt-1">
                        * Draft agreement for client&apos;s approval will be provided within <strong>2 working days</strong> of receiving the above data.
                      </p>
                    </form>
                  </>
                )}
              </div>

              {/* Direct Documentation Dept Actions */}
              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-lg mb-8">
                <a
                  href="tel:+919946446333"
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-light text-navy font-black py-4 px-5 rounded-xl shadow-lg transition-all text-sm"
                >
                  <Phone className="w-4 h-4" /> Call Documentation Dept (+91 99464 46333)
                </a>
                <a
                  href={`https://wa.me/919946446333?text=${docsWhatsappMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-4 px-5 rounded-xl shadow-lg transition-all text-sm"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Docs (+91 99464 46333)
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-navy min-h-screen font-sans pb-24 pt-24">
      <div className="container mx-auto px-6 max-w-3xl text-center">
        <div className="bg-navy-light/50 border border-white/10 rounded-3xl p-10 md:p-16 shadow-2xl relative overflow-hidden mt-12">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/20 rounded-full blur-[100px] pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mb-8">
              <CheckCircle2 className="w-12 h-12 text-green-500" />
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">Request Received!</h1>

            <p className="text-lg md:text-xl text-white/80 mb-10 leading-relaxed max-w-xl mx-auto">
              Thank you for your interest in WeeSpaces. Our workspace expert will call you shortly to discuss your requirements and schedule a personalized tour.
            </p>

            <div className="grid md:grid-cols-2 gap-6 w-full mb-12">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left">
                <Phone className="w-8 h-8 text-accent mb-4" />
                <h3 className="font-bold text-white mb-2">Expect a Call</h3>
                <p className="text-sm text-white/60">We usually respond within 30 minutes during business hours.</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left">
                <Calendar className="w-8 h-8 text-accent mb-4" />
                <h3 className="font-bold text-white mb-2">Tour Preparation</h3>
                <p className="text-sm text-white/60">Think about your team&apos;s specific requirements (parking, IT needs, etc).</p>
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-2 text-accent font-bold hover:text-white transition-colors group"
            >
              Return to Homepage
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
