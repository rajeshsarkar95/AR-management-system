'use client'
import { useEffect, useMemo, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { Table, TableCard } from '@/components/application/table/table'
import { apiRequest } from '@/lib/api'
import { classDisplayName } from '@/lib/classes'
import { Save, Loader2 } from 'lucide-react'

type Status = 'present' | 'absent' | 'late'
interface ClassOption {
  _id: string
  name: string
  section?: string
}
interface Student {
  _id: string
  name: string
  rollNumber?: string
  guardian?: { name?: string; phone?: string }
}
interface StoredAttendance {
  records: Array<{ student: string | { _id: string }; status: Status }>
}

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [students, setStudents] = useState<Student[]>([])
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [attendance, setAttendance] = useState<Record<string, Status>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const selectedClass = classes.find((item) => item._id === selectedClassId)
  const classLabel = selectedClass
    ? `${selectedClass.name}${selectedClass.section ? `-${selectedClass.section}` : ''}`
    : ''

  useEffect(() => {
    let active = true
    apiRequest<{ data: ClassOption[] }>('/classes')
      .then(({ data }) => {
        if (!active) return
        setClasses(data)
        setSelectedClassId((current) => current || data[0]?._id || '')
        if (data.length === 0) setLoading(false)
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load classes.')
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selectedClassId) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError('')
    setMessage('')
    setSaved(false)
    setAttendance({})

    const query = new URLSearchParams({ classId: selectedClassId, date })
    Promise.all([
      apiRequest<{ data: Student[] }>(`/students/class/${encodeURIComponent(selectedClassId)}`),
      apiRequest<{ data: StoredAttendance[] }>(`/attendance?${query.toString()}`),
    ])
      .then(([studentResponse, attendanceResponse]) => {
        if (!active) return
        const classStudents = studentResponse.data
        setStudents(classStudents)
        const currentRecord = attendanceResponse.data[0]
        const statuses: Record<string, Status> = Object.fromEntries(
          classStudents.map((student) => [student._id, 'present' as Status]),
        )
        currentRecord?.records.forEach((record) => {
          const studentId = typeof record.student === 'string'
            ? record.student
            : record.student._id
          if (studentId in statuses) statuses[studentId] = record.status
        })
        setAttendance(statuses)
        setSaved(Boolean(currentRecord))
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load attendance.')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [selectedClassId, date, classes.length])

  const counts = useMemo(() => ({
    present: Object.values(attendance).filter((value) => value === 'present').length,
    absent: Object.values(attendance).filter((value) => value === 'absent').length,
    late: Object.values(attendance).filter((value) => value === 'late').length,
  }), [attendance])
  const absentStudents = students.filter((student) => attendance[student._id] === 'absent')

  const setStatus = (id: string, status: Status) => {
    setAttendance((current) => ({ ...current, [id]: status }))
    setSaved(false)
    setMessage('')
  }

  const handleSave = async () => {
    if (!selectedClassId || students.length === 0) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await apiRequest<{ message?: string }>('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          classId: selectedClassId,
          date,
          records: students.map((student) => ({
            student: student._id,
            status: attendance[student._id] ?? 'present',
          })),
        }),
      })
      setSaved(true)
      setMessage(response.message ?? 'Attendance saved.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppLayout title="Attendance" subtitle="Mark daily class attendance">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', padding: 12, borderRadius: 8, marginBottom: 16 }}>{error}</div>}
      {message && <div role="status" style={{ background: '#ecfdf5', color: '#047857', padding: 12, borderRadius: 8, marginBottom: 16 }}>{message}</div>}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div className="grid-2" style={{ alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Select Class</label>
              <select className="form-control" value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} disabled={loading && classes.length === 0}>
                {classes.map((item) => (
                  <option key={item._id} value={item._id}>
                    {classDisplayName(item, true)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Date</label>
              <input className="form-control" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}><Loader2 size={20} /> Loading attendance…</div>
      ) : !selectedClassId ? (
        <div className="card card-body">Create a class before marking attendance.</div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 14, marginBottom: 20 }}>
            {[
              { label: 'Present', value: counts.present, color: '#059669', bg: '#d1fae5' },
              { label: 'Absent', value: counts.absent, color: '#dc2626', bg: '#fee2e2' },
              { label: 'Late', value: counts.late, color: '#d97706', bg: '#fef3c7' },
              { label: 'Total', value: students.length, color: '#1e3a5f', bg: '#e0e7ff' },
            ].map((item) => (
              <div key={item.label} style={{ background: item.bg, borderRadius: 10, padding: '12px 24px', textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: item.color, fontFamily: 'Syne, sans-serif' }}>{item.value}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{item.label}</div>
              </div>
            ))}
            <div style={{ background: '#f0f4f8', borderRadius: 10, padding: '12px 24px', textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#7c3aed', fontFamily: 'Syne, sans-serif' }}>
                {students.length ? Math.round((counts.present / students.length) * 100) : 0}%
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Attendance %</div>
            </div>
          </div>

          <TableCard.Root className="mb-5 rounded-xl shadow-sm">
            <TableCard.Header
              title={`Class ${classLabel}`}
              badge={`${students.length} students`}
              description={`Attendance for ${date}`}
              contentTrailing={
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                  onClick={() => {
                    setAttendance(Object.fromEntries(students.map((student) => [student._id, 'present' as Status])))
                    setSaved(false)
                    setMessage('')
                  }}
                  disabled={students.length === 0}
                >
                  Mark all present
                </button>
              }
            />
            {students.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-500">
                No active students are assigned to this class.
              </p>
            ) : (
              <Table aria-label={`Attendance for class ${classLabel} on ${date}`}>
                <Table.Header>
                  <Table.Head id="student" isRowHeader label="Student" />
                  <Table.Head id="roll-number" label="Roll number" />
                  <Table.Head id="guardian" label="Parent / guardian" />
                  <Table.Head id="attendance" label="Attendance status" />
                </Table.Header>
                <Table.Body>
                  {students.map((student) => {
                    const status = attendance[student._id] ?? 'present'
                    const initials = student.name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part.charAt(0))
                      .join('')
                      .toUpperCase()

                    return (
                      <Table.Row key={student._id} id={student._id}>
                        <Table.Cell>
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                              {initials || '—'}
                            </span>
                            <span className="font-semibold text-slate-900">{student.name}</span>
                          </div>
                        </Table.Cell>
                        <Table.Cell className="text-slate-600">{student.rollNumber || '—'}</Table.Cell>
                        <Table.Cell>
                          <div className="flex flex-col">
                            <span className="font-medium text-slate-700">{student.guardian?.name || '—'}</span>
                            <span className="text-xs text-slate-500">{student.guardian?.phone || 'No phone recorded'}</span>
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1" role="group" aria-label={`Attendance for ${student.name}`}>
                            {([
                              { value: 'present', label: 'Present', active: 'bg-emerald-600 text-white shadow-sm' },
                              { value: 'absent', label: 'Absent', active: 'bg-rose-600 text-white shadow-sm' },
                              { value: 'late', label: 'Late', active: 'bg-amber-500 text-white shadow-sm' },
                            ] as const).map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                aria-pressed={status === option.value}
                                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 ${
                                  status === option.value ? option.active : 'text-slate-600 hover:bg-white hover:text-slate-900'
                                }`}
                                onClick={() => setStatus(student._id, option.value)}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        </Table.Cell>
                      </Table.Row>
                    )
                  })}
                </Table.Body>
              </Table>
            )}
          </TableCard.Root>

          {absentStudents.length > 0 && (
            <div style={{ background: '#fff5f5', border: '1px solid #fca5a5', borderRadius: 12, padding: 18, marginBottom: 20 }}>
              <h4 style={{ color: '#dc2626', marginBottom: 10, fontSize: 14 }}>
                🔴 {absentStudents.length} Absent Student(s) — parent notifications are attempted when you save
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {absentStudents.map((student) => (
                  <div key={student._id} style={{ background: '#fee2e2', borderRadius: 8, padding: '6px 12px', fontSize: 12.5 }}>
                    <strong>{student.name}</strong> → {student.guardian?.name ?? 'Guardian'} ({student.guardian?.phone ?? 'No phone recorded'})
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving || saved || students.length === 0}>
              {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />} {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Attendance & Send SMS'}
            </button>
          </div>
        </>
      )}
    </AppLayout>
  )
}
