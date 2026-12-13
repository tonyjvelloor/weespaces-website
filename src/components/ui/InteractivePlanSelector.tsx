'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import {
  VO_PURPOSES,
  formatINR,
  getVirtualOfficePlan,
} from '@/lib/razorpay/config';

export default function InteractivePlanSelector() {
  const [needsGst, setNeedsGst] = useState(true);
  const [needsIncorporation, setNeedsIncorporation] = useState(false);
  const [needsMail, setNeedsMail] = useState(false);
  const [needsMeeting, setNeedsMeeting] = useState(false);
  const [city, setCity] = useState('kochi');

  const selectedPlan = getVirtualOfficePlan(city);

  const recommendedFeatures = [
    needsGst
      ? 'Notarized Rent Agreement, Owner NOC & Commercial Utility Bill for GST'
      : 'Grade-A Commercial Business Address for Brand & Registrations',
    needsIncorporation
      ? 'MCA / ROC Compliant Registered Office Docs (Pvt Ltd / LLP / OPC)'
      : 'Dedicated Entrance Signage & Physical GST Verification Support',
    needsMail
      ? 'Front-Desk Mail & Courier Logging with Instant WhatsApp Alerts'
      : '48-Hour Digital Document Delivery + Zero Hidden Security Deposit',
    ...(needsMeeting ? ['Pay-Per-Use Meeting Rooms & Client Lounge Access Included'] : []),
  ];

  const derivedPurpose = needsIncorporation
    ? VO_PURPOSES[1]
    : needsGst
    ? VO_PURPOSES[0]
    : VO_PURPOSES[3];

  const handleProceed = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('weespaces:selectVoCity', {
          detail: { city: selectedPlan.slug, purpose: derivedPurpose },
        })
      );
    }
    const element = document.getElementById('lead-form');
    element?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-gray-100 max-w-4xl mx-auto -mt-10 relative z-20">
      <h2 className="text-3xl font-bold text-navy mb-8 text-center">Find Your Perfect Virtual Office</h2>
      
      <div className="grid md:grid-cols-2 gap-12 items-center">
        {/* Left Column: Questions */}
        <div className="space-y-4">
          <p className="text-gray-500 font-medium mb-2">What do you need? (Select all that apply)</p>
          
          <label className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl cursor-pointer hover:border-accent/50 transition-colors bg-gray-50/50">
            <input type="checkbox" className="w-5 h-5 text-accent rounded focus:ring-accent" checked={needsGst} onChange={(e) => setNeedsGst(e.target.checked)} />
            <span className="font-bold text-navy">GST Registration</span>
          </label>

          <label className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl cursor-pointer hover:border-accent/50 transition-colors bg-gray-50/50">
            <input type="checkbox" className="w-5 h-5 text-accent rounded focus:ring-accent" checked={needsIncorporation} onChange={(e) => setNeedsIncorporation(e.target.checked)} />
            <span className="font-bold text-navy">Company Incorporation (Pvt Ltd / LLP)</span>
          </label>

          <label className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl cursor-pointer hover:border-accent/50 transition-colors bg-gray-50/50">
            <input type="checkbox" className="w-5 h-5 text-accent rounded focus:ring-accent" checked={needsMail} onChange={(e) => setNeedsMail(e.target.checked)} />
            <span className="font-bold text-navy">Mail Handling &amp; Forwarding</span>
          </label>

          <label className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl cursor-pointer hover:border-accent/50 transition-colors bg-gray-50/50">
            <input type="checkbox" className="w-5 h-5 text-accent rounded focus:ring-accent" checked={needsMeeting} onChange={(e) => setNeedsMeeting(e.target.checked)} />
            <span className="font-bold text-navy">Meeting Room &amp; Workspace Access</span>
          </label>

          <div className="pt-2">
            <label htmlFor="selector-city" className="block text-gray-500 font-medium mb-2">Preferred Hub City</label>
            <select 
              id="selector-city"
              value={city} 
              onChange={(e) => setCity(e.target.value)}
              className="w-full p-4 rounded-xl border border-gray-200 focus:border-accent focus:ring-1 focus:ring-accent outline-none bg-white font-bold text-navy"
            >
              <option value="kochi">Kochi (Ernakulam · Kakkanad) — ₹10,500/yr + GST</option>
              <option value="trivandrum">Trivandrum (Pattom · Technopark) — ₹10,500/yr + GST</option>
              <option value="calicut">Calicut (Kozhikode · Cyberpark) — ₹10,500/yr + GST</option>
              <option value="coimbatore">Coimbatore (Tamil Nadu) — ₹24,000/yr + GST</option>
            </select>
          </div>
        </div>

        {/* Right Column: Live Configured Result */}
        <div className="bg-navy rounded-2xl p-8 text-center h-full flex flex-col justify-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-accent/20 rounded-full blur-[40px]"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-accent/20 rounded-full blur-[40px]"></div>
          
          <div className="relative z-10">
            <p className="text-white/60 font-medium tracking-widest uppercase text-xs mb-2">Configured Plan</p>
            <h3 className="text-3xl font-bold text-white mb-1">{selectedPlan.name} Virtual Office</h3>
            <p className="text-accent text-sm font-semibold mb-4">{selectedPlan.hubSubtitle}</p>

            <div className="inline-flex items-baseline gap-1.5 bg-white/10 border border-white/15 px-4 py-2 rounded-xl mb-6">
              <span className="text-2xl font-black text-white">{formatINR(selectedPlan.basePriceInr)}</span>
              <span className="text-xs text-white/70">/ year + GST ({formatINR(selectedPlan.monthlyEquivalentInr)}/mo)</span>
            </div>

            <div className="text-left bg-white/5 p-5 rounded-xl border border-white/10 mb-7">
              <ul className="space-y-3">
                {recommendedFeatures.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-white/85 text-sm">
                    <span className="material-symbols-outlined text-accent text-lg shrink-0">check_circle</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button 
              type="button"
              onClick={handleProceed}
              className="w-full bg-accent text-navy font-bold py-4 px-6 rounded-full hover:bg-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Book {selectedPlan.name} Plan Now
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
            <p className="text-white/50 text-xs mt-4">Pay online via Razorpay or book with a free 15-min callback.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
