'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarDays,
  Clock3,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

interface TeacherProfile {
  _id: string
  photo?: string | null
  name: string
  fatherName?: string
  motherName?: string
  dob?: string
  caste?: string
  religion?: string
  address?: string
  aadharNumber?: string
  subject?: string
  department?: string
  classes?: string[]
  phone?: string
  email?: string
  qualification?: string
  experience?: string
  status?: string
  createdAt?: string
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
    <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3.5 transition-colors hover:border-violet-100 hover:bg-violet-50/40">
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</dt>
      <dd className="mt-1.5 break-words text-sm font-semibold leading-5 text-slate-800">{displayValue}</dd>
    </div>
  )
}

function SectionHeading({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700">{icon}</span>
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
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">{label}</p>
        <p className="mt-1 truncate text-sm font-bold text-slate-800">{value || '—'}</p>
      </div>
    </div>
  )
}

export default function TeacherProfilePage() {
  const { id } = useParams<{ id: string }>()
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setTeacher(null)
    apiRequest<{ data?: TeacherProfile }>(`/teachers/${encodeURIComponent(id)}`)
      .then((response) => {
        if (!response.data) throw new Error('Teacher profile was not returned by the server.')
        if (active) setTeacher(response.data)
      })
      .catch((fetchError: unknown) => {
        if (active) setError(fetchError instanceof Error ? fetchError.message : 'Could not load teacher profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  const isActive = teacher?.status?.toLowerCase() === 'active'

  return (
    <AppLayout title={teacher?.name || 'Teacher Profile'} subtitle="Teacher record and teaching information">
      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <Link
          href="/teachers"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-violet-200 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to teachers
        </Link>

        {loading ? (
          <div role="status" className="flex min-h-64 items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white text-sm font-medium text-slate-500 shadow-sm">
            <Loader2 size={20} className="animate-spin text-violet-600" aria-hidden="true" />
            Loading teacher profile…
          </div>
        ) : error ? (
          <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            <p className="font-bold">Teacher profile could not be loaded.</p>
            <p className="mt-1">{error}</p>
          </div>
        ) : teacher ? (
          <>
            <section className="relative isolate overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-sm">
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-36 bg-gradient-to-r from-violet-800 via-violet-700 to-indigo-600" />
              <div aria-hidden="true" className="absolute -right-10 -top-20 h-56 w-56 rounded-full border-[32px] border-white/10" />
              <div aria-hidden="true" className="absolute right-32 top-14 h-20 w-20 rounded-full bg-white/10 blur-xl" />
              <div className="relative px-5 pb-6 pt-5 sm:px-8 sm:pb-8">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-100">Faculty profile</p>
                <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end">
                  <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-violet-50 text-3xl font-bold text-violet-800 shadow-lg sm:h-28 sm:w-28">
                    {teacher.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={teacher.photo} alt={`${teacher.name} profile`} className="h-full w-full object-cover" />
                    ) : teacher.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 pb-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-sans text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{teacher.name}</h2>
                      {teacher.status && (
                        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ring-inset ${isActive ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
                          {teacher.status}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-violet-700">{teacher.subject || 'Teacher'}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {teacher.department && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-800">
                          <BookOpen size={14} aria-hidden="true" />{teacher.department}
                        </span>
                      )}
                      {teacher.qualification && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                          <Award size={14} aria-hidden="true" />{teacher.qualification}
                        </span>
                      )}
                    </div>
                  </div>
                  {(teacher.phone || teacher.email) && (
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {teacher.phone && (
                        <a
                          href={`tel:${teacher.phone}`}
                          aria-label={`Call ${teacher.name}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                        >
                          <Phone size={16} aria-hidden="true" />Call
                        </a>
                      )}
                      {teacher.email && (
                        <a
                          href={`mailto:${teacher.email}`}
                          aria-label={`Email ${teacher.name}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-sm font-bold text-violet-700 transition hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                        >
                          <Mail size={16} aria-hidden="true" />Email
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard icon={<BookOpen size={18} />} label="Department" value={teacher.department} />
              <SummaryCard icon={<GraduationCap size={18} />} label="Qualification" value={teacher.qualification} />
              <SummaryCard icon={<Clock3 size={18} />} label="Experience" value={teacher.experience} />
              <SummaryCard icon={<User size={18} />} label="Assigned classes" value={teacher.classes?.length ? `${teacher.classes.length} classes` : undefined} />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <SectionHeading icon={<User size={19} />} title="Personal details" description="Personal and identity information" />
                <dl className="grid gap-3 sm:grid-cols-2">
                  <ProfileField label="Father's name" value={teacher.fatherName} />
                  <ProfileField label="Mother's name" value={teacher.motherName} />
                  <ProfileField label="Date of birth" value={formatDate(teacher.dob)} />
                  <ProfileField label="Caste" value={teacher.caste} />
                  <ProfileField label="Religion" value={teacher.religion} />
                  <ProfileField label="Aadhaar" value={teacher.aadharNumber ? `•••• •••• ${teacher.aadharNumber.slice(-4)}` : undefined} />
                </dl>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <SectionHeading icon={<Phone size={19} />} title="Contact details" description="Reach this teacher directly" />
                <dl className="grid gap-3 sm:grid-cols-2">
                  <ProfileField label="Phone" value={teacher.phone ? <a href={`tel:${teacher.phone}`} className="text-violet-700 hover:underline">{teacher.phone}</a> : undefined} />
                  <ProfileField label="Email" value={teacher.email ? <a href={`mailto:${teacher.email}`} className="break-all text-violet-700 hover:underline">{teacher.email}</a> : undefined} />
                  <ProfileField label="Address" value={teacher.address ? <span className="inline-flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-slate-500" />{teacher.address}</span> : undefined} />
                </dl>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 sm:p-7">
                <SectionHeading icon={<GraduationCap size={19} />} title="Teaching assignment" description="Current academic responsibilities and faculty record" />
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <ProfileField label="Subject" value={teacher.subject} />
                  <ProfileField label="Department" value={teacher.department} />
                  <ProfileField label="Qualification" value={teacher.qualification} />
                  <ProfileField label="Experience" value={teacher.experience} />
                  <ProfileField
                    label="Assigned classes"
                    value={teacher.classes?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {teacher.classes.map((className) => (
                          <span key={className} className="rounded-md bg-violet-100 px-2 py-1 text-xs font-bold text-violet-800">{className}</span>
                        ))}
                      </div>
                    ) : undefined}
                  />
                  <ProfileField label="Profile created" value={formatDate(teacher.createdAt)} />
                  <ProfileField label="Status" value={teacher.status ? <span className="inline-flex items-center gap-1.5 capitalize"><ShieldCheck size={15} className="text-emerald-600" />{teacher.status}</span> : undefined} />
                  <ProfileField label="School role" value="Teacher" />
                </dl>
              </section>
            </div>
          </>
        ) : null}
      </div>
    </AppLayout>
  )
}
