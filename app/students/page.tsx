'use client'
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { SortDescriptor } from 'react-aria-components';
import AppLayout from '@/components/layout/AppLayout';
import { Table, TableCard } from '@/components/application/table/table';
import StudentWorkspace from '@/components/students/StudentWorkspace';
import { apiRequest } from '@/lib/api';
import { classDisplayName } from '@/lib/classes';
import { COLORS } from '@/lib/data';
import {
  Plus, Search, Edit, Trash2, Eye, X, Loader2, AlertCircle, RefreshCw, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Users, UserCheck, GraduationCap, CreditCard, Clock3, Camera,
  AlertTriangle, Check, Hash, User, BookOpen, MapPin, Shield, StickyNote, UserPlus,
} from 'lucide-react';

const isObjectId = (v: string) => /^[a-f\d]{24}$/i.test(v);

type Address = {
  street: string
  city: string
  state: string
  pincode: string
}

type Guardian = {
  name: string
  relation: string
  phone: string
  email: string
  occupation: string
  annualIncome: number
}
type PopulatedClass = {
  _id: string
  name: string
  section?: string
}
type Student = {
  _id: string
  studentNumber: string
  name: string
  rollNumber: string
  admissionNumber: string
  dateOfBirth: string
  gender: string
  photo: string | null
  bloodGroup: string
  religion: string
  category: string
  address: Address | null
  phone: string
  guardian: Guardian
  class: string | PopulatedClass | null
  section: string
  session: string
  feeStatus: 'paid' | 'pending' | 'overdue'
  status: 'active' | 'inactive' | 'transferred' | 'graduated'
  previousSchool: string
  notes: string
  isDeleted: boolean
  admissionDate: string
  age?: number
  createdAt: string
  updatedAt: string
}
type ApiResponse = {
  success: boolean
  count: number
  total: number
  page: number
  pages: number
  data: Student[]
}

type ClassOption = {
  _id: string
  name: string
  section?: string
}

const SECTION_OPTIONS = ['A', 'B', 'C', 'D'];
const CATEGORY_OPTIONS = ['General', 'OBC', 'SC', 'ST', 'EWS'];
const SESSION_OPTIONS = ['2024-25', '2025-26', '2026-27'];
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GUARDIAN_RELATION_OPTIONS = ['Father', 'Mother', 'Guardian'];
const STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated'] as const;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const EMPTY_ADDRESS: Address = { street: '', city: '', state: '', pincode: '' }

const EMPTY_GUARDIAN: Guardian = {
  name: '', relation: 'Father', phone: '', email: '', occupation: '', annualIncome: 0
};
const initForm = {
  photo: '',
  studentNumber: '',
  name: '',
  rollNumber: '',
  admissionNumber: '',
  class: '',
  section: 'A',
  dateOfBirth: '',
  gender: 'Male',
  phone: '',
  bloodGroup: '',
  religion: '',
  category: 'General',
  session: '2024-25',
  feeStatus: 'pending' as 'paid' | 'pending' | 'overdue',
  status: 'active' as 'active' | 'inactive' | 'transferred' | 'graduated',
  previousSchool: '',
  notes: '',
  address: EMPTY_ADDRESS,
  guardian: EMPTY_GUARDIAN,
}

type FormState = typeof initForm
const feeColor = (f: string) =>
  f === 'paid' ? 'success' : f === 'overdue' ? 'danger' : 'warning'
const statusColor = (s: string) =>
  s === 'active' ? 'success' : s === 'graduated' ? 'info' : s === 'transferred' ? 'warning' : 'danger'
const formatDate = (iso: string) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
const classLabel = (classVal: string | PopulatedClass | null, classes: ClassOption[]): string => {
  if (!classVal) return '—'
  if (typeof classVal === 'object') return classDisplayName(classVal, true)
  const found = classes.find(c => c._id === classVal)
  return found ? classDisplayName(found, true) : classVal
}
const classId = (classVal: string | PopulatedClass | null): string => {
  if (!classVal) return ''
  if (typeof classVal === 'object') return classVal._id
  return classVal
}
const toPayload = (form: FormState) => ({
  studentNumber: form.studentNumber || undefined,
  name: form.name,
  rollNumber: form.rollNumber,
  admissionNumber: form.admissionNumber || undefined,
  class: isObjectId(form.class) ? form.class : null,
  section: form.section,
  dateOfBirth: form.dateOfBirth || undefined,
  gender: form.gender,
  phone: form.phone || undefined,
  bloodGroup: form.bloodGroup || undefined,
  religion: form.religion || undefined,
  category: form.category,
  session: form.session,
  feeStatus: form.feeStatus,
  status: form.status,
  previousSchool: form.previousSchool || undefined,
  notes: form.notes || undefined,
  address: form.address,
  guardian: {
    ...form.guardian,
    annualIncome: Number(form.guardian.annualIncome),
  },
})
const toForm = (s: Student): FormState => ({
  photo: s.photo ?? '',
  studentNumber: s.studentNumber ?? '',
  name: s.name ?? '',
  rollNumber: s.rollNumber ?? '',
  admissionNumber: s.admissionNumber ?? '',
  class: classId(s.class),
  section: s.section ?? 'A',
  dateOfBirth: s.dateOfBirth ? s.dateOfBirth.split('T')[0] : '',
  gender: s.gender ?? 'Male',
  phone: s.phone ?? '',
  bloodGroup: s.bloodGroup ?? '',
  religion: s.religion ?? '',
  category: s.category ?? 'General',
  session: s.session ?? '2024-25',
  feeStatus: s.feeStatus ?? 'pending',
  status: s.status ?? 'active',
  previousSchool: s.previousSchool ?? '',
  notes: s.notes ?? '',
  address: s.address ?? EMPTY_ADDRESS,
  guardian: {
    ...EMPTY_GUARDIAN,
    ...(s.guardian ?? {}),
    annualIncome: s.guardian?.annualIncome ?? 0,
  },
});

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

const BADGE_TONES: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  info: 'bg-sky-50 text-sky-700 ring-sky-200',
}
const Pill = ({ tone, children }: { tone: string; children: React.ReactNode }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${BADGE_TONES[tone] ?? BADGE_TONES.info}`}>
    {children}
  </span>
)

const InfoCard = ({ label, value }: { label: string; value: string | number | undefined | null }) => (
  <div className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5">
    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
    <div className="mt-0.5 break-words text-sm font-semibold text-slate-800">{value || '—'}</div>
  </div>
)

/** Section heading used inside the long form / profile modals */
const SectionTitle = ({ icon: Icon, title, first = false }: { icon: typeof User; title: string; first?: boolean }) => (
  <div className={`flex items-center gap-2 border-b border-slate-100 pb-2 ${first ? '' : 'mt-7'} mb-4`}>
    <span className="grid h-6 w-6 place-items-center rounded-md bg-violet-50 text-violet-600">
      <Icon size={14} aria-hidden="true" />
    </span>
    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">{title}</h4>
  </div>
)

const Field = ({ id, label, required, children, className = '' }: {
  id: string; label: string; required?: boolean; children: React.ReactNode; className?: string
}) => (
  <div className={className}>
    <label htmlFor={id} className={labelClass}>
      {label}
      {required && <span className="ml-0.5 text-rose-500">*</span>}
    </label>
    {children}
  </div>
)

// ---- Reusable modal shell ---------------------------------------------------
type ModalShellProps = {
  onClose: () => void
  maxWidth?: string
  labelledBy: string
  children: React.ReactNode
}
const ModalShell = ({ onClose, maxWidth = 'max-w-3xl', labelledBy, children }: ModalShellProps) => (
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

const StudentAvatar = ({ name, photo, size = 36, color, fontSize }: {
  name: string; photo?: string | null; size?: number; color: string; fontSize?: number
}) =>
  photo ? (
    <img src={photo} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
  ) : (
    <div className="avatar" style={{ width: size, height: size, fontSize, background: color, flexShrink: 0 }}>
      {name.charAt(0) || '?'}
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
  onPageChange: (page: number) => void
  onItemsPerPageChange: (size: number) => void
}

const PaginationBar = ({
  currentPage, totalPages, totalItems, itemsPerPage, onPageChange, onItemsPerPageChange,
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

  const pageBtnStyle = (active: boolean): React.CSSProperties => ({
    minWidth: 32,
    height: 32,
    padding: '0 8px',
    borderRadius: 8,
    border: active ? '1px solid #1e3a5f' : '1px solid #e2e8f0',
    background: active ? '#1e3a5f' : '#fff',
    color: active ? '#fff' : '#334155',
    fontSize: 12.5,
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
    transition: 'all .15s ease',
  })

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 14,
        padding: '16px 4px 4px',
        borderTop: '1px solid #eef1f5',
        marginTop: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#64748b' }}>
        <span>
          Showing <strong style={{ color: '#1e293b' }}>{from}</strong>–<strong style={{ color: '#1e293b' }}>{to}</strong> of{' '}
          <strong style={{ color: '#1e293b' }}>{totalItems}</strong>
        </span>
        <select
          value={itemsPerPage}
          onChange={e => onItemsPerPageChange(Number(e.target.value))}
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '5px 8px',
            fontSize: 12.5,
            color: '#334155',
            background: '#fff',
            cursor: 'pointer',
          }}
          title="Rows per page"
        >
          {PAGE_SIZE_OPTIONS.map(n => (
            <option key={n} value={n}>{n} / page</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          style={pageBtnStyle(false)}
          disabled={currentPage === 1}
          onClick={() => onPageChange(1)}
          title="First page"
        >
          <ChevronsLeft size={14} />
        </button>
        <button
          style={pageBtnStyle(false)}
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          title="Previous page"
        >
          <ChevronLeft size={14} />
        </button>

        {pages.map((p, idx) =>
          p === '…' ? (
            <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: '#94a3b8', fontSize: 12.5 }}>…</span>
          ) : (
            <button
              key={p}
              style={pageBtnStyle(p === currentPage)}
              onClick={() => onPageChange(p as number)}
            >
              {p}
            </button>
          )
        )}

        <button
          style={pageBtnStyle(false)}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          title="Next page"
        >
          <ChevronRight size={14} />
        </button>
        <button
          style={pageBtnStyle(false)}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(totalPages)}
          title="Last page"
        >
          <ChevronsRight size={14} />
        </button>

        <form onSubmit={handleJump} style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
          <input
            value={jumpValue}
            onChange={e => setJumpValue(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="Go to"
            style={{
              width: 52,
              height: 32,
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              fontSize: 12.5,
              textAlign: 'center',
              color: '#334155',
            }}
          />
          <button
            type="submit"
            style={{ ...pageBtnStyle(false), padding: '0 10px' }}
            disabled={!jumpValue}
          >
            Go
          </button>
        </form>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [classesError, setClassesError] = useState(false);
  const [search, setSearch] = useState('');
  const [filterFee, setFilterFee] = useState('All');
  const [filterStudentStatus, setFilterStudentStatus] = useState('All');
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: 'name',
    direction: 'ascending',
  });
  const [modal, setModal] = useState<'add' | 'edit' | 'view' | null>(null);
  const [selected, setSelected] = useState<Student | null>(null);
  const [form, setForm] = useState<FormState>(initForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  // ---- Delete confirmation modal state ----
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ---- Pagination state ----
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const anyModalOpen = modal !== null || deleteTarget !== null;

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    setClassesError(false);
    try {
      const [firstPage, classResponse] = await Promise.all([
        apiRequest<ApiResponse>('/students?page=1&limit=100'),
        apiRequest<{ data: ClassOption[] }>('/classes'),
      ]);
      const pages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.pages - 1) }, (_, index) =>
          apiRequest<{ data: Student[] }>(`/students?page=${index + 2}&limit=100`)
        )
      );
      setStudents([...firstPage.data, ...pages.flatMap((page) => page.data)]);
      setClasses(classResponse.data);
      setClassesError(classResponse.data.length === 0);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchStudents() }, [fetchStudents])

  const closeFormModal = useCallback(() => {
    if (saving) return
    setModal(null)
    setFormError(null)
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

  const handleSave = async () => {
    if (!form.name.trim() || !form.rollNumber.trim()) {
      setFormError('Name and Roll Number are required.'); return;
    }
    if (!form.guardian.name.trim() || !form.guardian.phone.trim()) {
      setFormError('Guardian name and phone are required.'); return;
    }
    if (form.class && !isObjectId(form.class)) {
      setFormError('Select a valid class or choose No Class Assigned.'); return;
    }
    setSaving(true)
    setFormError(null)
    try {
      if (modal === 'add') {
        const body = new FormData();
        body.set('payload', JSON.stringify(toPayload(form)));
        body.set('removePhoto', String(!form.photo && !photoFile));
        if (photoFile) body.set('photo', photoFile);
        const json = await apiRequest<{ data?: Student }>('/students', {
          method: 'POST',
          body,
        })
        const created = json.data
        if (!created) throw new Error('The server did not return the created student.')
        setStudents(prev => [...prev, created])
      } else if (modal === 'edit' && selected) {
        const body = new FormData();
        body.set('payload', JSON.stringify(toPayload(form)));
        body.set('removePhoto', String(!form.photo && !photoFile));
        if (photoFile) body.set('photo', photoFile);
        const json = await apiRequest<{ data?: Student }>(`/students/${encodeURIComponent(selected._id)}`, {
          method: 'PUT',
          body,
        })
        const updated = json.data
        if (!updated) throw new Error('The server did not return the updated student.')
        setStudents(prev => prev.map(s => s._id === selected._id ? updated : s))
      }
      setPhotoFile(null);
      setModal(null)
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true)
    try {
      await apiRequest(`/students/${encodeURIComponent(deleteTarget._id)}`, { method: 'DELETE' });
      setStudents(prev => prev.filter(s => s._id !== deleteTarget._id));
      setDeleteTarget(null)
    } catch (err: unknown) {
      setDeleteTarget(null)
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeleting(false)
    }
  }
  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return students.filter(s => {
      const matchSearch =
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        (s.admissionNumber ?? '').toLowerCase().includes(q) ||
        (s.studentNumber ?? '').toLowerCase().includes(q)
      const matchFee = filterFee === 'All' || s.feeStatus === filterFee
      const matchStatus = filterStudentStatus === 'All' || s.status === filterStudentStatus
      return matchSearch && matchFee && matchStatus
    })
  }, [students, search, filterFee, filterStudentStatus])
  const sortedStudents = useMemo(() => {
    const column = String(sortDescriptor.column ?? 'name')
    const getValue = (student: Student) => {
      if (column === 'class') return classLabel(student.class, classes)
      if (column === 'guardian') return student.guardian?.name ?? ''
      const value = student[column as keyof Student]
      return Array.isArray(value) ? value.join(', ') : String(value ?? '')
    }

    return [...filtered].sort((first, second) => {
      const comparison = getValue(first).localeCompare(getValue(second), 'en', {
        numeric: true,
        sensitivity: 'base',
      })
      return sortDescriptor.direction === 'descending' ? -comparison : comparison
    })
  }, [filtered, classes, sortDescriptor])

  // ---- Pagination derived state ----
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));

  // Keep currentPage valid whenever the filtered set or page size changes
  useEffect(() => {
    setCurrentPage(p => Math.min(Math.max(1, p), totalPages));
  }, [totalPages]);

  // Reset to page 1 whenever the user changes search/filters
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterFee, filterStudentStatus]);

  const paginated = useMemo(
    () => sortedStudents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [sortedStudents, currentPage, itemsPerPage]
  );

  // Navigate pages with the left/right arrow keys when no modal is open
  useEffect(() => {
    if (anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') setCurrentPage(p => Math.min(p + 1, totalPages));
      if (e.key === 'ArrowLeft') setCurrentPage(p => Math.max(p - 1, 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, totalPages]);

  const openAdd = () => { setForm(initForm); setPhotoFile(null); setFormError(null); setModal('add') }
  useEffect(() => {
    if (window.location.search.includes('register=1')) {
      setForm(initForm)
      setPhotoFile(null)
      setModal('add')
      window.history.replaceState(null, '', '/students')
    }
  }, [])
  const openEdit = (s: Student) => { setSelected(s); setForm(toForm(s)); setPhotoFile(null); setFormError(null); setModal('edit') }
  const openView = (s: Student) => router.push(`/students/${encodeURIComponent(s._id)}`)

  const setField = <K extends keyof FormState>(key: K, val: FormState[K]) =>
    setForm(f => ({ ...f, [key]: val }))
  const setAddress = (key: keyof Address, val: string) =>
    setForm(f => ({ ...f, address: { ...f.address, [key]: val } }))
  const setGuardian = (key: keyof Guardian, val: string | number) =>
    setForm(f => ({ ...f, guardian: { ...f.guardian, [key]: val } }))

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets you pick the same file again
    if (!file) return
    setFormError(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setFormError('Please choose a JPG, PNG, or WebP image.'); return }
    if (file.size > 5 * 1024 * 1024) { setFormError('Image must be under 5 MB.'); return }
    try {
      setField('photo', await resizeImage(file))
      setPhotoFile(file)
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not read the image.')
    }
  }

  return (
    <AppLayout title="Students" subtitle="Manage all student records">
      <StudentWorkspace>
        <section aria-label="Student statistics" className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          {[
            { label: 'Total students', value: students.length, icon: Users, tone: 'bg-blue-50 text-blue-700' },
            { label: 'Active', value: students.filter(s => s.status === 'active').length, icon: UserCheck, tone: 'bg-emerald-50 text-emerald-700' },
            { label: 'Graduated', value: students.filter(s => s.status === 'graduated').length, icon: GraduationCap, tone: 'bg-cyan-50 text-cyan-700' },
            { label: 'Fee paid', value: students.filter(s => s.feeStatus === 'paid').length, icon: CreditCard, tone: 'bg-violet-50 text-violet-700' },
            { label: 'Pending fees', value: students.filter(s => s.feeStatus === 'pending').length, icon: Clock3, tone: 'bg-amber-50 text-amber-700' },
            { label: 'Overdue fees', value: students.filter(s => s.feeStatus === 'overdue').length, icon: AlertCircle, tone: 'bg-rose-50 text-rose-700' },
          ].map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={18} aria-hidden="true" /></span>
              <div className="min-w-0">
                {loading ? <div role="status" aria-label={`Loading ${label.toLowerCase()}`} className="h-7 w-12 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /> : <p className="text-xl font-bold tracking-tight text-slate-900">{value}</p>}
                <p className="truncate text-xs font-medium text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </section>
        <div className="toolbar">
          <div className="search-bar">
            <Search size={16} className="search-icon" />
            <input
              placeholder="Search name, roll no, adm no, student no…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="form-control" style={{ width: 'auto' }} value={filterStudentStatus} onChange={e => setFilterStudentStatus(e.target.value)}>
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map(v => (
              <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>
            ))}
          </select>
          <select className="form-control" style={{ width: 'auto' }} value={filterFee} onChange={e => setFilterFee(e.target.value)}>
            {['All', 'paid', 'pending', 'overdue'].map(v => (
              <option key={v} value={v}>{v === 'All' ? 'All Fees' : v.charAt(0).toUpperCase() + v.slice(1)}</option>
            ))}
          </select>
          <button className="btn btn-outline btn-sm" onClick={fetchStudents} title="Refresh" disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button className="btn btn-primary" onClick={openAdd}><Plus size={16} />Add Student</button>
        </div>
        {error && (
          <div role="alert" className="my-4 flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">{error}</span>
            <button className="btn btn-outline btn-sm" onClick={fetchStudents}>Retry</button>
            <button
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <TableCard.Root
          size="sm"
          className="rounded-none border border-slate-200 bg-white shadow-none"
        >
          <TableCard.Header
            title="Student directory"
            badge={`${filtered.length} ${filtered.length === 1 ? 'student' : 'students'}`}
            description="Enrollment details, contacts and fee status"
            className="px-3 py-2"
          />
          {loading ? (
            <div role="status" className="flex min-h-40 items-center justify-center gap-2.5 text-sm text-slate-500">
              <Loader2 size={20} className="animate-spin text-violet-600" aria-hidden="true" />
              <span>Loading students…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center px-4 text-center">
              <p className="text-sm font-semibold text-slate-800">No students found</p>
              <p className="mt-1 text-xs text-slate-500">Try adjusting your search or filters.</p>
            </div>
          ) : (
            <>
              <Table
                aria-label="Student directory"
                selectionMode="multiple"
                sortDescriptor={sortDescriptor}
                onSortChange={setSortDescriptor}
                size="sm"
                className="min-w-[1180px] text-left"
              >
                <Table.Header>
                  <Table.Head id="number" label="#" className="w-12" />
                  <Table.Head id="name" label="Student" isRowHeader allowsSorting className="min-w-52" />
                  <Table.Head id="studentNumber" label="Student no." allowsSorting />
                  <Table.Head id="rollNumber" label="Roll no." allowsSorting />
                  <Table.Head id="admissionNumber" label="Admission no." allowsSorting />
                  <Table.Head id="class" label="Class" allowsSorting />
                  <Table.Head id="guardian" label="Guardian" allowsSorting />
                  <Table.Head id="phone" label="Phone" allowsSorting />
                  <Table.Head id="feeStatus" label="Fees" allowsSorting />
                  <Table.Head id="status" label="Enrollment" allowsSorting />
                  <Table.Head id="actions" />
                </Table.Header>
                <Table.Body items={paginated}>
                  {(student) => {
                    const rowNumber = (currentPage - 1) * itemsPerPage + sortedStudents.indexOf(student) + 1
                    const feeTone = student.feeStatus === 'paid'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : student.feeStatus === 'overdue'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                    const statusTone = student.status === 'active'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : student.status === 'graduated'
                        ? 'border-sky-200 bg-sky-50 text-sky-700'
                        : student.status === 'transferred'
                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'

                    return (
                      <Table.Row id={student._id} size="sm">
                        <Table.Cell className="w-12 text-xs tabular-nums text-slate-400">
                          {rowNumber}
                        </Table.Cell>
                        <Table.Cell className="px-3 py-2">
                          <Link
                            href={`/students/${encodeURIComponent(student._id)}`}
                            aria-label={`Open ${student.name}'s profile`}
                            className="group flex min-w-48 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                          >
                            <StudentAvatar
                              name={student.name}
                              photo={student.photo}
                              size={34}
                              color={COLORS[students.indexOf(student) % COLORS.length]}
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-semibold text-slate-800 group-hover:text-violet-800">
                                {student.name}
                              </span>
                              <span className="mt-0.5 block text-[10px] text-slate-500">
                                {student.gender ?? '—'}{student.age != null ? ` · ${student.age}y` : ''}
                              </span>
                            </span>
                          </Link>
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap">
                          <span className="bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                            {student.studentNumber || '—'}
                          </span>
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap font-mono text-xs">
                          {student.rollNumber || '—'}
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap font-mono text-xs">
                          {student.admissionNumber || '—'}
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap">
                          <span className="border border-violet-100 bg-violet-50 px-1.5 py-0.5 text-[11px] font-medium text-violet-700">
                            {classLabel(student.class, classes)}
                          </span>
                        </Table.Cell>
                        <Table.Cell>
                          <div className="min-w-32">
                            <p className="text-xs font-medium text-slate-700">{student.guardian?.name || '—'}</p>
                            {student.guardian?.relation && (
                              <p className="mt-0.5 text-[10px] text-slate-500">{student.guardian.relation}</p>
                            )}
                          </div>
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap">
                          {student.phone ? (
                            <a href={`tel:${student.phone}`} className="text-xs text-slate-600 hover:text-violet-700">
                              {student.phone}
                            </a>
                          ) : <span className="text-xs text-slate-400">—</span>}
                        </Table.Cell>
                        <Table.Cell>
                          <span className={`inline-flex border px-1.5 py-0.5 text-[11px] font-semibold capitalize ${feeTone}`}>
                            {student.feeStatus}
                          </span>
                        </Table.Cell>
                        <Table.Cell>
                          <span className={`inline-flex border px-1.5 py-0.5 text-[11px] font-semibold capitalize ${statusTone}`}>
                            {student.status}
                          </span>
                        </Table.Cell>
                        <Table.Cell className="px-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              aria-label={`View ${student.name}`}
                              title="View profile"
                              onClick={() => openView(student)}
                              className="grid h-7 w-7 place-items-center border border-slate-200 bg-white text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                            >
                              <Eye size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit ${student.name}`}
                              title="Edit student"
                              onClick={() => openEdit(student)}
                              className="grid h-7 w-7 place-items-center border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                              <Edit size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${student.name}`}
                              title="Delete student"
                              onClick={() => setDeleteTarget(student)}
                              className="grid h-7 w-7 place-items-center border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </Table.Cell>
                      </Table.Row>
                    )
                  }}
                </Table.Body>
              </Table>
              <PaginationBar
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filtered.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(size) => { setItemsPerPage(size); setCurrentPage(1); }}
              />
            </>
          )}
        </TableCard.Root>

        {/* ============================ Add / Edit modal ============================ */}
        {(modal === 'add' || modal === 'edit') && (
          <ModalShell onClose={closeFormModal} labelledBy="student-modal-title" maxWidth="max-w-3xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
                  {modal === 'add' ? <UserPlus size={20} aria-hidden="true" /> : <Edit size={18} aria-hidden="true" />}
                </span>
                <div>
                  <h3 id="student-modal-title" className="text-base font-bold text-slate-900">
                    {modal === 'add' ? 'Add New Student' : 'Edit Student'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {modal === 'add'
                      ? 'Enter the student’s details. Fields marked * are required.'
                      : `Update the record for ${selected?.name ?? 'this student'}.`}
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

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {formError && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{formError}</span>
                  <button type="button" onClick={() => setFormError(null)} aria-label="Dismiss error" className="rounded p-0.5 text-rose-500 hover:bg-rose-100">
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Photo */}
              <div className="flex items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <div className="shrink-0 overflow-hidden rounded-full shadow-md ring-2 ring-white">
                  <StudentAvatar name={form.name} photo={form.photo} size={72} fontSize={28} color="#1e3a5f" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">Student photo</p>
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
                        onClick={() => { setField('photo', ''); setPhotoFile(null) }}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 size={13} aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Identity */}
              <SectionTitle icon={Hash} title="Identity Numbers" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="studentNumber" label="Student Number">
                  <input id="studentNumber" className={inputClass} value={form.studentNumber} onChange={e => setField('studentNumber', e.target.value)} placeholder="e.g. STN-2024-001" />
                </Field>
                <Field id="rollNumber" label="Roll Number" required>
                  <input id="rollNumber" className={inputClass} value={form.rollNumber} onChange={e => setField('rollNumber', e.target.value)} placeholder="e.g. STU101" />
                </Field>
                <Field id="admissionNumber" label="Admission Number">
                  <input id="admissionNumber" className={inputClass} value={form.admissionNumber} onChange={e => setField('admissionNumber', e.target.value)} placeholder="e.g. ADM2024001" />
                </Field>
              </div>

              {/* Personal */}
              <SectionTitle icon={User} title="Personal Info" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="name" label="Full Name" required>
                  <input id="name" className={inputClass} value={form.name} onChange={e => setField('name', e.target.value)} placeholder="Student name" />
                </Field>
                <Field id="dateOfBirth" label="Date of Birth">
                  <input id="dateOfBirth" className={inputClass} type="date" value={form.dateOfBirth} onChange={e => setField('dateOfBirth', e.target.value)} />
                </Field>
                <Field id="gender" label="Gender">
                  <select id="gender" className={inputClass} value={form.gender} onChange={e => setField('gender', e.target.value)}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </Field>
                <Field id="bloodGroup" label="Blood Group">
                  <select id="bloodGroup" className={inputClass} value={form.bloodGroup} onChange={e => setField('bloodGroup', e.target.value)}>
                    <option value="">— Select —</option>
                    {BLOOD_GROUP_OPTIONS.map(b => <option key={b}>{b}</option>)}
                  </select>
                </Field>
                <Field id="religion" label="Religion">
                  <input id="religion" className={inputClass} value={form.religion} onChange={e => setField('religion', e.target.value)} placeholder="e.g. Hindu, Muslim, Christian" />
                </Field>
                <Field id="category" label="Category">
                  <select id="category" className={inputClass} value={form.category} onChange={e => setField('category', e.target.value)}>
                    {CATEGORY_OPTIONS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field id="phone" label="Phone">
                  <input id="phone" className={inputClass} value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="10-digit number" />
                </Field>
              </div>

              {/* Academic */}
              <SectionTitle icon={BookOpen} title="Academic Info" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="class" label="Class">
                  <select id="class" className={inputClass} value={form.class} onChange={e => setField('class', e.target.value)}>
                    <option value="">— No Class Assigned —</option>
                    {classes.length > 0
                      ? classes.map(c => <option key={c._id} value={c._id}>{classDisplayName(c)}</option>)
                      : <option disabled>No classes available</option>
                    }
                  </select>
                  {classesError && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-amber-600">
                      <AlertTriangle size={12} aria-hidden="true" /> Classes could not be loaded.
                    </p>
                  )}
                </Field>
                <Field id="section" label="Section">
                  <select id="section" className={inputClass} value={form.section} onChange={e => setField('section', e.target.value)}>
                    {SECTION_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field id="session" label="Session">
                  <select id="session" className={inputClass} value={form.session} onChange={e => setField('session', e.target.value)}>
                    {SESSION_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field id="previousSchool" label="Previous School">
                  <input id="previousSchool" className={inputClass} value={form.previousSchool} onChange={e => setField('previousSchool', e.target.value)} placeholder="Previous school name" />
                </Field>
                <Field id="feeStatus" label="Fee Status">
                  <select id="feeStatus" className={inputClass} value={form.feeStatus} onChange={e => setField('feeStatus', e.target.value as FormState['feeStatus'])}>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </Field>
                <Field id="status" label="Status">
                  <select id="status" className={inputClass} value={form.status} onChange={e => setField('status', e.target.value as FormState['status'])}>
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                </Field>
              </div>

              {/* Address */}
              <SectionTitle icon={MapPin} title="Address" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="street" label="Street">
                  <input id="street" className={inputClass} value={form.address.street} onChange={e => setAddress('street', e.target.value)} placeholder="Street / Mohalla" />
                </Field>
                <Field id="city" label="City">
                  <input id="city" className={inputClass} value={form.address.city} onChange={e => setAddress('city', e.target.value)} placeholder="City" />
                </Field>
                <Field id="state" label="State">
                  <input id="state" className={inputClass} value={form.address.state} onChange={e => setAddress('state', e.target.value)} placeholder="State" />
                </Field>
                <Field id="pincode" label="Pincode">
                  <input id="pincode" className={inputClass} value={form.address.pincode} onChange={e => setAddress('pincode', e.target.value)} placeholder="6-digit pincode" />
                </Field>
              </div>

              {/* Guardian */}
              <SectionTitle icon={Shield} title="Guardian" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="guardianName" label="Name" required>
                  <input id="guardianName" className={inputClass} value={form.guardian.name} onChange={e => setGuardian('name', e.target.value)} placeholder="Guardian name" />
                </Field>
                <Field id="guardianRelation" label="Relation">
                  <select id="guardianRelation" className={inputClass} value={form.guardian.relation} onChange={e => setGuardian('relation', e.target.value)}>
                    {GUARDIAN_RELATION_OPTIONS.map(r => <option key={r}>{r}</option>)}
                  </select>
                </Field>
                <Field id="guardianPhone" label="Phone" required>
                  <input id="guardianPhone" className={inputClass} value={form.guardian.phone} onChange={e => setGuardian('phone', e.target.value)} placeholder="Guardian phone" />
                </Field>
                <Field id="guardianEmail" label="Email">
                  <input id="guardianEmail" className={inputClass} type="email" value={form.guardian.email} onChange={e => setGuardian('email', e.target.value)} placeholder="Guardian email" />
                </Field>
                <Field id="guardianOccupation" label="Occupation">
                  <input id="guardianOccupation" className={inputClass} value={form.guardian.occupation} onChange={e => setGuardian('occupation', e.target.value)} placeholder="e.g. Farmer, Teacher" />
                </Field>
                <Field id="guardianIncome" label="Annual Income (₹)">
                  <input id="guardianIncome" className={inputClass} type="number" min="0" value={form.guardian.annualIncome} onChange={e => setGuardian('annualIncome', e.target.value)} placeholder="e.g. 200000" />
                </Field>
              </div>

              {/* Notes */}
              <SectionTitle icon={StickyNote} title="Notes" />
              <textarea
                id="notes"
                aria-label="Notes"
                className={`${inputClass} resize-y`}
                rows={3}
                value={form.notes}
                onChange={e => setField('notes', e.target.value)}
                placeholder="Any additional notes about the student…"
              />
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-end">
              <button type="button" className={btnSecondary} onClick={closeFormModal} disabled={saving}>
                Cancel
              </button>
              <button type="button" className={btnPrimary} onClick={handleSave} disabled={saving}>
                {saving ? (
                  <><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Saving…</>
                ) : (
                  <><Check size={15} aria-hidden="true" /> {modal === 'add' ? 'Add Student' : 'Save Changes'}</>
                )}
              </button>
            </div>
          </ModalShell>
        )}

        {/* ============================== Profile (view) modal ============================== */}
        {modal === 'view' && selected && (
          <ModalShell onClose={closeFormModal} labelledBy="student-view-title" maxWidth="max-w-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
                  <User size={20} aria-hidden="true" />
                </span>
                <div>
                  <h3 id="student-view-title" className="text-base font-bold text-slate-900">Student Profile</h3>
                  <p className="text-xs text-slate-500">Read-only summary of the student record.</p>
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

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="mb-6 flex flex-col items-center rounded-xl bg-gradient-to-b from-violet-50 to-white px-4 py-5 text-center ring-1 ring-inset ring-violet-100">
                <div className="mb-3 overflow-hidden rounded-full shadow-md ring-4 ring-white">
                  <StudentAvatar name={selected.name} photo={selected.photo} size={72} fontSize={28} color="#1e3a5f" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  <Pill tone="info">
                    {selected.class ? `Class ${classLabel(selected.class, classes)}` : 'No Class'}
                    {selected.section ? ` · ${selected.section}` : ''}
                    {` · ${selected.session}`}
                  </Pill>
                  <Pill tone={statusColor(selected.status)}>{selected.status}</Pill>
                  <Pill tone={feeColor(selected.feeStatus)}>{selected.feeStatus}</Pill>
                </div>
              </div>

              <SectionTitle icon={Hash} title="Identity Numbers" first />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <InfoCard label="Student No" value={selected.studentNumber} />
                <InfoCard label="Roll No" value={selected.rollNumber} />
                <InfoCard label="Admission No" value={selected.admissionNumber} />
              </div>

              <SectionTitle icon={User} title="Personal Details" />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <InfoCard label="Date of Birth" value={formatDate(selected.dateOfBirth)} />
                <InfoCard label="Age" value={selected.age != null ? `${selected.age} years` : null} />
                <InfoCard label="Gender" value={selected.gender} />
                <InfoCard label="Blood Group" value={selected.bloodGroup} />
                <InfoCard label="Religion" value={selected.religion} />
                <InfoCard label="Category" value={selected.category} />
                <InfoCard label="Phone" value={selected.phone} />
                <InfoCard label="Admission Date" value={formatDate(selected.admissionDate)} />
                <InfoCard label="Previous School" value={selected.previousSchool} />
              </div>

              {selected.address && Object.values(selected.address).some(Boolean) && (
                <>
                  <SectionTitle icon={MapPin} title="Address" />
                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
                    {[selected.address.street, selected.address.city, selected.address.state, selected.address.pincode].filter(Boolean).join(', ')}
                  </div>
                </>
              )}

              {selected.guardian && (
                <>
                  <SectionTitle icon={Shield} title="Guardian" />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <InfoCard label="Name" value={selected.guardian.name} />
                    <InfoCard label="Relation" value={selected.guardian.relation} />
                    <InfoCard label="Phone" value={selected.guardian.phone} />
                    <InfoCard label="Email" value={selected.guardian.email} />
                    <InfoCard label="Occupation" value={selected.guardian.occupation} />
                    <InfoCard
                      label="Annual Income"
                      value={selected.guardian.annualIncome ? `₹${selected.guardian.annualIncome.toLocaleString('en-IN')}` : null}
                    />
                  </div>
                </>
              )}

              {selected.notes && (
                <>
                  <SectionTitle icon={StickyNote} title="Notes" />
                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800">
                    {selected.notes}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5 sm:flex-row sm:justify-end">
              <button type="button" className={btnSecondary} onClick={closeFormModal}>Close</button>
              <button
                type="button"
                className={btnPrimary}
                onClick={() => { setForm(toForm(selected)); setFormError(null); setModal('edit') }}
              >
                <Edit size={15} aria-hidden="true" /> Edit
              </button>
            </div>
          </ModalShell>
        )}

        {/* ========================== Delete confirmation modal ========================== */}
        {deleteTarget && (
          <ModalShell onClose={closeDeleteModal} labelledBy="delete-student-title" maxWidth="max-w-md">
            <div className="px-6 pb-5 pt-6">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600">
                  <AlertTriangle size={22} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 id="delete-student-title" className="text-base font-bold text-slate-900">Delete student?</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    You are about to permanently delete{' '}
                    <strong className="font-semibold text-slate-900">{deleteTarget.name}</strong>
                    {deleteTarget.rollNumber ? <> (Roll No. {deleteTarget.rollNumber})</> : null}. This action cannot be undone.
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
                  <><Trash2 size={15} aria-hidden="true" /> Delete student</>
                )}
              </button>
            </div>
          </ModalShell>
        )}
      </StudentWorkspace>
    </AppLayout>
  )
}