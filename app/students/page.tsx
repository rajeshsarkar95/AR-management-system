'use client'
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {useState,useEffect,useCallback,useMemo} from 'react';
import AppLayout from '@/components/layout/AppLayout';
import StudentWorkspace from '@/components/students/StudentWorkspace';
import { apiRequest } from '@/lib/api';
import { classDisplayName } from '@/lib/classes';
import {COLORS} from '@/lib/data';
import {Plus,Search,Edit,Trash2,Eye,X,Loader2,AlertCircle,RefreshCw,ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,Users,UserCheck,GraduationCap,CreditCard,Clock3} from 'lucide-react';

const isObjectId = (v: string) => /^[a-f\d]{24}$/i.test(v);

type Address = {
  street:string
  city:string
  state:string
  pincode:string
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
  _id:string
  name:string
  section?:string
}
type Student = {
  _id:string
  studentNumber:string
  name:string
  rollNumber:string
  admissionNumber:string
  dateOfBirth:string
  gender:string
  photo:string | null
  bloodGroup:string
  religion:string
  category:string
  address:Address | null
  phone:string
  guardian:Guardian
  class:string | PopulatedClass | null
  section:string
  session:string
  feeStatus:'paid' | 'pending' | 'overdue'
  status:'active' | 'inactive' | 'transferred' | 'graduated'
  previousSchool:string
  notes:string
  isDeleted:boolean
  admissionDate: string
  age?:number
  createdAt:string
  updatedAt:string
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
  _id:string
  name:string
  section?:string
}

const SECTION_OPTIONS = ['A','B','C','D'];
const CATEGORY_OPTIONS = ['General','OBC','SC','ST','EWS'];
const SESSION_OPTIONS = ['2024-25','2025-26','2026-27'];
const BLOOD_GROUP_OPTIONS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const GUARDIAN_RELATION_OPTIONS = ['Father','Mother','Guardian'];
const STATUS_OPTIONS = ['active','inactive','transferred','graduated'] as const;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const EMPTY_ADDRESS:Address = {street:'',city:'',state:'',pincode:''}

const EMPTY_GUARDIAN:Guardian = {
name:'',relation:'Father',phone:'',email:'',occupation:'',annualIncome:0};
const initForm = {
  photo:'',
  studentNumber:'',
  name:'',
  rollNumber:'',
  admissionNumber:'',
  class: '',
  section: 'A',
  dateOfBirth:'',
  gender:'Male',
  phone:'',
  bloodGroup:'',
  religion:'',
  category:'General',
  session:'2024-25',
  feeStatus:'pending' as 'paid' | 'pending' | 'overdue',
  status:'active' as 'active' | 'inactive' | 'transferred' | 'graduated',
  previousSchool:'',
  notes:'',
  address:EMPTY_ADDRESS,
  guardian:EMPTY_GUARDIAN,
}

type FormState = typeof initForm
const feeColor = (f:string)=>
  f === 'paid' ? 'success' : f === 'overdue' ? 'danger' : 'warning'
const statusColor = (s:string)=>
  s === 'active' ? 'success' : s === 'graduated' ? 'info' : s === 'transferred' ? 'warning' : 'danger'
const formatDate = (iso:string) =>{
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})
}
const classLabel = (classVal:string | PopulatedClass | null, classes: ClassOption[]):string =>{
  if (!classVal) return '—'
  if (typeof classVal === 'object') return classDisplayName(classVal, true)
  const found = classes.find(c => c._id === classVal)
  return found ? classDisplayName(found, true) : classVal
}
const classId = (classVal:string | PopulatedClass | null): string =>{
  if (!classVal) return ''
  if (typeof classVal === 'object') return classVal._id
  return classVal
}
const toPayload = (form: FormState)=>({
  studentNumber: form.studentNumber || undefined,
  name: form.name,
  rollNumber: form.rollNumber,
  admissionNumber: form.admissionNumber || undefined,
  class: isObjectId(form.class) ? form.class : null,
  section:form.section,
  dateOfBirth:form.dateOfBirth || undefined,
  gender:form.gender,
  phone:form.phone || undefined,
  bloodGroup:form.bloodGroup || undefined,
  religion:form.religion || undefined,
  category:form.category,
  session:form.session,
  feeStatus:form.feeStatus,
  status:form.status,
  previousSchool: form.previousSchool || undefined,
  notes:form.notes || undefined,
  address:form.address,
  guardian:{
    ...form.guardian,
    annualIncome: Number(form.guardian.annualIncome),
  },
})
const toForm = (s:Student):FormState =>({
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
  guardian:{
  ...EMPTY_GUARDIAN,
  ...(s.guardian ?? {}),
    annualIncome: s.guardian?.annualIncome ?? 0,
  },
});
const InfoCard = ({label,value}:{label: string; value: string | number | undefined | null })=>(
  <div style={{background:'#f8fafc',borderRadius:8,padding:'10px 14px'}}>
    <div style={{fontSize:11, color: '#94a3b8', fontWeight: 600,marginBottom:2}}>{label}</div>
    <div style={{fontSize:13.5, fontWeight: 600 }}>{value || '—'}</div>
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

  const handleJump = (e: React.FormEvent)=>{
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

export default function StudentsPage(){
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classesError, setClassesError] = useState(false);
  const [search, setSearch] = useState('');
  const [filterFee, setFilterFee] = useState('All');
  const [filterStudentStatus, setFilterStudentStatus] = useState('All');
  const [modal, setModal] = useState<'add' | 'edit' | 'view' | null>(null);
  const [selected, setSelected] = useState<Student | null>(null);
  const [form, setForm] = useState<FormState>(initForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  // ---- Pagination state ----
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const fetchStudents = useCallback(async ()=>{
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
    } catch (err:unknown){
      setError(err instanceof Error ? err.message : 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  },[])

  useEffect(() => { fetchStudents() },[fetchStudents])

  const handleSave = async () =>{
    if (!form.name.trim() || !form.rollNumber.trim()){
      alert('Name and Roll Number are required.'); return;
    }
    if (!form.guardian.name.trim() || !form.guardian.phone.trim()){
      alert('Guardian name and phone are required.'); return;
    }
    if (form.class && !isObjectId(form.class)) {
      alert('Select a valid class or choose No Class Assigned.'); return;
    }
    setSaving(true)
    try {
      if (modal === 'add'){
        const body = new FormData();
        body.set('payload', JSON.stringify(toPayload(form)));
        body.set('removePhoto', String(!form.photo && !photoFile));
        if (photoFile) body.set('photo', photoFile);
        const json = await apiRequest<{ data?: Student }>('/students',{
          method: 'POST',
          body,
        })
        const created = json.data
        if (!created) throw new Error('The server did not return the created student.')
        setStudents(prev => [...prev, created])
      } else if (modal === 'edit' && selected){
        const body = new FormData();
        body.set('payload', JSON.stringify(toPayload(form)));
        body.set('removePhoto', String(!form.photo && !photoFile));
        if (photoFile) body.set('photo', photoFile);
        const json = await apiRequest<{ data?: Student }>(`/students/${encodeURIComponent(selected._id)}`,{
          method:'PUT',
          body,
        })
        const updated = json.data
        if (!updated) throw new Error('The server did not return the updated student.')
        setStudents(prev => prev.map(s => s._id === selected._id ? updated : s))
      }
      setPhotoFile(null);
      setModal(null)
    } catch (err: unknown){
      alert(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false)
    }
  }
  const handleDelete = async (id:string)=>{
    if (!confirm('Delete this student?')) return;
    try {
      await apiRequest(`/students/${encodeURIComponent(id)}`,{method:'DELETE'});
      setStudents(prev => prev.filter(s =>s._id !== id));
    } catch (err: unknown){
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  }
  const filtered = students.filter(s=>{
    const q = search.toLowerCase()
    const matchSearch =
      s.name.toLowerCase().includes(q) ||
      s.rollNumber.toLowerCase().includes(q) ||
      (s.admissionNumber ?? '').toLowerCase().includes(q) ||
      (s.studentNumber ?? '').toLowerCase().includes(q)
    const matchFee = filterFee === 'All' || s.feeStatus === filterFee
    const matchStatus = filterStudentStatus === 'All' || s.status === filterStudentStatus
    return matchSearch && matchFee && matchStatus
  })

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
    () => filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filtered, currentPage, itemsPerPage]
  );

  // Extra touch: navigate pages with the left/right arrow keys when no modal is open
  useEffect(() => {
    if (modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') setCurrentPage(p => Math.min(p + 1, totalPages));
      if (e.key === 'ArrowLeft') setCurrentPage(p => Math.max(p - 1, 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, totalPages]);

  const openAdd = () => { setForm(initForm); setPhotoFile(null); setModal('add')}
  useEffect(() => {
    if (window.location.search.includes('register=1')) {
      setForm(initForm)
      setPhotoFile(null)
      setModal('add')
      window.history.replaceState(null, '', '/students')
    }
  }, [])
  const openEdit = (s: Student) => { setSelected(s); setForm(toForm(s)); setPhotoFile(null); setModal('edit') }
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
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { alert('Please choose a JPG, PNG, or WebP image.'); return }
    if (file.size > 5 * 1024 * 1024) { alert('Image must be under 5 MB.'); return }
    try {
      setField('photo', await resizeImage(file))
      setPhotoFile(file)
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not read the image.')
    }
  }

  const sectionLabel = (title: string, mt = false) => (
    <p style={{ fontWeight: 700, fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, margin: mt ? '16px 0 10px' : '0 0 10px' }}>{title}</p>
  )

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
          <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
        </button>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={16} />Add Student</button>
      </div>
      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 16px', marginBottom: 16, color: '#dc2626', fontSize: 13 }}>
          <AlertCircle size={16} />
          <span>{error}</span>
          <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }} onClick={fetchStudents}>Retry</button>
        </div>
      )}
      <div className="card">
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '60px 0', color: '#94a3b8' }}>
            <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
            <span>Loading students…</span>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Student</th>
                    <th>Student No.</th>
                    <th>Roll No.</th>
                    <th>Admission No.</th>
                    <th>Class</th>
                    <th>Guardian</th>
                    <th>Phone</th>
                    <th>Fees</th>
                    <th>Enrollment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((s,i) =>(
                    <tr key={s._id}>
                      <td style={{ color: '#94a3b8', fontSize: 12 }}>{(currentPage - 1) * itemsPerPage + i + 1}</td>
                      <td>
                        <Link
                          href={`/students/${encodeURIComponent(s._id)}`}
                          aria-label={`Open ${s.name}'s profile`}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none' }}
                        >
                          <StudentAvatar name={s.name} photo={s.photo} color={COLORS[i % COLORS.length]} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{s.name}</div>
                            <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                              {s.gender ?? '—'}{s.age != null ? ` · ${s.age}y` : ''}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td>
                        <code style={{ background: '#fef9c3', color: '#92400e', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                          {s.studentNumber || '—'}
                        </code>
                      </td>
                      <td>
                        <code style={{background:'#f1f5f9', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>
                          {s.rollNumber}
                        </code>
                      </td>
                      <td>
                        <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>
                          {s.admissionNumber || '—'}
                        </code>
                      </td>
                      <td>
                        <span className="badge badge-info">
                          {classLabel(s.class, classes)}
                        </span>
                      </td>
                      <td style={{ fontSize: 13 }}>{s.guardian?.name ?? '—'}</td>
                      <td style={{ fontSize: 13 }}>{s.phone ?? '—'}</td>
                      <td><span className={`badge badge-${feeColor(s.feeStatus)}`}>{s.feeStatus}</span></td>
                      <td><span className={`badge badge-${statusColor(s.status)}`}>{s.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-outline btn-sm btn-icon" onClick={() => openView(s)} title="View"><Eye size={14} /></button>
                          <button className="btn btn-outline btn-sm btn-icon" onClick={() => openEdit(s)} title="Edit"><Edit size={14} /></button>
                          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(s._id)} title="Delete"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={11}>
                        <div className="empty-state">
                          <div className="empty-icon">🔍</div>
                          <h3>No students found</h3>
                          <p>Try adjusting your search or filters</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filtered.length > 0 && (
              <PaginationBar
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filtered.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(size) => { setItemsPerPage(size); setCurrentPage(1); }}
              />
            )}
          </>
        )}
      </div>
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3>{modal === 'add' ? '➕ Add New Student' : '✏️ Edit Student'}</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>

              {sectionLabel('Photo')}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
                <StudentAvatar name={form.name} photo={form.photo} size={72} fontSize={28} color="#1e3a5f" />
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                  {form.photo ? 'Change photo' : 'Upload photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} style={{ display: 'none' }} />
                </label>
                {form.photo && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => { setField('photo', ''); setPhotoFile(null) }}>Remove</button>
                )}
              </div>

              {sectionLabel('Identity Numbers')}
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Student Number</label>
                  <input
                    className="form-control"
                    value={form.studentNumber}
                    onChange={e => setField('studentNumber', e.target.value)}
                    placeholder="e.g. STN-2024-001"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Roll Number *</label>
                  <input className="form-control" value={form.rollNumber} onChange={e => setField('rollNumber', e.target.value)} placeholder="e.g. STU101" />
                </div>
                <div className="form-group">
                  <label className="form-label">Admission Number</label>
                  <input className="form-control" value={form.admissionNumber} onChange={e => setField('admissionNumber', e.target.value)} placeholder="e.g. ADM2024001" />
                </div>
              </div>

              {sectionLabel('Personal Info', true)}
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" value={form.name} onChange={e => setField('name', e.target.value)} placeholder="Student name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input className="form-control" type="date" value={form.dateOfBirth} onChange={e => setField('dateOfBirth', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-control" value={form.gender} onChange={e => setField('gender', e.target.value)}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <select className="form-control" value={form.bloodGroup} onChange={e => setField('bloodGroup', e.target.value)}>
                    <option value="">— Select —</option>
                    {BLOOD_GROUP_OPTIONS.map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Religion</label>
                  <input className="form-control" value={form.religion} onChange={e => setField('religion', e.target.value)} placeholder="e.g. Hindu, Muslim, Christian" />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-control" value={form.category} onChange={e => setField('category', e.target.value)}>
                    {CATEGORY_OPTIONS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-control" value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="10-digit number" />
                </div>
              </div>

              {sectionLabel('Academic Info', true)}
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Class</label>
                  <select className="form-control" value={form.class} onChange={e => setField('class', e.target.value)}>
                    <option value="">— No Class Assigned —</option>
                    {classes.length > 0
                      ? classes.map(c => <option key={c._id} value={c._id}>{classDisplayName(c)}</option>)
                      : <option disabled>No classes available</option>
                    }
                  </select>

                  {classesError && (
                    <p style={{ fontSize: 11, color: '#f59e0b', marginTop: 4 }}>⚠ Classes could not be loaded.</p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Section</label>
                  <select className="form-control" value={form.section} onChange={e => setField('section', e.target.value)}>
                    {SECTION_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Session</label>
                  <select className="form-control" value={form.session} onChange={e => setField('session', e.target.value)}>
                    {SESSION_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Previous School</label>
                  <input className="form-control" value={form.previousSchool} onChange={e => setField('previousSchool', e.target.value)} placeholder="Previous school name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Fee Status</label>
                  <select className="form-control" value={form.feeStatus} onChange={e => setField('feeStatus', e.target.value as FormState['feeStatus'])}>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status} onChange={e => setField('status', e.target.value as FormState['status'])}>
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>

              {sectionLabel('Address', true)}
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Street</label>
                  <input className="form-control" value={form.address.street} onChange={e => setAddress('street', e.target.value)} placeholder="Street / Mohalla" />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-control" value={form.address.city} onChange={e => setAddress('city', e.target.value)} placeholder="City" />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-control" value={form.address.state} onChange={e => setAddress('state', e.target.value)} placeholder="State" />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input className="form-control" value={form.address.pincode} onChange={e => setAddress('pincode', e.target.value)} placeholder="6-digit pincode" />
                </div>
              </div>

              {sectionLabel('Guardian', true)}
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-control" value={form.guardian.name} onChange={e => setGuardian('name', e.target.value)} placeholder="Guardian name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Relation</label>
                  <select className="form-control" value={form.guardian.relation} onChange={e => setGuardian('relation', e.target.value)}>
                    {GUARDIAN_RELATION_OPTIONS.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input className="form-control" value={form.guardian.phone} onChange={e => setGuardian('phone', e.target.value)} placeholder="Guardian phone" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-control" type="email" value={form.guardian.email} onChange={e => setGuardian('email', e.target.value)} placeholder="Guardian email" />
                </div>
                <div className="form-group">
                  <label className="form-label">Occupation</label>
                  <input className="form-control" value={form.guardian.occupation} onChange={e => setGuardian('occupation', e.target.value)} placeholder="e.g. Farmer, Teacher" />
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income (₹)</label>
                  <input className="form-control" type="number" min="0" value={form.guardian.annualIncome} onChange={e => setGuardian('annualIncome', e.target.value)} placeholder="e.g. 200000" />
                </div>
              </div>

              {sectionLabel('Notes', true)}
              <div className="form-group">
                <textarea
                  className="form-control"
                  rows={3}
                  value={form.notes}
                  onChange={e => setField('notes', e.target.value)}
                  placeholder="Any additional notes about the student…"
                  style={{ resize: 'vertical' }}
                />
              </div>

            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving
                  ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</>
                  : modal === 'add' ? 'Add Student' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {modal === 'view' && selected && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3>👤 Student Profile</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>

              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                  <StudentAvatar name={selected.name} photo={selected.photo} size={64} fontSize={28} color="#1e3a5f" />
                </div>
                <h3 style={{ marginBottom: 6 }}>{selected.name}</h3>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <span className="badge badge-info">
                    {selected.class ? `Class ${classLabel(selected.class, classes)}` : 'No Class'}
                    {selected.section ? ` · ${selected.section}` : ''}
                    {` · ${selected.session}`}
                  </span>
                  <span className={`badge badge-${statusColor(selected.status)}`}>{selected.status}</span>
                  <span className={`badge badge-${feeColor(selected.feeStatus)}`}>{selected.feeStatus}</span>
                </div>
              </div>
              <p style={{ fontWeight: 700, fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Identity Numbers</p>
              <div className="grid-2" style={{ gap: 10, marginBottom: 16 }}>
                <InfoCard label="Student No" value={selected.studentNumber} />
                <InfoCard label="Roll No" value={selected.rollNumber} />
                <InfoCard label="Admission No" value={selected.admissionNumber} />
              </div>

              <p style={{ fontWeight: 700, fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Personal Details</p>
              <div className="grid-2" style={{ gap: 10, marginBottom: 16 }}>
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
                  <p style={{ fontWeight: 700, fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Address</p>
                  <div style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 16 }}>
                    {[selected.address.street, selected.address.city, selected.address.state, selected.address.pincode].filter(Boolean).join(', ')}
                  </div>
                </>
              )}
              {selected.guardian && (
                <>
                  <p style={{ fontWeight: 700, fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Guardian</p>
                  <div className="grid-2" style={{ gap: 10, marginBottom: 16 }}>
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
                  <p style={{ fontWeight: 700, fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Notes</p>
                  <div style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 14px', fontSize: 13, lineHeight: 1.6 }}>
                    {selected.notes}
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setForm(toForm(selected)); setModal('edit') }}>Edit</button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </StudentWorkspace>
    </AppLayout>
  )
}