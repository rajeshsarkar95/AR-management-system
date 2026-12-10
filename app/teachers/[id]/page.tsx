'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, BookOpen, GraduationCap, Loader2, MapPin, Phone, User } from 'lucide-react'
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
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-slate-900">{value || '—'}</dd>
    </div>
  )
}
export default function TeacherProfilePage() {
  const {id} = useParams<{ id: string }>()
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

  return (
    <AppLayout title={teacher?.name || 'Teacher Profile'} subtitle="Teacher record and teaching information">
      <div className="mx-auto w-full max-w-7xl space-y-5 pb-8">
        <Link
          href="/teachers"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to teachers
        </Link>
        {loading ? (
          <div role="status" className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500 shadow-sm">
            <Loader2 size={20} className="animate-spin" aria-hidden="true" />
            Loading teacher profile…
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            <p className="font-semibold">Teacher profile could not be loaded.</p>
            <p className="mt-1">{error}</p>
          </div>
        ) : teacher ? (
          <>
            <section className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-7">
              <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-violet-50 text-3xl font-bold text-violet-800">
                {teacher.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={teacher.photo} alt={`${teacher.name} profile`} className="h-full w-full object-cover" />
                ) : teacher.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-sans text-2xl font-bold tracking-tight text-slate-900">{teacher.name}</h2>
                  {teacher.status && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${teacher.status.toLowerCase() === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{teacher.status}</span>}
                </div>
                <p className="mt-1 text-sm font-semibold text-violet-700">{teacher.subject || 'Teacher'}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
                  {teacher.department && <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2"><BookOpen size={14} />{teacher.department}</span>}
                  {teacher.experience && <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2"><GraduationCap size={14} />{teacher.experience}</span>}
                </div>
              </div>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="mb-4 flex items-center gap-2 font-sans text-base font-bold text-slate-900"><User size={18} className="text-violet-700" />Personal details</h3>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <ProfileField label="Father's name" value={teacher.fatherName} />
                <ProfileField label="Mother's name" value={teacher.motherName} />
                <ProfileField label="Date of birth" value={formatDate(teacher.dob)} />
                <ProfileField label="Caste" value={teacher.caste} />
                <ProfileField label="Religion" value={teacher.religion} />
                <ProfileField label="Aadhaar" value={teacher.aadharNumber ? `•••• •••• ${teacher.aadharNumber.slice(-4)}` : undefined} />
              </dl>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="mb-4 flex items-center gap-2 font-sans text-base font-bold text-slate-900"><Phone size={18} className="text-violet-700" />Contact details</h3>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <ProfileField label="Phone" value={teacher.phone ? <a href={`tel:${teacher.phone}`} className="text-blue-700 hover:underline">{teacher.phone}</a> : undefined} />
                <ProfileField label="Email" value={teacher.email ? <a href={`mailto:${teacher.email}`} className="text-blue-700 hover:underline">{teacher.email}</a> : undefined} />
                <ProfileField label="Address" value={teacher.address ? <span className="inline-flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-slate-500" />{teacher.address}</span> : undefined} />
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="mb-4 flex items-center gap-2 font-sans text-base font-bold text-slate-900"><GraduationCap size={18} className="text-violet-700" />Teaching assignment</h3>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <ProfileField label="Subject" value={teacher.subject} />
                <ProfileField label="Department" value={teacher.department} />
                <ProfileField label="Qualification" value={teacher.qualification} />
                <ProfileField label="Experience" value={teacher.experience} />
                <ProfileField label="Assigned classes" value={teacher.classes?.length ? teacher.classes.join(', ') : undefined} />
                <ProfileField label="Profile created" value={formatDate(teacher.createdAt)} />
              </dl>
            </section>
          </>
        ) : null}
      </div>
    </AppLayout>
  )
}
