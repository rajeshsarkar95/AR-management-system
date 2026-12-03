'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  BookOpenCheck,
  FileBadge,
  FileText,
  GraduationCap,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react'

const FEATURES = [
  { href: '/students', title: 'Student Profiles', detail: 'View, add, edit, and manage student profiles.', icon: Users },
  { href: '/students/register', title: 'Student Registration', detail: 'Create a student profile and enroll into a class.', icon: UserPlus },
  { href: '/admission', title: 'Admission Management', detail: 'Review and manage incoming admission applications.', icon: FileText },
  { href: '/id-cards', title: 'ID Card Generation', detail: 'Generate student identity cards.', icon: FileBadge },
  { href: '/students/documents', title: 'Documents Management', detail: 'Maintain student document links and references.', icon: FileText },
  { href: '/studentprom', title: 'Student Promotion', detail: 'Review students for promotion to the next class.', icon: BookOpenCheck },
  { href: '/students/transfer', title: 'Transfer Management', detail: 'Transfer students between classes and review history.', icon: ArrowRightLeft },
  { href: '/students/attendance-history', title: 'Attendance History', detail: 'Review a student’s attendance by date range.', icon: Activity },
  { href: '/students/academic-records', title: 'Academic Records', detail: 'Review student exam results and grades.', icon: BookOpenCheck },
  { href: '/students/performance', title: 'Performance Tracking', detail: 'Track averages and subject performance.', icon: Activity },
  { href: '/students/disciplinary', title: 'Disciplinary Records', detail: 'Record and review conduct incidents.', icon: ShieldAlert },
  { href: '/students/leaving-certificate', title: 'Leaving Certificate', detail: 'Track certificate requests, issue, and print.', icon: FileBadge },
  { href: '/students/search', title: 'Search & Filtering', detail: 'Search students by name, ID, guardian, or status.', icon: Search },
]

export default function StudentsMenuPage() {
  const [total, setTotal] = useState<number | null>(null)
  const [active, setActive] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    apiRequest<{ data?: { total?: number; active?: number } }>('/students/stats')
      .then(({ data }) => {
        setTotal(data?.total ?? null)
        setActive(data?.active ?? null)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load student totals.'))
      .finally(() => setLoading(false))
  }, [])

  const filteredFeatures = FEATURES.filter(({ title, detail }) =>
    `${title} ${detail}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <AppLayout title="Student Management" subtitle="One place for enrollment, records, attendance, and student lifecycle">
      <div className="mx-auto max-w-7xl space-y-7 pb-8">
        <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 px-6 py-8 text-white shadow-xl shadow-blue-950/10 sm:px-9 sm:py-10">
          <div aria-hidden="true" className="absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />
          <div aria-hidden="true" className="absolute bottom-[-8rem] right-1/3 -z-10 h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl" />
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100">
                <GraduationCap size={15} aria-hidden="true" />
                STUDENT SERVICES
              </span>
              <h2 className="font-sans text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Every student, every step.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80 sm:text-base">
                A connected workspace for your student community—from first application through their entire school journey.
              </p>
              <Link
                href="/students/register"
                className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-950"
              >
                <UserPlus size={17} aria-hidden="true" />
                Register a student
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="hidden items-center justify-center lg:flex">
              <div className="grid h-36 w-36 place-items-center rounded-full border border-white/15 bg-white/[0.06] shadow-inner">
                <div className="grid h-24 w-24 place-items-center rounded-full border border-white/10 bg-white/[0.08] text-blue-100">
                  <Users size={42} strokeWidth={1.4} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div role="alert" className="flex flex-col items-start gap-1 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:gap-3">
            <span className="font-semibold">Student totals unavailable.</span>
            <span>{error}</span>
          </div>
        )}

        <section aria-label="Student overview" className="grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Total students', value: total, icon: Users, tone: 'bg-blue-50 text-blue-700', caption: 'Across all classes' },
            { label: 'Active students', value: active, icon: GraduationCap, tone: 'bg-emerald-50 text-emerald-700', caption: 'Currently enrolled' },
            { label: 'Student tools', value: FEATURES.length, icon: BookOpenCheck, tone: 'bg-violet-50 text-violet-700', caption: 'At your fingertips' },
          ].map(({ label, value, icon: Icon, tone, caption }) => (
            <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">{label}</p>
                  {loading && value !== FEATURES.length ? (
                    <div role="status" aria-label={`Loading ${label.toLowerCase()}`} className="mt-2 h-9 w-20 animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none" />
                  ) : (
                    <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{value ?? '—'}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-400">{caption}</p>
                </div>
                <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
              </div>
            </div>
          ))}
        </section>

        <section aria-labelledby="student-tools-heading">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Workspace</p>
              <h2 id="student-tools-heading" className="mt-1 font-sans text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Student tools
              </h2>
              <p className="mt-1 text-sm text-slate-500">Choose a service to manage a specific part of the student journey.</p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <span className="sr-only">Search student tools</span>
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search student tools"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          {filteredFeatures.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredFeatures.map(({ href, title, detail, icon: Icon }) => (
                <Link
                  href={href}
                  key={href}
                  className="group flex min-h-36 flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white">
                      <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <ArrowRight size={17} aria-hidden="true" className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600" />
                  </div>
                  <h3 className="font-sans text-sm font-bold text-slate-900">{title}</h3>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">{detail}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                <Search size={21} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-sans text-base font-semibold text-slate-900">No tools found</h3>
              <p className="mt-1 text-sm text-slate-500">Try another search or clear the current query.</p>
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-4 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Clear search
              </button>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}
