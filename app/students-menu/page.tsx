'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { Activity, ArrowRightLeft, BookOpenCheck, FileBadge, FileText, Search, ShieldAlert, UserPlus, Users } from 'lucide-react'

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

  useEffect(() => {
    apiRequest<{ data?: { total?: number; active?: number } }>('/students/stats')
      .then(({ data }) => {
        setTotal(data?.total ?? null)
        setActive(data?.active ?? null)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load student totals.'))
  }, [])

  return (
    <AppLayout title="Student Management" subtitle="One place for enrollment, records, attendance, and student lifecycle">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 14, marginBottom: 18, flexWrap: 'wrap' }}>
        {[['Total Students', total ?? '—'], ['Active Students', active ?? '—']].map(([label, value]) => (
          <div className="card" key={String(label)} style={{ minWidth: 180, padding: 16 }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#1e3a5f' }}>{value}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
        {FEATURES.map(({ href, title, detail, icon: Icon }) => (
          <Link href={href} key={href} className="card" style={{ padding: 18, textDecoration: 'none', color: 'inherit' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ display: 'grid', placeItems: 'center', width: 38, height: 38, background: '#eff6ff', color: '#2563eb', borderRadius: 10 }}><Icon size={19} /></span>
              <ArrowRightLeft size={16} color="#94a3b8" />
            </div>
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>{title}</h3>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#64748b' }}>{detail}</p>
          </Link>
        ))}
      </div>
    </AppLayout>
  )
}
