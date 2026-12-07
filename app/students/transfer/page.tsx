'use client'

import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import StudentWorkspace from '@/components/students/StudentWorkspace'
import { apiRequest } from '@/lib/api'
import { classDisplayName } from '@/lib/classes'

interface Student {
  _id: string
  name: string
  rollNumber: string
  class: string | { _id: string; name: string; section?: string }
  section?: string
  session: string
}
interface ClassOption { _id: string; name: string; section?: string }
interface TransferRecord {
  _id: string
  title: string
  description?: string
  date: string
  fromClass?: string | { name: string; section?: string }
  toClass?: string | { name: string; section?: string }
  session?: string
}
const label = (value?: string | { name: string; section?: string }) =>
  !value ? '—' : typeof value === 'string' ? classDisplayName(value) : classDisplayName(value, true)

export default function StudentTransferPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [studentId, setStudentId] = useState('')
  const [classId, setClassId] = useState('')
  const [session, setSession] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [history, setHistory] = useState<TransferRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const currentStudent = students.find((student) => student._id === studentId)
  const currentClassId = currentStudent
    ? typeof currentStudent.class === 'string' ? currentStudent.class : currentStudent.class?._id
    : ''

  const loadBase = useCallback(async () => {
    const [page, classResponse] = await Promise.all([
      apiRequest<{ data: Student[]; pages: number }>('/students?page=1&limit=100'),
      apiRequest<{ data: ClassOption[] }>('/classes'),
    ])
    const extra = await Promise.all(Array.from({ length: Math.max(0, page.pages - 1) }, (_, index) =>
      apiRequest<{ data: Student[] }>(`/students?page=${index + 2}&limit=100`)
    ))
    const allStudents = [...page.data, ...extra.flatMap((result) => result.data)]
    setStudents(allStudents)
    setClasses(classResponse.data)
    setStudentId((current) => current || allStudents[0]?._id || '')
  }, [])

  const loadHistory = useCallback(async () => {
    if (!studentId) { setHistory([]); return }
    try {
      const response = await apiRequest<{ data: TransferRecord[] }>(`/students/${encodeURIComponent(studentId)}/records?type=transfer`)
      setHistory(response.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transfer history.')
    }
  }, [studentId])

  useEffect(() => {
    loadBase().catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load student data.'))
      .finally(() => setLoading(false))
  }, [loadBase])
  useEffect(() => { void loadHistory() }, [loadHistory])

  const transfer = async () => {
    if (!studentId || !classId || !session) { setError('Select a student, destination class, and academic session.'); return }
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/students/${encodeURIComponent(studentId)}/transfer`, {
        method: 'PATCH',
        body: JSON.stringify({
          classId,
          section: classes.find((item) => item._id === classId)?.section ?? '',
          session,
          date,
          notes: notes.trim(),
        }),
      })
      setClassId('')
      setNotes('')
      await Promise.all([loadBase(), loadHistory()])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer could not be completed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppLayout title="Student Transfers" subtitle="Move a student to another class and retain a transfer history">
      <StudentWorkspace>
      {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      {loading ? (
        <div role="status" aria-label="Loading student and class options" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
          <div className="grid gap-3 sm:grid-cols-2">
            {[1, 2, 3, 4].map((item) => <div key={item} className="h-11 animate-pulse rounded-xl bg-slate-50 motion-reduce:animate-none" />)}
          </div>
        </div>
      ) : <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><h3>Transfer Student</h3></div>
        <div className="card-body">
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Student</label><select className="form-control" value={studentId} onChange={(event) => setStudentId(event.target.value)}><option value="">Select student</option>{students.map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Current class</label><input className="form-control" value={label(currentStudent?.class)} readOnly /></div>
            <div className="form-group"><label className="form-label">Destination class</label><select className="form-control" value={classId} onChange={(event) => setClassId(event.target.value)}><option value="">Select class</option>{classes.filter((item) => item._id !== currentClassId).map((item) => <option key={item._id} value={item._id}>{classDisplayName(item, true)}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Academic session</label><input className="form-control" value={session || currentStudent?.session || ''} onChange={(event) => setSession(event.target.value)} /></div>
            <div className="form-group"><label className="form-label">Effective date</label><input className="form-control" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
            <div className="form-group"><label className="form-label">Transfer notes</label><input className="form-control" value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
          </div>
          <button className="btn btn-primary" onClick={() => void transfer()} disabled={saving || loading || !studentId || !classId}>{saving ? 'Transferring…' : 'Confirm Transfer'}</button>
        </div>
      </div>}
      <div className="card">
        <div className="card-header"><h3>Transfer History</h3></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>From</th><th>To</th><th>Session</th><th>Notes</th></tr></thead>
          <tbody>{history.length ? history.map((record) => <tr key={record._id}><td>{new Date(record.date).toLocaleDateString()}</td><td>{label(record.fromClass)}</td><td>{label(record.toClass)}</td><td>{record.session || '—'}</td><td>{record.description || '—'}</td></tr>) : <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No transfer history for this student.</td></tr>}</tbody>
        </table></div>
      </div>
      </StudentWorkspace>
    </AppLayout>
  )
}
