'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

interface Student {
  _id: string
  name: string
  rollNumber: string
  studentNumber?: string
  admissionNumber?: string
  class?: string | { name: string; section?: string }
  status: string
  guardian?: { phone?: string }
}

export default function StudentSearchPage() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const params = new URLSearchParams({ page: '1', limit: '100' })
        if (query.trim()) params.set('search', query.trim())
        if (status) params.set('status', status)
        const response = await apiRequest<{ data: Student[]; pages: number }>(`/students?${params}`)
        const pages = await Promise.all(
          Array.from({ length: Math.max(0, response.pages - 1) }, (_, index) => {
            const page = new URLSearchParams(params)
            page.set('page', String(index + 2))
            return apiRequest<{ data: Student[] }>(`/students?${page}`)
          })
        )
        if (active) setStudents([...response.data, ...pages.flatMap((result) => result.data)])
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Student search failed.')
      } finally {
        if (active) setLoading(false)
      }
    }, 250)
    return () => { active = false; window.clearTimeout(timer) }
  }, [query, status])

  return (
    <AppLayout title="Search Students" subtitle="Find student profiles by name, number, class, or guardian">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body grid-2">
          <div className="form-group" style={{ margin: 0 }}><label className="form-label">Search</label><input className="form-control" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, roll number, student number, phone…" /></div>
          <div className="form-group" style={{ margin: 0 }}><label className="form-label">Enrollment status</label><select className="form-control" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="transferred">Transferred</option><option value="graduated">Graduated</option></select></div>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="card-body" style={{ textAlign: 'center' }}>Searching…</div> : (
          <div className="table-wrap">
            <table><thead><tr><th>Name</th><th>Roll No.</th><th>Student No.</th><th>Class</th><th>Guardian phone</th><th>Status</th><th>Profile</th></tr></thead>
              <tbody>{students.length ? students.map((student) => <tr key={student._id}>
                <td>{student.name}</td><td>{student.rollNumber}</td><td>{student.studentNumber || student.admissionNumber || '—'}</td>
                <td>{typeof student.class === 'object' && student.class ? `${student.class.name}${student.class.section ? `-${student.class.section}` : ''}` : student.class || '—'}</td>
                <td>{student.guardian?.phone || '—'}</td><td>{student.status}</td><td><Link href="/students">Open profiles</Link></td>
              </tr>) : <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24 }}>No matching students found.</td></tr>}</tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
