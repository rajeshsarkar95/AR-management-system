'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

type ViewMode = 'timetable' | 'workload'
interface Teacher { _id: string; name: string; subject: string }
interface TimetablePeriod {
  periodNumber: number
  startTime: string
  endTime: string
  subject?: string | { name?: string; code?: string }
  teacher?: string | { _id?: string; name?: string }
  type: string
}
interface Timetable {
  _id: string
  session: string
  class: string | { name?: string; section?: string }
  schedule: Array<{ day: string; periods: TimetablePeriod[] }>
}
const display = (value: string | { name?: string; section?: string } | undefined) =>
  !value ? '—' : typeof value === 'string' ? value : [value.name, value.section].filter(Boolean).join('-') || '—'

export default function TeacherSchedule({ mode }: { mode: ViewMode }) {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [timetables, setTimetables] = useState<Timetable[]>([])
  const [teacherId, setTeacherId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [teacherResponse, timetableResponse] = await Promise.all([
        apiRequest<{ data: Teacher[]; totalPages: number }>('/teachers?page=1&limit=100'),
        apiRequest<{ data: Timetable[] }>('/timetable'),
      ])
      const pages = await Promise.all(Array.from({ length: Math.max(0, teacherResponse.totalPages - 1) }, (_, index) =>
        apiRequest<{ data: Teacher[] }>(`/teachers?page=${index + 2}&limit=100`)
      ))
      const allTeachers = [...teacherResponse.data, ...pages.flatMap((page) => page.data)]
      setTeachers(allTeachers)
      setTimetables(timetableResponse.data)
      setTeacherId((current) => current || allTeachers[0]?._id || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teacher timetable.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])

  const assignments = useMemo(() => timetables.flatMap((timetable) => timetable.schedule.flatMap((day) => day.periods.flatMap((period) => {
    const assignedId = typeof period.teacher === 'string' ? period.teacher : period.teacher?._id
    if (assignedId !== teacherId) return []
    return [{
      className: display(timetable.class),
      session: timetable.session,
      day: day.day,
      period: period.periodNumber,
      time: `${period.startTime}–${period.endTime}`,
      subject: display(period.subject),
      type: period.type,
    }]
  }))), [teacherId, timetables])

  const workloads = useMemo(() => teachers.map((teacher) => {
    const periods = timetables.flatMap((timetable) => timetable.schedule.flatMap((day) => day.periods.map((period) => ({
      teacher: typeof period.teacher === 'string' ? period.teacher : period.teacher?._id,
      className: display(timetable.class),
      day: day.day,
      type: period.type,
    })))).filter((period) => period.teacher === teacher._id && period.type === 'class')
    return { teacher, periods, weeklyPeriods: periods.length, classes: new Set(periods.map((period) => period.className)).size }
  }), [teachers, timetables])

  return <AppLayout title={mode === 'timetable' ? 'Teacher Timetable' : 'Teacher Workload'} subtitle={mode === 'timetable' ? 'View class periods assigned in saved timetables' : 'Review teaching periods and class assignments'}>
    {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
    {mode === 'timetable' ? <div className="card" style={{ marginBottom: 16 }}><div className="card-body"><div className="form-group" style={{ maxWidth: 400, margin: 0 }}><label className="form-label">Teacher</label><select className="form-control" value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">Select teacher</option>{teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.name} · {teacher.subject}</option>)}</select></div></div></div> : null}
    <div className="card">{loading ? <div className="card-body" style={{ textAlign: 'center' }}>Loading timetable data…</div> : mode === 'timetable' ? <div className="table-wrap"><table><thead><tr><th>Day</th><th>Time</th><th>Period</th><th>Class</th><th>Subject</th><th>Session</th></tr></thead><tbody>{assignments.length ? assignments.map((item, index) => <tr key={`${item.day}-${item.period}-${index}`}><td>{item.day}</td><td>{item.time}</td><td>{item.period}</td><td>{item.className}</td><td>{item.subject}</td><td>{item.session}</td></tr>) : <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No saved timetable periods are assigned to this teacher.</td></tr>}</tbody></table></div> : <div className="table-wrap"><table><thead><tr><th>Teacher</th><th>Subject</th><th>Assigned classes</th><th>Weekly periods</th></tr></thead><tbody>{workloads.length ? workloads.map(({ teacher, periods, weeklyPeriods, classes }) => <tr key={teacher._id}><td>{teacher.name}</td><td>{teacher.subject}</td><td>{classes ? `${classes} (${Array.from(new Set(periods.map((period) => period.className))).join(', ')})` : '—'}</td><td>{weeklyPeriods}</td></tr>) : <tr><td colSpan={4} style={{ textAlign: 'center', padding: 24 }}>No teachers found.</td></tr>}</tbody></table></div>}</div>
  </AppLayout>
}
