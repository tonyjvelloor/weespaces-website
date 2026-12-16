'use client';

import { useState, useEffect } from 'react';
import { X, FileText, ArrowRight, Sparkles, CheckCircle2, MessageCircle } from 'lucide-react';
import { fireGoogleAdsConversion, fireMetaLead, getMetaBrowserIds } from '@/lib/tracking';

export default function ExitIntentPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [hasTriggered, setHasTriggered] = useState(false);
  const [city, setCity] = useState('Kochi');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cities = ['Kochi', 'Trivandrum', 'Calicut', 'Coimbatore'];

  useEffect(() => {
    if (sessionStorage.getItem('exitIntentTriggered')) {
      setHasTriggered(true);
      return;
    }

    const triggerPopup = () => {
      if (!hasTriggered) {
        setIsVisible(true);
        setHasTriggered(true);
        sessionStorage.setItem('exitIntentTriggered', 'true');
      }
    };

    const mouseEvent = (e: MouseEvent) => {
      if (e.clientY < 20 && e.movementY < -10) {
        triggerPopup();
      }
    };

    document.addEventListener('mouseleave', mouseEvent);

    // Faster mobile trigger (18s) so warm visitors see it before bouncing
    const mobileTimer = setTimeout(() => {
      if (window.innerWidth < 768) {
        triggerPopup();
      }
    }, 18000);

    return () => {
      document.removeEventListener('mouseleave', mouseEvent);
      clearTimeout(mobileTimer);
    };
  }, [hasTriggered]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10 || !email.trim().includes('@') || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const normalizedPhone = `+91${digits}`;
      const metaBrowserIds = getMetaBrowserIds();
      const leadEventId = `lead_exit_main_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Exit Intent Warm Lead',
          phone: normalizedPhone,
          email: email.trim(),
          location: city,
          requirement: 'Requested Rate Card, Hub Addresses & Sample NOC on WhatsApp',
          source: 'Main Site Exit Intent Popup',
          leadMagnet: 'workspace_rate_card_and_sample_noc',
          landing: typeof window !== 'undefined' ? window.location.href : '',
          metaEventId: leadEventId,
          metaBrowserIds,
        }),
      });

      fireMetaLead({
        eventId: leadEventId,
        city,
        purpose: 'Exit Intent Rate Card & Sample NOC',
        value: city === 'Coimbatore' ? 24000 : 10500,
      });

      fireGoogleAdsConversion({
        eventLabel: `Main Exit Intent Lead - ${city}`,
        source: 'main_exit_intent',
        city,
      });

      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const closePopup = () => setIsVisible(false);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-2xl w-full max-w-4xl flex flex-col md:flex-row overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-300">
        {/* Close Button */}
        <button
          onClick={closePopup}
          aria-label="Close popup"
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side */}
        <div className="w-full md:w-5/12 bg-navy relative flex flex-col justify-center p-7 md:p-8">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-accent text-xs font-bold tracking-wider mb-5">
              <Sparkles className="w-3.5 h-3.5" /> FREE WHATSAPP PACK
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-3 leading-tight">
              Not ready to book yet? Get our Rate Card &amp; Sample NOC.
            </h2>
            <p className="text-white/80 text-sm leading-relaxed">
              Receive exact hub addresses, real office photos, Virtual Office pricing &amp; Sample GST NOC directly on WhatsApp.
            </p>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="w-full md:w-7/12 p-7 md:p-10 flex flex-col justify-center bg-gray-50">
          {submitted ? (
            <div className="text-center py-6">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold text-navy mb-2">Request Received!</h3>
              <p className="text-sm text-gray-600 mb-6">
                Our <strong>{city}</strong> advisor will share the Rate Card &amp; Sample NOC to{' '}
                <strong>+91 {phone}</strong> shortly.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href={`https://wa.me/919207189111?text=${encodeURIComponent(
                    `Hi WeeSpaces, please share the ${city} workspace rate card and sample Virtual Office NOC.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#25D366] hover:bg-[#1ebe5d] text-white px-6 py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-all"
                >
                  <MessageCircle className="w-4 h-4" /> Get It Immediately on WhatsApp
                </a>
                <button
                  onClick={closePopup}
                  className="bg-navy hover:bg-navy/90 text-white px-6 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer"
                >
                  Back to Site
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5 mb-4 text-navy font-bold text-sm">
                <FileText className="w-5 h-5 text-accent" />
                <span>What we&apos;ll send you (100% free):</span>
              </div>

              <ul className="space-y-2.5 mb-6 text-sm">
                {[
                  'Exact hub addresses & real photos across Kerala & Coimbatore',
                  'Sample GST & MCA Virtual Office NOC + Rent Agreement',
                  'Transparent coworking, private cabin & virtual office rate card',
                ].map((item, i) => (
                  <li key={i} className="flex items-start text-gray-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2.5 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <div className="grid grid-cols-4 gap-1.5">
                  {cities.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCity(c)}
                      className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        city === c
                          ? 'bg-navy text-white border-navy'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-navy/40'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="flex">
                  <span className="inline-flex items-center px-3.5 rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 text-gray-700 text-sm font-bold">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    placeholder="10-Digit WhatsApp / Mobile *"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="w-full bg-white border border-gray-200 text-navy px-4 py-3.5 rounded-r-xl outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all font-semibold text-sm"
                  />
                </div>

                <input
                  type="email"
                  placeholder="Work Email Address *"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-navy px-4 py-3.5 rounded-xl outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all font-semibold text-sm"
                />

                <button
                  type="submit"
                  disabled={isSubmitting || phone.replace(/\D/g, '').length !== 10 || !email.includes('@')}
                  className="w-full bg-accent hover:bg-accent/90 text-navy px-5 py-3.5 rounded-xl font-black text-sm transition-all flex items-center justify-center gap-2 group shadow-lg disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? 'Sending...' : `Send ${city} Rate Card & Sample NOC`}
                  {!isSubmitting && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                </button>
                <p className="text-center text-xs text-gray-400">
                  Zero payment required • Instant callback option • No spam
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
