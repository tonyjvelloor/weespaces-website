import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, Flame, MapPin, ShieldCheck, Star, Zap } from 'lucide-react';
import VirtualOfficeCheckoutWidget from '@/components/VirtualOfficeCheckoutWidget';
import TrustLayer from '@/components/ui/TrustLayer';
import VOExitIntentPopup from '@/components/VOExitIntentPopup';
import StickyMobileCTA from '@/components/StickyMobileCTA';
import EvergreenOfferTimer from '@/components/EvergreenOfferTimer';
import VoDocumentChecklist from '@/components/ui/VoDocumentChecklist';
import VoHowItWorks from '@/components/ui/VoHowItWorks';
import SEOFAQ from '@/components/SEOFAQ';
import { virtualOfficeFAQs } from '@/data/faqs';
import ScrollReveal from '@/components/ui/ScrollReveal';
import MouseGlowCard from '@/components/ui/MouseGlowCard';

export const metadata: Metadata = {
  title: 'Now or Never: Kerala Virtual Office ₹8,999/Year + GST | Year-End & New Year Upgrade Sale | WeeSpaces',
  description:
    'Limited Now-or-Never Year-End & New Year Upgrade Sale — Kerala Virtual Office at ₹8,999/year + GST (Regular ₹10,500). Valid for Kochi, Trivandrum & Calicut. NOC & Rent Agreement in 48 hours.',
  robots: 'noindex, nofollow',
};

export default function KeralaNewYearOfferPage() {
  const keralaHubs = [
    {
      city: 'Kochi',
      area: 'Kadavanthra · Palarivattom · Infopark Corridor',
      badge: 'Most Popular',
    },
    {
      city: 'Trivandrum',
      area: 'Pattom · Near Technopark',
      badge: 'Capital Hub',
    },
    {
      city: 'Calicut',
      area: 'East Nadakkave · Cyberpark Zone',
      badge: 'Malabar Hub',
    },
  ];

  const targetAudiences = [
    { title: 'Startups & Tech Companies', icon: 'rocket_launch' },
    { title: 'Amazon / Flipkart Sellers', icon: 'shopping_cart' },
    { title: 'Freelancers & Consultants', icon: 'laptop_mac' },
    { title: 'Pvt Ltd & LLP Founders', icon: 'domain' },
    { title: 'Remote-First Teams', icon: 'groups' },
    { title: 'Chartered Accountants', icon: 'account_balance' },
  ];

  return (
    <div className="bg-[#f8fafc] min-h-screen font-sans selection:bg-accent selection:text-navy">
      <VOExitIntentPopup />
      <StickyMobileCTA priceText="₹8,999" />

      {/* TOP EVERGREEN URGENCY BAR */}
      <div className="bg-gradient-to-r from-amber-500 via-accent to-amber-400 text-navy py-2.5 px-4 text-center text-xs sm:text-sm font-black tracking-wide">
        <span className="inline-flex items-center justify-center gap-2 flex-wrap">
          <Flame className="w-4 h-4 shrink-0" />
          <span>PRIORITY RATE LOCK (KERALA ONLY):</span>
          <span className="line-through opacity-70 font-bold">₹10,500</span>
          <span className="bg-navy text-white px-2 py-0.5 rounded-md">₹8,999/yr + GST</span>
          <EvergreenOfferTimer variant="bar" />
        </span>
      </div>

      {/* HERO SECTION */}
      <section className="relative pt-10 pb-20 overflow-hidden bg-navy">
        <div className="absolute inset-0 bg-[url('/images/kochi_coworking.jpg')] opacity-[0.15] mix-blend-overlay bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/60 to-navy" />

        <div className="container relative z-10 mx-auto px-4 max-w-7xl">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Direct Response Copy */}
            <div className="lg:col-span-7 text-white pt-2">
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <span className="inline-flex items-center gap-1.5 bg-red-500/20 border border-red-400/40 text-red-200 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5 text-red-400" /> Now or Never Offer · Kerala Only
                </span>
                <div className="flex items-center text-accent text-xs sm:text-sm">
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <span className="ml-2 text-gray-300 font-medium">(4.9/5 from 500+ Startups)</span>
                </div>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.08] tracking-tight mb-5">
                Year-End &amp; New Year{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-accent-light">
                  Kerala Virtual Office
                </span>{' '}
                Upgrade
              </h1>

              {/* Discounted Price Callout + Evergreen Timer */}
              <div className="flex flex-col items-start gap-3 mb-6">
                <EvergreenOfferTimer variant="card" />
                <div className="inline-flex flex-wrap items-baseline gap-3 bg-white/10 border border-accent/40 rounded-2xl px-5 py-3.5">
                  <span className="text-lg sm:text-xl text-white/50 line-through font-bold">₹10,500/yr</span>
                  <span className="text-3xl sm:text-4xl font-black text-accent">₹8,999/year</span>
                  <span className="text-base sm:text-lg font-bold text-white/80">+ GST</span>
                  <span className="bg-emerald-500 text-white text-xs font-black px-2.5 py-1 rounded-full uppercase">
                    Just ₹750/mo · Save ₹1,501
                  </span>
                </div>
              </div>

              <p className="text-lg md:text-xl text-gray-300 mb-7 font-light leading-relaxed max-w-2xl">
                <strong className="text-white">Lock the ₹8,999/yr + GST Kerala rate today</strong> before pricing resets to{' '}
                <span className="line-through text-gray-400">₹10,500</span>. Pay in full or reserve with a{' '}
                <strong className="text-accent">₹1,999 Priority Price-Lock Token</strong> (100% credited to your annual fee; non-refundable on buyer cancellation).
              </p>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-8 max-w-2xl backdrop-blur-sm">
                <h2 className="text-base sm:text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-accent" /> What&apos;s Included in This ₹8,999/yr + GST Kerala Offer
                </h2>
                <ul className="space-y-3">
                  {[
                    'Notarized Rent Agreement, Property NOC & Commercial Electricity Bill',
                    'Valid for GST Registration, Pvt Ltd / LLP Incorporation & Amazon APoB',
                    'Company Nameboard at Entrance + On-Site Verification Officer Support',
                    '₹1,999 Price-Lock Token (100% Adjusted in Fee · Non-Refundable)',
                    '100% GST Compliance Assurance with Free Doc Revision Support',
                  ].map((feature, i) => (
                    <li key={i} className="flex items-start text-sm sm:text-base">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 mr-3 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-100">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-300 font-medium">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-accent" /> Kerala Hubs Only (Kochi · TVM · Calicut)
                </div>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-accent" /> 48-Hr Document Delivery
                </div>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-accent" /> 18% GST Input Credit Eligible
                </div>
              </div>
            </div>

            {/* Right: Live Razorpay Checkout Locked to Kerala ₹8,999 Offer */}
            <div className="lg:col-span-5 relative">
              <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full transform -translate-x-10 translate-y-10" />
              <div className="relative">
                <VirtualOfficeCheckoutWidget
                  defaultCity="kochi"
                  promoCode="KERALA_NY_8999"
                  keralaOnly
                  offerBannerText="🔥 NOW OR NEVER · SAVE ₹1,501 + GST"
                  source="Kerala Year-End / New Year Offer (/landing/kerala-new-year-offer)"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KERALA-ONLY HUBS */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-block bg-amber-100 text-amber-900 text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full mb-3">
              Valid Exclusively Across Kerala
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-navy mb-4">
              Choose Any Kerala Hub at ₹8,999/yr + GST
            </h2>
            <p className="text-lg text-gray-600">
              Regular annual price is <span className="line-through">₹10,500/yr + GST</span>. Lock the Year-End &amp; New Year Upgrade rate in any of our 3 Kerala hubs:
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {keralaHubs.map((hub) => (
              <div
                key={hub.city}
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
                    <div className="text-[11px] font-bold text-navy mt-0.5">₹10,619 all-incl. (or ₹1,999 Hold)</div>
                  </div>
                  <a
                    href="#lead-form"
                    className="block w-full bg-navy hover:bg-accent hover:text-navy text-white font-bold py-3 rounded-xl text-sm transition-colors"
                  >
                    Claim {hub.city} Offer
                  </a>
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-gray-500 mt-8">
            * This ₹8,999/yr + GST offer applies strictly to Kerala hubs (Kochi, Trivandrum, Calicut). Looking for Tamil Nadu?{' '}
            <Link href="/virtual-office/coimbatore" className="underline font-bold text-navy">
              View Coimbatore Virtual Office plans (₹24,000/yr + GST)
            </Link>
            .
          </p>
        </div>
      </section>

      {/* VISUAL PROOF GALLERY */}
      <section className="py-16 bg-gray-50 border-t border-gray-200">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl md:text-4xl font-black text-navy mb-4">Real Commercial Workspaces That Pass Inspection</h2>
            <p className="text-gray-600">
              Dedicated reception, physical company nameboard display, and commercial utility bills at prime Kerala locations.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 h-auto md:h-[380px]">
            <div className="relative rounded-3xl overflow-hidden h-[260px] md:h-full">
              <Image src="/images/exterior.jpg" alt="WeeSpaces Commercial Building" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <h3 className="font-bold text-lg">Prime Commercial Hubs</h3>
                <p className="text-xs text-gray-200">GST &amp; MCA Verified Door Numbers</p>
              </div>
            </div>
            <div className="relative rounded-3xl overflow-hidden h-[260px] md:h-full">
              <Image src="/images/kochi_coworking.jpg" alt="Kochi Reception" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <h3 className="font-bold text-lg">Staffed Front-Desk Reception</h3>
                <p className="text-xs text-gray-200">Handles courier &amp; officer inspections</p>
              </div>
            </div>
            <div className="relative rounded-3xl overflow-hidden h-[260px] md:h-full">
              <Image src="/images/calicut_coworking.jpg" alt="Calicut Workspace" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <h3 className="font-bold text-lg">On-Demand Meeting Rooms</h3>
                <p className="text-xs text-gray-200">Available whenever you host clients</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS & CHECKLIST */}
      <section className="py-16 bg-white border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <VoHowItWorks />
          <VoDocumentChecklist />
        </div>
      </section>

      {/* WHO IS THIS FOR */}
      <section className="py-20 bg-navy text-white">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Built for Growing Kerala Businesses</h2>
              <p className="text-white/60 max-w-2xl mx-auto">
                Lock the ₹8,999/yr + GST Now-or-Never rate before pricing returns to ₹10,500/yr + GST.
              </p>
            </div>
          </ScrollReveal>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {targetAudiences.map((aud, idx) => (
              <ScrollReveal key={idx} delay={idx * 0.08}>
                <MouseGlowCard className="bg-white/5 border border-white/10 rounded-2xl p-5 h-full flex items-center gap-4 group">
                  <div className="w-11 h-11 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-accent">{aud.icon}</span>
                  </div>
                  <h4 className="font-bold text-base group-hover:text-accent transition-colors">{aud.title}</h4>
                </MouseGlowCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <div className="bg-white pb-20">
        <SEOFAQ
          title="Frequently Asked Questions"
          subtitle="Common questions about our Kerala ₹8,999/yr + GST Year-End & New Year Virtual Office offer."
          faqs={virtualOfficeFAQs}
          textColor="text-navy"
        />
      </div>

      <TrustLayer />
    </div>
  );
}
