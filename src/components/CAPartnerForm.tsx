'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { fireGoogleAdsConversion, fireMetaLead, getMetaBrowserIds } from '@/lib/tracking';

export default function CAPartnerForm() {
  const [name, setName] = useState('');
  const [firmName, setFirmName] = useState('');
  const [role, setRole] = useState('Chartered Accountant (CA)');
  const [city, setCity] = useState('Kochi / Kerala');
  const [monthlyVolume, setMonthlyVolume] = useState('3–10 clients / month');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const digits = phone.replace(/\D/g, '');
    if (!name.trim() || !firmName.trim()) {
      setError('Please enter your name and firm / practice name.');
      return;
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile / WhatsApp number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedPhone = `+91${digits}`;
      const metaBrowserIds = getMetaBrowserIds();
      const leadEventId = `lead_ca_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const res = await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          companyName: `${firmName.trim()} (${role})`,
          phone: normalizedPhone,
          email: email.trim(),
          location: city,
          teamSize: monthlyVolume,
          requirement: `CA/CS Partner Program — ${role} (${monthlyVolume})`,
          source: 'CA / CS Partner Portal (/virtual-office/ca-partner)',
          landing: typeof window !== 'undefined' ? window.location.href : '',
          metaEventId: leadEventId,
          metaBrowserIds,
        }),
      });

      if (!res.ok) throw new Error('Failed to submit');

      fireMetaLead({
        eventId: leadEventId,
        city,
        purpose: 'CA/CS Partner Onboarding',
        value: 10500,
      });

      fireGoogleAdsConversion({
        eventLabel: `CA Partner Signup - ${firmName.trim()}`,
        source: 'ca_partner_form',
        city,
      });

      setSubmitted(true);
    } catch {
      setError('Could not save your partner request right now. Please WhatsApp us at +91 92071 89111.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 text-center text-navy">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h3 className="text-2xl font-black mb-2">Partner Application Received!</h3>
        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
          Thank you, <strong>{name}</strong> ({firmName}). Our Partner Desk will share your wholesale rate card &amp; white-label NOC kit on <strong>{email}</strong> and call <strong>+91 {phone}</strong> within 1 working hour.
        </p>
        <a
          href={`https://wa.me/919207189111?text=${encodeURIComponent(
            `Hi WeeSpaces Partner Team, I'm ${name} from ${firmName} (${role}, ${monthlyVolume}). Looking forward to activating our Virtual Office Partner account.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-3.5 px-5 rounded-xl text-sm inline-flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4" /> Connect With Partner Desk on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-gray-100 text-navy space-y-4">
      <div>
        <h3 className="text-xl sm:text-2xl font-black">Activate Your Partner Account</h3>
        <p className="text-xs text-gray-500 mt-1">
          Takes 30 seconds. Get wholesale pricing, sample NOC PDFs &amp; dedicated BDM support.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          required
          placeholder="Your Full Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
        />
        <input
          type="text"
          required
          placeholder="Firm / Practice Name *"
          value={firmName}
          onChange={(e) => setFirmName(e.target.value)}
          className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-slate-50 text-sm font-semibold focus:bg-white focus:border-navy outline-none"
        >
          <option>Chartered Accountant (CA)</option>
          <option>Company Secretary (CS)</option>
          <option>Tax / GST Consultant</option>
          <option>Legal / Incorporation Agency</option>
          <option>E-Commerce Seller Agency</option>
        </select>

        <select
          value={monthlyVolume}
          onChange={(e) => setMonthlyVolume(e.target.value)}
          className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-slate-50 text-sm font-semibold focus:bg-white focus:border-navy outline-none"
        >
          <option>1–2 clients / month</option>
          <option>3–10 clients / month</option>
          <option>10–25 clients / month</option>
          <option>25+ clients / month</option>
        </select>
      </div>

      <input
        type="text"
        placeholder="City / Operating Region"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex">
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
            className="w-full px-3 py-3 rounded-r-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
          />
        </div>
        <input
          type="email"
          required
          placeholder="Official Email *"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-slate-50 text-sm font-medium focus:bg-white focus:border-navy outline-none"
        />
      </div>

      {error && (
        <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-accent hover:bg-accent-light text-navy font-black py-3.5 px-5 rounded-xl text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
          </>
        ) : (
          <>
            Join Partner Network &amp; Get Wholesale Rates <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
