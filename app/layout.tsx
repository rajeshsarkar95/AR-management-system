import type {Metadata} from 'next'
import { Suspense } from 'react'
import './globals.css'
import PremiumLoadingBar from '@/components/PremiumLoadingBar'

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
}

export default function RootLayout({children}:{children:React.ReactNode}){
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-md bg-white px-4 py-3 text-sm font-bold text-[#102747] shadow-lg transition-transform focus:translate-y-0"
        >
          Skip to main content
        </a>
        <Suspense fallback={null}>
          <PremiumLoadingBar />
        </Suspense>
        {children}
      </body>
    </html>
  )
}
