'use client'
import Link from 'next/link'
import { useState, useEffect, useCallback, useMemo } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { COLORS } from '@/lib/data'
import {
  Plus, Search, Edit, Eye, Trash2, X, Mail, Phone, Loader2, User, BookOpen, GraduationCap,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Camera, AlertTriangle, AlertCircle, Check,
} from 'lucide-react'

interface Teacher {
  _id: string
  photo?: string | null
  name: string
  fatherName: string
  motherName: string
  dob: string
  caste: string
  religion: string
  address: string
  aadharNumber: string
  subject: string
  department?: string
  classes: string[]
  phone: string
  email: string
  qualification: string
  experience: string
  status: string
  createdAt?: string
  updatedAt?: string
}

interface TeacherForm {
  photo: string
  name: string
  fatherName: string
  motherName: string
  dob: string
  caste: string
  religion: string
  address: string
  aadharNumber: string
  subject: string
  department: string
  classes: string
  phone: string
  email: string
  qualification: string
  experience: string
  status: string
}
interface Department { _id: string; name: string; isActive: boolean }

type TabKey = 'personal' | 'contact' | 'academic'
type FieldDef = { label: string; key: string; type: string; placeholder: string; required?: boolean }

const initForm: TeacherForm = {
  photo: '',
  name: '',
  fatherName: '',
  motherName: '',
  dob: '',
  caste: '',
  religion: '',
  address: '',
  aadharNumber: '',
  subject: '',
  department: '',
  classes: '',
  phone: '',
  email: '',
  qualification: '',
  experience: '',
  status: 'Active',
}

const toClassArray = (raw: string): string[] =>
  raw.split(',').map(s => s.trim()).filter(Boolean)
const toClassString = (arr: string[]): string => arr.join(',')
const formatDobForInput = (dob: string): string => {
  if (!dob) return ''
  try {
    return new Date(dob).toISOString().split('T')[0]
  } catch {
    return ''
  }
}

const PERSONAL_FIELDS: FieldDef[] = [
  { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Teacher full name', required: true },
  { label: "Father's Name", key: 'fatherName', type: 'text', placeholder: "Father's full name" },
  { label: "Mother's Name", key: 'motherName', type: 'text', placeholder: "Mother's full name" },
  { label: 'Date of Birth', key: 'dob', type: 'date', placeholder: '' },
  { label: 'Caste', key: 'caste', type: 'text', placeholder: 'e.g. General, OBC, SC, ST' },
  { label: 'Religion', key: 'religion', type: 'text', placeholder: 'e.g. Hindu, Muslim, Christian' },
  { label: 'Aadhaar Number', key: 'aadharNumber', type: 'text', placeholder: '12-digit Aadhaar number' },
]

const CONTACT_FIELDS: FieldDef[] = [
  { label: 'Phone', key: 'phone', type: 'text', placeholder: '10-digit number' },
  { label: 'Email', key: 'email', type: 'email', placeholder: 'teacher@school.edu' },
]
const ACADEMIC_FIELDS: FieldDef[] = [
  { label: 'Subject', key: 'subject', type: 'text', placeholder: 'e.g. Mathematics', required: true },
  { label: 'Classes', key: 'classes', type: 'text', placeholder: 'e.g. 9A, 10B (comma-separated)' },
  { label: 'Qualification', key: 'qualification', type: 'text', placeholder: 'e.g. M.Sc. Math' },
  { label: 'Experience', key: 'experience', type: 'text', placeholder: 'e.g. 5 years' },
]

const TABS: { key: TabKey; label: string; icon: typeof User }[] = [
  { key: 'personal', label: 'Personal', icon: User },
  { key: 'contact', label: 'Contact', icon: Phone },
  { key: 'academic', label: 'Academic', icon: BookOpen },
]

const PAGE_SIZE_OPTIONS = [25, 50, 100]

// ---- Shared Tailwind class strings for modals -------------------------------
const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700'
const inputClass =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100'
const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50'
const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const btnDanger =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

// ---- Photo helpers ----------------------------------------------------------
/** Crops to a square and shrinks the image so the saved photo stays small */
const resizeImage = (file: File, size = 320): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('Could not process the image.'))
      const side = Math.min(img.width, img.height)
      ctx.fillStyle = '#fff' // for transparent PNGs
      ctx.fillRect(0, 0, size, size)
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('This image format is not supported. Use JPG or PNG.'))
    }
    img.src = url
  })

const TeacherAvatar = ({ name, photo, size = 48, color }: {
  name: string; photo?: string | null; size?: number; color: string
}) =>
  photo ? (
    <img src={photo} alt={name} style={{ width: size, height: size, borderRadius: 0, objectFit: 'cover', flexShrink: 0 }} />
  ) : (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.375, background: color, borderRadius: 0, flexShrink: 0 }}>
      {name.split(' ').map(w => w[0]).join('').slice(0, 2) || '?'}
    </div>
  )

// ---- Pagination helpers ----------------------------------------------------
/** Builds a compact page-number list with ellipses, e.g. [1, '…', 4, 5, 6, '…', 42] */

const getPageNumbers = (current: number, total: number, delta = 1): (number | string)[] => {
  if (total <= 1) return [1]
  const range: (number | string)[] = []
  const left = Math.max(2, current - delta)
  const right = Math.min(total - 1, current + delta)
  range.push(1)
  if (left > 2) range.push('…')
  for (let i = left; i <= right; i++) range.push(i)
  if (right < total - 1) range.push('…')
  if (total > 1) range.push(total)

  return range
}
type PaginationBarProps = {
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
  pageSizeOptions?: number[]
  onPageChange: (page: number) => void
  onItemsPerPageChange: (size: number) => void
}
const PaginationBar = ({
  currentPage, totalPages, totalItems, itemsPerPage, pageSizeOptions = PAGE_SIZE_OPTIONS,
  onPageChange, onItemsPerPageChange,
}: PaginationBarProps) => {
  const [jumpValue, setJumpValue] = useState('')
  const from = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1
  const to = Math.min(currentPage * itemsPerPage, totalItems)
  const pages = useMemo(() => getPageNumbers(currentPage, totalPages), [currentPage, totalPages])

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault()
    const n = Number(jumpValue)
    if (Number.isFinite(n) && n >= 1 && n <= totalPages) {
      onPageChange(n)
    }
    setJumpValue('')
  }

  const pageButtonClass = (active: boolean) =>
    `inline-flex h-8 min-w-8 items-center justify-center border px-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40 ${active
      ? 'border-violet-700 bg-violet-700 text-white'
      : 'border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700'
    }`

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>
          Showing <strong className="text-slate-800">{from}</strong>–<strong className="text-slate-800">{to}</strong> of{' '}
          <strong className="text-slate-800">{totalItems}</strong> teachers
        </span>
        <select
          value={itemsPerPage}
          onChange={e => onItemsPerPageChange(Number(e.target.value))}
          className="border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          title="Rows per page"
        >
          {pageSizeOptions.map(n => (
            <option key={n} value={n}>{n} / page</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <button
          className={pageButtonClass(false)}
          disabled={currentPage === 1}
          onClick={() => onPageChange(1)}
          title="First page"
          aria-label="First page"
        >
          <ChevronsLeft size={15} />
        </button>
        <button
          className={pageButtonClass(false)}
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          title="Previous page"
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>

        {pages.map((p, idx) =>
          p === '…' ? (
            <span key={`ellipsis-${idx}`} className="px-1 text-sm text-slate-400">…</span>
          ) : (
            <button
              key={p}
              className={pageButtonClass(p === currentPage)}
              onClick={() => onPageChange(p as number)}
              aria-current={p === currentPage ? 'page' : undefined}
            >
              {p}
            </button>
          )
        )}

        <button
          className={pageButtonClass(false)}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          title="Next page"
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
        <button
          className={pageButtonClass(false)}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(totalPages)}
          title="Last page"
          aria-label="Last page"
        >
          <ChevronsRight size={15} />
        </button>
        <form onSubmit={handleJump} className="ml-1.5 flex items-center gap-1.5">
          <input
            value={jumpValue}
            onChange={e => setJumpValue(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="Go to"
            aria-label="Go to page"
            className="h-8 w-14 border border-slate-200 text-center text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
          <button
            type="submit"
            className={`${pageButtonClass(false)} px-3`}
            disabled={!jumpValue}
          >
            Go
          </button>
        </form>
      </div>
    </div>
  )
}

// ---- Reusable modal shell ---------------------------------------------------
type ModalShellProps = {
  onClose: () => void
  maxWidth?: string
  labelledBy: string
  children: React.ReactNode
}
const ModalShell = ({ onClose, maxWidth = 'max-w-2xl', labelledBy, children }: ModalShellProps) => (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      className={`flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-slate-900/10 sm:rounded-2xl`}
    >
      {children}
    </div>
  </div>
)

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [selected, setSelected] = useState<Teacher | null>(null)
  const [form, setForm] = useState<TeacherForm>(initForm)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('personal')

  // ---- Delete confirmation modal state ----
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null)
  const [deleting, setDeleting] = useState(false)

  // ---- Pagination state ----
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(25)

  const anyModalOpen = modal !== null || deleteTarget !== null

  const fetchTeachers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const firstPage = await apiRequest<{ data: Teacher[]; totalPages: number }>('/teachers?page=1&limit=100')
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
          apiRequest<{ data: Teacher[] }>(`/teachers?page=${index + 2}&limit=100`)
        )
      )
      setTeachers([...firstPage.data, ...remainingPages.flatMap((page) => page.data)])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load teachers')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTeachers() }, [fetchTeachers])
  useEffect(() => {
    let active = true
    apiRequest<{ data: Department[] }>('/departments')
      .then((response) => { if (active) setDepartments(response.data) })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Failed to load departments.') })
    return () => { active = false }
  }, [])
  const searchTerm = search.trim().toLowerCase()
  const filtered = teachers.filter(t =>
    [t.name, t.subject, t.department, t.email, t.phone]
      .some(value => (value ?? '').toLowerCase().includes(searchTerm))
  )

  // ---- Pagination derived state ----
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage))

  // Keep currentPage valid whenever the filtered set or page size changes
  useEffect(() => {
    setCurrentPage(p => Math.min(Math.max(1, p), totalPages))
  }, [totalPages])

  // Reset to page 1 whenever the search term changes
  useEffect(() => {
    setCurrentPage(1)
  }, [search])

  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filtered, currentPage, itemsPerPage]
  )

  // Navigate pages with the left/right arrow keys when no modal is open
  useEffect(() => {
    if (anyModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowRight') setCurrentPage(p => Math.min(p + 1, totalPages))
      if (e.key === 'ArrowLeft') setCurrentPage(p => Math.max(p - 1, 1))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [anyModalOpen, totalPages])

  const closeFormModal = useCallback(() => {
    if (saving) return
    setModal(null)
    setError(null)
  }, [saving])

  const closeDeleteModal = useCallback(() => {
    if (deleting) return
    setDeleteTarget(null)
  }, [deleting])

  // Close modals with Escape + lock background scroll while a modal is open
  useEffect(() => {
    if (!anyModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (deleteTarget) closeDeleteModal()
      else closeFormModal()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [anyModalOpen, deleteTarget, closeDeleteModal, closeFormModal])

  const openAdd = () => {
    setForm(initForm)
    setSelected(null)
    setActiveTab('personal')
    setError(null)
    setModal('add')
  }
  useEffect(() => {
    if (window.location.search.includes('register=1')) {
      setForm(initForm)
      setSelected(null)
      setActiveTab('personal')
      setModal('add')
      window.history.replaceState(null, '', '/teachers')
    }
  }, [])

  const openEdit = (t: Teacher) => {
    setSelected(t)
    setForm({
      photo: t.photo ?? '',
      name: t.name ?? '',
      fatherName: t.fatherName ?? '',
      motherName: t.motherName ?? '',
      dob: formatDobForInput(t.dob),
      caste: t.caste ?? '',
      religion: t.religion ?? '',
      address: t.address ?? '',
      aadharNumber: t.aadharNumber ?? '',
      subject: t.subject ?? '',
      department: t.department ?? '',
      classes: toClassString(t.classes ?? []),
      phone: t.phone ?? '',
      email: t.email ?? '',
      qualification: t.qualification ?? '',
      experience: t.experience ?? '',
      status: t.status ?? 'Active',
    })
    setActiveTab('personal')
    setError(null)
    setModal('edit')
  }

  const handleSave = async () => {
    // Lightweight required-field check so the user lands on the right tab
    if (!form.name.trim()) {
      setActiveTab('personal')
      setError('Full name is required.')
      return
    }
    if (!form.subject.trim()) {
      setActiveTab('academic')
      setError('Subject is required.')
      return
    }

    setSaving(true)
    setError(null)
    const payload = {
      photo: form.photo || null,
      name: form.name,
      fatherName: form.fatherName,
      motherName: form.motherName,
      dob: form.dob ? new Date(form.dob).toISOString() : undefined,
      caste: form.caste,
      religion: form.religion,
      address: form.address,
      aadharNumber: form.aadharNumber,
      subject: form.subject,
      department: form.department || undefined,
      classes: toClassArray(form.classes),
      phone: form.phone,
      email: form.email,
      qualification: form.qualification,
      experience: form.experience,
      status: form.status,
    }

    try {
      let updated: { data?: Teacher }
      if (modal === 'add') {
        updated = await apiRequest<{ data?: Teacher }>('/teachers', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      } else {
        updated = await apiRequest<{ data?: Teacher }>(`/teachers/${encodeURIComponent(selected!._id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      }
      if (!updated.data) throw new Error('The server did not return the saved teacher.')
      await fetchTeachers()
      setModal(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save teacher')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiRequest(`/teachers/${encodeURIComponent(deleteTarget._id)}`, { method: 'DELETE' })
      setTeachers(prev => prev.filter(t => t._id !== deleteTarget._id))
      setDeleteTarget(null)
    } catch (err: unknown) {
      setDeleteTarget(null)
      setError(err instanceof Error ? err.message : 'Failed to delete teacher')
    } finally {
      setDeleting(false)
    }
  }

  const f = (key: string) => (form as any)[key]
  const setF = (key: string, val: string) => setForm(prev => ({ ...prev, [key]: val }))

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets you pick the same file again
    if (!file) return
    setError(null)
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5 MB.'); return }
    try {
      setF('photo', await resizeImage(file))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not read the image.')
    }
  }

  const renderFields = (fields: FieldDef[]) =>
    fields.map(field => (
      <div key={field.key}>
        <label htmlFor={`field-${field.key}`} className={labelClass}>
          {field.label}
          {field.required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
        <input
          id={`field-${field.key}`}
          className={inputClass}
          type={field.type}
          placeholder={field.placeholder}
          value={f(field.key)}
          onChange={e => setF(field.key, e.target.value)}
        />
      </div>
    ))

  const tabIndex = TABS.findIndex(t => t.key === activeTab)
  const isLast = tabIndex === TABS.length - 1

  return (
    <AppLayout title="Teachers" subtitle="Manage teaching staff records">
      {/* Page-level error banner (hidden while a modal is open; modal shows its own) */}
      {error && !anyModalOpen && (
        <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          <span className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <button
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded p-0.5 text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
          >
            <X size={14} />
          </button>
        </div>
      )}
      <div className="mb-4 flex flex-wrap rounded-sm items-center gap-x-6 gap-y-1.5 border-y border-slate-200 bg-white px-3 py-2">
        {[
          { label: 'Total faculty', value: teachers.length },
          { label: 'Active', value: teachers.filter(t => t.status?.toLowerCase() === 'active').length },
          { label: 'On leave', value: teachers.filter(t => t.status?.toLowerCase() === 'on leave').length },
        ].map((c, i) => (
          <span key={i} className="inline-flex items-baseline gap-1.5 text-xs text-slate-500">
            <strong className="text-sm font-bold tabular-nums text-slate-800">{c.value}</strong>{c.label}
          </span>
        ))}
      </div>
      <div className="mb-4 flex flex-col rounded-sm gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-md">
          <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            placeholder="Search name, subject, department or contact…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-9 w-full rounded-sm  bg-white pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          />
        </label>
        <button
          className="inline-flex min-h-9 rounded-md shrink-0 items-center justify-center gap-1.5 bg-violet-700 px-3.5 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1"
          onClick={openAdd}
        >
          <Plus size={17} /> Add Teacher
        </button>
      </div>
      <section className="overflow-hidden rounded-md border-y border-slate-200 bg-white">
        <div className="flex flex-col gap-0.5 border-b border-slate-200 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Faculty directory</h2>
            <p className="text-[11px] text-slate-500">Contact details, teaching assignments and staff status</p>
          </div>
          <span className="text-xs text-slate-500">{filtered.length} {filtered.length === 1 ? 'teacher' : 'teachers'}</span>
        </div>
        {loading ? (
          <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 size={22} className="animate-spin text-violet-600" aria-hidden="true" />
            Loading teacher directory…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center px-4 text-center">
            <p className="text-sm font-semibold text-slate-800">{search ? 'No teachers match your search' : 'No teachers added yet'}</p>
            <p className="mt-1 text-xs text-slate-500">{search ? 'Try another name, subject or contact detail.' : 'Add your first teacher to start building the faculty directory.'}</p>
            {!search && (
              <button onClick={openAdd} className="mt-3 inline-flex items-center gap-1.5 bg-violet-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-800">
                <Plus size={16} /> Add Teacher
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full rounded-md min-w-[960px] border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    <th scope="col" className="px-3 py-2">Teacher</th>
                    <th scope="col" className="px-3 py-2">Subject & department</th>
                    <th scope="col" className="px-3 py-2">Classes</th>
                    <th scope="col" className="px-3 py-2">Contact</th>
                    <th scope="col" className="px-3 py-2">Experience</th>
                    <th scope="col" className="px-3 py-2">Status</th>
                    <th scope="col" className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((t, i) => (
                    <tr key={t._id} className="group transition-colors hover:bg-violet-50/30">
                      <td className="px-2 py-2">
                        <Link
                          href={`/teachers/${encodeURIComponent(t._id)}`}
                          className="group flex min-w-44 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                        >
                          <span className="shrink-0 overflow-hidden rounded-full [&_*]:!rounded-md">
                            <TeacherAvatar
                              name={t.name}
                              photo={t.photo}
                              size={34}
                              color={COLORS[i % COLORS.length]}
                            />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-bold text-slate-800 group-hover:text-violet-800">
                              {t.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                              {t.qualification || 'Faculty member'}
                            </span>
                          </span>
                        </Link>
                      </td>

                      <td className="px-3 py-2">
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 text-violet-600"><BookOpen size={14} aria-hidden="true" /></span>
                          <span>
                            <span className="block text-xs font-semibold text-slate-800">{t.subject || '—'}</span>
                            <span className="mt-0.5 block text-[10px] text-slate-500">{t.department || 'General faculty'}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex max-w-40 flex-wrap gap-1">
                          {(t.classes ?? []).slice(0, 2).map(className => (
                            <span key={className} className="bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">{className}</span>
                          ))}
                          {(t.classes ?? []).length > 2 && (
                            <span className="bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">+{t.classes.length - 2}</span>
                          )}
                          {!t.classes?.length && <span className="text-xs text-slate-400">Not assigned</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="space-y-1">
                          {t.email ? (
                            <a href={`mailto:${t.email}`} className="flex max-w-52 items-center gap-1.5 truncate text-[11px] text-slate-600 transition hover:text-violet-700">
                              <Mail size={12} className="shrink-0 text-slate-400" aria-hidden="true" />{t.email}
                            </a>
                          ) : <span className="block text-[11px] text-slate-400">No email</span>}
                          {t.phone ? (
                            <a href={`tel:${t.phone}`} className="flex items-center gap-1.5 text-[11px] text-slate-600 transition hover:text-violet-700">
                              <Phone size={12} className="shrink-0 text-slate-400" aria-hidden="true" />{t.phone}
                            </a>
                          ) : <span className="block text-[11px] text-slate-400">No phone</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                          <GraduationCap size={14} className="shrink-0 text-violet-500" aria-hidden="true" />
                          {t.experience || '—'}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex items-center rounded-full gap-1 border px-2 py-0.5 text-[11px] font-semibold ${t.status?.toLowerCase() === 'active'
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                            : t.status?.toLowerCase() === 'on leave'
                              ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200'
                              : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
                          }`}>
                          <span className={`h-1.5 w-1.5 ${t.status?.toLowerCase() === 'active' ? 'bg-emerald-500' : t.status?.toLowerCase() === 'on leave' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                          {t.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/teachers/${encodeURIComponent(t._id)}`}
                            aria-label={`View ${t.name}'s profile`}
                            title="View profile"
                            className="grid h-7 w-7 place-items-center border border-slate-200 bg-white text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                          >
                            <Eye size={16} aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Edit ${t.name}`}
                            title="Edit teacher"
                            onClick={() => openEdit(t)}
                            className="grid h-7 w-7 place-items-center border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          >
                            <Edit size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${t.name}`}
                            title="Delete teacher"
                            onClick={() => setDeleteTarget(t)}
                            className="grid h-7 w-7 place-items-center border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filtered.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(size) => { setItemsPerPage(size); setCurrentPage(1) }}
            />
          </>
        )}
      </section>

      {/* ============================ Add / Edit modal ============================ */}
      {(modal === 'add' || modal === 'edit') && (
        <ModalShell onClose={closeFormModal} labelledBy="teacher-modal-title" maxWidth="max-w-2xl">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
                {modal === 'add' ? <Plus size={20} aria-hidden="true" /> : <Edit size={18} aria-hidden="true" />}
              </span>
              <div>
                <h3 id="teacher-modal-title" className="text-base font-bold text-slate-900">
                  {modal === 'add' ? 'Add Teacher' : 'Edit Teacher'}
                </h3>
                <p className="text-xs text-slate-500">
                  {modal === 'add'
                    ? 'Fill in the details to add a new faculty member.'
                    : `Update the record for ${selected?.name ?? 'this teacher'}.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeFormModal}
              aria-label="Close"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <X size={18} />
            </button>
          </div>

          {/* Tabs */}
          <div role="tablist" aria-label="Teacher form sections" className="flex gap-1 border-b border-slate-200 bg-slate-50/70 px-4 pt-2">
            {TABS.map((tab, idx) => {
              const Icon = tab.icon
              const active = tab.key === activeTab
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`-mb-px inline-flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500 ${active
                    ? 'border-violet-600 bg-white text-violet-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <Icon size={15} aria-hidden="true" />
                  {tab.label}
                  <span className={`hidden h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold sm:grid ${active ? 'bg-violet-100 text-violet-700' : 'bg-slate-200 text-slate-500'}`}>
                    {idx + 1}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {error && (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="flex-1">{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss error" className="rounded p-0.5 text-rose-500 hover:bg-rose-100">
                  <X size={14} />
                </button>
              </div>
            )}

            {activeTab === 'personal' && (
              <div className="space-y-5">
                {/* Photo uploader */}
                <div className="flex items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                  <div className="relative shrink-0 overflow-hidden rounded-xl ring-2 ring-white shadow-md [&_*]:!rounded-xl">
                    <TeacherAvatar name={form.name} photo={form.photo} size={72} color="#1e3a5f" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">Profile photo</p>
                    <p className="mt-0.5 text-xs text-slate-500">JPG, PNG or WebP. Max 5 MB. Cropped to a square.</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <label className={`${btnSecondary} cursor-pointer !px-3 !py-1.5 text-xs`}>
                        <Camera size={14} aria-hidden="true" />
                        {form.photo ? 'Change photo' : 'Upload photo'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="sr-only" />
                      </label>
                      {form.photo && (
                        <button
                          type="button"
                          onClick={() => setF('photo', '')}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          <Trash2 size={13} aria-hidden="true" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {renderFields(PERSONAL_FIELDS)}
                </div>
              </div>
            )}

            {activeTab === 'contact' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderFields(CONTACT_FIELDS)}
                <div className="sm:col-span-2">
                  <label htmlFor="field-address" className={labelClass}>Address</label>
                  <textarea
                    id="field-address"
                    className={`${inputClass} resize-y`}
                    placeholder="Full residential address"
                    value={form.address}
                    rows={4}
                    onChange={e => setF('address', e.target.value)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'academic' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderFields(ACADEMIC_FIELDS)}
                <div>
                  <label htmlFor="field-department" className={labelClass}>Department</label>
                  <select
                    id="field-department"
                    className={inputClass}
                    value={form.department}
                    onChange={e => setF('department', e.target.value)}
                  >
                    <option value="">Select department</option>
                    {departments
                      .filter(department => department.isActive || department.name === form.department)
                      .map(department => <option key={department._id} value={department.name}>{department.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="field-status" className={labelClass}>Status</label>
                  <select
                    id="field-status"
                    className={inputClass}
                    value={form.status}
                    onChange={e => setF('status', e.target.value)}
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => setActiveTab(TABS[Math.max(0, tabIndex - 1)].key)}
                disabled={saving || tabIndex === 0}
              >
                <ChevronLeft size={15} aria-hidden="true" /> Back
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => setActiveTab(TABS[Math.min(TABS.length - 1, tabIndex + 1)].key)}
                disabled={saving || isLast}
              >
                Next <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="flex gap-2 sm:justify-end">
              <button type="button" className={`${btnSecondary} flex-1 sm:flex-none`} onClick={closeFormModal} disabled={saving}>
                Cancel
              </button>
              <button type="button" className={`${btnPrimary} flex-1 sm:flex-none`} onClick={handleSave} disabled={saving}>
                {saving ? (
                  <><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Saving…</>
                ) : (
                  <><Check size={15} aria-hidden="true" /> {modal === 'add' ? 'Add Teacher' : 'Save Changes'}</>
                )}
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ========================== Delete confirmation modal ========================== */}
      {deleteTarget && (
        <ModalShell onClose={closeDeleteModal} labelledBy="delete-modal-title" maxWidth="max-w-md">
          <div className="px-6 pb-5 pt-6">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600">
                <AlertTriangle size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 id="delete-modal-title" className="text-base font-bold text-slate-900">Delete teacher?</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  You are about to permanently delete{' '}
                  <strong className="font-semibold text-slate-900">{deleteTarget.name}</strong>
                  {deleteTarget.subject ? <> ({deleteTarget.subject})</> : null}. This action cannot be undone.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5 sm:flex-row sm:justify-end">
            <button type="button" className={btnSecondary} onClick={closeDeleteModal} disabled={deleting}>
              Cancel
            </button>
            <button type="button" className={btnDanger} onClick={confirmDelete} disabled={deleting}>
              {deleting ? (
                <><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Deleting…</>
              ) : (
                <><Trash2 size={15} aria-hidden="true" /> Delete teacher</>
              )}
            </button>
          </div>
        </ModalShell>
      )}
    </AppLayout>
  )
}