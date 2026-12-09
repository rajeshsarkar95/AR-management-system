'use client'
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { apiRequest } from '@/lib/api';
import { Plus, X, Users, BookOpen, RefreshCw, AlertCircle, Loader2, Pencil, Trash2, CheckCircle } from 'lucide-react';

type RawSubject = string | { _id: string; name?: string }

interface RawClass {
  _id?: string
  id?: string
  name: string
  section?: string
  fullName?: string
  roomNumber?: string
  session?: string
  classTeacher?: string | { _id: string; name?: string } | null
  subjects?: RawSubject[]
  maxStudents?: number
  studentCount?: number
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
  __v?: number
}

interface DisplayClass {
  id: string
  name: string
  teacher: string
  room: string
  students: number
  maxStudents: number
  subjects: string[]
  isActive: boolean
}

interface ClassForm {
  name: string
  section: string
  roomNumber: string
  session: string
  classTeacher: string
  maxStudents: string
}

interface CreateClassBody {
  name: string
  section?: string
  roomNumber?: string
  session?: string
  classTeacher?: string
  maxStudents?: number
}

interface ApiResponse<T> {
  success?: boolean
  message?: string
  data?: T
}

type ModalMode = 'add' | 'edit' | null

const DOT_COLORS: string[] = [
  'bg-[#1e3a5f]',
  'bg-violet-600',
  'bg-cyan-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-pink-600',
]

const EMPTY_FORM: ClassForm = {
  name: '',
  section: '',
  roomNumber: '',
  session: '',
  classTeacher: '',
  maxStudents: '',
}

function getSubjectLabel(s: RawSubject): string {
  if (typeof s === 'object' && s !== null) return s.name ?? s._id
  return s
}

function toDisplayClass(raw: RawClass): DisplayClass {
  const teacher =
    typeof raw.classTeacher === 'object' && raw.classTeacher !== null
      ? (raw.classTeacher.name ?? raw.classTeacher._id)
      : (raw.classTeacher ?? '—')
  return {
    id: raw._id ?? raw.id ?? '',
    name: raw.fullName ?? `${raw.name}${raw.section ? '-' + raw.section : ''}`,
    teacher,
    room: raw.roomNumber ?? '—',
    students: raw.studentCount ?? 0,
    maxStudents: raw.maxStudents ?? 0,
    subjects: (raw.subjects ?? []).map(getSubjectLabel),
    isActive: raw.isActive ?? true,
  }
}

async function fetchClasses(): Promise<DisplayClass[]> {
  const json = await apiRequest<ApiResponse<RawClass[]>>('/classes')
  const list = json.data ?? []
  return list.map(toDisplayClass)
}

async function createClass(form: ClassForm): Promise<DisplayClass> {
  const body: CreateClassBody = {
    name: form.name,
    ...(form.section && { section: form.section }),
    ...(form.roomNumber && { roomNumber: form.roomNumber }),
    ...(form.session && { session: form.session }),
    ...(form.classTeacher && { classTeacher: form.classTeacher }),
    ...(form.maxStudents && { maxStudents: Number(form.maxStudents) }),
  }
  const json = await apiRequest<ApiResponse<RawClass>>('/classes', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  const raw = json.data
  if (!raw) throw new Error('The server did not return the created class.')
  return toDisplayClass(raw)
}

async function updateClass(id: string, form: ClassForm): Promise<DisplayClass> {
  const body: CreateClassBody = {
    name: form.name,
    ...(form.section && { section: form.section }),
    ...(form.roomNumber && { roomNumber: form.roomNumber }),
    ...(form.session && { session: form.session }),
    ...(form.classTeacher && { classTeacher: form.classTeacher }),
    ...(form.maxStudents && { maxStudents: Number(form.maxStudents) }),
  }
  const json = await apiRequest<ApiResponse<RawClass>>(`/classes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
  const raw = json.data
  if (!raw) throw new Error('The server did not return the updated class.')
  return toDisplayClass(raw)
}

async function deleteClass(id: string): Promise<void> {
  await apiRequest(`/classes/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<DisplayClass[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ClassForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<boolean>(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchClasses()
      setClasses(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const closeModal = (): void => {
    setModalMode(null)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
  }

  const handleAdd = async (): Promise<void> => {
    if (!form.name.trim()) { setFormError('Class name is required.'); return }
    setSubmitting(true)
    setFormError(null)
    try {
      const created = await createClass(form)
      setClasses(prev => [...prev, created])
      closeModal()
      showToast('Class created successfully!')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (c: DisplayClass): void => {
    const dashIdx = c.name.lastIndexOf('-')
    const parsedName = dashIdx > -1 ? c.name.slice(0, dashIdx) : c.name
    const parsedSection = dashIdx > -1 ? c.name.slice(dashIdx + 1) : ''
    setForm({
      name: parsedName,
      section: parsedSection,
      roomNumber: c.room === '—' ? '' : c.room,
      session: '',
      classTeacher: c.teacher === '—' ? '' : c.teacher,
      maxStudents: c.maxStudents > 0 ? String(c.maxStudents) : '',
    })
    setEditingId(c.id)
    setModalMode('edit')
    setFormError(null)
  }

  const handleUpdate = async (): Promise<void> => {
    if (!form.name.trim()) { setFormError('Class name is required.'); return }
    if (!editingId) return
    setSubmitting(true)
    setFormError(null)
    try {
      const updated = await updateClass(editingId, form)
      setClasses(prev => prev.map(c => c.id === editingId ? updated : c))
      closeModal()
      showToast('Class updated successfully!')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string): Promise<void> => {
    setDeleting(true)
    try {
      await deleteClass(id)
      setClasses(prev => prev.filter(c => c.id !== id))
      setDeleteConfirmId(null)
      showToast('Class deleted successfully!')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete class', 'error')
      setDeleteConfirmId(null)
    } finally {
      setDeleting(false)
    }
  }

  const patch = (key: keyof ClassForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))

  const isModalOpen = modalMode !== null

  return (
    <AppLayout title="Classes & Subjects" subtitle="Manage class sections and subject assignments">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[9999] flex items-center gap-2.5 rounded-xl border px-4 py-3 text-[13px] font-medium shadow-xl transition-all ${
            toast.type === 'success'
              ? 'border-green-600 bg-emerald-950 text-green-400'
              : 'border-red-600 bg-red-950 text-red-400'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="mb-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={load}
          disabled={loading}
          title="Refresh"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => { setForm(EMPTY_FORM); setFormError(null); setModalMode('add') }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#162c48]"
        >
          <Plus className="h-4 w-4" /> Add Class
        </button>
      </div>

      {loading && (
        <div className="flex min-h-[200px] items-center justify-center gap-2.5 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading classes…
        </div>
      )}

      {!loading && error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong className="text-sm font-semibold">Failed to load classes</strong>
            <p className="mt-1 text-[13px]">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-2.5 inline-flex items-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {!loading && !error && classes.length === 0 && (
        <div className="px-5 py-16 text-center text-slate-400">
          <BookOpen className="mx-auto mb-3 h-10 w-10 opacity-40" />
          <p className="text-[15px]">No classes yet. Add your first class to get started.</p>
        </div>
      )}

      {!loading && !error && classes.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Class Teacher</th>
                <th className="px-4 py-3">Subjects</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classes.map((c, i) => {
                const dotClass = DOT_COLORS[i % DOT_COLORS.length]
                return (
                  <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{c.room}</td>
                    <td className="px-4 py-3.5 text-slate-600">{c.teacher}</td>
                    <td className="px-4 py-3.5">
                      {c.subjects.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {c.subjects.map(s => (
                            <span
                              key={s}
                              className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 ring-1 ring-sky-600/15 ring-inset"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-500" />
                        {c.maxStudents > 0 ? `${c.students} / ${c.maxStudents}` : `${c.students} enrolled`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        {deleteConfirmId === c.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(c.id)}
                              disabled={deleting}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
                            >
                              {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Trash2 className="h-3 w-3" /> Confirm</>}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              disabled={deleting}
                              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(c.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <div
          onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && closeModal()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ring-1 ring-slate-900/5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-white to-slate-50/80 px-5 pt-4 pb-3.5">
              <div>
                <h3 className="text-base font-bold tracking-tight text-slate-900">
                  {modalMode === 'edit' ? 'Edit Class' : 'Add New Class'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {modalMode === 'edit' ? 'Update section, room, teacher, or capacity.' : 'Create a class section and assign capacity.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-5 py-4">
              {formError && (
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-600">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-x-3.5 sm:gap-y-3">
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold tracking-wide text-slate-700">
                    Class Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10"
                    value={form.name}
                    onChange={patch('name')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#1e3a5f] focus:ring-3 focus:ring-[#1e3a5f]/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold tracking-wide text-slate-700">
                    Section
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. A"
                    value={form.section}
                    onChange={patch('section')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#1e3a5f] focus:ring-3 focus:ring-[#1e3a5f]/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold tracking-wide text-slate-700">
                    Room Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 101"
                    value={form.roomNumber}
                    onChange={patch('roomNumber')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#1e3a5f] focus:ring-3 focus:ring-[#1e3a5f]/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold tracking-wide text-slate-700">
                    Session
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2024-25"
                    value={form.session}
                    onChange={patch('session')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#1e3a5f] focus:ring-3 focus:ring-[#1e3a5f]/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold tracking-wide text-slate-700">
                    Class Teacher ID
                  </label>
                  <input
                    type="text"
                    placeholder="MongoDB ObjectId"
                    value={form.classTeacher}
                    onChange={patch('classTeacher')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#1e3a5f] focus:ring-3 focus:ring-[#1e3a5f]/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold tracking-wide text-slate-700">
                    Max Students
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 60"
                    value={form.maxStudents}
                    onChange={patch('maxStudents')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#1e3a5f] focus:ring-3 focus:ring-[#1e3a5f]/15 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={modalMode === 'edit' ? handleUpdate : handleAdd}
                disabled={submitting}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#1e3a5f] px-4 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#162c48] disabled:opacity-50"
              >
                {submitting
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />{modalMode === 'edit' ? 'Saving…' : 'Creating…'}</>
                  : modalMode === 'edit' ? 'Save Changes' : 'Add Class'
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}