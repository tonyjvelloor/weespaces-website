'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  MessageCircle,
  Loader2,
} from 'lucide-react';
import {
  VIRTUAL_OFFICE_PLANS,
  VO_PURPOSES,
  formatINR,
  getVirtualOfficePlan,
} from '@/lib/razorpay/config';
import {
  fireGoogleAdsConversion,
  fireRazorpayPurchaseConversion,
  track,
} from '@/lib/tracking';

interface VirtualOfficeCheckoutWidgetProps {
  defaultCity?: string;
  defaultPurpose?: string;
  source?: string;
  compact?: boolean;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, callback: (resp: any) => void) => void;
    };
  }
}

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function VirtualOfficeCheckoutWidget({
  defaultCity = 'kochi',
  defaultPurpose = VO_PURPOSES[0],
  source = 'Virtual Office Page',
  compact = false,
}: VirtualOfficeCheckoutWidgetProps) {
  const router = useRouter();
  const initialPlan = getVirtualOfficePlan(defaultCity);

  const [selectedCity, setSelectedCity] = useState<string>(initialPlan.slug);
  const [purpose, setPurpose] = useState<string>(defaultPurpose);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'error' | 'info' | 'success' } | null>(null);
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [callbackSuccess, setCallbackSuccess] = useState(false);

  useEffect(() => {
    setSelectedCity(getVirtualOfficePlan(defaultCity).slug);
  }, [defaultCity]);

  useEffect(() => {
    const handleCityEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ city?: string }>;
      if (customEvent.detail?.city) {
        setSelectedCity(getVirtualOfficePlan(customEvent.detail.city).slug);
      }
    };
    window.addEventListener('weespaces:selectVoCity', handleCityEvent);
    return () => window.removeEventListener('weespaces:selectVoCity', handleCityEvent);
  }, []);

  const activePlan = getVirtualOfficePlan(selectedCity);

  const getAttribution = () => {
    if (typeof window === 'undefined') return {};
    const attribution = track.getAttributionPayload ? track.getAttributionPayload({ city: activePlan.name }) : {};
    return attribution;
  };

  const validateFields = (requireEmail: boolean): string | null => {
    if (!name.trim()) return 'Please enter your full name.';
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) return 'Please enter a valid 10-digit mobile number.';
    if (requireEmail && (!email.trim() || !email.includes('@'))) {
      return 'Please enter a valid email address for your GST tax invoice & agreement.';
    }
    return null;
  };

  // Primary Conversion Path: Capture Lead -> Create Server Order -> Open Razorpay Checkout Modal
  const handlePayOnline = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const validationError = validateFields(true);
    if (validationError) {
      setStatusMessage({ text: validationError, type: 'error' });
      return;
    }

    setIsProcessingPay(true);

    try {
      const normalizedPhone = `+91${phone.replace(/\D/g, '').slice(-10)}`;
      const attribution = getAttribution();

      // 1. Capture lead + create Razorpay order on server
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          companyName: companyName.trim(),
          phone: normalizedPhone,
          email: email.trim(),
          city: activePlan.slug,
          purpose,
          source,
          attribution,
        }),
      });

      const data = await res.json();

      // Fire Google Ads lead conversion immediately because lead was saved on server
      if (data.leadCaptured) {
        fireGoogleAdsConversion({
          eventLabel: `VO Checkout Started - ${activePlan.name}`,
          source: 'razorpay_checkout_init',
          value: activePlan.basePriceInr,
          currency: 'INR',
          city: activePlan.name,
        });
      }

      if (!res.ok || !data.orderId) {
        setStatusMessage({
          text:
            data.error ||
            'Your enquiry has been saved! Our compliance advisor will call you within 15 minutes.',
          type: data.leadCaptured ? 'info' : 'error',
        });
        setIsProcessingPay(false);
        return;
      }

      // 2. Load Razorpay SDK dynamically
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded || !window.Razorpay) {
        setStatusMessage({
          text: 'Could not load payment window (please check connection). Your details are saved and our team will call you shortly.',
          type: 'info',
        });
        setIsProcessingPay(false);
        return;
      }

      // 3. Open Razorpay Checkout Modal
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'WeeSpaces Virtual Office',
        description: `${activePlan.name} Annual Plan (incl. 18% GST) — ${purpose}`,
        order_id: data.orderId,
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: normalizedPhone,
        },
        notes: {
          city: activePlan.name,
          companyName: companyName.trim(),
          purpose,
        },
        theme: {
          color: '#0A192F',
        },
        modal: {
          ondismiss: () => {
            setIsProcessingPay(false);
            setStatusMessage({
              text: 'Payment cancelled — don’t worry, your enquiry is saved! Click Pay Online anytime or request a 15-min callback below.',
              type: 'info',
            });
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                name: name.trim(),
                companyName: companyName.trim(),
                phone: normalizedPhone,
                email: email.trim(),
                city: activePlan.slug,
                purpose,
                attribution,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.verified) {
              fireRazorpayPurchaseConversion({
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                value: activePlan.totalPriceInr,
                city: activePlan.name,
                purpose,
              });

              const params = new URLSearchParams({
                paid: 'true',
                order_id: response.razorpay_order_id,
                payment_id: response.razorpay_payment_id,
                city: activePlan.name,
                amount: String(activePlan.totalPriceInr),
                purpose,
              });
              router.push(`/landing/thank-you?${params.toString()}`);
            } else {
              setStatusMessage({
                text: `Payment received (ID: ${response.razorpay_payment_id}), verifying signature... Our team will contact you shortly.`,
                type: 'info',
              });
              setIsProcessingPay(false);
            }
          } catch {
            setStatusMessage({
              text: `Payment ID ${response.razorpay_payment_id} received. Verification taking longer than expected — please WhatsApp us this ID for priority activation.`,
              type: 'info',
            });
            setIsProcessingPay(false);
          }
        },
      });

      rzp.on('payment.failed', (failResp: any) => {
        setIsProcessingPay(false);
        setStatusMessage({
          text:
            failResp?.error?.description ||
            'Payment could not be completed. Your details are saved — retry or request a callback.',
          type: 'error',
        });
      });

      rzp.open();
    } catch {
      setStatusMessage({
        text: 'Network error while connecting to checkout. Please try again or request a callback.',
        type: 'error',
      });
      setIsProcessingPay(false);
    }
  };

  // Secondary Conversion Path: Capture Lead for 15-Min Compliance Callback (zero paywall)
  const handleRequestCallback = async () => {
    setStatusMessage(null);
    const validationError = validateFields(false);
    if (validationError) {
      setStatusMessage({ text: validationError, type: 'error' });
      return;
    }

    setIsSubmittingLead(true);
    try {
      const normalizedPhone = `+91${phone.replace(/\D/g, '').slice(-10)}`;
      const attribution = getAttribution();

      const res = await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          companyName: companyName.trim(),
          phone: normalizedPhone,
          email: email.trim(),
          location: activePlan.name,
          requirement: `Virtual Office — ${purpose}`,
          budget: `${formatINR(activePlan.basePriceInr)}/yr + GST`,
          source: `${source} (Callback Request)`,
          attribution,
        }),
      });

      if (!res.ok) throw new Error('Lead submit failed');

      fireGoogleAdsConversion({
        eventLabel: `VO Callback Requested - ${activePlan.name}`,
        source: 'vo_callback_form',
        value: activePlan.basePriceInr,
        currency: 'INR',
        city: activePlan.name,
      });

      setCallbackSuccess(true);
    } catch {
      setStatusMessage({
        text: 'Could not save request. Please tap WhatsApp below to connect instantly.',
        type: 'error',
      });
    } finally {
      setIsSubmittingLead(false);
    }
  };

  const waUrl = `https://wa.me/919207189111?text=${encodeURIComponent(
    `Hi WeeSpaces, I want to book the ${activePlan.name} Virtual Office (${formatINR(activePlan.basePriceInr)}/yr + GST) for ${purpose}. Name: ${name || 'Interested Buyer'}`
  )}`;

  if (callbackSuccess) {
    return (
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-gray-100 text-center text-navy">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h3 className="text-2xl font-black mb-2">Enquiry Received!</h3>
        <p className="text-sm text-gray-600 mb-5 leading-relaxed">
          Thank you, <strong>{name}</strong>. Our <strong>{activePlan.name}</strong> compliance specialist will call you on{' '}
          <strong>+91 {phone}</strong> within 15 minutes with sample Rent Agreement &amp; NOC drafts.
        </p>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5 text-left text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-gray-500">Selected Hub:</span>
            <span className="font-bold text-navy">{activePlan.name} ({activePlan.state})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Annual Subscription:</span>
            <span className="font-bold text-navy">{formatINR(activePlan.basePriceInr)} + 18% GST ({formatINR(activePlan.totalPriceInr)})</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setCallbackSuccess(false);
          }}
          className="w-full bg-navy hover:bg-navy/90 text-white font-bold py-3.5 px-5 rounded-xl text-sm flex items-center justify-center gap-2 mb-3 cursor-pointer"
        >
          <CreditCard className="w-4 h-4 text-accent" /> Want Instant 48-Hr Activation? Pay Online Now
        </button>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-3.5 px-5 rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4" /> Chat on WhatsApp Now
        </a>
      </div>
    );
  }

  return (
    <div
      id="lead-form"
      className={`bg-white rounded-3xl shadow-2xl border border-gray-100 text-navy relative overflow-hidden scroll-mt-24 ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      }`}
    >
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-navy via-accent to-emerald-500" />

      {/* Header */}
      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 text-navy text-[11px] font-black uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-accent" /> Instant Online Booking or Callback
        </div>
        <h3 className="text-xl sm:text-2xl font-black leading-tight">
          Book Your {activePlan.name} Virtual Office
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          NOC, Rent Agreement &amp; Electricity Bill issued within 48 hours.
        </p>
      </div>

      {/* City Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {Object.values(VIRTUAL_OFFICE_PLANS).map((plan) => {
          const isSelected = selectedCity === plan.slug;
          return (
            <button
              key={plan.slug}
              type="button"
              onClick={() => setSelectedCity(plan.slug)}
              className={`py-2 px-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                isSelected
                  ? 'bg-navy text-white border-navy shadow-md'
                  : 'bg-slate-50 text-navy border-slate-200 hover:border-navy/40'
              }`}
            >
              <div className="text-xs font-black leading-tight">{plan.name}</div>
              <div className={`text-[10px] font-bold mt-0.5 ${isSelected ? 'text-accent' : 'text-slate-500'}`}>
                {formatINR(plan.basePriceInr)}/yr
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Price Breakdown */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-5 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-navy">{activePlan.regionLabel}</div>
          <div className="text-[11px] text-gray-500">
            Base {formatINR(activePlan.basePriceInr)} + 18% GST ({formatINR(activePlan.gstAmountInr)})
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xl font-black text-navy">{formatINR(activePlan.totalPriceInr)}</div>
          <div className="text-[10px] font-bold text-emerald-700 uppercase">All-Incl. Annual</div>
        </div>
      </div>

      <form onSubmit={handlePayOnline} className="space-y-3.5">
        <div>
          <select
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            aria-label="Registration Purpose"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-semibold focus:bg-white focus:border-navy outline-none"
          >
            {VO_PURPOSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
          <input
            type="text"
            placeholder="Company / Brand Name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative flex">
            <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 text-gray-600 text-xs font-bold">
              +91
            </span>
            <input
              type="tel"
              required
              inputMode="tel"
              placeholder="10-Digit Mobile *"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full px-3 py-2.5 rounded-r-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
            />
          </div>
          <input
            type="email"
            placeholder="Email (for Tax Invoice)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
        </div>

        {statusMessage && (
          <div
            className={`text-xs font-semibold rounded-xl px-3.5 py-2.5 border ${
              statusMessage.type === 'error'
                ? 'bg-red-50 text-red-700 border-red-200'
                : statusMessage.type === 'info'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Primary CTA: Razorpay Online Checkout */}
        <button
          type="submit"
          disabled={isProcessingPay || isSubmittingLead}
          className="w-full bg-accent hover:bg-accent-light text-navy font-black py-3.5 px-5 rounded-xl text-sm sm:text-base shadow-lg shadow-accent/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {isProcessingPay ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Opening Razorpay Checkout...
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" /> Pay {formatINR(activePlan.totalPriceInr)} Online &amp; Get Docs <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Secondary CTA: Lead Capture Without Paying Immediately */}
        <button
          type="button"
          onClick={handleRequestCallback}
          disabled={isProcessingPay || isSubmittingLead}
          className="w-full bg-slate-100 hover:bg-slate-200 text-navy font-bold py-2.5 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
        >
          <PhoneCall className="w-3.5 h-3.5 text-navy" />
          {isSubmittingLead
            ? 'Saving Enquiry...'
            : 'Not ready to pay yet? Request a Free 15-Min Compliance Callback'}
        </button>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-[10px] text-gray-500 font-semibold">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Secured by Razorpay (UPI / Cards / Netbanking)
          </span>
          <span>•</span>
          <span>100% GST Verification Guarantee</span>
        </div>
      </form>
    </div>
  );
}
