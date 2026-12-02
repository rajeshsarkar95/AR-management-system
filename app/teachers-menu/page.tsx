'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { ArrowRight, BookOpen, CalendarCheck, CalendarDays, ClipboardCheck, Coins, FileBadge, GraduationCap, Users } from 'lucide-react'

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

  return (
    <AppLayout title="Teacher & Staff Management" subtitle="Manage educators, employees, attendance, leave, and payroll">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 12, marginBottom: 18 }}>
        {[['Teachers', teacherCount ?? '—'], ['Staff', staffCount ?? '—']].map(([label, count]) => <div key={String(label)} className="card" style={{ padding: 16, minWidth: 150 }}><strong style={{ display: 'block', fontSize: 24 }}>{count}</strong><span style={{ fontSize: 12, color: '#64748b' }}>{label}</span></div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: 14 }}>
        {LINKS.map(([href, title, description, Icon]) => <Link key={href} href={href} className="card" style={{ padding: 18, textDecoration: 'none', color: 'inherit' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}><span style={{ display: 'grid', placeItems: 'center', width: 38, height: 38, color: '#2563eb', background: '#eff6ff', borderRadius: 10 }}><Icon size={18} /></span><ArrowRight size={16} color="#94a3b8" /></div>
          <h3 style={{ fontSize: 15, marginBottom: 6 }}>{title}</h3><p style={{ margin: 0, fontSize: 12.5, color: '#64748b', lineHeight: 1.5 }}>{description}</p>
        </Link>)}
      </div>
    </AppLayout>
  )
}
