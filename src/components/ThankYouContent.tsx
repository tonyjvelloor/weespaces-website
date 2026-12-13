'use client';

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
} from 'lucide-react';

export default function ThankYouContent() {
  const searchParams = useSearchParams();
  const isPaid = searchParams.get('paid') === 'true';
  const orderId = searchParams.get('order_id') || '';
  const paymentId = searchParams.get('payment_id') || '';
  const city = searchParams.get('city') || 'Kerala';
  const amount = searchParams.get('amount') || '';
  const purpose = searchParams.get('purpose') || 'GST / MCA Registration';

  const kycWhatsappMsg = encodeURIComponent(
    `Hi WeeSpaces Priority Onboarding Team,\n\nI have completed my Virtual Office payment!\n• City: ${city}\n• Purpose: ${purpose}\n• Payment ID: ${paymentId}\n• Order ID: ${orderId}\n\nPlease share the KYC upload checklist to issue my Rent Agreement & NOC.`
  );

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
                <ShieldCheck className="w-4 h-4" /> Razorpay Payment Confirmed
              </div>

              <h1 className="text-3xl md:text-5xl font-black text-white mb-4">
                Welcome to WeeSpaces {city}!
              </h1>

              <p className="text-base md:text-lg text-white/80 mb-8 leading-relaxed max-w-xl mx-auto">
                Your Virtual Office subscription for <strong>{purpose}</strong> is confirmed. Our compliance team will initiate your Notarized Rent Agreement, NOC &amp; Electricity Bill within 48 hours.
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
                  <div className="flex justify-between">
                    <span className="text-white/60">Total Paid (incl. 18% GST)</span>
                    <span className="font-black text-emerald-400">
                      ₹{Number(amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
              </div>

              {/* Next Steps */}
              <div className="grid md:grid-cols-2 gap-5 w-full mb-8">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-left">
                  <FileCheck2 className="w-7 h-7 text-accent mb-3" />
                  <h3 className="font-bold text-white mb-1.5">Step 1: Quick KYC</h3>
                  <p className="text-xs text-white/65 leading-relaxed">
                    Keep your PAN, Aadhaar &amp; Certificate of Incorporation (if Pvt Ltd/LLP) ready to share on WhatsApp.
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
