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
  promoCode,
  keralaOnly = false,
  offerBannerText,
  source = 'Virtual Office Page',
  compact = false,
}: VirtualOfficeCheckoutWidgetProps) {
  const router = useRouter();
  const initialPlan = getVirtualOfficePlan(defaultCity);

  const [widgetMode, setWidgetMode] = useState<'book' | 'enquire'>('book');
  const [selectedCity, setSelectedCity] = useState<string>(initialPlan.slug);
  const [planTerm, setPlanTerm] = useState<PlanTerm>(defaultPlanTerm);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>('full');
  const [selectedAddons, setSelectedAddons] = useState<CheckoutAddonId[]>([]);
  const [purpose, setPurpose] = useState<string>(defaultPurpose);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [showGstinField, setShowGstinField] = useState(false);
  const [gstin, setGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [sampleTab, setSampleTab] = useState<'noc' | 'agreement' | 'utility'>('noc');
  const [sampleUnlocked, setSampleUnlocked] = useState(false);
  const [samplePhone, setSamplePhone] = useState('');
  const [sampleEmail, setSampleEmail] = useState('');
  const [isUnlockingSample, setIsUnlockingSample] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'error' | 'info' | 'success' } | null>(null);
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [callbackSuccess, setCallbackSuccess] = useState(false);

  useEffect(() => {
    setSelectedCity(getVirtualOfficePlan(defaultCity).slug);
  }, [defaultCity]);

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('voSampleUnlocked') === 'true') {
      setSampleUnlocked(true);
    }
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

  const handleUnlockSample = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = samplePhone.replace(/\D/g, '');
    const cleanedSampleEmail = sampleEmail.trim();
    if (digits.length !== 10 || !cleanedSampleEmail.includes('@') || isUnlockingSample) return;

    setIsUnlockingSample(true);
    try {
      const normalizedPhone = `+91${digits}`;
      const metaBrowserIds = getMetaBrowserIds();
      const leadEventId = `lead_sample_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || 'Sample NOC Viewer',
          companyName: companyName.trim(),
          phone: normalizedPhone,
          email: cleanedSampleEmail,
          location: `${activePlan.name} (${activePlan.state})`,
          budget: `${formatINR(quote.termBaseInr)}/yr + GST`,
          source: `${source} — Sample NOC Unlock`,
          requirement: `Warm Lead — Unlocked Sample NOC & Agreement (${purpose})`,
          landing: typeof window !== 'undefined' ? window.location.href : '',
          metaEventId: leadEventId,
          metaBrowserIds,
          ...getAttribution(),
        }),
      });

      fireMetaLead({
        eventId: leadEventId,
        city: activePlan.name,
        purpose: 'Sample NOC Unlock',
        value: quote.termBaseInr,
      });

      fireGoogleAdsConversion({
        eventLabel: `VO Sample NOC Unlocked - ${activePlan.name}`,
        source: 'sample_noc_unlock',
        city: activePlan.name,
      });

      if (!phone) setPhone(digits);
      if (!email) setEmail(cleanedSampleEmail);
      setSampleUnlocked(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('voSampleUnlocked', 'true');
      }
    } catch {
      setSampleUnlocked(true);
    } finally {
      setIsUnlockingSample(false);
    }
  };

  const waUrl = `https://wa.me/919207189111?text=${encodeURIComponent(
    `Hi WeeSpaces, I want to book the ${activePlan.name} Virtual Office (${formatINR(quote.termBaseInr)}/yr + GST) for ${purpose}. Name: ${name || 'Interested Buyer'}`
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

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-4 text-left text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-gray-500">Selected Hub:</span>
            <span className="font-bold text-navy">{activePlan.name} ({activePlan.state})</span>
          </div>
          {quote.promoApplied ? (
            <>
              <div className="flex justify-between">
                <span className="text-gray-500">Offline / Callback Rate:</span>
                <span className="font-bold text-gray-600">{formatINR(activePlan.basePriceInr)} + 18% GST ({formatINR(activePlan.totalPriceInr)})</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="text-emerald-700 font-bold">Digital-Only Online Rate:</span>
                <span className="font-black text-emerald-700">{formatINR(quote.termBaseInr)} + 18% GST (Save ₹1,771)</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span className="text-gray-500">Annual Subscription:</span>
              <span className="font-bold text-navy">{formatINR(quote.termBaseInr)} + 18% GST ({formatINR(quote.termTotalInr)})</span>
            </div>
          )}
        </div>

        {quote.promoApplied && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-left text-[11px] text-amber-950 leading-snug">
            <strong>Don&apos;t lose the ₹8,999/yr Digital-Only Offer!</strong> Lock this rate right now with a <strong>₹1,999 partial token</strong> (100% credited to your plan, balance due after CA/KYC review) before pricing reverts to ₹10,500/yr offline.
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (quote.promoApplied) {
              setWidgetMode('book');
              setPaymentOption('booking_hold');
            }
            setCallbackSuccess(false);
          }}
          className={`w-full font-black py-3.5 px-5 rounded-xl text-sm flex items-center justify-center gap-2 mb-3 cursor-pointer shadow-md transition-all ${
            quote.promoApplied
              ? 'bg-accent hover:bg-accent-light text-navy'
              : 'bg-navy hover:bg-navy/90 text-white'
          }`}
        >
          <CreditCard className={`w-4 h-4 ${quote.promoApplied ? 'text-navy' : 'text-accent'}`} />{' '}
          {quote.promoApplied
            ? `Lock ₹8,999 Digital-Only Rate Now (${formatINR(BOOKING_HOLD_AMOUNT_INR)} Token)`
            : 'Want Instant 48-Hr Activation? Pay Online Now'}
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
      <div className="mb-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 text-navy text-[11px] font-black uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-accent" />{' '}
          {offerBannerText || 'Instant Online Booking or Free Callback'}
        </div>
        <h3 className="text-xl sm:text-2xl font-black leading-tight">
          {widgetMode === 'enquire'
            ? `Get ${activePlan.name} Quote & Sample Docs`
            : `Book Your ${activePlan.name} Virtual Office`}
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          {widgetMode === 'enquire'
            ? 'Not ready to pay yet? Get exact address, sample NOC & pricing in 15 mins.'
            : 'NOC, Rent Agreement & Electricity Bill issued within 48 hours.'}
        </p>
      </div>

      {/* Dual-Mode Toggle: Book Online vs Just Exploring (Warm Lead Capture) */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-4">
        <button
          type="button"
          onClick={() => {
            setWidgetMode('book');
            setStatusMessage(null);
          }}
          className={`py-2 px-2.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            widgetMode === 'book'
              ? 'bg-navy text-white shadow-sm'
              : 'text-slate-600 hover:text-navy'
          }`}
        >
          <Lock className="w-3.5 h-3.5" /> {quote.promoApplied ? 'Lock ₹8,999 Online' : 'Book Online Now'}
        </button>
        <button
          type="button"
          onClick={() => {
            setWidgetMode('enquire');
            setStatusMessage(null);
          }}
          className={`py-2 px-2.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            widgetMode === 'enquire'
              ? 'bg-navy text-white shadow-sm'
              : 'text-slate-600 hover:text-navy'
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5" /> {quote.promoApplied ? 'Callback (₹10,500)' : 'Free Callback & Quote'}
        </button>
      </div>

      {/* Digital-Only Rate Notice when user switches to Offline Callback on ₹8,999 Offer */}
      {quote.promoApplied && widgetMode === 'enquire' && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 mb-4 text-[11px] text-amber-950 space-y-2">
          <div className="leading-snug">
            <strong>Digital-Only Offer Notice:</strong> The discounted <strong>₹8,999/yr + GST</strong> rate is strictly for online bookings (full payment or <strong>₹1,999 partial price-lock token</strong>). Offline callback bookings revert to standard <strong>₹10,500/yr + GST</strong>.
          </div>
          <button
            type="button"
            onClick={() => {
              setWidgetMode('book');
              setPaymentOption('booking_hold');
            }}
            className="inline-flex items-center gap-1 font-black text-navy underline underline-offset-2 hover:text-amber-700 cursor-pointer"
          >
            Lock ₹8,999 online now with ₹1,999 token (100% adjusted) →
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
              <span className="text-[11px] font-black text-navy">Lock Price Now</span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                100% Adjusted
              </span>
            </div>
            <div className="text-sm font-black text-navy mt-0.5">{formatINR(BOOKING_HOLD_AMOUNT_INR)}</div>
            <div className="text-[10px] text-gray-500">Price-lock token · Non-refundable</div>
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200/80">
          <div>
            <div className="text-xs font-bold text-navy">{quote.effectiveHubLabel}</div>
            <div className="text-[11px] text-gray-500">
              {paymentOption === 'booking_hold'
                ? `Credited 100% to plan · Balance ${formatINR(quote.balanceRemainingInr)} due after KYC`
                : `Base ${formatINR(quote.termBaseInr)} + 18% GST (${formatINR(quote.termGstInr)})`}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xl font-black text-navy">{formatINR(quote.payableInr)}</div>
            <div className="text-[10px] font-bold text-emerald-700 uppercase">
              {paymentOption === 'booking_hold'
                ? 'Price-Lock Token'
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
            required
            placeholder="Email Address *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 text-navy text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
        </div>

        {/* Optional High-Margin Power Add-Ons (Book mode only) */}
        {widgetMode === 'book' && (
          <div className="space-y-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Optional Priority Add-Ons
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
              className="w-full bg-navy hover:bg-navy/90 text-white font-black py-3.5 px-5 rounded-xl text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSubmittingLead ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending Details...
                </>
              ) : (
                <>
                  <PhoneCall className="w-4 h-4 text-accent" /> Get Free Callback + Sample NOC &amp; Quote <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Zero Payment Required:</strong> Our {activePlan.name} compliance advisor calls within 15 mins with exact address, sample NOC &amp; CA-ready PDF quote.
              </span>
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
                    ? `Lock ${activePlan.name} Rate (${formatINR(quote.payableInr)} Token)`
                    : `Pay ${formatINR(quote.payableInr)} Online & Get Docs`}{' '}
                  <ArrowRight className="w-4 h-4" />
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
                : quote.promoApplied
                ? 'Prefer offline callback? Request Callback (Standard ₹10,500/yr + GST applies)'
                : 'Not ready to pay yet? Request a Free 15-Min Compliance Callback'}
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
              {!sampleUnlocked && (
                <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-[3px] flex flex-col items-center justify-center p-5 text-center">
                  <div className="w-11 h-11 rounded-full bg-navy/10 text-navy flex items-center justify-center mb-2.5">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h5 className="text-sm font-black text-navy mb-1">
                    Unlock Full Sample NOC &amp; 6-Page Rent Agreement
                  </h5>
                  <p className="text-[11px] text-gray-600 mb-3 max-w-xs">
                    Enter your mobile number and email for instant access to the watermarked GST &amp; MCA compliance samples.
                  </p>
                  <form onSubmit={handleUnlockSample} className="w-full max-w-xs space-y-2">
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-100 text-gray-700 text-xs font-bold">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        inputMode="tel"
                        placeholder="10-Digit WhatsApp / Mobile *"
                        value={samplePhone}
                        onChange={(e) => setSamplePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        className="w-full px-3 py-2.5 rounded-r-xl border border-gray-300 bg-white text-navy text-sm font-semibold focus:border-navy outline-none"
                      />
                    </div>
                    <input
                      type="email"
                      required
                      placeholder="Email Address *"
                      value={sampleEmail}
                      onChange={(e) => setSampleEmail(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 bg-white text-navy text-sm font-semibold focus:border-navy outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isUnlockingSample || samplePhone.replace(/\D/g, '').length !== 10 || !sampleEmail.includes('@')}
                      className="w-full bg-accent hover:bg-accent-light text-navy font-black py-2.5 px-4 rounded-xl text-xs shadow-sm transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {isUnlockingSample ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Unlocking Samples...
                        </>
                      ) : (
                        <>
                          View Sample NOC &amp; Agreement Now <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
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
