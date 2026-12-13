'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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

export default function ThankYouContent() {
  const searchParams = useSearchParams();
  const isPaid = searchParams.get('paid') === 'true';
  const orderId = searchParams.get('order_id') || '';
  const paymentId = searchParams.get('payment_id') || '';
  const city = searchParams.get('city') || 'Kerala';
  const amount = searchParams.get('amount') || '';
  const paymentType = searchParams.get('payment_type') || 'full';
  const balance = searchParams.get('balance') || '0';
  const companyParam = searchParams.get('company') || '';
  const gstinParam = searchParams.get('gstin') || '';
  const purpose = searchParams.get('purpose') || 'GST / MCA Registration';

  const isBookingHold = paymentType === 'booking_hold';

  const [legalEntityName, setLegalEntityName] = useState(companyParam);
  const [signatoryName, setSignatoryName] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [kycPhone, setKycPhone] = useState('');
  const [panDoc, setPanDoc] = useState<File | null>(null);
  const [aadhaarDoc, setAadhaarDoc] = useState<File | null>(null);
  const [coiDoc, setCoiDoc] = useState<File | null>(null);
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycSubmitted, setKycSubmitted] = useState(false);
  const [balancePaymentUrl, setBalancePaymentUrl] = useState('');
  const [kycError, setKycError] = useState('');

  const kycWhatsappMsg = encodeURIComponent(
    `Hi WeeSpaces Priority Onboarding Team,\n\nI have completed my Virtual Office payment!\n• City: ${city}\n• Purpose: ${purpose}\n• Plan Type: ${isBookingHold ? 'Priority Address Hold (₹1,999)' : 'Full Annual Subscription'}\n• Payment ID: ${paymentId}\n• Order ID: ${orderId}\n\nPlease share the KYC checklist to issue my Rent Agreement & NOC.`
  );

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setKycError('');
    setKycSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('orderId', orderId);
      formData.append('paymentId', paymentId);
      formData.append('city', city);
      formData.append('legalEntityName', legalEntityName.trim());
      formData.append('signatoryName', signatoryName.trim());
      formData.append('panNumber', panNumber.trim().toUpperCase());
      formData.append('gstin', gstinParam);
      formData.append('phone', kycPhone.trim());
      formData.append('paymentType', paymentType);
      formData.append('balanceInr', balance);
      if (panDoc) formData.append('panDoc', panDoc);
      if (aadhaarDoc) formData.append('aadhaarDoc', aadhaarDoc);
      if (coiDoc) formData.append('coiDoc', coiDoc);

      const res = await fetch('/api/razorpay/submit-kyc', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setKycError(data.error || 'Could not submit KYC. Please share via WhatsApp below.');
      } else {
        setKycSubmitted(true);
        if (data.balancePaymentUrl) {
          setBalancePaymentUrl(data.balancePaymentUrl);
        }
      }
    } catch {
      setKycError('Network error submitting KYC. Please tap Fast-Track KYC on WhatsApp below.');
    } finally {
      setKycSubmitting(false);
    }
  };

  if (isPaid) {
    return (
      <div className="bg-navy min-h-screen font-sans pb-24 pt-20">
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <div className="bg-navy-light/50 border border-emerald-400/30 rounded-3xl p-8 md:p-14 shadow-2xl relative overflow-hidden mt-8">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/15 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center">
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 border border-emerald-400/30">
                <CheckCircle2 className="w-11 h-11 text-emerald-400" />
              </div>

              <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-widest mb-4">
                <ShieldCheck className="w-4 h-4" />{' '}
                {isBookingHold ? 'Priority Address Hold Confirmed' : 'Razorpay Payment Confirmed'}
              </div>

              <h1 className="text-3xl md:text-5xl font-black text-white mb-4">
                Welcome to WeeSpaces {city}!
              </h1>

              <p className="text-base md:text-lg text-white/80 mb-8 leading-relaxed max-w-xl mx-auto">
                {isBookingHold ? (
                  <>
                    Your <strong>{city}</strong> address is locked for <strong>{purpose}</strong>. Our compliance team will share your sample agreement &amp; collect KYC below before finalizing the remaining balance.
                  </>
                ) : (
                  <>
                    Your Virtual Office subscription for <strong>{purpose}</strong> is confirmed. Our compliance team will initiate your Notarized Rent Agreement, NOC &amp; Electricity Bill within 48 hours.
                  </>
                )}
              </p>

              {/* Official Payment Receipt Box */}
              <div className="w-full max-w-lg bg-white/5 border border-white/15 rounded-2xl p-6 text-left text-sm space-y-2.5 mb-8">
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
                      {isBookingHold ? 'Booking Hold Paid' : 'Total Paid (incl. 18% GST)'}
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

              {/* Express Inline Post-Payment KYC Submission */}
              <div className="w-full max-w-lg bg-white text-navy rounded-2xl p-6 text-left shadow-xl mb-8">
                {kycSubmitted ? (
                  <div className="text-center py-4 space-y-3">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                    <h3 className="text-xl font-black text-navy">Express KYC Submitted!</h3>
                    <p className="text-sm text-gray-600">
                      Your details for <strong>{legalEntityName}</strong> are now in our compliance drafting queue. Our manager will share your draft Rent Agreement &amp; NOC within 24–48 hours.
                    </p>
                    {balancePaymentUrl && isBookingHold && Number(balance) > 0 && (
                      <div className="pt-2">
                        <a
                          href={balancePaymentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-light text-navy font-black px-5 py-3 rounded-xl text-sm shadow-md transition-colors"
                        >
                          Ready to Finalize? Pay Remaining ₹{Number(balance).toLocaleString('en-IN')} Now
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mb-1">
                      <Upload className="w-5 h-5 text-accent" />
                      <h3 className="text-lg font-black text-navy">Step 1: Complete 2-Min Express KYC</h3>
                    </div>
                    <p className="text-xs text-gray-500 mb-4">
                      Submit entity details &amp; optional scans now to start Agreement drafting immediately (no waiting).
                    </p>

                    <form onSubmit={handleKycSubmit} className="space-y-3">
                      <input
                        type="text"
                        required
                        placeholder="Legal Entity / Company Name (as for GST/MCA) *"
                        value={legalEntityName}
                        onChange={(e) => setLegalEntityName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="Authorized Signatory Name *"
                          value={signatoryName}
                          onChange={(e) => setSignatoryName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                        />
                        <input
                          type="text"
                          maxLength={10}
                          placeholder="Signatory PAN (e.g., ABCDE1234F)"
                          value={panNumber}
                          onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-mono uppercase font-bold focus:bg-white focus:border-navy outline-none"
                        />
                      </div>

                      <input
                        type="tel"
                        placeholder="Confirm Mobile Number for WhatsApp Updates"
                        value={kycPhone}
                        onChange={(e) => setKycPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        <label className="block bg-slate-50 border border-dashed border-slate-300 rounded-xl p-2.5 text-center cursor-pointer hover:border-navy">
                          <span className="block text-[10px] font-bold text-navy truncate">
                            {panDoc ? `✓ ${panDoc.name}` : '+ PAN Scan (≤2MB)'}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={(e) => setPanDoc(e.target.files?.[0] || null)}
                          />
                        </label>
                        <label className="block bg-slate-50 border border-dashed border-slate-300 rounded-xl p-2.5 text-center cursor-pointer hover:border-navy">
                          <span className="block text-[10px] font-bold text-navy truncate">
                            {aadhaarDoc ? `✓ ${aadhaarDoc.name}` : '+ Aadhaar (≤2MB)'}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={(e) => setAadhaarDoc(e.target.files?.[0] || null)}
                          />
                        </label>
                        <label className="block bg-slate-50 border border-dashed border-slate-300 rounded-xl p-2.5 text-center cursor-pointer hover:border-navy">
                          <span className="block text-[10px] font-bold text-navy truncate">
                            {coiDoc ? `✓ ${coiDoc.name}` : '+ COI / Reg (Opt.)'}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={(e) => setCoiDoc(e.target.files?.[0] || null)}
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
                        className="w-full bg-navy hover:bg-navy/90 text-white font-black py-3 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {kycSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Submitting KYC...
                          </>
                        ) : (
                          <>
                            <FileCheck2 className="w-4 h-4 text-accent" /> Submit KYC &amp; Start 48-Hr Drafting
                          </>
                        )}
                      </button>
                    </form>
                  </>
                )}
              </div>

              {/* Next Steps */}
              <div className="grid md:grid-cols-2 gap-5 w-full mb-8">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-left">
                  <FileCheck2 className="w-7 h-7 text-accent mb-3" />
                  <h3 className="font-bold text-white mb-1.5">Step 1: Quick KYC</h3>
                  <p className="text-xs text-white/65 leading-relaxed">
                    Submit PAN, Aadhaar &amp; Certificate of Incorporation above or share on WhatsApp.
                  </p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-left">
                  <Phone className="w-7 h-7 text-accent mb-3" />
                  <h3 className="font-bold text-white mb-1.5">Step 2: 48-Hr Issuance</h3>
                  <p className="text-xs text-white/65 leading-relaxed">
                    Our dedicated compliance manager will call you shortly to verify your company nameboard &amp; issue your docs.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-lg mb-8">
                <a
                  href={`https://wa.me/919207189111?text=${kycWhatsappMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-4 px-6 rounded-xl shadow-lg transition-all"
                >
                  <MessageCircle className="w-5 h-5" /> Fast-Track KYC on WhatsApp
                </a>
                <Link
                  href="/virtual-office"
                  className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold py-4 px-6 rounded-xl border border-white/15 transition-all"
                >
                  Back to Virtual Office <ArrowRight className="w-4 h-4" />
                </Link>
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
