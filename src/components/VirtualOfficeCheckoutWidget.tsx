'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Lock,
  PhoneCall,
  Share2,
  ShieldCheck,
  Sparkles,
  MessageCircle,
  Loader2,
  X,
} from 'lucide-react';
import {
  BOOKING_HOLD_AMOUNT_INR,
  CHECKOUT_ADDONS,
  CheckoutAddonId,
  KERALA_NY_8999_BASE_INR,
  PaymentOption,
  PlanTerm,
  PromoCode,
  VIRTUAL_OFFICE_PLANS,
  VO_PURPOSES,
  calculateCheckoutQuote,
  formatINR,
  getVirtualOfficePlan,
  isValidGSTIN,
} from '@/lib/razorpay/config';
import {
  fireGoogleAdsConversion,
  fireMetaInitiateCheckout,
  fireMetaLead,
  fireRazorpayPurchaseConversion,
  getMetaBrowserIds,
  track,
} from '@/lib/tracking';

interface VirtualOfficeCheckoutWidgetProps {
  defaultCity?: string;
  defaultPurpose?: string;
  defaultPlanTerm?: PlanTerm;
  defaultPaymentOption?: PaymentOption;
  promoCode?: PromoCode;
  keralaOnly?: boolean;
  offerBannerText?: string;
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
  defaultPlanTerm = '1yr',
  defaultPaymentOption = 'full',
  promoCode,
  keralaOnly = false,
  offerBannerText,
  source = 'Virtual Office Page',
  compact = false,
}: VirtualOfficeCheckoutWidgetProps) {
  const router = useRouter();
  const initialPlan = getVirtualOfficePlan(defaultCity);

  const [widgetMode, setWidgetMode] = useState<'book' | 'enquire'>('enquire');
  const [selectedCity, setSelectedCity] = useState<string>(initialPlan.slug);
  const [planTerm, setPlanTerm] = useState<PlanTerm>(defaultPlanTerm);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>(defaultPaymentOption);
  const [selectedAddons, setSelectedAddons] = useState<CheckoutAddonId[]>([]);
  const [showAddons, setShowAddons] = useState(false);
  const [purpose, setPurpose] = useState<string>(defaultPurpose);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [showGstinField, setShowGstinField] = useState(false);
  const [gstin, setGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [sampleTab, setSampleTab] = useState<'noc' | 'agreement' | 'utility'>('noc');

  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'error' | 'info' | 'success' } | null>(null);
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [callbackSuccess, setCallbackSuccess] = useState(false);

  useEffect(() => {
    setSelectedCity(getVirtualOfficePlan(defaultCity).slug);
  }, [defaultCity]);

  // Preload Razorpay Checkout JS in the background so tapping Pay opens the modal instantly (<0.5s)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      loadRazorpaySdk().catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleCityEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ city?: string; purpose?: string }>;
      if (customEvent.detail?.city) {
        setSelectedCity(getVirtualOfficePlan(customEvent.detail.city).slug);
      }
      if (customEvent.detail?.purpose) {
        setPurpose(customEvent.detail.purpose);
      }
    };
    window.addEventListener('weespaces:selectVoCity', handleCityEvent);
    return () => window.removeEventListener('weespaces:selectVoCity', handleCityEvent);
  }, []);

  const toggleAddon = (id: CheckoutAddonId) => {
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const quote = calculateCheckoutQuote(selectedCity, paymentOption, planTerm, promoCode, selectedAddons);
  const activePlan = quote.plan;
  const displayedPlans = Object.values(VIRTUAL_OFFICE_PLANS).filter((p) =>
    keralaOnly ? p.state === 'Kerala' : true
  );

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
    if (gstin.trim() && !isValidGSTIN(gstin)) {
      return 'Please enter a valid 15-character GSTIN (e.g., 32AAAAA0000A1Z5) or clear the field.';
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
      const metaBrowserIds = getMetaBrowserIds();
      const checkoutEventId = `ic_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      // Fire browser InitiateCheckout with matching eventID for CAPI deduplication
      fireMetaInitiateCheckout({
        eventId: checkoutEventId,
        value: quote.payableInr,
        city: activePlan.name,
        purpose,
      });

      // 1. Capture lead + create Razorpay order on server
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          companyName: companyName.trim(),
          gstin: gstin.trim().toUpperCase(),
          phone: normalizedPhone,
          email: email.trim(),
          city: activePlan.slug,
          planTerm,
          promoCode: quote.promoCode || '',
          addons: selectedAddons,
          paymentOption,
          purpose,
          source,
          metaEventId: checkoutEventId,
          metaBrowserIds,
          attribution,
        }),
      });

      const data = await res.json();

      // Fire Google Ads lead conversion immediately because lead was saved on server
      if (data.leadCaptured) {
        fireGoogleAdsConversion({
          eventLabel: `VO Checkout Started - ${activePlan.name} (${paymentOption})`,
          source: 'razorpay_checkout_init',
          value: quote.payableInr,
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
        description:
          paymentOption === 'booking_hold'
            ? `${quote.effectiveHubLabel} Priority Price-Lock Token (Credited 100% to Plan) — ${purpose}`
            : `${quote.effectiveHubLabel} · ${quote.termLabel} (incl. 18% GST) — ${purpose}`,
        order_id: data.orderId,
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: normalizedPhone,
        },
        notes: {
          city: activePlan.name,
          companyName: companyName.trim(),
          gstin: gstin.trim().toUpperCase(),
          paymentOption,
          addons: quote.addonsSummary || 'None',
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
            // Notify BDM team immediately of warm checkout drop-off
            fetch('/api/capture-lead', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: name.trim(),
                companyName: companyName.trim(),
                phone: normalizedPhone,
                email: email.trim(),
                location: `${quote.effectiveHubLabel} (${activePlan.state})`,
                budget: `${formatINR(quote.payableInr)} (${paymentOption === 'booking_hold' ? 'Price-Lock Token' : quote.termLabel})`,
                source: `${source} — Warm Checkout Drop-off`,
                requirement: `Opened Razorpay & closed without paying (${purpose}) — Call within 10 mins`,
                landing: typeof window !== 'undefined' ? window.location.href : '',
                ...attribution,
              }),
            }).catch(() => {});
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const purchaseEventId = `purchase_${response.razorpay_payment_id}`;
            const verifyRes = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                name: name.trim(),
                companyName: companyName.trim(),
                gstin: gstin.trim().toUpperCase(),
                phone: normalizedPhone,
                email: email.trim(),
                city: activePlan.slug,
                planTerm,
                promoCode: quote.promoCode || '',
                addons: selectedAddons,
                paymentOption,
                purpose,
                metaEventId: purchaseEventId,
                metaBrowserIds,
                attribution,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.verified) {
              fireRazorpayPurchaseConversion({
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                value: quote.payableInr,
                city: activePlan.name,
                purpose,
                metaEventId: purchaseEventId,
              });

              const params = new URLSearchParams({
                paid: 'true',
                order_id: response.razorpay_order_id,
                payment_id: response.razorpay_payment_id,
                city: quote.effectiveHubLabel,
                amount: String(quote.payableInr),
                payment_type: paymentOption,
                balance: String(quote.balanceRemainingInr),
                name: name.trim(),
                email: email.trim(),
                phone: normalizedPhone,
                company: companyName.trim(),
                gstin: gstin.trim().toUpperCase(),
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
    const validationError = validateFields(true);
    if (validationError) {
      setStatusMessage({ text: validationError, type: 'error' });
      return;
    }

    setIsSubmittingLead(true);
    try {
      const normalizedPhone = `+91${phone.replace(/\D/g, '').slice(-10)}`;
      const attribution = getAttribution();
      const metaBrowserIds = getMetaBrowserIds();
      const leadEventId = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const res = await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          companyName: gstin.trim()
            ? `${companyName.trim() || 'Individual'} (GSTIN: ${gstin.trim().toUpperCase()})`
            : companyName.trim(),
          phone: normalizedPhone,
          email: email.trim(),
          location: activePlan.name,
          requirement: `Virtual Office — ${purpose}`,
          budget: `${formatINR(quote.termBaseInr)}/yr + GST`,
          source: `${source} (Callback Request)`,
          metaEventId: leadEventId,
          metaBrowserIds,
          attribution,
        }),
      });

      if (!res.ok) throw new Error('Lead submit failed');

      fireMetaLead({
        eventId: leadEventId,
        value: quote.termBaseInr,
        city: activePlan.name,
        purpose,
      });

      fireGoogleAdsConversion({
        eventLabel: `VO Callback Requested - ${activePlan.name}`,
        source: 'vo_callback_form',
        value: quote.termBaseInr,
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
    `Hi WeeSpaces, I want to book the ${activePlan.name} Virtual Office (${formatINR(quote.termBaseInr)}/yr + GST) for ${purpose}. Name: ${name || 'Interested Buyer'}`
  )}`;

  if (callbackSuccess) {
    return (
      <div
        id="lead-form"
        className="bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-gray-100 text-navy relative overflow-hidden scroll-mt-24"
      >
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-accent to-navy" />

        {/* Step 2 Confirmation Banner */}
        <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 mb-4">
          <div className="w-9 h-9 bg-emerald-500 text-white rounded-full flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="text-sm font-black text-emerald-950">Enquiry Saved! Advisor Calling in 15 Mins</div>
            <p className="text-[11.5px] text-emerald-900/90 leading-snug mt-0.5">
              Thanks, <strong>{name}</strong>. We&apos;ve emailed details to <strong>{email}</strong> and our <strong>{activePlan.name}</strong> specialist will call <strong>+91 {phone}</strong> shortly.
            </p>
          </div>
        </div>

        {/* Step 2 Optional Instant Razorpay Fast-Track */}
        <div className="mb-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <Sparkles className="w-3 h-3 text-amber-700" /> Optional Step 2 · Skip the Wait
          </div>
          <h3 className="text-lg sm:text-xl font-black leading-tight">
            {quote.promoApplied
              ? `Lock the Digital-Only ₹8,999/yr Rate Right Now`
              : `Want Priority 48-Hr Docs? Reserve ${activePlan.name} Online`}
          </h3>
          <p className="text-[11.5px] text-gray-600 mt-1 leading-snug">
            {quote.promoApplied
              ? 'Offline / callback bookings revert to standard ₹10,500/yr + GST. Lock ₹8,999/yr today with just ₹1,999 (100% credited to your plan).'
              : 'Skip the queue — reserve your commercial address online right now via UPI / Card.'}
          </p>
        </div>

        {/* 2-Card Instant Payment Option Selector */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <button
            type="button"
            onClick={() => setPaymentOption('booking_hold')}
            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              paymentOption === 'booking_hold'
                ? 'bg-amber-50/70 border-navy shadow-sm ring-1 ring-navy/15'
                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-black text-navy">Lock Rate Token</span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                100% Adjusted
              </span>
            </div>
            <div className="text-base font-black text-navy mt-0.5">{formatINR(BOOKING_HOLD_AMOUNT_INR)}</div>
            <div className="text-[10px] text-gray-500">Balance {formatINR(quote.balanceRemainingInr)} after draft</div>
          </button>

          <button
            type="button"
            onClick={() => setPaymentOption('full')}
            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              paymentOption === 'full'
                ? 'bg-emerald-50/70 border-navy shadow-sm ring-1 ring-navy/15'
                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-black text-navy">Pay Full Year</span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Fastest
              </span>
            </div>
            <div className="text-base font-black text-navy mt-0.5">{formatINR(quote.termTotalInr)}</div>
            <div className="text-[10px] text-gray-500">Incl. 18% GST · Zero due</div>
          </button>
        </div>

        {statusMessage && (
          <div
            className={`text-xs font-semibold rounded-xl px-3.5 py-2.5 border mb-3 ${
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

        {/* 1-Click Direct Razorpay Checkout (uses already-captured Name, Phone, Email) */}
        <form onSubmit={handlePayOnline} className="space-y-2.5">
          <button
            type="submit"
            disabled={isProcessingPay}
            className="w-full bg-accent hover:bg-accent-light text-navy font-black py-3.5 px-5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-accent/25 transition-all disabled:opacity-60"
          >
            {isProcessingPay ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Opening Razorpay Checkout...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                {paymentOption === 'booking_hold'
                  ? `Lock ${activePlan.name} Rate (${formatINR(BOOKING_HOLD_AMOUNT_INR)} via UPI/Card)`
                  : `Pay ${formatINR(quote.termTotalInr)} Online & Start Docs`}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Now
          </a>
          <a
            href="/samples/sample-noc.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-slate-100 hover:bg-slate-200 text-navy font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> View Sample NOC
          </a>
        </div>

        <div className="text-center mt-2.5 text-[10px] text-gray-500 font-medium">
          Secured by Razorpay · 100% GST Compliance Assurance · Non-refundable on buyer cancellation
        </div>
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
      <div className="mb-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 text-navy text-[11px] font-black uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-accent" />{' '}
          {widgetMode === 'enquire'
            ? offerBannerText || 'Step 1 of 2 · Free Quote & Sample NOC'
            : 'Direct Online Booking (Instant 48-Hr Docs)'}
        </div>
        <h3 className="text-xl sm:text-2xl font-black leading-tight">
          {widgetMode === 'enquire'
            ? `Get ${activePlan.name} Address, Sample NOC & Offer`
            : `Book Your ${activePlan.name} Virtual Office`}
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          {widgetMode === 'enquire'
            ? 'Zero payment required. Get exact building address, sample NOC & pricing in 60 seconds.'
            : 'NOC, Rent Agreement & Electricity Bill issued within 48 hours.'}
        </p>
      </div>

      {/* Back to Free Enquiry link when user explicitly switched to direct Book mode */}
      {widgetMode === 'book' && (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => {
              setWidgetMode('enquire');
              setStatusMessage(null);
            }}
            className="text-xs font-bold text-navy/70 hover:text-navy underline underline-offset-2 cursor-pointer"
          >
            ← Prefer a free quote &amp; callback first?
          </button>
        </div>
      )}

      {/* City Tabs */}
      <div className={`grid gap-2 mb-4 ${keralaOnly ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {displayedPlans.map((plan) => {
          const isSelected = selectedCity === plan.slug;
          const displayBase =
            promoCode === 'KERALA_NY_8999' && plan.state === 'Kerala'
              ? KERALA_NY_8999_BASE_INR
              : plan.basePriceInr;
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
                {promoCode === 'KERALA_NY_8999' && plan.state === 'Kerala' && (
                  <span className="line-through opacity-60 mr-1">{formatINR(plan.basePriceInr)}</span>
                )}
                {formatINR(displayBase)}/yr
              </div>
            </button>
          );
        })}
      </div>

      {/* Plan Duration / Multi-State Bundle Selector (only in Book mode, hidden on dedicated Kerala-only 8999 promo) */}
      {widgetMode === 'book' && !keralaOnly && (
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {[
            { id: '1yr', label: '1 Year', badge: 'Standard' },
            {
              id: '2yr',
              label: '2 Years',
              badge: `Save ${activePlan.slug === 'coimbatore' ? '₹4K' : '₹2K'}`,
            },
            { id: 'bundle_kerala_cbe', label: 'KL + CBE', badge: 'Save ₹2.5K' },
          ].map((t) => {
            const active = planTerm === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPlanTerm(t.id as PlanTerm)}
                className={`py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-50 border-accent text-navy shadow-xs'
                    : 'bg-white border-slate-200 text-gray-600 hover:border-navy/30'
                }`}
              >
                <div className="text-[11px] font-black leading-tight">{t.label}</div>
                <div className={`text-[9px] font-bold ${active ? 'text-emerald-700' : 'text-gray-400'}`}>
                  {t.badge}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Live Payment Mode & Price Breakdown (only in Book mode) */}
      {widgetMode === 'book' && (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPaymentOption('full')}
            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              paymentOption === 'full'
                ? 'bg-white border-navy shadow-sm ring-1 ring-navy/15'
                : 'bg-slate-100/70 border-transparent hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-black text-navy">
                {planTerm === 'bundle_kerala_cbe'
                  ? 'Pay Bundle'
                  : planTerm === '2yr'
                  ? 'Pay 2 Years'
                  : 'Pay Full Year'}
              </span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Fastest
              </span>
            </div>
            <div className="text-sm font-black text-navy mt-0.5">{formatINR(quote.termTotalInr)}</div>
            <div className="text-[10px] text-gray-500">Incl. 18% GST · Zero due</div>
          </button>

          <button
            type="button"
            onClick={() => setPaymentOption('booking_hold')}
            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              paymentOption === 'booking_hold'
                ? 'bg-white border-navy shadow-sm ring-1 ring-navy/15'
                : 'bg-slate-100/70 border-transparent hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-black text-navy">Lock ₹{promoCode === 'KERALA_NY_8999' ? '8,999' : 'Rate'} Token</span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                100% Adjusted
              </span>
            </div>
            <div className="text-sm font-black text-navy mt-0.5">{formatINR(BOOKING_HOLD_AMOUNT_INR)}</div>
            <div className="text-[10px] text-gray-500">Pay balance after KYC review</div>
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200/80">
          <div>
            <div className="text-xs font-bold text-navy">{quote.effectiveHubLabel}</div>
            <div className="text-[11px] text-gray-500">
              {paymentOption === 'booking_hold'
                ? `100% adjusted · Balance ${formatINR(quote.balanceRemainingInr)} after draft approval`
                : `Base ${formatINR(quote.termBaseInr)} + 18% GST (${formatINR(quote.termGstInr)})`}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xl font-black text-navy">{formatINR(quote.payableInr)}</div>
            <div className="text-[10px] font-bold text-emerald-700 uppercase">
              {paymentOption === 'booking_hold'
                ? 'Pay Today'
                : planTerm === 'bundle_kerala_cbe'
                ? 'Dual-State Pack'
                : planTerm === '2yr'
                ? '2-Yr All-Incl.'
                : 'All-Incl. Annual'}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Preview Sample Docs & Share With CA Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-1">
        <button
          type="button"
          onClick={() => setShowSampleModal(true)}
          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-navy hover:text-accent underline underline-offset-2 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" /> Preview Sample NOC &amp; Agreement
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(
            `Hi, please review this WeeSpaces Virtual Office option for our ${purpose}:\n• Hub: ${activePlan.regionLabel} (${activePlan.hubSubtitle})\n• Price: ${formatINR(quote.termBaseInr)}/year + 18% GST (${formatINR(quote.termTotalInr)} total — 18% ITC claimable)\n• Includes: Notarized Rent Agreement, Owner NOC, Commercial Electricity Bill & Physical GST Verification Support (48-hr turnaround)\n• Details: https://www.weespaces.in/virtual-office/${activePlan.slug}`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
        >
          <Share2 className="w-3.5 h-3.5" /> Share With My CA
        </a>
      </div>

      <form
        onSubmit={(e) => {
          if (widgetMode === 'enquire') {
            e.preventDefault();
            handleRequestCallback();
          } else {
            handlePayOnline(e);
          }
        }}
        className="space-y-3.5"
      >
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
            id="vo-name"
            type="text"
            required
            placeholder="Full Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
          <input
            type="text"
            placeholder="Company / Brand (Optional)"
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
            required
            placeholder="Email Address *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
        </div>

        {/* Optional High-Margin Power Add-Ons (collapsed by default to keep checkout frictionless) */}
        {widgetMode === 'book' && (
          <div>
            {!showAddons && selectedAddons.length === 0 ? (
              <button
                type="button"
                onClick={() => setShowAddons(true)}
                className="text-[11px] font-bold text-navy/75 hover:text-navy flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                Need 24-hr priority docs or mail forwarding? <span className="underline">Optional add-ons (+)</span>
              </button>
            ) : (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                    Optional Priority Add-Ons
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddons(false)}
                    className="text-[10px] font-bold text-gray-400 hover:text-navy cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {CHECKOUT_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                          checked
                            ? 'bg-amber-50/70 border-accent shadow-xs'
                            : 'bg-slate-50/80 border-slate-200 hover:border-navy/30'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-navy accent-navy cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-navy leading-tight">
                              {addon.title}
                            </span>
                            <span className="text-xs font-black text-emerald-700 whitespace-nowrap">
                              +{formatINR(addon.priceInr)}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-gray-500 leading-snug mt-0.5">
                            {addon.subtitle}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Optional B2B GSTIN Input for 18% ITC (Book mode only) */}
        {widgetMode === 'book' && (
        <div>
          {!showGstinField ? (
            <button
              type="button"
              onClick={() => setShowGstinField(true)}
              className="text-[11px] font-bold text-navy/80 hover:text-navy flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              Have an existing GSTIN? <span className="underline">Add GSTIN to claim 18% ITC ({formatINR(activePlan.gstAmountInr)} savings)</span>
            </button>
          ) : (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-900">
                  Company GSTIN (for {formatINR(activePlan.gstAmountInr)} Tax Credit Invoice)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowGstinField(false);
                    setGstin('');
                  }}
                  className="text-[10px] font-bold text-gray-500 hover:text-navy cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <input
                type="text"
                maxLength={15}
                placeholder="e.g., 32AAAAA0000A1Z5"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-lg border border-emerald-200 bg-white text-navy text-xs font-mono font-bold uppercase focus:border-navy outline-none"
              />
            </div>
          )}
        </div>
        )}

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

        {widgetMode === 'enquire' ? (
          <>
            <button
              type="submit"
              disabled={isSubmittingLead}
              className="w-full bg-accent hover:bg-accent-light text-navy font-black py-3.5 px-5 rounded-xl text-sm sm:text-base shadow-lg shadow-accent/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSubmittingLead ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending Details...
                </>
              ) : (
                <>
                  {quote.promoApplied
                    ? `Get ₹8,999 Offer & Sample NOC`
                    : `Get ${activePlan.name} Quote & Sample NOC`}{' '}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Zero Payment Required:</strong> Get exact address, sample NOC &amp; a 15-min compliance callback (plus instant online rate-lock option on next step).
              </span>
            </div>
            <div className="text-center pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setWidgetMode('book');
                  setStatusMessage(null);
                }}
                className="text-[11px] font-bold text-gray-500 hover:text-navy underline underline-offset-2 cursor-pointer"
              >
                Already spoke with our team? Skip to direct online payment →
              </button>
            </div>
          </>
        ) : (
          <>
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
                  <Lock className="w-4 h-4" />{' '}
                  {paymentOption === 'booking_hold'
                    ? `Lock ${activePlan.name} Rate (${formatINR(quote.payableInr)} Today)`
                    : `Pay ${formatINR(quote.payableInr)} Online & Get Docs`}{' '}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>100% GST Compliance Assurance:</strong> {paymentOption === 'booking_hold'
                  ? '₹1,999 token is credited 100% toward your plan (non-refundable on cancellation) & includes free doc revision if queried.'
                  : 'Compliant commercial address, NOC & Rent Agreement with free compliance revision support.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-[10px] text-gray-500 font-semibold">
              <span>Secured by Razorpay (UPI / Cards / Netbanking)</span>
              <span>•</span>
              <span>48-Hr Document Turnaround</span>
            </div>
          </>
        )}
      </form>

      {/* Sample NOC & Rent Agreement Preview Modal */}
      {showSampleModal && (
        <div className="fixed inset-0 z-[100] bg-navy/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 text-navy relative">
            <button
              type="button"
              onClick={() => setShowSampleModal(false)}
              aria-label="Close sample document preview"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Redacted Sample Preview
            </div>
            <h4 className="text-lg font-black mb-1">{activePlan.name} GST &amp; MCA Compliance Pack</h4>
            <p className="text-xs text-gray-500 mb-4">
              All 3 documents are issued on official stamp paper / letterhead in your company&apos;s name within 48 hours.
            </p>

            <div className="flex gap-1.5 mb-3">
              {[
                { id: 'noc', label: 'Owner NOC' },
                { id: 'agreement', label: 'Rent Agreement' },
                { id: 'utility', label: 'Utility & Signage' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSampleTab(t.id as 'noc' | 'agreement' | 'utility')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    sampleTab === t.id ? 'bg-navy text-white' : 'bg-slate-100 text-gray-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div
              onContextMenu={(e) => e.preventDefault()}
              className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-slate-700 relative overflow-hidden select-none"
            >
              {sampleTab === 'noc' && (
                <div className="space-y-2.5">
                  <div className="max-h-[340px] overflow-y-auto rounded-xl border border-slate-200 bg-white">
                    <img
                      src="/samples/sample-noc.png"
                      alt="WeeSpaces Sample Non-Objection Certificate (Watermarked Non-Editable Preview)"
                      draggable={false}
                      className="w-full h-auto pointer-events-none select-none"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] px-1">
                    <span className="text-gray-500 font-medium">Watermarked &amp; flattened non-editable sample</span>
                    <a
                      href="/samples/sample-noc.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-navy underline hover:text-accent"
                    >
                      Open Watermarked PDF
                    </a>
                  </div>
                </div>
              )}
              {sampleTab === 'agreement' && (
                <div className="space-y-2.5">
                  <div className="max-h-[340px] overflow-y-auto rounded-xl border border-slate-200 bg-white">
                    <img
                      src="/samples/sample-rent-agreement-p1.png"
                      alt="WeeSpaces Sample Rent Agreement Page 1 (Watermarked Non-Editable Preview)"
                      draggable={false}
                      className="w-full h-auto pointer-events-none select-none"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] px-1">
                    <span className="text-gray-500 font-medium">Page 1 of 6 · Watermarked non-editable sample</span>
                    <a
                      href="/samples/sample-rent-agreement.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-navy underline hover:text-accent"
                    >
                      View Full 6-Page Watermarked PDF
                    </a>
                  </div>
                </div>
              )}
              {sampleTab === 'utility' && (
                <div className="p-2 font-mono text-[11px] space-y-2 leading-relaxed">
                  <div className="font-bold text-navy border-b border-slate-200 pb-1">
                    LATEST COMMERCIAL UTILITY BILL + ENTRANCE SIGNAGE
                  </div>
                  <p>
                    1. Latest KSEB / TANGEDCO Commercial Electricity Bill &amp; Municipal Property Tax Receipt matching the exact door number.
                  </p>
                  <p>
                    2. Physical Company Nameboard mounted at our {activePlan.name} reception prior to GST field verification.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowSampleModal(false)}
              className="w-full mt-4 bg-accent hover:bg-accent-light text-navy font-black py-3 rounded-xl text-sm cursor-pointer"
            >
              Got It — Continue Booking {activePlan.name}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
