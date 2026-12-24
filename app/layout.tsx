import type {Metadata, Viewport} from 'next'
import { Suspense } from 'react'
import Script from 'next/script'
import './globals.css'
import PremiumLoadingBar from '@/components/PremiumLoadingBar'

const googleSiteVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  'DXXoQzH7Lh1hiUOuL5igqUwL4vs08JVks9mdLpmC3ls'
const gaId = process.env.NEXT_PUBLIC_GA_ID
const gtmId = process.env.NEXT_PUBLIC_GTM_ID

export const metadata:Metadata = {
  metadataBase: new URL('https://www.arpublicschool.in'),
  title: {
    default: 'A.R. Public School | Education, Values & Excellence',
    template: '%s | A.R. Public School',
  },
  description: 'A.R. Public School offers quality education, strong values and holistic development for students.',
  keywords: ['A.R. Public School', 'school admissions', 'Pilibhit school', 'CBSE school', 'education'],
  authors: [{ name: 'A.R. Public School' }],
  creator: 'A.R. Public School',
  publisher: 'A.R. Public School',
  category: 'education',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.arpublicschool.in/',
    siteName: 'A.R. Public School',
    title: 'A.R. Public School',
    description: 'Quality education, strong values and holistic development.',
    images: [{ url: '/images/school-building.jpg', width: 1200, height: 630, alt: 'A.R. Public School' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'A.R. Public School',
    description: 'Quality education, strong values and holistic development.',
    images: ['/images/school-building.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/images/ARPS_Public_School_logo.svg',
    shortcut: '/images/ARPS_Public_School_logo.svg',
  },
  ...(googleSiteVerification ? { verification: { google: googleSiteVerification } } : {}),
}

export const viewport: Viewport = {
  themeColor: '#192e49',
}

export default function RootLayout({children}:{children:React.ReactNode}){
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        {gtmId && (
          <Script id="google-tag-manager" strategy="afterInteractive">{`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${gtmId}');
          `}</Script>
        )}
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="google-analytics" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `}</Script>
          </>
        )}
        <a
          href="#main"
          className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-md bg-white px-4 py-3 text-sm font-bold text-[#102747] shadow-lg transition-transform focus:translate-y-0"
        >
          Skip to main content
        </a>
        <Suspense fallback={null}>
          <PremiumLoadingBar />
        </Suspense>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "School",
              name: "A.R. Public School",
              url: "https://www.arpublicschool.in",
              telephone: "+91 98378 45842",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Village & Post Bhikaripur, Block & Tahsil Amaira",
                addressLocality: "Pilibhit",
                addressRegion: "Uttar Pradesh",
                postalCode: "262001",
                addressCountry: "IN",
              },
            }).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  )
}
