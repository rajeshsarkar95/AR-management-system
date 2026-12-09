'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CreditCard,
  GraduationCap,
  Loader2,
  MapPin,
  Phone,
  User,
  Users,
} from 'lucide-react'
import AppLayout from '@/components/layout/AppLayout'
import StudentWorkspace from '@/components/students/StudentWorkspace'
import { apiRequest } from '@/lib/api'

interface StudentProfile {
  _id: string
  studentNumber?: string
  name: string
  rollNumber: string
  admissionNumber?: string
  dateOfBirth?: string
  gender?: string
  photo?: string | null
  bloodGroup?: string
  religion?: string
  category?: string
  address?: { street?: string; city?: string; state?: string; pincode?: string } | null
  phone?: string
  guardian?: {
    name?: string
    relation?: string
    phone?: string
    email?: string
    occupation?: string
    annualIncome?: number
  }
  class?: string | { name?: string; section?: string } | null
  section?: string
  session?: string
  feeStatus?: string
  status?: string
  previousSchool?: string
  notes?: string
  admissionDate?: string
  age?: number
}

function formatDate(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function ProfileField({ label, value }: { label: string; value?: ReactNode }) {
  const displayValue = value === undefined || value === null || value === '' ? '—' : value

  return (
    <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3.5 transition-colors hover:border-blue-100 hover:bg-blue-50/40">
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</dt>
      <dd className="mt-1.5 break-words text-sm font-semibold leading-5 text-slate-800">{displayValue}</dd>
    </div>
  )
}

function SectionHeading({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">{icon}</span>
      <div>
        <h3 className="font-sans text-base font-bold text-slate-900">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  )
}

function SummaryCard({ icon, label, value }: { icon: ReactNode; label: string; value?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">{label}</p>
        <p className="mt-1 truncate text-sm font-bold text-slate-800">{value || '—'}</p>
      </div>
    </div>
  )
}

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>()
  const [student, setStudent] = useState<StudentProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setStudent(null)
    apiRequest<{ data?: StudentProfile }>(`/students/${encodeURIComponent(id)}`)
      .then((response) => {
        if (!response.data) throw new Error('Student profile was not returned by the server.')
        if (active) setStudent(response.data)
      })
      .catch((fetchError: unknown) => {
        if (active) setError(fetchError instanceof Error ? fetchError.message : 'Could not load student profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  const className = typeof student?.class === 'object' && student.class
    ? [student.class.name, student.class.section].filter(Boolean).join(' · ')
    : student?.class || '—'
  const address = student?.address
    ? [student.address.street, student.address.city, student.address.state, student.address.pincode].filter(Boolean).join(', ')
    : ''
  const isActive = student?.status?.toLowerCase() === 'active'

  return (
    <AppLayout title={student?.name || 'Student Profile'} subtitle="Student record and contact information">
      <StudentWorkspace>
        <div className="space-y-6">
          <Link
            href="/students"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to students
          </Link>

          {loading ? (
            <div role="status" className="flex min-h-64 items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white text-sm font-medium text-slate-500 shadow-sm">
              <Loader2 size={20} className="animate-spin text-blue-600" aria-hidden="true" />
              Loading student profile…
            </div>
          ) : error ? (
            <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
              <p className="font-bold">Student profile could not be loaded.</p>
              <p className="mt-1">{error}</p>
            </div>
          ) : student ? (
            <>
              <section className="relative isolate overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-36 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-600" />
                <div aria-hidden="true" className="absolute -right-10 -top-20 h-56 w-56 rounded-full border-[32px] border-white/10" />
                <div aria-hidden="true" className="absolute right-32 top-14 h-20 w-20 rounded-full bg-white/10 blur-xl" />
                <div className="relative px-5 pb-6 pt-5 sm:px-8 sm:pb-8">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-100">Student profile</p>
                  <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end">
                    <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-blue-50 text-3xl font-bold text-blue-800 shadow-lg sm:h-28 sm:w-28">
                      {student.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={student.photo} alt={`${student.name} profile`} className="h-full w-full object-cover" />
                      ) : student.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 pb-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-sans text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{student.name}</h2>
                        {student.status && (
                          <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ring-inset ${isActive ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                            {student.status}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-500">Student no. {student.studentNumber || '—'}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                          <GraduationCap size={15} aria-hidden="true" />{className}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                          <User size={14} aria-hidden="true" />Roll {student.rollNumber || '—'}
                        </span>
                        {student.session && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                            <CalendarDays size={14} aria-hidden="true" />{student.session}
                          </span>
                        )}
                      </div>
                    </div>
                    {student.phone && (
                      <a
                        href={`tel:${student.phone}`}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                      >
                        <Phone size={16} aria-hidden="true" />
                        Contact student
                      </a>
                    )}
                  </div>
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard icon={<User size={18} />} label="Admission number" value={student.admissionNumber} />
                <SummaryCard icon={<BookOpen size={18} />} label="Class & section" value={className} />
                <SummaryCard icon={<CalendarDays size={18} />} label="Academic session" value={student.session} />
                <SummaryCard icon={<CreditCard size={18} />} label="Fee status" value={student.feeStatus} />
              </div>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <SectionHeading icon={<User size={19} />} title="Personal details" description="Identity and enrollment information" />
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <ProfileField label="Date of birth" value={formatDate(student.dateOfBirth)} />
                  <ProfileField label="Age" value={student.age != null ? `${student.age} years` : undefined} />
                  <ProfileField label="Gender" value={student.gender} />
                  <ProfileField label="Blood group" value={student.bloodGroup} />
                  <ProfileField label="Religion" value={student.religion} />
                  <ProfileField label="Category" value={student.category} />
                  <ProfileField label="Admission date" value={formatDate(student.admissionDate)} />
                  <ProfileField label="Previous school" value={student.previousSchool} />
                  <ProfileField label="Section" value={student.section} />
                </dl>
                {address && (
                  <div className="mt-3 flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3.5 text-sm text-slate-700">
                    <MapPin size={17} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">Address</p>
                      <p className="mt-1 break-words font-semibold">{address}</p>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <SectionHeading icon={<Users size={19} />} title="Guardian details" description="Primary parent or guardian contact information" />
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <ProfileField label="Name" value={student.guardian?.name} />
                  <ProfileField label="Relation" value={student.guardian?.relation} />
                  <ProfileField label="Phone" value={student.guardian?.phone ? <a href={`tel:${student.guardian.phone}`} className="text-blue-700 hover:underline">{student.guardian.phone}</a> : undefined} />
                  <ProfileField label="Email" value={student.guardian?.email ? <a href={`mailto:${student.guardian.email}`} className="break-all text-blue-700 hover:underline">{student.guardian.email}</a> : undefined} />
                  <ProfileField label="Occupation" value={student.guardian?.occupation} />
                  <ProfileField label="Annual income" value={student.guardian?.annualIncome != null ? `₹${student.guardian.annualIncome.toLocaleString('en-IN')}` : undefined} />
                </dl>
              </section>

              {student.notes && (
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading icon={<BookOpen size={19} />} title="Notes" description="Additional information on this student record" />
                  <p className="whitespace-pre-wrap rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-4 text-sm leading-6 text-slate-700">{student.notes}</p>
                </section>
              )}
            </>
          ) : null}
        </div>
      </StudentWorkspace>
    </AppLayout>
  )
}
