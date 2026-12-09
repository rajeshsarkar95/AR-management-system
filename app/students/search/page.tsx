'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import AppLayout from '@/components/layout/AppLayout'
import StudentWorkspace from '@/components/students/StudentWorkspace'
import { apiRequest } from '@/lib/api'
import { Search, Users } from 'lucide-react'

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
      <StudentWorkspace>
        {error && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="font-semibold">Search unavailable. </span>{error}
          </div>
        )}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Search size={19} aria-hidden="true" /></span>
            <div>
              <h2 className="font-sans text-base font-bold text-slate-900">Find a student</h2>
              <p className="mt-1 text-sm text-slate-500">Search by name, student number, roll number, or guardian phone.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="form-group !mb-0">
              <label className="form-label" htmlFor="student-search-query">Search</label>
              <input id="student-search-query" className="form-control" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, roll number, student number, phone…" />
            </div>
            <div className="form-group !mb-0">
              <label className="form-label" htmlFor="student-search-status">Enrollment status</label>
              <select id="student-search-status" className="form-control" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="transferred">Transferred</option><option value="graduated">Graduated</option>
              </select>
            </div>
          </div>
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="Student search results">
          {loading ? (
            <div role="status" aria-label="Searching students" className="space-y-3 p-5">
              {[1, 2, 3, 4].map((row) => <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-50 motion-reduce:animate-none" />)}
            </div>
          ) : error ? (
            <div className="px-6 py-12 text-center">
              <h2 className="font-sans text-sm font-semibold text-slate-900">Results could not be loaded</h2>
              <p className="mt-1 text-sm text-slate-500">The search can be retried by changing a filter or query.</p>
            </div>
          ) : students.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Users size={21} aria-hidden="true" /></span>
              <h2 className="mt-4 font-sans text-base font-semibold text-slate-900">No matching students</h2>
              <p className="mt-1 text-sm text-slate-500">Try another search or choose a different enrollment status.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Roll No.</th><th>Student No.</th><th>Class</th><th>Guardian phone</th><th>Status</th><th>Profile</th></tr></thead>
                <tbody>{students.map((student) => (
                  <tr key={student._id}>
                    <td className="font-semibold">
                      <Link href={`/students/${encodeURIComponent(student._id)}`} className="text-inherit no-underline hover:text-blue-700">
                        {student.name}
                      </Link>
                    </td>
                    <td>{student.rollNumber}</td>
                    <td>{student.studentNumber || student.admissionNumber || '—'}</td>
                    <td>{typeof student.class === 'object' && student.class ? `${student.class.name}${student.class.section ? `-${student.class.section}` : ''}` : student.class || '—'}</td>
                    <td>{student.guardian?.phone || '—'}</td>
                    <td><span className={`badge ${student.status === 'active' ? 'badge-success' : student.status === 'graduated' ? 'badge-info' : 'badge-gray'}`}>{student.status}</span></td>
                    <td><Link href={`/students/${encodeURIComponent(student._id)}`} className="inline-flex min-h-8 items-center rounded-lg px-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Open profile</Link></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </StudentWorkspace>
    </AppLayout>
  )
}
