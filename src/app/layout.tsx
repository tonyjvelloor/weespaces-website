import type { Metadata } from "next";
import { Montserrat, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-sans",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
});

import { GoogleAnalytics } from '@next/third-parties/google';
import TrackingProvider from '@/components/TrackingProvider';
import { constructMetadata } from '@/utils/metadata';
import ConsentBanner from '@/components/ConsentBanner';
import FloatingWhatsAppWidget from '@/components/FloatingWhatsAppWidget';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.weespaces.in'),
  ...constructMetadata({
    title: "Coworking & Managed Offices in Kerala & Tamil Nadu | WeeSpaces",
    description: "Flexible coworking spaces, managed offices & virtual offices in Kochi, Trivandrum, Calicut & Coimbatore. Zero setup costs, instant move-in.",
    canonicalPath: "/",
  }),
  verification: {
    google: "XN0i_JTKrBVCjj37Hp_zuSl38bfGQR2qhsuUEzWdee4",
    other: {
      'ahrefs-site-verification': 'd3997787cfaac2252dbec64bf63beebe9e91a31a5df4d755b5a570eba7beee86',
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${montserrat.variable} ${spaceGrotesk.variable} scroll-smooth`}>
      <head>
        {/* Meta Domain Verification (Optional) */}
        {process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION && (
          <meta
            name="facebook-domain-verification"
            content={process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION}
          />
        )}

        {/* Meta Pixel Code — loads only when NEXT_PUBLIC_META_PIXEL_ID is configured */}
        {process.env.NEXT_PUBLIC_META_PIXEL_ID &&
          process.env.NEXT_PUBLIC_META_PIXEL_ID !== 'PLACEHOLDER_PIXEL_ID' && (
            <>
              <script
                dangerouslySetInnerHTML={{
                  __html: `
                    !function(f,b,e,v,n,t,s)
                    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                    n.queue=[];t=b.createElement(e);t.async=!0;
                    t.src=v;s=b.getElementsByTagName(e)[0];
                    s.parentNode.insertBefore(t,s)}(window, document,'script',
                    'https://connect.facebook.net/en_US/fbevents.js');
                    fbq('init', '${process.env.NEXT_PUBLIC_META_PIXEL_ID}');
                    fbq('track', 'PageView');
                  `,
                }}
              />
              <noscript>
                <img
                  height="1"
                  width="1"
                  style={{ display: 'none' }}
                  alt=""
                  src={`https://www.facebook.com/tr?id=${process.env.NEXT_PUBLIC_META_PIXEL_ID}&ev=PageView&noscript=1`}
                />
              </noscript>
            </>
          )}

        {/* Google Tag Manager */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-N4W8NLQW');
            `,
          }}
        />

        {/* Google Ads Tag Config & Conversion Linker */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){window.dataLayer.push(arguments);}
              window.gtag = window.gtag || gtag;
              gtag('config', 'AW-11477720476');
            `,
          }}
        />
        <link rel="preload" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" as="style" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        <noscript>
          <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        </noscript>
        <link rel="llms-txt" href="/llms.txt" />

        {/* Secure Privacy */}
        <Script strategy="afterInteractive" src="https://app.secureprivacy.ai/script/6a3d33187767b7b58dc06dab.js" />

        {/* Crisp Live Chat - Only load if valid CRISP_WEBSITE_ID is configured */}
        {process.env.NEXT_PUBLIC_CRISP_WEBSITE_ID && process.env.NEXT_PUBLIC_CRISP_WEBSITE_ID !== 'PLACEHOLDER' && (
          <script
            dangerouslySetInnerHTML={{
              __html: `window.$crisp=[];window.CRISP_WEBSITE_ID="${process.env.NEXT_PUBLIC_CRISP_WEBSITE_ID}";(function(){d=document;s=d.createElement("script");s.src="https://client.crisp.chat/l.js";s.async=1;d.getElementsByTagName("head")[0].appendChild(s);})();`
            }}
          />
        )}
      </head>
      <body suppressHydrationWarning className="antialiased selection:bg-accent selection:text-navy font-sans bg-navy min-h-screen flex flex-col pt-24 pb-[4.5rem] md:pb-0 relative">
        <noscript>
          <iframe 
            src="https://www.googletagmanager.com/ns.html?id=GTM-N4W8NLQW"
            height="0" 
            width="0" 
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <GoogleAnalytics gaId="G-89N19DEH2N" />
        <TrackingProvider>
          {children}
        </TrackingProvider>
        
        <ConsentBanner />
        
        <FloatingWhatsAppWidget />
      </body>
    </html>
  );
}
