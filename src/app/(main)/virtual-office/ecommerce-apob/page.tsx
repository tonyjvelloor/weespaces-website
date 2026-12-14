import { Metadata } from 'next';
import { constructMetadata } from '@/utils/metadata';
import { CheckCircle2, PackageCheck, ShieldCheck, Store, Truck } from 'lucide-react';
import VirtualOfficeCheckoutWidget from '@/components/VirtualOfficeCheckoutWidget';
import VoDocumentChecklist from '@/components/ui/VoDocumentChecklist';
import VoHowItWorks from '@/components/ui/VoHowItWorks';
import SEOFAQ from '@/components/SEOFAQ';
import TrustLayer from '@/components/ui/TrustLayer';

export const metadata: Metadata = constructMetadata({
  title: 'Amazon & Flipkart APoB Virtual Office in Kerala & Coimbatore | WeeSpaces',
  description:
    'Get a GST-compliant Additional Place of Business (APoB) address in Kochi, Trivandrum, Calicut (₹10,500/yr + GST) or Coimbatore (₹24,000/yr + GST) for Amazon FBA, Flipkart & Meesho sellers.',
  canonicalPath: '/virtual-office/ecommerce-apob',
});

const apobFaqs = [
  {
    question: 'What is APoB (Additional Place of Business) for Amazon & Flipkart sellers?',
    answer:
      'To store inventory in an Amazon FBA or Flipkart Fulfillment Center in another state (such as Kerala or Tamil Nadu), GST rules require adding that state as an Additional Place of Business (APoB) or registering a local GSTIN. A WeeSpaces Virtual Office gives you the commercial Rent Agreement, Owner NOC, and Utility Bill required to pass GST portal verification.',
  },
  {
    question: 'How fast do I receive the APoB documents after booking?',
    answer:
      'Once your KYC (PAN, Aadhaar, COI/GST certificate) is submitted on the confirmation page or WhatsApp, our compliance team issues your Notarized Rent Agreement, Owner NOC, and Commercial Electricity Bill within 48 hours.',
  },
  {
    question: 'Can I bundle Kerala and Coimbatore together for South India fulfillment?',
    answer:
      'Yes! Our Kerala + Coimbatore Dual-State Bundle gives you a compliant address in both Kerala (Kochi / Trivandrum / Calicut) and Tamil Nadu (Coimbatore) for ₹32,000/year + GST — saving ₹2,500 compared to booking separately.',
  },
  {
    question: 'What happens if a GST officer visits the address for physical verification?',
    answer:
      'We mount your company nameboard at our reception and our trained on-site hub manager coordinates directly with the GST verification officer so your APoB/GST approval clears smoothly.',
  },
];

export default function EcommerceApobPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: apobFaqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  return (
    <div className="bg-white min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* HERO */}
      <section className="relative bg-navy text-white pt-28 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(242,156,31,0.18),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 relative z-10 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 pt-2">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent font-bold text-xs uppercase tracking-widest mb-6">
              <Store className="w-4 h-4" /> Amazon FBA · Flipkart · Meesho · D2C Sellers
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black leading-[1.1] mb-6">
              South India <span className="text-accent">APoB &amp; GST Address</span> for E-Commerce Sellers
            </h1>

            <p className="text-lg md:text-xl text-white/80 mb-8 leading-relaxed max-w-2xl">
              Expand into Kerala (<strong>₹10,500/yr + GST</strong>) and Coimbatore, Tamil Nadu (
              <strong>₹24,000/yr + GST</strong>) without leasing warehouses. Get legally compliant{' '}
              <strong>Owner NOC, Notarized Rent Agreement &amp; Utility Bill in 48 hours</strong>.
            </p>

            <div className="grid sm:grid-cols-3 gap-4 mb-8">
              {[
                {
                  icon: <PackageCheck className="w-6 h-6 text-accent" />,
                  title: 'Regional Prime Speed',
                  desc: 'Unlock local fulfillment & lower shipping fees across KL & TN.',
                },
                {
                  icon: <ShieldCheck className="w-6 h-6 text-accent" />,
                  title: 'Zero Suspension Risk',
                  desc: 'Commercial door-number utility bills + physical verification desk.',
                },
                {
                  icon: <Truck className="w-6 h-6 text-accent" />,
                  title: 'Dual-State Bundle',
                  desc: 'Save ₹2,500 when locking Kerala + Coimbatore together.',
                },
              ].map((card) => (
                <div key={card.title} className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <div className="mb-2">{card.icon}</div>
                  <h2 className="font-bold text-sm text-white mb-1">{card.title}</h2>
                  <p className="text-xs text-white/70 leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <ul className="space-y-2.5 text-sm text-white/85">
              {[
                'Supports non-core APoB amendments & new state GSTIN registrations',
                '18% GST Input Tax Credit (ITC) invoice issued with your GSTIN',
                '100% GST Verification Guarantee or full address-fee refund',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <VirtualOfficeCheckoutWidget
              defaultCity="kochi"
              defaultPurpose="Amazon / Flipkart APoB Expansion"
              defaultPlanTerm="bundle_kerala_cbe"
              source="E-Commerce APoB Landing Page"
            />
          </div>
        </div>
      </section>

      {/* DOCUMENTS + HOW IT WORKS */}
      <section className="py-20 bg-gray-50 border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <VoHowItWorks />
          <VoDocumentChecklist />
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6">
          <SEOFAQ
            title="E-Commerce APoB & Virtual Office FAQs"
            subtitle="Everything Amazon, Flipkart, and D2C brands need to know before adding a South India state."
            faqs={apobFaqs}
            textColor="text-navy"
          />
        </div>
      </section>

      <TrustLayer />
    </div>
  );
}
