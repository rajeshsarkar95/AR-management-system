import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Management Login',
  robots: { index: false, follow: false, nocache: true },
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
