"use client";

import React, { useState } from 'react';

export default function LeadCapture() {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const pageUrl = typeof window !== 'undefined' ? window.location.href : 'https://weespaces.in';
      const res = await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: `+91${digits}`,
          email: email.trim(),
          name: 'Report Download Lead',
          requirement: '2026 Kerala Office Cost Report',
          source: 'Lead Magnet Banner',
          leadMagnet: 'pricing_guide',
          pageUrl,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to capture lead');
      }

      setSubmitted(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-surface-navy-muted text-on-primary p-space-md md:p-space-xl text-center rounded-2xl mx-gutter-mobile lg:mx-auto max-w-[1280px] my-space-2xl border border-secondary/20">
        <h3 className="font-headline-md text-headline-md font-bold mb-2">Check your inbox!</h3>
        <p className="font-body-md text-body-md text-on-primary-fixed-variant">
          We've recorded your email (<span className="text-secondary">{email}</span>) and queued the 2026 Office Cost Report for delivery.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-surface-navy text-on-primary px-space-xl py-space-xl md:py-space-2xl text-center rounded-2xl mx-gutter-mobile lg:mx-auto max-w-[1280px] my-space-3xl shadow-xl relative overflow-hidden">
      <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-secondary/20 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="relative z-10 max-w-2xl mx-auto">
        <span className="px-space-sm py-space-2xs rounded-full bg-surface-container-high/20 text-secondary font-label-caps text-label-caps uppercase tracking-wider font-bold inline-block mb-space-sm">
          Free Resource
        </span>
        <h2 className="font-headline-xl text-headline-xl font-bold mb-space-md">
          Get the 2026 Kerala Office Cost Report
        </h2>
        <p className="font-body-lg text-body-lg text-on-primary/80 mb-space-xl">
          See exactly how much you can save compared to a traditional lease. Access real data on fit-out costs, deposits, and monthly overheads in Kochi, Trivandrum, and Calicut.
        </p>

        {errorMsg && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 p-3 rounded-xl text-sm mb-4">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-space-sm max-w-2xl mx-auto">
          <div className="flex flex-1">
            <span className="inline-flex items-center px-3 rounded-l-xl bg-surface-card/90 border-r border-outline-variant/20 text-on-surface-variant font-bold text-sm">
              +91
            </span>
            <input 
              type="tel"
              inputMode="tel"
              placeholder="10-digit mobile *"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full px-space-md py-space-md rounded-r-xl bg-surface-card text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/50 placeholder:text-on-surface-variant/50"
              required
            />
          </div>
          <input 
            type="email" 
            placeholder="Work email *" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 px-space-md py-space-md rounded-xl bg-surface-card text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/50 placeholder:text-on-surface-variant/50"
            required
          />
          <button 
            type="submit"
            disabled={isSubmitting}
            className="px-space-lg py-space-md bg-secondary text-on-secondary font-bold rounded-xl hover:bg-accent-orange-hover transition-colors whitespace-nowrap disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-on-secondary border-t-transparent rounded-full animate-spin"></span>
                Sending...
              </>
            ) : (
              'Send Me the Report'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
