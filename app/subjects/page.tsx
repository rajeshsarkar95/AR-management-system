'use client'
import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react'

type SubjectType = 'theory' | 'practical' | 'both'
interface Subject {
  _id: string
  name: string
  code: string
  type: SubjectType
  fullMarks: number
  passMarks: number
  description?: string
}
interface SubjectForm {
  name: string
  code: string
  type: SubjectType
  fullMarks: string
  passMarks: string
  description: string
}

const EMPTY_FORM: SubjectForm = {
  name: '',
  code: '',
  type: 'theory',
  fullMarks: '100',
  passMarks: '33',
  description: '',
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Subject | null>(null)
  const [form, setForm] = useState<SubjectForm>(EMPTY_FORM)

  const loadSubjects = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await apiRequest<{ data: Subject[] }>('/subjects')
      setSubjects(response.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load subjects.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadSubjects() }, [loadSubjects])

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (subject: Subject) => {
    setEditing(subject)
    setForm({
      name: subject.name,
      code: subject.code,
      type: subject.type,
      fullMarks: String(subject.fullMarks),
      passMarks: String(subject.passMarks),
      description: subject.description ?? '',
    })
    setError('')
    setModalOpen(true)
  }

  const saveSubject = async () => {
    const fullMarks = Number(form.fullMarks)
    const passMarks = Number(form.passMarks)
    if (!form.name.trim() || !form.code.trim()) {
      setError('Subject name and code are required.')
      return
    }
    if (!Number.isFinite(fullMarks) || fullMarks <= 0 || !Number.isFinite(passMarks) || passMarks < 0 || passMarks > fullMarks) {
      setError('Enter valid full marks and pass marks.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        type: form.type,
        fullMarks,
        passMarks,
        description: form.description.trim(),
      }
      const response = await apiRequest<{ data?: Subject }>(
        editing ? `/subjects/${encodeURIComponent(editing._id)}` : '/subjects',
        { method: editing ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      )
      const savedSubject = response.data
      if (!savedSubject) throw new Error('The server did not return the saved subject.')
      setSubjects((current) => editing
        ? current.map((item) => item._id === editing._id ? savedSubject : item)
        : [...current, savedSubject])
      setModalOpen(false)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save subject.')
    } finally {
      setSaving(false)
    }
  }

  const deleteSubject = async (subject: Subject) => {
    if (!window.confirm(`Delete ${subject.name} (${subject.code})?`)) return
    setDeletingId(subject._id)
    setError('')
    try {
      await apiRequest(`/subjects/${encodeURIComponent(subject._id)}`, { method: 'DELETE' })
      setSubjects((current) => current.filter((item) => item._id !== subject._id))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete subject.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <AppLayout title="Subjects" subtitle="Manage the subject catalog">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div className="toolbar">
        <div style={{ flex: 1 }} />
        <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Subject</button>
      </div>
      <div className="card">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}><Loader2 size={20} /> Loading subjects…</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Subject</th><th>Code</th><th>Type</th><th>Full Marks</th><th>Pass Marks</th><th>Actions</th></tr></thead>
              <tbody>
                {subjects.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No subjects found.</td></tr>
                ) : subjects.map((subject) => (
                  <tr key={subject._id}>
                    <td><strong>{subject.name}</strong></td>
                    <td>{subject.code}</td>
                    <td>{subject.type}</td>
                    <td>{subject.fullMarks}</td>
                    <td>{subject.passMarks}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm btn-icon" onClick={() => openEdit(subject)} aria-label={`Edit ${subject.name}`}><Pencil size={14} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => void deleteSubject(subject)} disabled={deletingId === subject._id} aria-label={`Delete ${subject.name}`}>
                          {deletingId === subject._id ? <Loader2 size={14} /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !saving && setModalOpen(false)}>
          <div className="modal" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h3>{editing ? 'Edit Subject' : 'Add Subject'}</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setModalOpen(false)} disabled={saving}><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Subject name</label>
                  <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Code</label>
                  <input className="form-control" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-control" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as SubjectType })}>
                    <option value="theory">Theory</option><option value="practical">Practical</option><option value="both">Theory + practical</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Full marks</label>
                  <input className="form-control" type="number" min="1" value={form.fullMarks} onChange={(event) => setForm({ ...form, fullMarks: event.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Pass marks</label>
                  <input className="form-control" type="number" min="0" value={form.passMarks} onChange={(event) => setForm({ ...form, passMarks: event.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input className="form-control" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void saveSubject()} disabled={saving}>
                {saving ? <><Loader2 size={14} /> Saving…</> : 'Save Subject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
