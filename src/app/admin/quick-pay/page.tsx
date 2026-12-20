'use client';

import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  KeyRound,
  Loader2,
  MessageCircle,
  ShieldCheck,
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
} from '@/lib/razorpay/config';

export default function AdminQuickPayPage() {
  const [pin, setPin] = useState('');
  const [city, setCity] = useState('kochi');
  const [planTerm, setPlanTerm] = useState<PlanTerm>('1yr');
  const [useKerala8999Promo, setUseKerala8999Promo] = useState(false);
  const [selectedAddons, setSelectedAddons] = useState<CheckoutAddonId[]>([]);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>('full');
  const [purpose, setPurpose] = useState<string>(VO_PURPOSES[0]);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{
    shortUrl: string;
    whatsappShareUrl: string;
    paymentLinkId: string;
  } | null>(null);

  useEffect(() => {
    try {
      const savedPin = sessionStorage.getItem('weespaces_quick_pay_pin');
      if (savedPin) setPin(savedPin);
    } catch {}
  }, []);

  const activePromo: PromoCode | undefined =
    useKerala8999Promo && city !== 'coimbatore' && planTerm === '1yr' ? 'KERALA_NY_8999' : undefined;
  const quote = calculateCheckoutQuote(city, paymentOption, planTerm, activePromo, selectedAddons);

  const toggleAddon = (id: CheckoutAddonId) => {
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setCopied(false);
    setLoading(true);

    try {
      try {
        sessionStorage.setItem('weespaces_quick_pay_pin', pin);
      } catch {}

      const res = await fetch('/api/admin/quick-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin,
          city,
          planTerm,
          promoCode: activePromo || '',
          addons: selectedAddons,
          paymentOption,
          purpose,
          name,
          companyName,
          phone,
          email,
          gstin,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not generate payment link.');
      } else {
        setResult({
          shortUrl: data.shortUrl,
          whatsappShareUrl: data.whatsappShareUrl,
          paymentLinkId: data.paymentLinkId,
        });
      }
    } catch {
      setError('Network error while generating payment link.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.shortUrl) return;
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 font-sans text-navy">
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-navy text-white p-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/20 text-accent text-[11px] font-black uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Internal Sales Desk Tool
            </div>
            <h1 className="text-2xl font-black">20-Second Razorpay Quick-Pay</h1>
            <p className="text-xs text-white/70 mt-1">
              Generate exact GST-inclusive payment links &amp; send straight to the buyer on WhatsApp.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="p-6 space-y-4">
            {/* Sales PIN */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-accent" /> Sales Desk PIN *
              </label>
              <input
                type="password"
                required
                placeholder="Enter ADMIN_QUICK_PAY_PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:bg-white focus:border-navy outline-none"
              />
            </div>

            {/* Hub City */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Select Virtual Office Hub</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.values(VIRTUAL_OFFICE_PLANS).map((plan) => (
                  <button
                    key={plan.slug}
                    type="button"
                    onClick={() => setCity(plan.slug)}
                    className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                      city === plan.slug
                        ? 'bg-navy text-white border-navy shadow-sm'
                        : 'bg-slate-50 text-navy border-slate-200 hover:border-navy/40'
                    }`}
                  >
                    <div className="text-xs font-black">{plan.name}</div>
                    <div className={`text-[10px] font-bold ${city === plan.slug ? 'text-accent' : 'text-slate-500'}`}>
                      {formatINR(plan.basePriceInr)}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Plan Term + Digital-Only ₹8,999 Promo */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: '1yr', label: '1 Year' },
                  { id: '2yr', label: '2 Years' },
                  { id: 'bundle_kerala_cbe', label: 'KL + CBE' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setPlanTerm(t.id as PlanTerm);
                      if (t.id !== '1yr') setUseKerala8999Promo(false);
                    }}
                    className={`py-2 px-2 rounded-xl border text-xs font-black cursor-pointer transition-all ${
                      planTerm === t.id
                        ? 'bg-navy text-white border-navy'
                        : 'bg-slate-50 text-navy border-slate-200 hover:border-navy/40'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {city !== 'coimbatore' && planTerm === '1yr' && (
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-amber-300 bg-amber-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useKerala8999Promo}
                    onChange={(e) => setUseKerala8999Promo(e.target.checked)}
                    className="h-4 w-4 accent-navy rounded"
                  />
                  <div className="text-xs">
                    <span className="font-black text-navy">Apply Digital-Only Kerala Offer ({formatINR(KERALA_NY_8999_BASE_INR)}/yr + GST)</span>
                    <span className="block text-[10px] text-amber-900">₹10,619 incl. GST · Use to close Meta ad leads</span>
                  </div>
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CHECKOUT_ADDONS.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                        checked ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="h-3.5 w-3.5 accent-navy"
                      />
                      <span className="font-bold text-navy leading-tight">
                        {addon.title} <span className="text-emerald-700">+{formatINR(addon.priceInr)}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Payment Option */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentOption('full')}
                className={`p-3 rounded-xl border text-left cursor-pointer ${
                  paymentOption === 'full' ? 'bg-emerald-50 border-emerald-500' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-xs font-black">Full Plan (incl. GST)</div>
                <div className="text-lg font-black text-navy mt-0.5">{formatINR(quote.termTotalInr)}</div>
              </button>
              <button
                type="button"
                onClick={() => setPaymentOption('booking_hold')}
                className={`p-3 rounded-xl border text-left cursor-pointer ${
                  paymentOption === 'booking_hold' ? 'bg-amber-50 border-amber-500' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-xs font-black">Price-Lock Token</div>
                <div className="text-lg font-black text-navy mt-0.5">{formatINR(BOOKING_HOLD_AMOUNT_INR)}</div>
              </button>
            </div>

            {/* Purpose */}
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:bg-white focus:border-navy outline-none"
            >
              {VO_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            {/* Buyer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Buyer Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-navy outline-none"
              />
              <input
                type="tel"
                required
                placeholder="10-Digit WhatsApp Mobile *"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-navy outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Company Name (Optional)"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-navy outline-none"
              />
              <input
                type="email"
                placeholder="Buyer Email (Optional)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-navy outline-none"
              />
            </div>

            <input
              type="text"
              maxLength={15}
              placeholder="Buyer GSTIN (Optional, for 18% ITC Invoice)"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono uppercase focus:bg-white focus:border-navy outline-none"
            />

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent hover:bg-accent-light text-navy font-black py-3.5 px-5 rounded-xl text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Creating Razorpay Link...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" /> Generate {formatINR(quote.payableInr)} Payment Link
                </>
              )}
            </button>

            {result && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3 mt-4">
                <div className="flex items-center gap-2 text-emerald-800 font-black text-sm">
                  <CheckCircle2 className="w-5 h-5" /> Payment Link Ready ({result.paymentLinkId})
                </div>

                <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-xl p-2.5">
                  <input
                    type="text"
                    readOnly
                    value={result.shortUrl}
                    className="flex-1 text-xs font-mono font-bold text-navy outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <a
                    href={result.whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-black py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Send to Buyer on WhatsApp
                  </a>
                  <a
                    href={result.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white border border-slate-300 hover:bg-slate-50 text-navy font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open Link
                  </a>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
