import { Metadata } from 'next';
import { constructMetadata } from '@/utils/metadata';
import { notFound } from 'next/navigation';
import FAQAccordion from '@/components/FAQAccordion';
import LocalContactBlock from '@/components/ui/LocalContactBlock';
import TrustLayer from '@/components/ui/TrustLayer';
import LeadForm from '@/components/LeadForm';
import VirtualOfficeCheckoutWidget from '@/components/VirtualOfficeCheckoutWidget';
import SEOFAQ from '@/components/SEOFAQ';
import LocalBusinessSchema from '@/components/LocalBusinessSchema';
import { services, cities } from '@/data/locations';
import { branchData } from '@/data/branches';
import { virtualOfficeContent } from '@/data/virtualOfficeContent';
import VirtualOfficeLandingTemplate from '@/components/templates/VirtualOfficeLandingTemplate';
import GSTRegistrationTemplate from '@/components/templates/GSTRegistrationTemplate';
import { ArrowRight, Building, CheckCircle2, ChevronRight, Clock, MapPin, Users } from 'lucide-react';
import { SemanticClusterLinks } from '@/components/SemanticClusterLinks';
import Link from 'next/link';
import Image from 'next/image';

export async function generateMetadata({ params }: { params: Promise<{ service: string, city: string, slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const service = services.find(s => s.slug === resolvedParams.service);
  const city = cities[resolvedParams.city];
  
  if (!service || !city) return notFound();

  // Route 1: Commercial Intent (e.g., /virtual-office/kochi/gst-registration)
  if (service.slug === 'virtual-office' && virtualOfficeContent[resolvedParams.slug]) {
    const content = virtualOfficeContent[resolvedParams.slug];
    return constructMetadata({
      title: `${content.seo.title} in ${city.name} | WeeSpaces`,
      description: content.seo.description,
      canonicalPath: `/${service.slug}/${city.slug}/${resolvedParams.slug}`
    });
  }

  // Route 2: Neighborhood (e.g., /virtual-office/kochi/edappally)
  const neighborhood = city.microLocations.find(m => m.slug === resolvedParams.slug);
  if (!neighborhood || !neighborhood.services?.includes(service.slug)) return notFound();

  const titlePrefix = neighborhood.type === 'landmark' ? 'near' : 'in';

  return constructMetadata({
    title: `${service.name} ${titlePrefix} ${neighborhood.name}, ${city.name} | WeeSpaces`,
    description: `Looking for ${service.name.toLowerCase()} ${titlePrefix} ${neighborhood.name}? WeeSpaces offers premium workspace near ${neighborhood.landmarks?.[0] || neighborhood.name}. No setup costs.`,
    canonicalPath: `/${service.slug}/${city.slug}/${neighborhood.slug}`,
    image: neighborhood.gallery[0],
  });
}

export function generateStaticParams() {
  const paths: { service: string, city: string, slug: string }[] = [];
  
  services.forEach(service => {
    Object.values(cities).forEach(city => {
      // 1. Generate paths for micro-locations
      city.microLocations.forEach(micro => {
        if (micro.services && micro.services.includes(service.slug)) {
          paths.push({
            service: service.slug,
            city: city.slug,
            slug: micro.slug
          });
        }
      });

      // 2. Generate paths for commercial intents (Virtual Office only)
      if (service.slug === 'virtual-office') {
        Object.keys(virtualOfficeContent).forEach(intentSlug => {
          // If the content explicitly lists related cities, only generate for those. Otherwise generate for all.
          const content = virtualOfficeContent[intentSlug];
          if (!content.routing.relatedCities || content.routing.relatedCities.includes(city.slug)) {
            paths.push({
              service: service.slug,
              city: city.slug,
              slug: intentSlug
            });
          }
        });
      }
    });
  });
  
  return paths;
}

export default async function CitySlugPage({ params }: { params: Promise<{ service: string, city: string, slug: string }> }) {
  const resolvedParams = await params;
  const service = services.find(s => s.slug === resolvedParams.service);
  const city = cities[resolvedParams.city];
  
  if (!service || !city) return notFound();

  // Route 1: Commercial Intent (e.g., /virtual-office/kochi/gst-registration)
  if (service.slug === 'virtual-office' && virtualOfficeContent[resolvedParams.slug]) {
    const content = virtualOfficeContent[resolvedParams.slug];
    if (resolvedParams.slug === 'gst-registration') {
      return <GSTRegistrationTemplate city={city} />;
    }
    return <VirtualOfficeLandingTemplate content={content} city={city.slug} />;
  }

  // Route 2: Neighborhood (e.g., /virtual-office/kochi/edappally)
  const neighborhood = city.microLocations.find(m => m.slug === resolvedParams.slug);
  if (!neighborhood || !neighborhood.services?.includes(service.slug)) return notFound();

  // AEO Specific FAQs
  const aeoFaqs = [
    { question: `What is the best ${service.name.toLowerCase()} in ${neighborhood.name}, ${city.name}?`, answer: `WeeSpaces provides the most highly-rated ${service.name.toLowerCase()} for businesses looking to operate in or near ${neighborhood.name}. Our facility offers premium amenities, 24/7 access, and is strategically located near ${neighborhood.landmarks?.[0] || 'major transit hubs'}.` },
    { question: `Who is this workspace for?`, answer: `This space is ideal for ${neighborhood.intent.toLowerCase()}. Whether you are a startup or an established enterprise, our flexible terms accommodate your specific needs.` },
    { question: `How much does a ${service.name.toLowerCase()} cost in ${city.name}?`, answer: `${city.localRentalCosts} WeeSpaces provides highly cost-effective options with zero setup costs.` },
    { question: `How far is WeeSpaces from ${neighborhood.name}?`, answer: `We are located strategically in ${city.name}. From ${neighborhood.name}, the travel time is approximately ${neighborhood.travelTime || '15 minutes'} (${neighborhood.distanceToBranch || 'a short distance'}) to our main hub.` },
    { question: `How do I book a space?`, answer: `Booking is seamless. Fill out the contact form on this page or call our ${city.name} branch directly at ${city.contactInfo?.phone}. We arrange tours within 24 hours.` }
  ];

  return (
    <div className="bg-white">
      <LocalBusinessSchema cityData={city} areaServed={neighborhood.name} />
      
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.weespaces.in/" },
              { "@type": "ListItem", "position": 2, "name": service.name, "item": `https://www.weespaces.in/${service.slug}` },
              { "@type": "ListItem", "position": 3, "name": city.name, "item": `https://www.weespaces.in/${service.slug}/${city.slug}` },
              { "@type": "ListItem", "position": 4, "name": neighborhood.name, "item": `https://www.weespaces.in/${service.slug}/${city.slug}/${neighborhood.slug}` }
            ]
          })
        }}
      />

      {/* Hero Section */}
      <section className="relative pt-10 pb-14 lg:pt-14 lg:pb-20 overflow-hidden bg-navy">
        <div className="absolute inset-0 z-0">
          <Image 
            src={neighborhood.gallery[0] || city.gallery[0]}
            alt={`${service.name} in ${neighborhood.name}`}
            fill
            className="object-cover opacity-20"
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/95 to-navy/80" />
        </div>
        
        <div className="container relative z-10 mx-auto px-4">
          <div className="max-w-3xl">
            {/* Breadcrumbs */}
            <nav className="flex text-sm text-gray-400 mb-6" aria-label="Breadcrumb">
              <ol className="inline-flex items-center space-x-1 md:space-x-3">
                <li className="inline-flex items-center">
                  <Link href="/" className="hover:text-white transition-colors">Home</Link>
                </li>
                <li>
                  <div className="flex items-center">
                    <ChevronRight className="w-4 h-4 mx-1" />
                    <Link href={`/${service.slug}`} className="hover:text-white transition-colors">{service.name}</Link>
                  </div>
                </li>
                <li>
                  <div className="flex items-center">
                    <ChevronRight className="w-4 h-4 mx-1" />
                    <Link href={`/${service.slug}/${city.slug}`} className="hover:text-white transition-colors">{city.name}</Link>
                  </div>
                </li>
                <li>
                  <div className="flex items-center">
                    <ChevronRight className="w-4 h-4 mx-1" />
                    <span className="text-white font-medium">{neighborhood.name}</span>
                  </div>
                </li>
              </ol>
            </nav>

            <span className="inline-block py-1 px-3 rounded-full bg-gold/10 text-gold text-sm font-semibold tracking-wider uppercase mb-4 border border-gold/20">
              Premium Workspace
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              {service.name} <span className="text-gold">in {neighborhood.name}</span>
            </h1>
            <p className="text-xl text-gray-300 mb-8 leading-relaxed">
              {service.shortDesc} Strategically located for businesses in {neighborhood.name}, offering enterprise-grade amenities and seamless connectivity.
            </p>
            {service.slug === 'virtual-office' && (
              <div className="space-y-4">
                <div className="inline-flex flex-wrap items-center gap-3 bg-white/10 border border-accent/40 rounded-2xl px-4 py-3 text-white">
                  <span className="text-2xl font-black text-accent">
                    {city.slug === 'coimbatore' ? '₹24,000/yr' : '₹10,500/yr'}
                  </span>
                  <span className="text-sm font-bold text-white/80">+ GST</span>
                  <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded-full">
                    Lock Today with ₹1,999 Token · 48-Hr Docs
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="#lead-form"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-accent hover:bg-accent-light text-navy font-black text-sm sm:text-base shadow-lg transition-all"
                  >
                    Get Free Quote &amp; Sample NOC →
                  </a>
                  <a
                    href={`https://wa.me/919207189111?text=${encodeURIComponent(
                      `Hi WeeSpaces, I need a Virtual Office in ${neighborhood.name}, ${city.name}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm transition-all"
                  >
                    WhatsApp Advisor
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
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-xl bg-white/5 hover:bg-white/15 text-white/90 border border-white/15 font-semibold text-xs sm:text-sm transition-all"
                      >
                        <MapPin className="w-4 h-4 text-accent" /> Verify on Google Maps ↗
                      </a>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AEO Quick Answer & Table */}
      <section className="py-16 bg-gray-50 border-b border-gray-100">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-2xl font-bold text-navy mb-6">At a Glance: {service.name} in {neighborhood.name}</h2>
            <p className="text-gray-600 mb-8 text-lg">
              WeeSpaces provides a premium {service.name.toLowerCase()} solution for professionals and businesses based in or around {neighborhood.name}. Whether you're in {neighborhood.intent.toLowerCase()}, our spaces are designed for maximum productivity.
            </p>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start">
                  <MapPin className="w-5 h-5 text-gold mt-1 flex-shrink-0" />
                  <div className="ml-3">
                    <h3 className="font-semibold text-navy">Distance to Hub</h3>
                    <p className="text-gray-600">{neighborhood.distanceToBranch || 'Central location'} ({neighborhood.travelTime || 'Quick transit'})</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <Building className="w-5 h-5 text-gold mt-1 flex-shrink-0" />
                  <div className="ml-3">
                    <h3 className="font-semibold text-navy">Nearby Landmarks</h3>
                    <p className="text-gray-600">{neighborhood.landmarks?.join(', ') || 'Prime commercial area'}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start">
                  <Users className="w-5 h-5 text-gold mt-1 flex-shrink-0" />
                  <div className="ml-3">
                    <h3 className="font-semibold text-navy">Business Ecosystem</h3>
                    <p className="text-gray-600">Home to {neighborhood.nearbyCompanies?.slice(0,2).join(', ')}</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <Clock className="w-5 h-5 text-gold mt-1 flex-shrink-0" />
                  <div className="ml-3">
                    <h3 className="font-semibold text-navy">Transit & Parking</h3>
                    <p className="text-gray-600">{neighborhood.transit}. {neighborhood.parking}.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content & Lead Form */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className={`flex gap-16 ${service.slug === 'virtual-office' ? 'flex-col-reverse lg:flex-row' : 'flex-col lg:flex-row'}`}>
            <div className="lg:w-2/3">
              <h2 className="text-3xl font-bold text-navy mb-6">Why Businesses in {neighborhood.name} Choose WeeSpaces</h2>
              <div className="prose prose-lg text-gray-600 max-w-none mb-12">
                <p>
                  {neighborhood.name} is a rapidly growing hub for {neighborhood.intent.toLowerCase()}. However, finding premium commercial real estate here can be costly and rigid. 
                  WeeSpaces offers a zero-capex alternative.
                </p>
                <p>
                  Located just {neighborhood.travelTime || 'minutes'} away from the heart of {neighborhood.name}, our {service.name.toLowerCase()} facility provides your team with enterprise-grade IT infrastructure, ergonomic seating, and meeting rooms on demand.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 mb-12">
                {neighborhood.gallery.slice(0, 4).map((img, i) => (
                  <div key={i} className="relative h-64 rounded-xl overflow-hidden group">
                    <Image src={img} alt={`Workspace near ${neighborhood.name} ${i+1}`} fill className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                ))}
              </div>
              
              <SEOFAQ 
                faqs={aeoFaqs} 
                title={`Frequently Asked Questions`} 
                subtitle={`Everything you need to know about getting a ${service.name.toLowerCase()} near ${neighborhood.name}.`} 
                textColor="text-navy"
              />

              {/* AI Citation Graph & Semantic Linking */}
              <SemanticClusterLinks 
                theme="light"
                commercial={{ title: `${city.name} Overview`, href: `/${service.slug}/${city.slug}` }}
                comparison={{ title: 'Virtual vs Physical Office', href: `/compare/virtual-office-vs-physical-office` }}
                research={{ title: 'Workspace Cost Index 2026', href: '/blog/workspace-cost-index-2026' }}
                knowledge={{ title: 'Workspace Economics Guide', href: '/knowledge/workspace-economics' }}
                related={[
                  { title: `GST Registration in ${city.name}`, href: `/virtual-office/gst-registration` },
                  { title: `Coworking Space in ${city.name}`, href: `/coworking-space/${city.slug}` }
                ]}
              />
            </div>
            
            <div className="lg:w-1/3">
              <div className="sticky top-32">
                {service.slug === 'virtual-office' ? (
                  <VirtualOfficeCheckoutWidget
                    defaultCity={city.slug}
                    defaultPaymentOption="booking_hold"
                    source={`Virtual Office - ${neighborhood.name}, ${city.name}`}
                    compact
                  />
                ) : (
                  <LeadForm
                    source={`${service.name} - ${neighborhood.name}, ${city.name}`}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustLayer />
      <LocalContactBlock contactInfo={city.contactInfo!} cityName={city.name} />
    </div>
  );
}
