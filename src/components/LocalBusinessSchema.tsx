import { CityData } from '@/data/locations';

type LocalBusinessSchemaProps = {
  cityData: CityData;
  areaServed?: string;
};

export default function LocalBusinessSchema({ cityData, areaServed }: LocalBusinessSchemaProps) {
  if (!cityData.contactInfo) return null;

  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": `WeeSpaces ${cityData.name}`,
    "image": cityData.gallery[0] || "",
    "@id": `https://www.weespaces.in/${cityData.slug}`,
    "url": `https://www.weespaces.in/${cityData.slug}`,
    "telephone": cityData.contactInfo.phone,
    "email": cityData.contactInfo.email,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": cityData.contactInfo.address,
      "addressLocality": cityData.name,
      "addressRegion": cityData.name === "Coimbatore" ? "Tamil Nadu" : "Kerala",
      "addressCountry": "IN"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": cityData.contactInfo.coordinates.lat,
      "longitude": cityData.contactInfo.coordinates.lng
    },
    "openingHoursSpecification": {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": [
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
      ],
      "opens": "09:00",
      "closes": "20:00"
    },
    "areaServed": areaServed ? [
      cityData.name,
      areaServed
    ] : cityData.name,
    "priceRange": "₹₹",
    "sameAs": cityData.citations && cityData.citations.length > 0 ? cityData.citations : undefined,
    "knowsAbout": [
      `Virtual Office in ${cityData.name}`,
      `GST Registration Address in ${cityData.name}`,
      `Coworking Space in ${cityData.name}`,
      `Managed Private Offices in ${cityData.name}`
    ],
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": `WeeSpaces ${cityData.name} Workspace Plans`,
      "itemListElement": [
        {
          "@type": "Offer",
          "itemOffered": { "@type": "Service", "name": `Virtual Office in ${cityData.name}` },
          "price": cityData.slug === "coimbatore" ? "24000" : "10500",
          "priceCurrency": "INR"
        },
        {
          "@type": "Offer",
          "itemOffered": { "@type": "Service", "name": `Hot Desk in ${cityData.name}` },
          "price": "4500",
          "priceCurrency": "INR"
        },
        {
          "@type": "Offer",
          "itemOffered": { "@type": "Service", "name": `Dedicated Desk in ${cityData.name}` },
          "price": "6500",
          "priceCurrency": "INR"
        }
      ]
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
