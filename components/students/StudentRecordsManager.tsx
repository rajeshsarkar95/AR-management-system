'use client'

import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import StudentWorkspace from '@/components/students/StudentWorkspace'
import { apiRequest, apiRequestBlob } from '@/lib/api'
import { Plus, Trash2, Pencil, ExternalLink, Printer, FileText, Users } from 'lucide-react'

export type StudentRecordType = 'document' | 'disciplinary' | 'leaving-certificate'

interface Student {
  _id: string
  name: string
  rollNumber: string
  studentNumber?: string
}

interface StudentRecord {
  _id: string
  student: string
  type: StudentRecordType
  title: string
  description?: string
  date: string
  fileUrl?: string
  fileName?: string
  status: 'active' | 'pending' | 'issued' | 'cancelled'
  issuedAt?: string
}

interface RecordForm {
  title: string
  description: string
  date: string
  fileUrl: string
  status: StudentRecord['status']
}

const EMPTY_FORM: RecordForm = {
  title: '',
  description: '',
  date: new Date().toISOString().slice(0, 10),
  fileUrl: '',
  status: 'active',
}

const CONFIG: Record<StudentRecordType, { title: string; subtitle: string; createLabel: string; empty: string }> = {
  document: {
    title: 'Student Documents',
    subtitle: 'Keep document references attached to student profiles',
    createLabel: 'Add Document',
    empty: 'No document references have been added for this student.',
  },
  disciplinary: {
    title: 'Disciplinary Records',
    subtitle: 'Record and review student conduct incidents',
    createLabel: 'Add Record',
    empty: 'No disciplinary records have been recorded for this student.',
  },
  'leaving-certificate': {
    title: 'Leaving Certificates',
    subtitle: 'Track certificate requests, issuance, and print-ready details',
    createLabel: 'Create Certificate Record',
    empty: 'No leaving certificate record exists for this student.',
  },
}

export default function StudentRecordsManager({ type }: { type: StudentRecordType }) {
  const config = CONFIG[type]
  const [students, setStudents] = useState<Student[]>([])
  const [studentId, setStudentId] = useState('')
  const [records, setRecords] = useState<StudentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<RecordForm>(EMPTY_FORM)
  const [file, setFile] = useState<File | null>(null)

  const loadStudents = useCallback(async () => {
    const first = await apiRequest<{ data: Student[]; pages: number }>('/students?page=1&limit=100')
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, first.pages - 1) }, (_, index) =>
        apiRequest<{ data: Student[] }>(`/students?page=${index + 2}&limit=100`)
      )
    )
    const all = [...first.data, ...rest.flatMap((page) => page.data)]
    setStudents(all)
    setStudentId((current) => current || all[0]?._id || '')
  }, [])

  const loadRecords = useCallback(async () => {
    if (!studentId) {
      setRecords([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await apiRequest<{ data: StudentRecord[] }>(
        `/students/${encodeURIComponent(studentId)}/records?type=${encodeURIComponent(type)}`
      )
      setRecords(response.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student records.')
    } finally {
      setLoading(false)
    }
  }, [studentId, type])

  useEffect(() => {
    loadStudents().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to load students.')
      setLoading(false)
    })
  }, [loadStudents])

  useEffect(() => { void loadRecords()},[loadRecords])

  const openNew = () => {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, status: type === 'leaving-certificate' ? 'pending' : 'active' })
    setFile(null)
    setModal(true)
    setError('')
  }

  const openEdit = (record: StudentRecord) => {
    setEditingId(record._id)
    setForm({
      title: record.title,
      description: record.description ?? '',
      date: record.date ? record.date.slice(0, 10) : '',
      fileUrl: record.fileUrl ?? '',
      status: record.status,
    })
    setFile(null)
    setModal(true)
    setError('')
  }

  const saveRecord = async () => {
    if (!studentId || !form.title.trim()) {
      setError('Select a student and enter a title.')
      return
    }
    if (form.fileUrl && !/^https?:\/\//i.test(form.fileUrl)) {
      setError('Document URL must start with http:// or https://.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const path = type === 'document' && file
        ? editingId
          ? `/students/records/${encodeURIComponent(editingId)}/document`
          : `/students/${encodeURIComponent(studentId)}/records/document`
        : editingId
          ? `/students/records/${encodeURIComponent(editingId)}`
          : `/students/${encodeURIComponent(studentId)}/records`
      const body = type === 'document' && file
        ? (() => {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('title', form.title.trim())
          formData.append('description', form.description.trim())
          formData.append('date', form.date)
          return formData
        })()
        : JSON.stringify({
          type,
          title: form.title.trim(),
          description: form.description.trim(),
          date: form.date,
          ...(type === 'document' ? { fileUrl: form.fileUrl.trim() } : {}),
          ...(type === 'leaving-certificate' ? { status: form.status } : {}),
        })
      const response = await apiRequest<{ data?: StudentRecord }>(path, {
        method: editingId ? 'PUT' : 'POST',
        body,
      })
      if (!editingId && !response.data) throw new Error('The server did not return the saved record.')
      setModal(false)
      await loadRecords()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save record.')
    } finally {
      setSaving(false)
    }
  }
  const downloadDocument = async (record: StudentRecord) => {
    if (!record.fileUrl) return
    try {
      const blob = await apiRequestBlob(record.fileUrl)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = record.fileName || record.title
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download the document.')
    }
  }

  const deleteRecord = async (record: StudentRecord) => {
    if (!window.confirm(`Delete "${record.title}"? This cannot be undone.`)) return
    setError('')
    try {
      await apiRequest(`/students/records/${encodeURIComponent(record._id)}`, { method: 'DELETE' })
      setRecords((current) => current.filter((item) => item._id !== record._id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete record.')
    }
  }

  const printCertificate = (record: StudentRecord) => {
    const student = students.find((item) => item._id === studentId)
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setError('Allow pop-ups to print this certificate.')
      return
    }
    printWindow.opener = null
    printWindow.document.write(`<!doctype html><html><head><title>Leaving Certificate</title><style>body{font-family:Arial,sans-serif;max-width:760px;margin:60px auto;padding:32px;border:4px double #183153;color:#172033}h1{text-align:center}p{line-height:1.8}.meta{margin-top:48px;display:flex;justify-content:space-between}</style></head><body><h1>Leaving Certificate</h1><p>This is to certify that <strong>${escapeHtml(student?.name ?? '')}</strong> (Roll No. ${escapeHtml(student?.rollNumber ?? '')}) has been issued a leaving certificate by the school.</p><p><strong>Certificate:</strong> ${escapeHtml(record.title)}</p><p><strong>Date:</strong> ${new Date(record.issuedAt ?? record.date).toLocaleDateString()}</p><p>${escapeHtml(record.description ?? '')}</p><div class="meta"><span>Parent / Guardian</span><span>Principal</span></div><script>window.print()</script></body></html>`)
    printWindow.document.close()
  }

  return (
    <AppLayout title={config.title} subtitle={config.subtitle}>
      <StudentWorkspace>
        {error && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="font-semibold">Something needs your attention. </span>{error}
          </div>
        )}
        <div className="toolbar">
          <div className="form-group min-w-0 flex-1 sm:min-w-[260px]" style={{ margin: 0 }}>
            <label className="form-label" htmlFor="record-student">Student</label>
            <select id="record-student" className="form-control" value={studentId} onChange={(event) => setStudentId(event.target.value)}>
              <option value="">Select student</option>
              {students.map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" onClick={openNew} disabled={!studentId}><Plus size={16} aria-hidden="true" /> {config.createLabel}</button>
        </div>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div role="status" aria-label="Loading student records" className="space-y-3 p-5">
              <div className="h-5 w-48 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
              {[1, 2, 3].map((row) => <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-50 motion-reduce:animate-none" />)}
            </div>
          ) : !studentId ? (
            <div className="px-6 py-12 text-center">
              <Users size={24} aria-hidden="true" className="mx-auto text-slate-400" />
              <h2 className="mt-3 font-sans text-sm font-semibold text-slate-900">Select a student</h2>
              <p className="mt-1 text-sm text-slate-500">Choose a student profile above to view or manage records.</p>
            </div>
          ) : records.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
                <FileText size={21} aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-sans text-sm font-semibold text-slate-900">Nothing here yet</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{config.empty}</p>
              <button type="button" className="btn btn-primary mt-4" onClick={openNew}><Plus size={15} aria-hidden="true" /> {config.createLabel}</button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Title</th><th>Details</th><th>Status</th>{type === 'document' && <th>File</th>}<th>Actions</th></tr></thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record._id}>
                      <td>{new Date(record.date).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 600 }}>{record.title}</td>
                      <td>{record.description || '—'}</td>
                      <td><span className={`badge ${record.status === 'issued' || record.status === 'active' ? 'badge-success' : record.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>{record.status}</span></td>
                      {type === 'document' && <td>{record.fileUrl ? <button className="btn btn-outline btn-sm" onClick={() => void downloadDocument(record)}><ExternalLink size={12} aria-hidden="true" /> {record.fileName || 'Download'}</button> : '—'}</td>}
                      <td>
                        <div className="flex items-center gap-1.5">
                          {type === 'leaving-certificate' && record.status === 'issued' && <button className="btn btn-outline btn-sm btn-icon" aria-label={`Print ${record.title}`} title="Print certificate" onClick={() => printCertificate(record)}><Printer size={14} /></button>}
                          <button className="btn btn-outline btn-sm btn-icon" aria-label={`Edit ${record.title}`} title="Edit" onClick={() => openEdit(record)}><Pencil size={14} /></button>
                          <button className="btn btn-outline btn-sm btn-icon" aria-label={`Delete ${record.title}`} title="Delete" onClick={() => void deleteRecord(record)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      {modal && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !saving && setModal(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="student-record-modal-title">
            <div className="modal-header"><h3 id="student-record-modal-title">{editingId ? 'Edit Record' : config.createLabel}</h3></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input className="form-control" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></div>
              <div className="form-group"><label className="form-label">Date</label><input className="form-control" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></div>
              <div className="form-group"><label className="form-label">Details</label><textarea className="form-control" rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
              {type === 'document' && <>
                <div className="form-group"><label className="form-label">Upload document (PDF, JPEG, PNG, WebP; max 10 MB)</label><input className="form-control" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />{file && <small>{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</small>}</div>
                {!file && <div className="form-group"><label className="form-label">Or use an existing document URL</label><input className="form-control" type="url" placeholder="https://…" value={form.fileUrl} onChange={(event) => setForm({ ...form, fileUrl: event.target.value })} /></div>}
              </>}
              {type === 'leaving-certificate' && <div className="form-group"><label className="form-label">Certificate status</label><select className="form-control" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as StudentRecord['status'] })}><option value="pending">Pending</option><option value="issued">Issued</option><option value="cancelled">Cancelled</option></select></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void saveRecord()} disabled={saving || !form.title.trim()}>{saving ? 'Saving…' : 'Save Record'}</button>
            </div>
          </div>
        </div>
      )}
      </StudentWorkspace>
    </AppLayout>
  )
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character] ?? character))
}
