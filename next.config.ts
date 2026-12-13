import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  images: {
    unoptimized: false,
  },
  async redirects() {
    const cities = ['kochi', 'trivandrum', 'calicut', 'coimbatore'];
    const services = ['coworking-space', 'private-office', 'managed-office', 'virtual-office', 'meeting-room', 'office-space'];
    
    const redirectsList = [
      // --- Service redirects ---
      { source: '/services/virtual-office', destination: '/virtual-office', permanent: true },
      // --- Comparison consolidate redirects ---
      { source: '/virtual-office/vs-physical-office', destination: '/compare/virtual-office-vs-physical-office', permanent: true },
      // --- Legacy campaign slug cleanup ---
      { source: '/landing/vo-offer-8999', destination: '/landing/virtual-office-offer', permanent: true },
    ];

    // Build programmatic redirects for legacy flat URLs
    cities.forEach(city => {
      // Service level legacy URLs
      services.forEach(service => {
        // e.g. /virtual-office-in-kochi -> /virtual-office/kochi
        redirectsList.push({ source: `/${service}-in-${city}`, destination: `/${service}/${city}`, permanent: true });
        redirectsList.push({ source: `/${service}-${city}`, destination: `/${service}/${city}`, permanent: true });
        
        // Some older URLs had "space" appended unnecessarily (e.g. /private-office-space-in-kochi)
        if (!service.includes('space')) {
           redirectsList.push({ source: `/${service}-space-in-${city}`, destination: `/${service}/${city}`, permanent: true });
           redirectsList.push({ source: `/${service}-space-${city}`, destination: `/${service}/${city}`, permanent: true });
        }
      });
      // Locations
      redirectsList.push({ source: `/locations/${city === 'kochi' ? 'ernakulam' : city}`, destination: `/coworking-space/${city}`, permanent: true });
      if (city === 'kochi') {
        redirectsList.push({ source: `/locations/kochi`, destination: `/coworking-space/kochi`, permanent: true });
      }
      
      // Google Ads rescue redirects (e.g., /calicut/virtual_office) -> pointing directly to core virtual office pages
      redirectsList.push({ source: `/${city}/virtual_office`, destination: `/virtual-office/${city}`, permanent: true });
      redirectsList.push({ source: `/${city}/virtual-office`, destination: `/virtual-office/${city}`, permanent: true });

      // Monsoon Offer legacy URLs -> redirect directly to active virtual office location pages
      redirectsList.push({ source: `/monsoon-offer/${city}`, destination: `/virtual-office/${city}`, permanent: true });
      redirectsList.push({ source: `/monsoon-offer/${city.charAt(0).toUpperCase() + city.slice(1)}`, destination: `/virtual-office/${city}`, permanent: true });
      redirectsList.push({ source: `/monsoonoffer/${city}`, destination: `/virtual-office/${city}`, permanent: true });
      redirectsList.push({ source: `/monsoonoffer/${city.charAt(0).toUpperCase() + city.slice(1)}`, destination: `/virtual-office/${city}`, permanent: true });
    });

    // General monsoon offer fallbacks
    redirectsList.push({ source: '/monsoon-offer', destination: '/virtual-office', permanent: true });
    redirectsList.push({ source: '/monsoonoffer', destination: '/virtual-office', permanent: true });

    return [
      ...redirectsList,
      // --- Old domain .co.in → .in (rescues 14 authority backlinks) ---
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'weespaces.co.in' }],
        destination: 'https://www.weespaces.in/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.weespaces.co.in' }],
        destination: 'https://www.weespaces.in/:path*',
        permanent: true,
      },
      // --- HTTP → HTTPS + non-www → www ---
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'weespaces.in' }],
        destination: 'https://www.weespaces.in/:path*',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/sitemap.xml',
        destination: '/sitemap-index.xml',
      },
      {
        source: '/.well-known/llms.txt',
        destination: '/llms.txt',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*\\.xml)',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/xml; charset=utf-8',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self' https: 'unsafe-inline' 'unsafe-eval'; img-src 'self' data: https:;",
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
