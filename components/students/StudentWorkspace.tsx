import Link from 'next/link'
import { ArrowLeft, Users } from 'lucide-react'

export default function StudentWorkspace({ children }: { children: React.ReactNode }) {
  return (
    <div className="student-workspace mx-auto w-full max-w-7xl space-y-5 pb-8">
      <nav aria-label="Breadcrumb" className="no-print">
        <Link
          href="/students-menu"
          className="inline-flex min-h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <Users size={14} aria-hidden="true" className="text-blue-600" />
          Student overview
        </Link>
      </nav>
      {children}
    </div>
  )
}
