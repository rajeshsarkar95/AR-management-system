'use client'

import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import StudentWorkspace from '@/components/students/StudentWorkspace'
import { apiRequest } from '@/lib/api'
import { CalendarDays, ClipboardCheck, GraduationCap, TrendingUp, Users } from 'lucide-react'

type InsightType = 'attendance' | 'academic' | 'performance'

interface Student {
  _id: string
  name: string
  rollNumber: string
  studentNumber?: string
}

interface Result {
  _id: string
  exam: string | { name?: string }
  subject: string | { name?: string }
  class: string | { name?: string; section?: string }
  marksObtained: number
  totalMarks: number
  percentage: number
  grade: string
  isPassed: boolean
  createdAt: string
}

interface AttendanceData {
  stats: { totalDays?: number; present?: number; absent?: number; late?: number; percentage?: number }
  records: Array<{ date: string; status: string }>
}

const TITLES: Record<InsightType, { title: string; subtitle: string }> = {
  attendance: { title: 'Attendance History', subtitle: 'Review daily attendance for a student' },
  academic: { title: 'Academic Records', subtitle: 'Review recorded exam results and grades' },
  performance: { title: 'Performance Tracking', subtitle: 'Track results and subject-level performance' },
}
function display(value: string | { name?: string; section?: string }) {
  return typeof value === 'string' ? value : [value.name, value.section].filter(Boolean).join('-') || '—'
}
export default function StudentInsights({ type }: { type: InsightType }) {
  const [students, setStudents] = useState<Student[]>([])
  const [studentId, setStudentId] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [attendance, setAttendance] = useState<AttendanceData | null>(null)
  const [startDate, setStartDate] = useState(() => new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10))
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const page = TITLES[type]

  const loadStudents = useCallback(async () => {
    const first = await apiRequest<{ data: Student[]; pages: number }>('/students?page=1&limit=100')
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, first.pages - 1) }, (_, index) =>
        apiRequest<{ data: Student[] }>(`/students?page=${index + 2}&limit=100`)
      )
    )
    const all = [...first.data, ...rest.flatMap((response) => response.data)]
    setStudents(all)
    setStudentId((current) => current || all[0]?._id || '')
  }, [])

  const loadStudentData = useCallback(async () => {
    if (!studentId) {
      setLoading(false)
      setResults([])
      setAttendance(null)
      return
    }
    setLoading(true)
    setError('')
    try {
      if (type === 'attendance') {
        const query = new URLSearchParams({ startDate, endDate })
        const response = await apiRequest<{ data: AttendanceData }>(
          `/attendance/student/${encodeURIComponent(studentId)}?${query}`
        )
        setAttendance(response.data)
      } else {
        const response = await apiRequest<{ data: Result[] }>(
          `/results?studentId=${encodeURIComponent(studentId)}`
        )
        setResults(response.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student records.')
    } finally {
      setLoading(false)
    }
  }, [endDate, startDate, studentId, type])

  useEffect(() => {
    loadStudents().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to load students.')
      setLoading(false)
    })
  }, [loadStudents])

  useEffect(() => { void loadStudentData() }, [loadStudentData])

  const average = results.length
    ? results.reduce((sum, result) => sum + (Number(result.percentage) || 0), 0) / results.length
    : 0
  const passed = results.filter((result) => result.isPassed).length
  const subjectAverages = Object.values(results.reduce<Record<string, { total: number; count: number }>>((acc, result) => {
    const subject = display(result.subject)
    acc[subject] = acc[subject] ?? { total: 0, count: 0 }
    acc[subject].total += Number(result.percentage) || 0
    acc[subject].count += 1
    return acc
  }, {})).map(({ total, count }) => total / count)

  return (
    <AppLayout title={page.title} subtitle={page.subtitle}>
      <StudentWorkspace>
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="font-semibold">Unable to load student data.</span>
            <span>{error}</span>
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
              {type === 'attendance' ? <CalendarDays size={19} aria-hidden="true" /> : <GraduationCap size={19} aria-hidden="true" />}
            </span>
            <div>
              <h2 className="font-sans text-base font-bold text-slate-900">Choose a student</h2>
              <p className="mt-1 text-sm text-slate-500">Select a profile to view the relevant student records.</p>
            </div>
          </div>
          <div className={`grid gap-4 ${type === 'attendance' ? 'sm:grid-cols-3' : 'sm:grid-cols-1'}`}>
            <div className="form-group !mb-0">
              <label className="form-label" htmlFor="insights-student">Student</label>
              <select id="insights-student" className="form-control" value={studentId} onChange={(event) => setStudentId(event.target.value)}>
                <option value="">Select student</option>
                {students.map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}
              </select>
            </div>
            {type === 'attendance' && <>
              <div className="form-group !mb-0">
                <label className="form-label" htmlFor="attendance-from">From</label>
                <input id="attendance-from" className="form-control" type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} />
              </div>
              <div className="form-group !mb-0">
                <label className="form-label" htmlFor="attendance-to">To</label>
                <input id="attendance-to" className="form-control" type="date" value={endDate} min={startDate} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setEndDate(event.target.value)} />
              </div>
            </>}
          </div>
        </section>

        {loading ? (
          <section aria-label="Loading student records" role="status" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 h-5 w-44 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
            <div className="space-y-3">
              {[1, 2, 3, 4].map((row) => <div key={row} className="h-10 animate-pulse rounded-lg bg-slate-50 motion-reduce:animate-none" />)}
            </div>
          </section>
        ) : !studentId ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              <Users size={21} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-sans text-base font-semibold text-slate-900">Select a student to continue</h3>
            <p className="mt-1 text-sm text-slate-500">Choose a student profile above to view their records.</p>
          </div>
        ) : type === 'attendance' ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ClipboardCheck size={18} aria-hidden="true" /></span>
                <div>
                  <h2 className="font-sans text-sm font-bold text-slate-900">Attendance activity</h2>
                  <p className="text-xs text-slate-500">Selected date range</p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{attendance?.records?.length ?? 0} records</span>
            </div>
            {attendance?.records?.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Status</th></tr></thead>
                  <tbody>{attendance.records.map((record, index) => (
                    <tr key={`${record.date}-${index}`}>
                      <td>{new Date(record.date).toLocaleDateString()}</td>
                      <td><span className={`badge badge-${record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'danger'}`}>{record.status}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <CalendarDays size={24} aria-hidden="true" className="mx-auto text-slate-400" />
                <h3 className="mt-3 font-sans text-sm font-semibold text-slate-900">No attendance for this range</h3>
                <p className="mt-1 text-sm text-slate-500">Adjust the date range above and check again.</p>
              </div>
            )}
          </section>
        ) : (
          <>
            {type === 'performance' && (
              <section aria-label="Performance summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Results', value: results.length, icon: ClipboardCheck, tone: 'bg-blue-50 text-blue-700' },
                  { label: 'Average', value: `${average.toFixed(1)}%`, icon: TrendingUp, tone: 'bg-violet-50 text-violet-700' },
                  { label: 'Passed', value: passed, icon: GraduationCap, tone: 'bg-emerald-50 text-emerald-700' },
                  { label: 'Subjects', value: subjectAverages.length, icon: Users, tone: 'bg-amber-50 text-amber-700' },
                ].map(({ label, value, icon: Icon, tone }) => (
                  <div key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}><Icon size={20} aria-hidden="true" /></span>
                    <div>
                      <p className="text-xs font-medium text-slate-500">{label}</p>
                      <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
                    </div>
                  </div>
                ))}
              </section>
            )}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-700"><GraduationCap size={18} aria-hidden="true" /></span>
                <div>
                  <h2 className="font-sans text-sm font-bold text-slate-900">{type === 'performance' ? 'Exam performance' : 'Academic results'}</h2>
                  <p className="text-xs text-slate-500">Recorded assessments and grades</p>
                </div>
              </div>
              {results.length ? (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Exam</th><th>Subject</th><th>Class</th><th>Marks</th><th>Percentage</th><th>Grade</th><th>Result</th></tr></thead>
                    <tbody>{results.map((result) => (
                      <tr key={result._id}>
                        <td>{display(result.exam)}</td><td>{display(result.subject)}</td><td>{display(result.class)}</td>
                        <td>{result.marksObtained}/{result.totalMarks}</td>
                        <td>{Number(result.percentage || (result.marksObtained / result.totalMarks * 100)).toFixed(1)}%</td>
                        <td>{result.grade || '—'}</td>
                        <td><span className={`badge badge-${result.isPassed ? 'success' : 'danger'}`}>{result.isPassed ? 'Passed' : 'Needs review'}</span></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-12 text-center">
                  <GraduationCap size={24} aria-hidden="true" className="mx-auto text-slate-400" />
                  <h3 className="mt-3 font-sans text-sm font-semibold text-slate-900">No exam results yet</h3>
                  <p className="mt-1 text-sm text-slate-500">Results will appear here once they are recorded.</p>
                </div>
              )}
            </section>
          </>
        )}
      </StudentWorkspace>
    </AppLayout>
  )
}
