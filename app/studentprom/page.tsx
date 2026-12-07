'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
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
interface PromotionHistory {
  _id: string
  student: string | { name: string; rollNumber: string }
  fromClass?: string | { name: string; section?: string }
  toClass?: string | { name: string; section?: string }
  session?: string
  date: string
  decision?: 'promote' | 'retain'
}
type Decision = 'promote' | 'retain'
interface PendingPromotion { decision: Decision; classId: string }

const label = (value: string | { name: string; section?: string }) =>
  typeof value === 'string' ? classDisplayName(value) : classDisplayName(value, true)

function nextClassId(student: Student, classes: ClassOption[]) {
  const currentId = typeof student.class === 'string' ? student.class : student.class?._id
  const current = classes.find((item) => item._id === currentId)
  if (!current) return ''
  const currentNumber = Number(current.name.replace(/\D/g, ''))
  if (!Number.isFinite(currentNumber) || !currentNumber) return ''
  return classes.find((item) => Number(item.name.replace(/\D/g, '')) === currentNumber + 1 && item.section === current.section)?._id
    ?? classes.find((item) => Number(item.name.replace(/\D/g, '')) === currentNumber + 1)?._id
    ?? ''
}

export default function StudentPromotionPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [history, setHistory] = useState<PromotionHistory[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [decisions, setDecisions] = useState<Record<string, PendingPromotion>>({})
  const [fromYear, setFromYear] = useState('2025-26')
  const [toYear, setToYear] = useState('2026-27')
  const [classFilter, setClassFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [studentPage, classResponse, historyResponse] = await Promise.all([
        apiRequest<{ data: Student[]; pages: number }>('/students?page=1&limit=100'),
        apiRequest<{ data: ClassOption[] }>('/classes'),
        apiRequest<{ data: PromotionHistory[] }>('/students/records?type=promotion'),
      ])
      const extraPages = await Promise.all(Array.from({ length: Math.max(0, studentPage.pages - 1) }, (_, index) =>
        apiRequest<{ data: Student[] }>(`/students?page=${index + 2}&limit=100`)
      ))
      const allStudents = [...studentPage.data, ...extraPages.flatMap((page) => page.data)]
      setStudents(allStudents)
      setClasses(classResponse.data)
      setHistory(historyResponse.data)
      setDecisions(Object.fromEntries(allStudents.map((student) => [
        student._id,
        { decision: 'promote' as Decision, classId: nextClassId(student, classResponse.data) },
      ])))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students and promotion history.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadData() }, [loadData])

  const classOptions = useMemo(() => Array.from(new Set(students.map((student) => label(student.class)))).sort(), [students])
  const visible = students.filter((student) => {
    const matchesClass = !classFilter || label(student.class) === classFilter
    const matchesSearch = !search.trim() || `${student.name} ${student.rollNumber}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesClass && matchesSearch
  })
  const toggleStudent = (id: string) => setSelectedIds((current) => {
    const updated = new Set(current)
    if (updated.has(id)) updated.delete(id)
    else updated.add(id)
    return updated
  })

  const savePromotion = async () => {
    if (!selectedIds.size) { setError('Select at least one student.'); return }
    const items = Array.from(selectedIds).map((studentId) => ({
      studentId,
      decision: decisions[studentId]?.decision ?? 'promote',
      classId: decisions[studentId]?.classId,
    }))
    if (items.some((item) => item.decision === 'promote' && !item.classId)) {
      setError('Choose a valid next class for every student marked for promotion.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await apiRequest<{ message?: string }>('/students/promote', {
        method: 'POST',
        body: JSON.stringify({ academicYearFrom: fromYear, academicYearTo: toYear, items }),
      })
      setMessage(response.message ?? 'Promotion decisions saved.')
      setSelectedIds(new Set())
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save promotion decisions.')
    } finally {
      setSaving(false)
    }
  }

  const studentName = (value: PromotionHistory['student']) =>
    typeof value === 'string' ? students.find((student) => student._id === value)?.name ?? value : value.name
  const rollNumber = (value: PromotionHistory['student']) =>
    typeof value === 'string' ? students.find((student) => student._id === value)?.rollNumber ?? '—' : value.rollNumber

  return (
    <AppLayout title="Student Promotion" subtitle="Promote or retain students and persist their class and academic-year history">
      <StudentWorkspace>
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      {message && <div role="status" style={{ background: '#ecfdf5', color: '#047857', borderRadius: 8, padding: 12, marginBottom: 16 }}>{message}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body grid-2">
          <div className="form-group"><label className="form-label">From session</label><input className="form-control" value={fromYear} onChange={(event) => setFromYear(event.target.value)} /></div>
          <div className="form-group"><label className="form-label">To session</label><input className="form-control" value={toYear} onChange={(event) => setToYear(event.target.value)} /></div>
        </div>
      </div>
      <div className="toolbar">
        <input className="form-control" style={{ maxWidth: 280 }} placeholder="Search name or roll number" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="form-control" style={{ maxWidth: 220 }} value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">All classes</option>{classOptions.map((item) => <option key={item}>{item}</option>)}</select>
        <div style={{ flex: 1 }} />
        <button className="btn btn-primary" onClick={() => void savePromotion()} disabled={saving || loading || !selectedIds.size}>{saving ? 'Saving…' : `Save decisions (${selectedIds.size})`}</button>
      </div>
      {loading ? (
        <div role="status" aria-label="Loading promotion candidates" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
          {[1, 2, 3, 4].map((row) => <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-50 motion-reduce:animate-none" />)}
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="table-wrap">
            <table><thead><tr><th><input type="checkbox" checked={visible.length > 0 && visible.every((student) => selectedIds.has(student._id))} onChange={(event) => setSelectedIds((current) => {
              const next = new Set(current)
              visible.forEach((student) => event.target.checked ? next.add(student._id) : next.delete(student._id))
              return next
            })} /></th><th>Student</th><th>Current class</th><th>Decision</th><th>Destination class</th></tr></thead>
              <tbody>{visible.length ? visible.map((student) => {
                const decision = decisions[student._id] ?? { decision: 'promote' as Decision, classId: '' }
                return <tr key={student._id}>
                  <td><input type="checkbox" checked={selectedIds.has(student._id)} onChange={() => toggleStudent(student._id)} /></td>
                  <td>{student.name}<div style={{ fontSize: 12, color: '#64748b' }}>{student.rollNumber}</div></td>
                  <td>{label(student.class)}</td>
                  <td><select className="form-control" value={decision.decision} onChange={(event) => setDecisions((current) => ({ ...current, [student._id]: { ...decision, decision: event.target.value as Decision } }))}><option value="promote">Promote</option><option value="retain">Retain</option></select></td>
                  <td><select className="form-control" value={decision.classId} disabled={decision.decision === 'retain'} onChange={(event) => setDecisions((current) => ({ ...current, [student._id]: { ...decision, classId: event.target.value } }))}><option value="">Select class</option>{classes.map((item) => <option key={item._id} value={item._id}>{classDisplayName(item, true)}</option>)}</select></td>
                </tr>
              }) : <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24 }}>No students match this filter.</td></tr>}</tbody>
            </table>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-header"><h3>Promotion History</h3></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Student</th><th>From</th><th>To</th><th>Academic session</th><th>Decision</th></tr></thead>
          <tbody>{history.length ? history.map((record) => <tr key={record._id}><td>{new Date(record.date).toLocaleDateString()}</td><td>{studentName(record.student)} · {rollNumber(record.student)}</td><td>{record.fromClass ? label(record.fromClass) : '—'}</td><td>{record.toClass ? label(record.toClass) : '—'}</td><td>{record.session || '—'}</td><td>{record.decision === 'retain' ? 'Retained' : 'Promoted'}</td></tr>) : <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No promotion history recorded.</td></tr>}</tbody>
        </table></div>
      </div>
      </StudentWorkspace>
    </AppLayout>
  )
}
