'use client'
import { useState, useEffect, ChangeEvent } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { apiRequest } from '@/lib/api';
import { Plus, Search, X, BookOpen, Loader2, AlertCircle, RefreshCw, Pencil, Trash2 } from 'lucide-react';

interface BookApiResponse {
  _id: string
  title: string
  author: string
  category: string
  totalCopies: number
  availableCopies: number
  isbn: string
  createdAt: string
  updatedAt: string
  __v: number
  issueHistory?: Array<{
    _id: string
    status: 'issued' | 'returned' | 'lost'
    dueDate?: string
    fine?: number
  }>
}
interface Book extends BookApiResponse {
  id: string
  total: number
  available: number
}
interface ApiEnvelope<T> {
  success: boolean
  data: T
  message?: string
}
interface BookForm {
  title: string
  author: string
  category: string
  available: number
  totalCopies: number
  isbn: string
}
interface StudentOption {
  _id: string
  name: string
  rollNumber?: string
}

type ModalMode = 'add' | 'edit'
type BookCategory = 'textbook' | 'fiction' | 'non-fiction' | 'reference' | 'autobiography' | 'science' | 'history' | 'other'
const CATEGORIES: BookCategory[] = [
  'textbook', 'fiction', 'non-fiction', 'reference', 'autobiography', 'science', 'history', 'other',
]
const INITIAL_FORM: BookForm = {
  title: '',
  author: '',
  category: 'textbook',
  available: 1,
  totalCopies: 1,
  isbn: '',
}
function normaliseBook(raw: BookApiResponse): Book {
  return {
    ...raw,
    id: raw._id,
    total: raw.totalCopies ?? 1,
    available: raw.availableCopies ?? 0,
  }
}

export default function LibraryPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState<string>('')
  const [modal, setModal] = useState<boolean>(false)
  const [modalMode, setModalMode] = useState<ModalMode>('add')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [form, setForm] = useState<BookForm>(INITIAL_FORM)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<boolean>(false)
  const [issueTarget, setIssueTarget] = useState<Book | null>(null)
  const [students, setStudents] = useState<StudentOption[]>([])
  const [issueStudentId, setIssueStudentId] = useState('')
  const [dueDate, setDueDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 14)
    return date.toISOString().slice(0, 10)
  })
  const [issueSaving, setIssueSaving] = useState(false)
  const [returningIssue, setReturningIssue] = useState<string | null>(null)
  const fetchBooks = async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const json = await apiRequest<ApiEnvelope<BookApiResponse[]>>('/library')
      if (!json.success) throw new Error(json.message ?? 'Failed to fetch books')
      setBooks((json.data ?? []).map(normaliseBook))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { fetchBooks() }, [])
  const openIssueModal = async (book: Book) => {
    setError(null)
    setIssueTarget(book)
    if (students.length) return
    try {
      const firstPage = await apiRequest<{ data: StudentOption[]; pages: number }>('/students?page=1&limit=100')
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.pages - 1) }, (_, index) =>
          apiRequest<{ data: StudentOption[] }>(`/students?page=${index + 2}&limit=100`)
        )
      )
      setStudents([...firstPage.data, ...remainingPages.flatMap((page) => page.data)])
    } catch (err) {
      setIssueTarget(null)
      setError(err instanceof Error ? err.message : 'Failed to load students.')
    }
  }
  const handleIssue = async () => {
    if (!issueTarget || !issueStudentId || !dueDate) return
    setIssueSaving(true)
    setError(null)
    try {
      await apiRequest(`/library/${encodeURIComponent(issueTarget.id)}/issue`, {
        method: 'POST',
        body: JSON.stringify({ studentId: issueStudentId, dueDate }),
      })
      setIssueTarget(null)
      setIssueStudentId('')
      await fetchBooks()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue book.')
    } finally {
      setIssueSaving(false)
    }
  }
  const handleReturn = async (book: Book, issueId: string) => {
    const operationId = `${book.id}:${issueId}`
    setReturningIssue(operationId)
    setError(null)
    try {
      await apiRequest(`/library/${encodeURIComponent(book.id)}/return`, {
        method: 'POST',
        body: JSON.stringify({ issueId, fine: 0 }),
      })
      await fetchBooks()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to return book.')
    } finally {
      setReturningIssue(null)
    }
  }
  const openAddModal = () => {
    setForm(INITIAL_FORM)
    setModalMode('add')
    setEditingId(null)
    setModal(true)
  }
  const openEditModal = (book: Book) => {
    setForm({
      title: book.title,
      author: book.author,
      category: book.category,
      available: book.available,
      totalCopies: book.totalCopies,
      isbn: book.isbn,
    })
    setModalMode('edit')
    setEditingId(book.id)
    setModal(true)
  }
  const closeModal = () => {
    setModal(false)
    setForm(INITIAL_FORM)
    setEditingId(null)
  }
  const handleAdd = async (): Promise<void> => {
    if (!form.title.trim() || !form.author.trim()) return
    setSubmitting(true)
    try {
      const json = await apiRequest<ApiEnvelope<BookApiResponse>>('/library', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          totalCopies: Number(form.totalCopies),
          availableCopies: Number(form.available),
        }),
      })
      if (!json.success || !json.data) throw new Error(json.message ?? 'Failed to add book')
      setBooks(prev => [...prev, normaliseBook(json.data)])
      closeModal()
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setSubmitting(false)
    }
  }
  const handleUpdate = async (): Promise<void> => {
    if (!form.title.trim() || !form.author.trim() || !editingId) return
    setSubmitting(true)
    try {
      const json = await apiRequest<ApiEnvelope<BookApiResponse>>(`/library/${encodeURIComponent(editingId)}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: form.title,
          author: form.author,
          category: form.category,
          totalCopies: Number(form.totalCopies),
          isbn: form.isbn,
        }),
      })
      if (!json.success || !json.data) throw new Error(json.message ?? 'Failed to update book')
      setBooks(prev =>
        prev.map(b => b.id === editingId ? normaliseBook(json.data) : b)
      )
      closeModal()
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setSubmitting(false)
    }
  }
  const handleDelete = async (id: string): Promise<void> => {
    setDeleting(true)
    try {
      await apiRequest(`/library/${encodeURIComponent(id)}`, { method: 'DELETE' })
      setBooks(prev => prev.filter(b => b.id !== id))
      setDeleteConfirm(null)
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setDeleting(false)
    }
  }
  const filtered: Book[] = books.filter(
    b =>
      b.title?.toLowerCase().includes(search.toLowerCase()) ||
      b.author?.toLowerCase().includes(search.toLowerCase())
  )
  interface Stat { label: string; value: number; color: string; bg: string }
  const stats: Stat[] = [
    { label: 'Total Books', value: books.reduce((a, b) => a + b.total, 0), color: '#1e3a5f', bg: '#e0e7ff' },
    { label: 'Available',   value: books.reduce((a, b) => a + b.available, 0), color: '#059669', bg: '#d1fae5' },
    { label: 'Issued',      value: books.reduce((a, b) => a + (b.total - b.available), 0), color: '#d97706', bg: '#fef3c7' },
    { label: 'Titles',      value: books.length, color: '#7c3aed', bg: '#ede9fe' },
  ]
  const bookToDelete = deleteConfirm ? books.find(b => b.id === deleteConfirm) : null
  return (
    <AppLayout title="Library Management" subtitle="Manage books and library inventory">
      <div style={{ display: 'flex', gap: 14, marginBottom: 24 }}>
        {stats.map((s, i) => (
          <div key={i} style={{ background: s.bg, borderRadius: 10, padding: '14px 22px', flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: s.color, fontFamily: 'Syne,sans-serif' }}>
              {loading ? '—' : s.value}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div className="toolbar">
        <div className="search-bar">
          <Search size={16} className="search-icon" />
          <input
            placeholder="Search books…"
            value={search}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
          />
        </div>
        <button
          className="btn btn-outline btn-sm"
          onClick={fetchBooks}
          title="Refresh"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <RefreshCw size={15} />
        </button>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Add Book
        </button>
      </div>
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 60, color: '#64748b' }}>
          <Loader2 size={22} style={{ animation: 'spin 1s linear infinite' }} />
          <span>Loading books…</span>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : error ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: 60, color: '#ef4444' }}>
          <AlertCircle size={32} />
          <p style={{ fontWeight: 600 }}>{error}</p>
          <button className="btn btn-outline btn-sm" onClick={fetchBooks}>Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
          <BookOpen size={36} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>{search ? 'No books match your search.' : 'No books yet. Add one!'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
          {filtered.map((b: Book) => {
            const issuedPct = ((b.total - b.available) / b.total) * 100
            return (
              <div key={b.id} className="card" style={{ overflow: 'hidden' }}>
                <div style={{ height: 4, background: b.available === 0 ? '#ef4444' : '#1e3a5f' }} />
                <div style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <BookOpen size={20} color="#1e3a5f" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        className={`badge badge-${b.available === 0 ? 'danger' : b.available < 3 ? 'warning' : 'success'}`}
                        style={{ fontSize: 11 }}
                      >
                        {b.available === 0 ? 'All Issued' : `${b.available} Available`}
                      </span>
                    </div>
                  </div>
                  <h4 style={{ fontSize: 14, marginBottom: 4, lineHeight: 1.4 }}>{b.title}</h4>
                  <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 4 }}>by {b.author}</p>
                  <p style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 12 }}>ISBN: {b.isbn}</p>
                  <span className="badge badge-purple" style={{ fontSize: 11, marginBottom: 12 }}>{b.category}</span>
                  <div style={{ marginTop: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#64748b', marginBottom: 5 }}>
                      <span>Issued: {b.total - b.available}/{b.total}</span>
                      <span>{Math.round(issuedPct)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${issuedPct}%`, background: issuedPct === 100 ? '#ef4444' : '#1e3a5f' }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 12 }}
                      onClick={() => void openIssueModal(b)}
                      disabled={b.available < 1}
                    >
                      Issue
                    </button>
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 12 }}
                      onClick={() => openEditModal(b)}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      className="btn btn-sm"
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                        fontSize: 12, background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca',
                        borderRadius: 6, cursor: 'pointer', padding: '6px 10px',
                      }}
                      onClick={() => setDeleteConfirm(b.id)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                  {(b.issueHistory ?? []).filter((issue) => issue.status === 'issued').map((issue) => {
                    const operationId = `${b.id}:${issue._id}`
                    return (
                      <div key={issue._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
                        <span style={{ color: '#64748b' }}>
                          Due {issue.dueDate ? new Date(issue.dueDate).toLocaleDateString() : 'date not set'}
                        </span>
                        <button className="btn btn-outline btn-sm" onClick={() => void handleReturn(b, issue._id)} disabled={returningIssue === operationId}>
                          {returningIssue === operationId ? 'Returning…' : 'Return'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {modal && (
        <div
          className="modal-overlay"
          onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && closeModal()}
        >
          <div className="modal">
            <div className="modal-header">
              <h3>{modalMode === 'add' ? '📚 Add New Book' : '✏️ Edit Book'}</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={closeModal}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Book Title</label>
                  <input
                    className="form-control"
                    placeholder="Full book title"
                    value={form.title}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Author</label>
                  <input
                    className="form-control"
                    placeholder="Author name"
                    value={form.author}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, author: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={form.category}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm({ ...form, category: e.target.value })}
                  >
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Total Copies</label>
                  <input
                    className="form-control"
                    type="number"
                    min={1}
                    value={form.totalCopies}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setForm({ ...form, totalCopies: parseInt(e.target.value, 10) || 1 })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Available</label>
                  <input
                    className="form-control"
                    type="number"
                    min={0}
                    max={form.totalCopies}
                    value={form.available}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setForm({ ...form, available: parseInt(e.target.value, 10) || 0 })
                    }
                  />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">ISBN</label>
                  <input
                    className="form-control"
                    placeholder="ISBN number"
                    value={form.isbn}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, isbn: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={modalMode === 'add' ? handleAdd : handleUpdate}
                disabled={submitting || !form.title.trim() || !form.author.trim()}
              >
                {submitting
                  ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> {modalMode === 'add' ? 'Adding…' : 'Saving…'}</>
                  : modalMode === 'add' ? 'Add Book' : 'Save Changes'
                }
              </button>
            </div>
          </div>
        </div>
      )}
      {issueTarget && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !issueSaving && setIssueTarget(null)}>
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Issue “{issueTarget.title}”</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setIssueTarget(null)} disabled={issueSaving}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student</label>
                <select className="form-control" value={issueStudentId} onChange={(event) => setIssueStudentId(event.target.value)}>
                  <option value="">Select student</option>
                  {students.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name}{student.rollNumber ? ` · ${student.rollNumber}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due date</label>
                <input className="form-control" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setIssueTarget(null)} disabled={issueSaving}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void handleIssue()} disabled={issueSaving || !issueStudentId || !dueDate}>
                {issueSaving ? 'Issuing…' : 'Issue Book'}
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteConfirm && bookToDelete && (
        <div
          className="modal-overlay"
          onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && !deleting && setDeleteConfirm(null)}
        >
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3>🗑️ Delete Book</h3>
              <button
                className="btn btn-outline btn-sm btn-icon"
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8,
                padding: '14px 16px', marginBottom: 16,
              }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#dc2626', marginBottom: 4 }}>
                      This action cannot be undone.
                    </p>
                    <p style={{ fontSize: 12.5, color: '#64748b' }}>
                      You are about to permanently delete:
                    </p>
                  </div>
                </div>
              </div>
              <div style={{
                background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8,
                padding: '12px 16px',
              }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>
                  {bookToDelete.title}
                </p>
                <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 2 }}>by {bookToDelete.author}</p>
                <p style={{ fontSize: 12, color: '#94a3b8' }}>ISBN: {bookToDelete.isbn} · {bookToDelete.category}</p>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-outline"
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="btn"
                style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
              >
                {deleting
                  ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Deleting…</>
                  : <><Trash2 size={14} /> Delete Book</>
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}