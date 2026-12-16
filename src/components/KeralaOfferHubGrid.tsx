'use client';

import { MapPin, Lock } from 'lucide-react';

const KERALA_HUBS = [
  {
    slug: 'kochi',
    city: 'Kochi',
    area: 'Kadavanthra · Palarivattom · Infopark Corridor',
    badge: 'Most Popular',
  },
  {
    slug: 'trivandrum',
    city: 'Trivandrum',
    area: 'Pattom · Near Technopark',
    badge: 'Capital Hub',
  },
  {
    slug: 'calicut',
    city: 'Calicut',
    area: 'East Nadakkave · Cyberpark Zone',
    badge: 'Malabar Hub',
  },
];

export default function KeralaOfferHubGrid() {
  const handleSelectCity = (slug: string, city: string) => {
    if (typeof window !== 'undefined') {
      if (typeof (window as any).fbq === 'function') {
        try {
          (window as any).fbq('track', 'ViewContent', {
            value: 8999,
            currency: 'INR',
            content_name: `Kerala Offer - ${city}`,
            content_type: 'product',
          });
        } catch {}
      }
      window.dispatchEvent(new CustomEvent('weespaces:selectVoCity', { detail: { city: slug } }));
      document.getElementById('lead-form')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="grid md:grid-cols-3 gap-8">
      {KERALA_HUBS.map((hub) => (
        <div
          key={hub.slug}
          className="bg-white rounded-3xl p-7 border border-gray-200 hover:border-accent hover:shadow-xl transition-all text-center flex flex-col justify-between"
        >
          <div>
            <span className="inline-block text-[11px] font-black uppercase tracking-wider bg-navy text-accent px-3 py-1 rounded-full mb-4">
              {hub.badge}
            </span>
            <div className="w-14 h-14 bg-navy/5 rounded-full flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-7 h-7 text-navy" />
            </div>
            <h3 className="text-2xl font-black text-navy mb-1">{hub.city}</h3>
            <p className="text-gray-500 text-sm mb-5">{hub.area}</p>
          </div>

          <div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl py-3 px-4 mb-4">
              <div className="text-xs text-gray-500 line-through font-bold">₹10,500/yr + GST</div>
              <div className="text-2xl font-black text-emerald-700">₹8,999/yr + GST</div>
              <div className="text-[11px] font-bold text-navy mt-0.5">
                ₹10,619 all-incl. · or ₹1,999 Price-Lock Token
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelectCity(hub.slug, hub.city)}
              className="w-full bg-navy hover:bg-accent hover:text-navy text-white font-bold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" /> Lock {hub.city} @ ₹8,999
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
