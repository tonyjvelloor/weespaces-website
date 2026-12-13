"use client";

import { CheckCircle, Lock } from 'lucide-react';
import WhatsAppButton from '@/components/WhatsAppButton';

interface VoPricingCardsProps {
  highlightCity?: string;
}

export default function VoPricingCards({ highlightCity }: VoPricingCardsProps = {}) {
  const isCoimbatore = highlightCity?.toLowerCase() === 'coimbatore';
  const scrollForm = (targetCity?: string) => {
    if (targetCity && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('weespaces:selectVoCity', { detail: { city: targetCity } }));
    }
    const element = document.getElementById('lead-form');
    element?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
      {/* Kerala Card */}
      <div className={`rounded-3xl p-8 flex flex-col relative transition-all ${
        !isCoimbatore
          ? 'bg-navy text-white shadow-2xl md:scale-[1.03] border-2 border-accent z-10'
          : 'bg-white border border-gray-100 shadow-lg text-navy hover:shadow-xl'
      }`}>
        {!isCoimbatore && (
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-navy text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full whitespace-nowrap">
            Most Popular in Kerala
          </div>
        )}
        <h3 className="text-2xl font-bold mb-2">KERALA <span className={`text-sm font-normal block mt-1 ${!isCoimbatore ? 'text-white/70' : 'text-gray-500'}`}>(Kochi · Trivandrum · Calicut)</span></h3>
        
        <div className="my-8">
          <span className="text-5xl font-bold">₹10,500</span>
          <span className={`font-medium ml-2 ${!isCoimbatore ? 'text-white/60' : 'text-gray-400'}`}>/ year + GST</span>
          <p className={`text-sm font-medium mt-4 py-2 px-4 rounded-lg inline-block ${
            !isCoimbatore ? 'text-navy bg-accent' : 'text-accent bg-accent/10'
          }`}>
            That&apos;s just ₹875/month — less than a cup of coffee a day for a fully legal business address
          </p>
        </div>

        <div className="flex-grow">
          <ul className="space-y-4 mb-8">
            {[
              "Premium Business Address",
              "Address for GST compliance",
              "Rental Agreement & NOC",
              "Mail & Package Handling",
              "Company Name Board at Entrance",
              "On-site GST Verification Support"
            ].map((feature, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm">
                <CheckCircle className="w-5 h-5 text-accent shrink-0" />
                <span className={`font-medium ${!isCoimbatore ? 'text-white/90' : 'text-gray-600'}`}>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-auto">
          <button
            onClick={() => scrollForm(highlightCity && !isCoimbatore ? highlightCity : 'kochi')}
            className={`flex-1 py-4 px-4 rounded-full font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              !isCoimbatore ? 'bg-accent text-navy hover:bg-white' : 'bg-navy text-white hover:bg-accent hover:text-navy'
            }`}
          >
            <Lock className="w-4 h-4" /> Pay Online / Enquire
          </button>
          <WhatsAppButton 
            className={`flex-1 py-4 rounded-full font-bold transition-colors border-2 text-center flex items-center justify-center ${
              !isCoimbatore
                ? 'border-accent text-accent hover:bg-accent hover:text-navy'
                : 'border-navy text-navy hover:bg-navy hover:text-white'
            }`}
            contextOverride={{ city: highlightCity && !isCoimbatore ? highlightCity : 'Kochi', service: 'Virtual Office' }}
          >
            WhatsApp Us
          </WhatsAppButton>
        </div>
      </div>

      {/* Coimbatore Card */}
      <div className={`rounded-3xl p-8 flex flex-col relative transition-all ${
        isCoimbatore
          ? 'bg-navy text-white shadow-2xl md:scale-[1.03] border-2 border-accent z-10'
          : 'bg-white border border-gray-100 shadow-lg text-navy hover:shadow-xl'
      }`}>
        <div className={`absolute -top-4 left-1/2 -translate-x-1/2 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full whitespace-nowrap ${
          isCoimbatore ? 'bg-accent text-navy' : 'bg-navy text-white'
        }`}>
          Tamil Nadu Hub
        </div>
        
        <h3 className="text-2xl font-bold mb-2">COIMBATORE <span className={`text-sm font-normal block mt-1 ${isCoimbatore ? 'text-white/70' : 'text-gray-500'}`}>(Tamil Nadu)</span></h3>
        
        <div className="my-8">
          <span className="text-5xl font-bold">₹24,000</span>
          <span className={`font-medium ml-2 ${isCoimbatore ? 'text-white/60' : 'text-gray-400'}`}>/ year + GST</span>
          <p className={`text-sm font-medium mt-4 py-2 px-4 rounded-lg inline-block ${
            isCoimbatore ? 'text-navy bg-accent' : 'text-accent bg-accent/10'
          }`}>
            That&apos;s just ₹2,000/month for a fully compliant Tamil Nadu business address
          </p>
        </div>

        <div className="flex-grow">
          <ul className="space-y-4 mb-8">
            {[
              "Everything in Kerala plan",
              "Tamil Nadu GST Registration",
              "TN-specific documentation",
              "Manufacturing & IT Hub Address"
            ].map((feature, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm">
                <CheckCircle className="w-5 h-5 text-accent shrink-0" />
                <span className={`font-medium ${isCoimbatore ? 'text-white/90' : 'text-gray-600'}`}>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-auto">
          <button
            onClick={() => scrollForm('coimbatore')}
            className={`flex-1 py-4 px-4 rounded-full font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              isCoimbatore ? 'bg-accent text-navy hover:bg-white' : 'bg-navy text-white hover:bg-accent hover:text-navy'
            }`}
          >
            <Lock className="w-4 h-4" /> Pay Online / Enquire
          </button>
          <WhatsAppButton 
            className={`flex-1 py-4 rounded-full font-bold transition-colors border-2 text-center flex items-center justify-center ${
              isCoimbatore
                ? 'border-accent text-accent hover:bg-accent hover:text-navy'
                : 'border-navy text-navy hover:bg-navy hover:text-white'
            }`}
            contextOverride={{ city: 'Coimbatore', service: 'Virtual Office' }}
          >
            WhatsApp Us
          </WhatsAppButton>
        </div>
      </div>
    </div>
  );
}
