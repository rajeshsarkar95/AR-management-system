import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Admission Enquiries',
  robots: { index: false, follow: false, nocache: true },
}

export default function EnquiriesLayout({ children }: { children: React.ReactNode }) {
  return children
}
