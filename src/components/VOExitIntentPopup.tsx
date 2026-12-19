'use client';

import { useState, useEffect } from 'react';
import { X, ArrowRight, ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import { fireGoogleAdsConversion, fireMetaLead, getMetaBrowserIds } from '@/lib/tracking';
import {
  BOOKING_HOLD_AMOUNT_INR,
  PromoCode,
  calculateCheckoutQuote,
  formatINR,
} from '@/lib/razorpay/config';

export default function VOExitIntentPopup({
  promoCode,
  keralaOnly = false,
}: {
  promoCode?: PromoCode;
  keralaOnly?: boolean;
} = {}) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasTriggered, setHasTriggered] = useState(false);
  const [city, setCity] = useState('kochi');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const quote = calculateCheckoutQuote(city, 'full', '1yr', promoCode);
  const selectedPlan = quote.plan;

  useEffect(() => {
    // Only trigger once per session
    if (sessionStorage.getItem('voExitIntentTriggered')) {
      setHasTriggered(true);
      return;
    }

    const mouseEvent = (e: MouseEvent) => {
      if (!hasTriggered && e.clientY < 20 && e.movementY < -5) {
        setIsVisible(true);
        setHasTriggered(true);
        sessionStorage.setItem('voExitIntentTriggered', 'true');
      }
    };

    document.addEventListener('mouseleave', mouseEvent);

    const mobileTimer = setTimeout(() => {
      const activeTag = document.activeElement?.tagName?.toUpperCase() || '';
      const isTypingInForm = activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA';
      if (!hasTriggered && !isTypingInForm && window.innerWidth < 768) {
        setIsVisible(true);
        setHasTriggered(true);
        sessionStorage.setItem('voExitIntentTriggered', 'true');
      }
    }, 45000);

    return () => {
      document.removeEventListener('mouseleave', mouseEvent);
      clearTimeout(mobileTimer);
    };
  }, [hasTriggered]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || !email.trim().includes('@') || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const metaBrowserIds = getMetaBrowserIds();
      const leadEventId = `lead_exit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'VO Exit Intent Lead',
          companyName: companyName.trim(),
          phone,
          email,
          location: selectedPlan.name,
          budget: `${formatINR(quote.termBaseInr)}/yr + GST`,
          source: promoCode ? 'Kerala 8999 Offer - Exit Intent' : 'VO Virtual Office - Exit Intent',
          requirement: 'Virtual Office (Callback & Sample NOC Requested)',
          metaEventId: leadEventId,
          metaBrowserIds,
        }),
      });
      setSubmitted(true);

      fireMetaLead({
        eventId: leadEventId,
        value: quote.termBaseInr,
        city: selectedPlan.name,
      });

      fireGoogleAdsConversion({
        eventLabel: `VO Exit Intent Callback - ${selectedPlan.name}`,
        source: 'vo_exit_intent',
        city: selectedPlan.name,
        value: quote.termBaseInr,
        currency: 'INR',
      });

      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'lead_callback', {
          event_category: 'form',
          event_label: 'vo_exit_intent',
        });
      }
    } catch (err) {
      console.error(err);
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReserveHold = () => {
    setIsVisible(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('weespaces:selectVoCity', {
          detail: { city: selectedPlan.slug },
        })
      );
      document.getElementById('lead-form')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const closePopup = () => setIsVisible(false);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-500">
        <button
          type="button"
          onClick={closePopup}
          aria-label="Close popup"
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-7 md:p-9 text-center">
          {submitted ? (
            <div className="py-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-black text-navy mb-4">Got it!</h3>
              <p className="text-gray-600 mb-8">
                Our <strong>{selectedPlan.name}</strong> compliance expert will call you within 15 minutes with sample NOC &amp; Rent Agreement drafts.
              </p>
              <button
                type="button"
                onClick={closePopup}
                className="bg-navy hover:bg-navy-light text-white px-8 py-3 rounded-xl font-bold transition-all w-full cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <>
              <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-100 text-amber-600 rounded-full mb-4">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-navy mb-3 leading-tight">
                Lock {selectedPlan.name} at{' '}
                <span className="text-accent">{formatINR(quote.termBaseInr)}/yr + GST</span>
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                Want to review our sample NOC &amp; Rent Agreement before paying, or lock this rate now with a ₹{BOOKING_HOLD_AMOUNT_INR.toLocaleString('en-IN')} Price-Lock Token (100% credited to your plan)?
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <select
                  aria-label="Select city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 text-navy px-4 py-3 rounded-xl text-sm font-bold outline-none focus:border-accent"
                >
                  <option value="kochi">
                    Kochi — {promoCode === 'KERALA_NY_8999' ? '₹8,999/yr + GST (Reg. ₹10,500)' : '₹10,500/yr + GST'}
                  </option>
                  <option value="trivandrum">
                    Trivandrum — {promoCode === 'KERALA_NY_8999' ? '₹8,999/yr + GST (Reg. ₹10,500)' : '₹10,500/yr + GST'}
                  </option>
                  <option value="calicut">
                    Calicut — {promoCode === 'KERALA_NY_8999' ? '₹8,999/yr + GST (Reg. ₹10,500)' : '₹10,500/yr + GST'}
                  </option>
                  {!keralaOnly && <option value="coimbatore">Coimbatore — ₹24,000/yr + GST</option>}
                </select>

                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Company / Trade Name (Optional)"
                  className="w-full bg-gray-50 border border-gray-200 text-navy px-4 py-3 rounded-xl text-sm font-medium outline-none focus:border-accent"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-Digit Mobile *"
                    className="w-full bg-gray-50 border border-gray-200 text-navy px-4 py-3 rounded-xl text-sm font-medium outline-none focus:border-accent"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address *"
                    className="w-full bg-gray-50 border border-gray-200 text-navy px-4 py-3 rounded-xl text-sm font-medium outline-none focus:border-accent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-accent hover:bg-accent/90 text-navy px-5 py-3.5 rounded-xl font-black text-base transition-all flex items-center justify-center gap-2 group shadow-lg disabled:opacity-70 cursor-pointer"
                >
                  {isSubmitting ? 'Requesting...' : 'Send Sample NOC & Request Callback'}
                  {!isSubmitting && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                </button>

                <button
                  type="button"
                  onClick={handleReserveHold}
                  className="w-full bg-navy/5 hover:bg-navy/10 text-navy px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 text-accent" />
                  Or Lock {formatINR(quote.termBaseInr)} Rate Now (₹{BOOKING_HOLD_AMOUNT_INR.toLocaleString('en-IN')} Token)
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
