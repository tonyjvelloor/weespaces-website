import { CityData, ServiceType } from '@/data/locations';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight, Star, Clock, CheckCircle, Building, XCircle, MapPin } from 'lucide-react';
import { branchData } from '@/data/branches';
import ScrollReveal from '@/components/ui/ScrollReveal';
import VirtualOfficeCheckoutWidget from '@/components/VirtualOfficeCheckoutWidget';
import SEOFAQ from '@/components/SEOFAQ';
import VoPricingCards from '@/components/ui/VoPricingCards';
import VoDocumentChecklist from '@/components/ui/VoDocumentChecklist';
import VoHowItWorks from '@/components/ui/VoHowItWorks';
import LocalContactBlock from '@/components/ui/LocalContactBlock';
import TrustLayer from '@/components/ui/TrustLayer';
import VoComplianceLayer from '@/components/ui/VoComplianceLayer';
import VoInternalLinks from '@/components/ui/VoInternalLinks';
import { virtualOfficeFaqs } from '@/data/pricing';

export default function VirtualOfficeCityTemplate({ city, service }: { city: CityData, service: ServiceType }) {
  
  // Custom hero content based on city
  const isCoimbatore = city.slug === 'coimbatore';
  const cityPriceLabel = isCoimbatore ? '₹24,000/year + GST' : '₹10,500/year + GST';
  let heroTitle = `Virtual Office in ${city.name}`;
  let heroSub = `Get a premium virtual office and legally compliant business address in ${city.name} with complete documentation, mail handling, and on-demand workspace. Starting from ${cityPriceLabel}.`;
  let perks = ["Address for GST compliance", "Premium Business Address", "Mail Handling"];
  let quickAnswer = `A Virtual Office in ${city.name} by WeeSpaces provides a premium commercial address for GST registration, company incorporation, and professional mail handling, starting at ${cityPriceLabel}. It includes a legal rental agreement and NOC for instant government compliance without the overhead of physical space.`;

  if (city.slug === 'kochi') {
    heroTitle = `Virtual Office in Kochi | Palarivattom & Infopark`;
    heroSub = `The perfect launchpad for IT startups. Get a premium virtual office in Ernakulam, Palarivattom, and Infopark for GST and company incorporation starting at ₹10,500/year + GST.`;
    perks = ["Near Infopark", "₹10,500/yr + GST", "Virtual Office Ernakulam"];
  } else if (city.slug === 'trivandrum') {
    heroTitle = `Virtual Office in Trivandrum (Technopark)`;
    heroSub = `Establish your presence among government contractors and IT giants in Kerala's capital. Get your virtual office in Trivandrum starting at ₹10,500/year + GST.`;
    perks = ["Near Technopark", "₹10,500/yr + GST", "Mail Forwarding"];
  } else if (city.slug === 'coimbatore') {
    heroTitle = `Virtual Office in Coimbatore`;
    heroSub = `Fast-track your business expansion into Tamil Nadu's SME hub with a compliant registered office. Get your virtual office in Coimbatore at ₹24,000/year + GST.`;
    perks = ["Tamil Nadu GST", "₹24,000/yr + GST", "Meeting Room Access"];
  } else if (city.slug === 'calicut') {
    heroTitle = `Virtual Office Kozhikode (Calicut)`;
    heroSub = `Expand your regional footprint with a premium virtual office in Kozhikode (Calicut) for GST and mail handling starting at ₹10,500/year + GST.`;
    perks = ["Virtual Office Kozhikode", "₹10,500/yr + GST", "Regional Expansion"];
  }

  return (
    <div className="relative">
      {/* DESKTOP STICKY CTA (Mobile uses global MobileStickyCTA to avoid overlapping bottom bars) */}
      <div className="hidden lg:block fixed top-1/2 -translate-y-1/2 right-4 w-48 z-40">
        <div className="flex flex-col gap-3">
           <a href="#lead-form" className="flex items-center justify-center gap-1.5 bg-accent text-navy px-4 py-4 rounded-xl font-black shadow-lg hover:scale-105 transition-all text-sm">
             Lock Rate / Pay Online
           </a>
           <a href="#pricing" className="flex items-center justify-center gap-2 bg-white text-navy px-4 py-3.5 rounded-xl font-bold shadow-lg hover:scale-105 transition-all text-sm">
             View Plans
           </a>
           <a href="tel:+919207189111" className="flex items-center justify-center gap-1.5 bg-white text-navy px-3.5 py-3.5 rounded-xl font-bold shadow-lg hover:scale-105 transition-all text-sm">
             📞 Call
           </a>
        </div>
      </div>

      {/* 1. HERO (CONVERSION) */}
      <section className="relative min-h-[82vh] flex items-center justify-center overflow-hidden bg-navy">
        <Image src={city.gallery[0]} alt={`${service.name} in ${city.name}`} fill priority sizes="100vw" className="object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/40"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10 w-full grid lg:grid-cols-12 gap-12 items-center py-12 lg:py-16">
          <ScrollReveal className="lg:col-span-7">
            <div className="flex items-center gap-2 text-accent text-sm font-bold tracking-wider mb-6">
              <Link href="/virtual-office" className="hover:text-white transition-colors">VIRTUAL OFFICE</Link>
              <ChevronRight className="w-4 h-4 text-white/30" />
              <span className="uppercase">{city.name}</span>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              {heroTitle}
            </h1>
            
            <p className="text-xl md:text-2xl text-white/80 mb-8 max-w-2xl leading-relaxed font-light">
              {heroSub}
            </p>
            
            <div className="flex flex-wrap gap-3 mb-6">
              {perks.map((perk, i) => (
                <div key={i} className="glass rounded-xl px-4 py-2.5 border border-accent/20 flex items-center gap-2.5 text-white">
                  <CheckCircle className="w-4 h-4 text-accent" />
                  <span className="text-sm font-bold">{perk}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-7">
              <a
                href="#lead-form"
                className="lg:hidden inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-accent hover:bg-accent-light text-navy font-black text-sm shadow-lg"
              >
                Get Quote &amp; Sample NOC →
              </a>
              {(() => {
                const branchKey = city.slug === 'kochi' ? 'ernakulam' : city.slug;
                const verifiedBranch = branchData[branchKey];
                if (!verifiedBranch?.mapUrl) return null;
                return (
                  <a
                    href={verifiedBranch.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-accent" /> Verify Real {city.name} Hub on Google Maps ↗
                  </a>
                );
              })()}
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-5 max-w-2xl backdrop-blur-sm relative">
              <div className="absolute -top-3 -left-3 bg-accent text-navy p-2 rounded-lg shadow-lg">
                <span className="material-symbols-outlined text-xl leading-none">robot_2</span>
              </div>
              <h2 className="text-accent font-bold text-sm uppercase tracking-wider mb-2 ml-4">Quick Answer</h2>
              <p className="text-white/90 text-sm leading-relaxed ml-4">
                {quickAnswer}
              </p>
            </div>
          </ScrollReveal>
          
          <ScrollReveal direction="right" delay={0.2} className="lg:col-span-5 w-full max-w-lg mx-auto lg:mx-0 lg:ml-auto">
            <VirtualOfficeCheckoutWidget
              defaultCity={city.slug}
              defaultPaymentOption="booking_hold"
              source={`Virtual Office ${city.name} Hero`}
              compact
            />
          </ScrollReveal>
        </div>
      </section>

      {/* 2. AUTHORITY STRIP */}
      <section className="bg-white py-6 border-b border-gray-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 md:gap-12">
            <div className="flex items-center gap-2"><Star className="w-5 h-5 text-yellow-500 fill-yellow-500" /><span className="font-bold text-navy whitespace-nowrap">★★★★★ Google Rated</span></div>
            <div className="font-bold text-gray-500 whitespace-nowrap">100% GST Compliant</div>
            <div className="font-bold text-gray-500 whitespace-nowrap">Premium Locations</div>
            <div className="font-bold text-gray-500 whitespace-nowrap">48-Hour Setup</div>
            <div className="font-bold text-gray-500 whitespace-nowrap">Mail Handling Included</div>
          </div>
        </div>
      </section>

      {/* 3. DOCUMENTATION TRANSPARENCY & GST RULES */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <div className="bg-white p-8 md:p-12 rounded-3xl border border-accent/20 shadow-lg mb-16 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] pointer-events-none"></div>
              <h2 className="text-2xl md:text-3xl font-bold text-navy mb-4 flex items-center gap-3">
                <span className="material-symbols-outlined text-accent text-3xl">gavel</span>
                {city.slug === 'coimbatore' ? 'Tamil Nadu' : 'Kerala'} GST Registration Rules for {city.name}
              </h2>
              <p className="text-gray-600 leading-relaxed text-lg mb-6">
                {city.gstRegistrationRules}
              </p>
              <div className="inline-flex items-center gap-2 text-sm font-bold text-navy bg-accent/10 px-4 py-2 rounded-full border border-accent/20">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
                WeeSpaces virtual offices are 100% compliant with these local regulations.
              </div>
            </div>
          </ScrollReveal>

          <VoHowItWorks />
          
          {city.contactInfo && (
            <LocalContactBlock contactInfo={city.contactInfo} cityName={city.name} />
          )}

          <VoComplianceLayer />

          <VoDocumentChecklist />
        </div>
      </section>

      {/* 4. Removed Duplicate How It Works */}

      {/* 5. PRICING */}
      <section className="py-24 bg-navy text-white relative overflow-hidden" id="pricing">
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <ScrollReveal>
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-bold mb-4">Choose Your {city.name} Plan</h2>
              <p className="text-white/60 max-w-2xl mx-auto">From simple GST registration to full MCA Compliance Support.</p>
            </div>
          </ScrollReveal>
          
          {/* Reuse the VoPricingCards. They are styled to work on dark or light depending on context, but let's assume they look fine. */}
          {/* Since VoPricingCards has hardcoded text colors that might clash with dark bg, let's wrap it in a div that resets text. */}
          <div className="text-navy">
            <VoPricingCards highlightCity={city.slug} />
          </div>
        </div>
      </section>

      {/* 6. LOCAL CONTEXT & SEO */}
      <section className="py-20 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-16">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-navy mb-6">Why register your business in {city.name}?</h2>
            <div className="prose prose-lg text-gray-600 mb-8">
              <p>{city.description}</p>
            </div>

            {city.localGuideExpanded && city.localGuideExpanded.map((guide, i) => (
               <div key={i} className="mb-8">
                 <h3 className="text-xl font-bold text-navy mb-3">{guide.title}</h3>
                 <p className="text-gray-600 leading-relaxed">{guide.content}</p>
               </div>
            ))}
          </ScrollReveal>
          
          <ScrollReveal direction="right">
            {city.nearbyCompaniesList && (
              <div className="bg-gray-50 p-8 rounded-2xl border border-gray-100 shadow-sm mb-8">
                <h3 className="text-xl font-bold text-navy mb-4 flex items-center gap-2"><Building className="w-5 h-5 text-accent" /> Nearby Enterprise Ecosystem</h3>
                <p className="text-sm text-gray-500 mb-4">Position your company alongside industry leaders:</p>
                <div className="flex flex-wrap gap-2">
                  {city.nearbyCompaniesList.map((company, i) => (
                    <span key={i} className="px-3 py-1 bg-white border border-gray-200 rounded-md text-sm font-bold text-gray-700 shadow-sm">{company}</span>
                  ))}
                </div>
              </div>
            )}
            
            <h3 className="text-xl font-bold text-navy mb-4">Compliance & GST</h3>
            <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm text-gray-600">
              <p className="mb-0">{city.gstRegistrationRules}</p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 7. VIRTUAL OFFICE FAQS */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-4xl mx-auto px-6">
          <ScrollReveal>
            <h2 className="text-3xl md:text-4xl font-bold text-navy mb-12 text-center">Frequently Asked Questions</h2>
          </ScrollReveal>
          <SEOFAQ faqs={virtualOfficeFaqs} />
        </div>
      </section>

      {/* 8. INTERNAL LINKING ENGINE */}
      <VoInternalLinks city={city} service={service} />
      
    </div>
  );
}
