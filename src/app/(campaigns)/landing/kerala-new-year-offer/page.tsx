import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, Flame, Lock, ShieldCheck, Star, Zap, MapPin } from 'lucide-react';
import { branchData } from '@/data/branches';
import VirtualOfficeCheckoutWidget from '@/components/VirtualOfficeCheckoutWidget';
import TrustLayer from '@/components/ui/TrustLayer';
import VOExitIntentPopup from '@/components/VOExitIntentPopup';
import StickyMobileCTA from '@/components/StickyMobileCTA';
import WarmCallbackStrip from '@/components/WarmCallbackStrip';
import EvergreenOfferTimer from '@/components/EvergreenOfferTimer';
import KeralaOfferHubGrid from '@/components/KeralaOfferHubGrid';
import VoDocumentChecklist from '@/components/ui/VoDocumentChecklist';
import VoHowItWorks from '@/components/ui/VoHowItWorks';
import SEOFAQ from '@/components/SEOFAQ';
import { virtualOfficeFAQs } from '@/data/faqs';
import ScrollReveal from '@/components/ui/ScrollReveal';
import MouseGlowCard from '@/components/ui/MouseGlowCard';

export const metadata: Metadata = {
  title: 'Expand Into Kerala — Virtual Office ₹8,999/Yr + GST | Pan-India Expansion Offer | WeeSpaces',
  description:
    'Expanding your business into Kerala from anywhere in India? Get a GST, MCA & Amazon APoB-ready Virtual Office in Kochi, Trivandrum or Calicut at ₹8,999/yr + GST (Reg. ₹10,500). 100% remote onboarding in 48 hrs.',
  robots: 'noindex, nofollow',
};

export default function KeralaNewYearOfferPage() {
  const targetAudiences = [
    { title: 'Pan-India Brands Expanding to Kerala', icon: 'rocket_launch' },
    { title: 'Amazon / Flipkart APoB Sellers', icon: 'shopping_cart' },
    { title: 'Remote Founders & Consultants', icon: 'laptop_mac' },
    { title: 'Pvt Ltd, LLP & Branch Registrations', icon: 'domain' },
    { title: 'D2C & Logistics Teams', icon: 'groups' },
    { title: 'Chartered Accountants & Tax Advisors', icon: 'account_balance' },
  ];

  return (
    <div className="bg-[#f8fafc] min-h-screen font-sans selection:bg-accent selection:text-navy">
      <VOExitIntentPopup promoCode="KERALA_NY_8999" keralaOnly />
      <StickyMobileCTA priceText="₹8,999" />

      {/* TOP EVERGREEN URGENCY BAR */}
      <div className="bg-gradient-to-r from-amber-500 via-accent to-amber-400 text-navy py-2.5 px-4 text-center text-xs sm:text-sm font-black tracking-wide">
        <span className="inline-flex items-center justify-center gap-2 flex-wrap">
          <Flame className="w-4 h-4 shrink-0" />
          <span>PAN-INDIA EXPANSION RATE LOCK · KERALA HUBS:</span>
          <span className="line-through opacity-70 font-bold">₹10,500</span>
          <span className="bg-navy text-white px-2 py-0.5 rounded-md">₹8,999/yr + GST</span>
          <EvergreenOfferTimer variant="bar" />
        </span>
      </div>

      {/* HERO SECTION */}
      <section className="relative pt-10 pb-20 overflow-hidden bg-navy">
        <div className="absolute inset-0 bg-[url('/images/branches/kochi/reception.jpg')] opacity-[0.15] mix-blend-overlay bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/60 to-navy" />

        <div className="container relative z-10 mx-auto px-4 max-w-7xl">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Direct Response Copy */}
            <div className="lg:col-span-7 text-white pt-2">
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <span className="inline-flex items-center gap-1.5 bg-red-500/20 border border-red-400/40 text-red-200 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5 text-red-400" /> Pan-India → Kerala Expansion Offer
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
                Expand Into Kerala With a{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-accent-light">
                  GST Business Address
                </span>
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

              <p className="text-base sm:text-xl text-gray-300 mb-5 font-light leading-relaxed max-w-2xl">
                Operating anywhere in India and expanding into Kerala? <strong className="text-white">Lock ₹8,999/yr + GST today</strong> for Kochi, Trivandrum, or Calicut — <strong className="text-white">100% remote onboarding in 48 hours</strong>. Start with just a <strong className="text-accent">₹1,999 Price-Lock Token</strong> (100% credited to your plan).
              </p>

              {/* Immediate Above-The-Fold Mobile & Desktop CTAs */}
              <div className="flex flex-col sm:flex-row gap-3 mb-7 lg:hidden">
                <a
                  href="#lead-form"
                  className="w-full bg-accent hover:bg-accent-light text-navy font-black py-3.5 px-5 rounded-xl text-center text-sm shadow-lg flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" /> Lock ₹8,999 Now (₹1,999 UPI Token)
                </a>
                <a
                  href="https://wa.me/919207189111?text=Hi%20WeeSpaces%2C%20I%27m%20checking%20the%20Kerala%20%E2%82%B98%2C999%20Virtual%20Office%20offer."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold py-3 px-5 rounded-xl text-center text-sm flex items-center justify-center gap-2"
                >
                  Ask Advisor on WhatsApp
                </a>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 mb-7 max-w-2xl backdrop-blur-sm">
                <h2 className="text-base sm:text-lg font-bold text-white mb-3.5 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-accent" /> What&apos;s Included in This ₹8,999/yr + GST Kerala Offer
                </h2>
                <ul className="space-y-2.5 sm:space-y-3">
                  {[
                    'Notarized Rent Agreement, Property NOC & Commercial Electricity Bill',
                    'Valid for GST Registration, Pvt Ltd / LLP Incorporation & Amazon APoB',
                    'Company Nameboard at Entrance + On-Site Verification Officer Support',
                    'Lock Rate for Just ₹1,999 Today (100% Adjusted — Pay Balance After KYC)',
                    '100% GST Compliance Assurance with Free Unlimited Doc Revisions',
                  ].map((feature, i) => (
                    <li key={i} className="flex items-start text-sm sm:text-base">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 mr-3 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-100">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-300 font-medium mb-5">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-accent" /> 100% Remote Setup From Anywhere in India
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

              {/* Verify Real Kerala Buildings on Google Maps */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-white/70 font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-accent" /> Verify Real Hubs on Google Maps:
                </span>
                {[
                  { label: 'Kochi (MG Rd)', url: branchData.ernakulam.mapUrl },
                  { label: 'Trivandrum (Pattom)', url: branchData.trivandrum.mapUrl },
                  { label: 'Calicut (Nadakkave)', url: branchData.calicut.mapUrl },
                ].map((hub) => (
                  <a
                    key={hub.label}
                    href={hub.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold transition-colors"
                  >
                    {hub.label} ↗
                  </a>
                ))}
              </div>
            </div>

            {/* Right: Live Razorpay Checkout Locked to Kerala ₹8,999 Offer */}
            <div className="lg:col-span-5 relative">
              <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full transform -translate-x-10 translate-y-10" />
              <div className="relative">
                <VirtualOfficeCheckoutWidget
                  defaultCity="kochi"
                  defaultPaymentOption="booking_hold"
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

          <KeralaOfferHubGrid />

          {/* 3-STEP PRICE-LOCK FLOW & SAVINGS STACK */}
          <div className="mt-14 bg-navy text-white rounded-3xl p-8 md:p-10 shadow-xl">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/20 text-accent text-xs font-black uppercase tracking-wider mb-3">
                <Lock className="w-3.5 h-3.5" /> How the ₹1,999 Price-Lock Works
              </div>
              <h3 className="text-2xl md:text-3xl font-black">
                Freeze Today&apos;s ₹8,999/yr Rate in 30 Seconds
              </h3>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {[
                {
                  step: '01',
                  title: 'Lock ₹8,999 Rate Now',
                  desc: 'Pay ₹8,999 + GST in full OR pay a ₹1,999 Price-Lock Token (100% credited to your plan; non-refundable on buyer cancellation).',
                },
                {
                  step: '02',
                  title: '2-Min Express KYC',
                  desc: 'Submit your company name, PAN & Aadhaar online right after checkout so we start drafting immediately.',
                },
                {
                  step: '03',
                  title: '48-Hr Compliance Pack',
                  desc: 'Get your Notarized Rent Agreement, Owner NOC & Utility Bill within 48 hrs — settle the ₹8,620 balance (if on Price-Lock) and file GST.',
                },
              ].map((s) => (
                <div key={s.step} className="bg-white/5 border border-white/10 rounded-2xl p-5">
                  <div className="text-accent font-mono font-black text-sm mb-2">STEP {s.step}</div>
                  <h4 className="font-bold text-lg mb-1.5">{s.title}</h4>
                  <p className="text-xs text-white/75 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-white/10 border border-white/15 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-accent">
                  Total Value Stack (Kerala Only)
                </div>
                <div className="text-sm text-white/90 mt-1">
                  Physical Office (₹1,80,000+/yr + ₹50K Deposit) → Regular VO (₹10,500/yr + GST) →{' '}
                  <strong className="text-white">Price-Lock Rate: ₹8,999/yr + GST (₹750/mo)</strong>
                </div>
              </div>
              <a
                href="#lead-form"
                className="bg-accent hover:bg-accent-light text-navy font-black px-6 py-3 rounded-xl text-sm shrink-0 transition-colors"
              >
                Lock ₹8,999 Rate Now →
              </a>
            </div>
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
              <Image src="/images/branches/kochi/reception.jpg" alt="WeeSpaces Kochi Branded Reception" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <h3 className="font-bold text-lg">Kochi Branded Reception</h3>
                <p className="text-xs text-gray-200">Staffed front desk &amp; GST verification</p>
              </div>
            </div>
            <div className="relative rounded-3xl overflow-hidden h-[260px] md:h-full">
              <Image src="/images/branches/calicut/reception.jpg" alt="WeeSpaces Calicut Reception & Biometric Entry" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <h3 className="font-bold text-lg">Calicut Hub Reception</h3>
                <p className="text-xs text-gray-200">Courier logging &amp; biometric access</p>
              </div>
            </div>
            <div className="relative rounded-3xl overflow-hidden h-[260px] md:h-full">
              <Image src="/images/branches/trivandrum/image1.jpg" alt="WeeSpaces Trivandrum Conference Room" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 text-white">
                <h3 className="font-bold text-lg">Trivandrum Meeting Rooms</h3>
                <p className="text-xs text-gray-200">On-demand rooms when hosting clients</p>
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
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Built for Pan-India Businesses Expanding Into Kerala</h2>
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

      {/* 1-Field Warm Lead Callback Strip */}
      <WarmCallbackStrip
        keralaOnly
        source="Kerala 8999 Offer — 5-Min Callback Strip"
        heading="Checking with your CA before locking ₹8,999/yr?"
        subheading="Enter your number — our Kerala compliance advisor will call you in 5 minutes and send the Sample NOC + GST quote on WhatsApp."
        requirement="Warm Lead — Kerala 8999 Offer 5-Min Callback"
      />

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
