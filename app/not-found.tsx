import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-[#7A5F28]">404</p>
        <h1 className="mt-3 text-4xl font-bold text-[#102747]">Page not found</h1>
        <p className="mt-3 text-slate-600">The page you requested does not exist.</p>
        <Link href="/" className="mt-6 inline-flex rounded-md bg-[#102747] px-5 py-3 font-semibold text-white">Return home</Link>
      </div>
    </main>
  )
}
