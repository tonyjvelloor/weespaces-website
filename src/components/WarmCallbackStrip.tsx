'use client';

import { useState } from 'react';
import { PhoneCall, CheckCircle2, ArrowRight, Loader2, MessageCircle } from 'lucide-react';
import { fireGoogleAdsConversion, fireMetaLead, getMetaBrowserIds } from '@/lib/tracking';

interface WarmCallbackStripProps {
  source?: string;
  keralaOnly?: boolean;
  heading?: string;
  subheading?: string;
  requirement?: string;
}

export default function WarmCallbackStrip({
  source = 'Homepage — 5-Min Callback Strip',
  keralaOnly = false,
  heading = 'Still comparing options or checking with your CA?',
  subheading = 'Drop your number — our hub advisor will call you in 5 minutes with exact address, sample NOC & pricing. Zero spam.',
  requirement = 'Warm Lead — Requested 5-Min Callback',
}: WarmCallbackStripProps) {
  const cities = keralaOnly
    ? ['Kochi', 'Trivandrum', 'Calicut']
    : ['Kochi', 'Trivandrum', 'Calicut', 'Coimbatore'];

  const [city, setCity] = useState(cities[0]);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const normalizedPhone = `+91${digits}`;
      const metaBrowserIds = getMetaBrowserIds();
      const leadEventId = `lead_cb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const res = await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Quick Callback Lead',
          phone: normalizedPhone,
          email: email.trim(),
          location: city,
          requirement,
          source,
          landing: typeof window !== 'undefined' ? window.location.href : '',
          metaEventId: leadEventId,
          metaBrowserIds,
        }),
      });

      if (!res.ok) throw new Error('Failed');

      fireMetaLead({
        eventId: leadEventId,
        city,
        purpose: requirement,
        value: city === 'Coimbatore' ? 24000 : 10500,
      });

      fireGoogleAdsConversion({
        eventLabel: `Quick Callback Strip - ${city}`,
        source: 'warm_callback_strip',
        city,
      });

      setSubmitted(true);
    } catch {
      setError('Could not submit right now. Please tap WhatsApp or call +91 92071 89111.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="w-full bg-surface py-space-xl">
      <div className="max-w-[1280px] mx-auto px-gutter-mobile lg:px-gutter-desktop">
        <div className="bg-surface-navy text-on-primary rounded-2xl p-6 sm:p-8 shadow-lg border border-white/10 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-secondary/15 rounded-full blur-3xl pointer-events-none" />

          {submitted ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Callback Request Received!</h3>
                  <p className="text-sm text-text-on-dark-muted">
                    Our <strong className="text-white">{city}</strong> advisor will call you on{' '}
                    <strong className="text-white">+91 {phone}</strong> within 5–15 minutes.
                  </p>
                </div>
              </div>
              <a
                href={`https://wa.me/919207189111?text=${encodeURIComponent(
                  `Hi WeeSpaces, I just requested a callback for ${city}. My number is +91 ${phone}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm shrink-0 transition-colors"
              >
                <MessageCircle className="w-4 h-4" /> Chat on WhatsApp Now
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-accent-warm-gold text-[11px] font-bold uppercase tracking-wider mb-2">
                  <PhoneCall className="w-3.5 h-3.5" /> Free 5-Min Expert Callback
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight mb-1.5">
                  {heading}
                </h3>
                <p className="text-sm text-text-on-dark-muted leading-relaxed">
                  {subheading}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {cities.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCity(c)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        city === c
                          ? 'bg-secondary text-on-secondary shadow-sm'
                          : 'bg-white/10 text-white/80 hover:bg-white/20'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl bg-white/15 border border-r-0 border-white/20 text-white/90 text-xs font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      inputMode="tel"
                      placeholder="10-digit mobile *"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full px-3.5 py-3 rounded-r-xl bg-white text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="Email address *"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl bg-white text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-5 py-3 rounded-xl bg-secondary hover:bg-accent-orange-hover text-on-secondary font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 shadow-md"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      Call Me Back &amp; Email Details <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {error && <p className="text-xs text-red-300 font-semibold">{error}</p>}
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
