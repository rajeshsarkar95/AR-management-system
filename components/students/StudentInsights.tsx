'use client'

import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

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
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          <div className="grid-2" style={{ alignItems: 'end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Student</label>
              <select className="form-control" value={studentId} onChange={(event) => setStudentId(event.target.value)}>
                <option value="">Select student</option>
                {students.map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}
              </select>
            </div>
            {type === 'attendance' && <>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">From</label>
                <input className="form-control" type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">To</label>
                <input className="form-control" type="date" value={endDate} min={startDate} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setEndDate(event.target.value)} />
              </div>
            </>}
          </div>
        </div>
      </div>
      {loading ? <div className="card card-body" style={{ textAlign: 'center', color: '#64748b' }}>Loading student data…</div>
        : !studentId ? <div className="card card-body" style={{ textAlign: 'center', color: '#64748b' }}>Create or select a student to continue.</div>
          : type === 'attendance' ? (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Status</th></tr></thead>
                  <tbody>
                    {!attendance?.records?.length
                      ? <tr><td colSpan={2} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No attendance found for this date range.</td></tr>
                      : attendance.records.map((record, index) => <tr key={`${record.date}-${index}`}><td>{new Date(record.date).toLocaleDateString()}</td><td><span className={`badge badge-${record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'danger'}`}>{record.status}</span></td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
              {type === 'performance' && (
                <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                  {[['Results', results.length], ['Average', `${average.toFixed(1)}%`], ['Passed', passed], ['Subjects', subjectAverages.length]].map(([label, value]) => (
                    <div className="card" key={String(label)} style={{ flex: '1 1 140px', padding: 16, textAlign: 'center' }}>
                      <strong style={{ display: 'block', fontSize: 24, color: '#1e3a5f' }}>{value}</strong><span style={{ color: '#64748b', fontSize: 12 }}>{label}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="card">
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Exam</th><th>Subject</th><th>Class</th><th>Marks</th><th>Percentage</th><th>Grade</th><th>Result</th></tr></thead>
                    <tbody>
                      {!results.length
                        ? <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No exam results found for this student.</td></tr>
                        : results.map((result) => <tr key={result._id}>
                          <td>{display(result.exam)}</td><td>{display(result.subject)}</td><td>{display(result.class)}</td>
                          <td>{result.marksObtained}/{result.totalMarks}</td><td>{Number(result.percentage || (result.marksObtained / result.totalMarks * 100)).toFixed(1)}%</td>
                          <td>{result.grade || '—'}</td><td><span className={`badge badge-${result.isPassed ? 'success' : 'danger'}`}>{result.isPassed ? 'Passed' : 'Needs review'}</span></td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
    </AppLayout>
  )
}
