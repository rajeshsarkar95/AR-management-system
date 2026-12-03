'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { AlertCircle, ArrowRight, BookOpen, CalendarCheck, CalendarDays, ClipboardCheck, Coins, FileBadge, GraduationCap, Users } from 'lucide-react'

const LINKS = [
  ['/teachers', 'Teacher Profiles', 'View and manage teaching staff.', Users],
  ['/teachers/register', 'Teacher Registration', 'Add a teacher profile.', GraduationCap],
  ['/staff', 'Staff Management', 'Manage non-teaching employees.', Users],
  ['/staff/id-cards', 'Employee ID Cards', 'Create printable employee cards.', FileBadge],
  ['/departments', 'Department Management', 'Maintain school departments.', BookOpen],
  ['/teachers/attendance', 'Teacher Attendance', 'Record daily teacher attendance.', CalendarCheck],
  ['/staff/attendance', 'Staff Attendance', 'Record daily staff attendance.', CalendarCheck],
  ['/leave', 'Leave Management', 'Submit and review leave requests.', CalendarDays],
  ['/salary', 'Salary Management', 'Set monthly pay and allowances.', Coins],
  ['/payroll', 'Payroll Processing', 'Prepare monthly payroll and record payments.', Coins],
  ['/teachers/timetable', 'Teacher Timetable', 'View assigned class periods.', CalendarDays],
  ['/teachers/workload', 'Workload Management', 'Review teaching periods by teacher.', ClipboardCheck],
  ['/teachers/evaluation', 'Performance Evaluation', 'Record teacher evaluation ratings.', ClipboardCheck],
] as const

export default function TeachersMenuPage() {
  const [teacherCount, setTeacherCount] = useState<number | null>(null)
  const [staffCount, setStaffCount] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiRequest<{ data?: { total?: number } }>('/teachers/stats'),
      apiRequest<{ count?: number }>('/staff'),
    ]).then(([teachers, staff]) => {
      setTeacherCount(teachers.data?.total ?? 0)
      setStaffCount(staff.count ?? 0)
    }).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load employee counts.'))
  }, [])

  const stats = [
    { label: 'Teachers', value: teacherCount, description: 'Teaching team', Icon: GraduationCap },
    { label: 'Staff', value: staffCount, description: 'Support team', Icon: Users },
  ]

  return (
    <AppLayout title="Teacher & Staff Management" subtitle="Manage educators, employees, attendance, leave, and payroll">
      <div className="space-y-6">
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="min-w-0">{error}</p>
          </div>
        )}

        <section aria-label="Employee overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {stats.map(({ label, value, description, Icon }) => (
            <div key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Icon size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-0.5 text-2xl font-bold leading-none tracking-tight text-slate-900">
                  {value ?? '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">{description}</p>
              </div>
            </div>
          ))}
        </section>

        <section aria-labelledby="teacher-menu-tools">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="teacher-menu-tools" className="text-lg font-semibold tracking-tight text-slate-900">
                Management tools
              </h2>
              <p className="mt-1 text-sm text-slate-500">Choose a section to manage your school team.</p>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
              {LINKS.length} sections
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {LINKS.map(([href, title, description, Icon]) => (
              <Link
                key={href}
                href={href}
                className="group flex min-h-40 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <ArrowRight size={18} className="mt-1 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-blue-700">
                  Open section
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppLayout>
  )
}
