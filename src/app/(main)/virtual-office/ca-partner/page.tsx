import { Metadata } from 'next';
import Link from 'next/link';
import { Award, CheckCircle2, FileDown, MapPin, ShieldCheck, Zap, ArrowRight } from 'lucide-react';
import { constructMetadata } from '@/utils/metadata';
import { branchData } from '@/data/branches';
import CAPartnerForm from '@/components/CAPartnerForm';

export const metadata: Metadata = constructMetadata({
  title: 'CA, CS & Tax Consultant Partner Program | Virtual Offices Kerala & TN | WeeSpaces',
  description:
    'Partner with WeeSpaces to provide GST, MCA & Amazon APoB-compliant Virtual Offices in Kochi, Trivandrum, Calicut & Coimbatore. Earn ₹1,500–₹2,000 per referral or get wholesale partner rates.',
  canonicalPath: '/virtual-office/ca-partner',
});

export default function CAPartnerPage() {
  return (
    <div className="bg-white text-navy">
      {/* HERO */}
      <section className="relative bg-navy text-white py-14 lg:py-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-7 pt-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/20 text-accent text-xs font-black uppercase tracking-wider mb-5">
              <Award className="w-4 h-4" /> For CAs, CSs &amp; Registration Agencies
            </div>
            <h1 className="text-4xl md:text-5xl font-black leading-tight tracking-tight mb-5">
              Your Clients Need Compliant Addresses.{' '}
              <span className="text-accent">Earn ₹1,500–₹2,000</span> Per Client.
            </h1>
            <p className="text-lg text-gray-300 leading-relaxed mb-7 max-w-2xl">
              Direct commercial hubs in <strong className="text-white">Kochi, Trivandrum, Calicut &amp; Coimbatore</strong> with zero brokers, 48-hour notarized agreement &amp; NOC drafting, and real on-ground receptionists who handle GST Officer visits.
            </p>

            <div className="grid sm:grid-cols-2 gap-3 mb-7">
              {[
                'Flat ₹1,500–₹2,000 Referral Payout (or Wholesale Rates)',
                '48-Hr Draft Agreement, Owner NOC & Utility Bill',
                'Free Unlimited Doc Revisions if GST Officer Queries',
                'Real Staffed Buildings + Entrance Client Nameboards',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5 bg-white/5 border border-white/10 rounded-xl p-3.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-gray-100 font-medium">{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
              <a
                href="/samples/sample-noc.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-bold text-white transition-colors"
              >
                <FileDown className="w-4 h-4 text-accent" /> Sample NOC (PDF)
              </a>
              <a
                href="/samples/sample-rent-agreement.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-bold text-white transition-colors"
              >
                <FileDown className="w-4 h-4 text-accent" /> Sample 6-Page Agreement (PDF)
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <CAPartnerForm />
          </div>
        </div>
      </section>

      {/* REAL VERIFIED HUBS */}
      <section className="py-16 bg-slate-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-black mb-3">4 Directly Operated Commercial Hubs</h2>
            <p className="text-gray-600">
              Standard client pricing: Kerala <strong>₹10,500/yr + GST</strong> · Coimbatore <strong>₹24,000/yr + GST</strong>. Partners unlock priority payouts &amp; bulk discounts.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { city: 'Kochi (Ernakulam)', data: branchData.ernakulam, price: '₹10,500/yr + GST' },
              { city: 'Trivandrum (Pattom)', data: branchData.trivandrum, price: '₹10,500/yr + GST' },
              { city: 'Calicut (Nadakkave)', data: branchData.calicut, price: '₹10,500/yr + GST' },
              { city: 'Coimbatore (Aerodrome)', data: branchData.coimbatore, price: '₹24,000/yr + GST' },
            ].map((hub) => (
              <div key={hub.city} className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between">
                <div>
                  <h3 className="font-black text-lg mb-1">{hub.city}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-3">{hub.data.address}</p>
                </div>
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-700">{hub.price}</span>
                  <a
                    href={hub.data.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-navy hover:text-accent"
                  >
                    <MapPin className="w-3.5 h-3.5 text-accent" /> Maps ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-black text-center mb-10">How the Partner Program Works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: '1. Send Client Details', desc: 'Share your client requirement with our dedicated partner advisor on WhatsApp or via your partner link.' },
              { icon: ShieldCheck, title: '2. 48-Hr Compliance Pack', desc: 'Our Documentation Dept (+91 99464 46333) drafts & delivers notarized Rent Agreement, NOC & Utility Bill.' },
              { icon: Award, title: '3. Instant Payout / Margin', desc: 'Earn ₹1,500–₹2,000 per activated client (or bill clients directly using wholesale partner rates).' },
            ].map((step) => (
              <div key={step.title} className="bg-slate-50 border border-gray-200 rounded-2xl p-6">
                <step.icon className="w-7 h-7 text-accent mb-3" />
                <h3 className="font-black text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link href="/virtual-office" className="inline-flex items-center gap-2 text-sm font-bold text-navy hover:text-accent underline">
              Explore all Virtual Office plans <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
