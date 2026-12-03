'use client'
import {useState,useEffect,useCallback} from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { apiRequest, ApiError, getStoredRole } from '@/lib/api';
import Link from 'next/link';
import {Search,CheckCircle,X,Plus,Pencil,Trash2,AlertTriangle,Loader2,ChevronLeft,ChevronRight,Download,HandCoins} from 'lucide-react';

type FeeStatus = 'paid' | 'partial' | 'pending' | 'overdue';
type FeeView = 'records' | 'structure' | 'collect' | 'advance' | 'dues' | 'reports';
type ModalMode = 'add' | 'edit' | 'delete' | 'payment' | null;
interface Student {
  _id:string
  name:string
  rollNumber?:string
  className?:string | {name:string}
  class?:string | {_id:string;name?:string}
}

interface Class{
  _id:string
  name:string
  section?:string
}

interface FeeRecord {
  id:string
  _id: string
  student:string | {_id:string;name:string}
  class:string | {_id:string;name:string}
  session:string
  feeType:string
  totalAmount:number
  paidAmount:number
  discountAmount:number
  fineAmount:number
  balanceDue:number
  dueDate:string
  status:FeeStatus
  payments?:Array<{ amount?:number }>
}

type FeeRecordResponse = Omit<FeeRecord, 'id' | '_id'> & {
  id?: string
  _id?: string
}

interface FeeForm {
  student:string
  class:string
  session:string
  feeType:string
  totalAmount:string
  paidAmount:string
  discountAmount:string
  fineAmount:string
  dueDate:string
}

interface PaymentForm {
  amount:string
  method:string
  remarks:string
}

interface TeacherFeeSummary {
  totalAmount:number
  paidAmount:number
  pendingCount:number
  collectionPct:number
  topDefaulters:Array<{name:string;class:string;amountDue:number}>
}

const FEE_VIEWS: Array<{id:FeeView;label:string;href:string}> = [
  {id:'records',label:'Fee Records',href:'/fees'},
  {id:'structure',label:'Fee Structure',href:'/fees/structure'},
  {id:'collect',label:'Collect Fee',href:'/fees/collect'},
  {id:'advance',label:'Advance Fee',href:'/fees/advance'},
  {id:'dues',label:'Due & Defaulters',href:'/fees/dues'},
  {id:'reports',label:'Fee Reports',href:'/fees/reports'},
]

const STATUS_COLOR:Record<FeeStatus,string>={
  paid:'success',
  partial:'warning',
  pending:'warning',
  overdue:'danger',
}

const EMPTY_FORM:FeeForm = {
  student:'',
  class:'',
  session:new Date().getFullYear().toString(),
  feeType:'tuition',
  totalAmount:'',
  paidAmount:'0',
  discountAmount:'0',
  fineAmount:'0',
  dueDate:'',
}

const EMPTY_PAYMENT:PaymentForm = {
  amount:'',
  method:'cash',
  remarks:'',
}

const FEE_TYPES = ['tuition','exam','transport','hostel','library','sports','other']
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

function FeeReadOnlyOverview({
  view,
  loading,
  error,
  summary,
  onRetry,
}:{
  view:FeeView
  loading:boolean
  error:string
  summary:TeacherFeeSummary | null
  onRetry:()=>void
}) {
  const readOnlyViews = FEE_VIEWS.filter((item) => ['records','dues','reports'].includes(item.id))
  const title = view === 'dues' ? 'Fee Dues' : view === 'reports' ? 'Fee Reports' : 'Fee Overview'
  return (
    <div className="fees-page">
      <nav className="fee-section-nav" aria-label="Fee management sections">
        {readOnlyViews.map((item) => (
          <Link key={item.id} href={item.href} className={view === item.id ? 'active' : ''} aria-current={view === item.id ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="fee-info-banner" role="status">
        This account has read-only fee access. Fee changes and payment collection are restricted to authorized staff.
      </div>
      {error && (
        <div className="fee-access-error" role="alert">
          <span>{error}</span>
          <button className="btn btn-outline btn-sm" onClick={onRetry} disabled={loading}>Retry</button>
        </div>
      )}
      {loading ? (
        <div className="card fee-readonly-loading"><Loader2 size={20} className="fee-spinner"/> Loading fee summary…</div>
      ) : summary ? (
        <>
          <div className="fee-stats-grid">
            {[
              {label:'Total Fees',value:`₹${summary.totalAmount.toLocaleString('en-IN')}`},
              {label:'Collected',value:`₹${summary.paidAmount.toLocaleString('en-IN')}`},
              {label:'Pending Students',value:String(summary.pendingCount)},
              {label:'Collection Rate',value:`${summary.collectionPct}%`},
            ].map((item) => (
              <div key={item.label} className="fee-readonly-stat">
                <span>{item.label}</span><strong>{item.value}</strong>
              </div>
            ))}
          </div>
          <div className="card fee-report-card">
            <div className="fee-card-heading"><h2>{title}: students with outstanding fees</h2></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Student</th><th>Class</th><th>Amount due</th></tr></thead>
                <tbody>
                  {summary.topDefaulters.length ? summary.topDefaulters.map((student,index) => (
                    <tr key={`${student.name}-${student.class}-${index}`}>
                      <td>{student.name || '—'}</td><td>{student.class || '—'}</td><td>₹{student.amountDue.toLocaleString('en-IN')}</td>
                    </tr>
                  )) : <tr><td colSpan={3} className="fee-empty-cell">No outstanding students were included in the summary.</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="fee-note">This read-only view uses the dashboard summary. Contact an administrator for complete fee records or changes.</p>
          </div>
        </>
      ) : !error ? (
        <div className="card fee-readonly-loading">Fee summary is unavailable for this account.</div>
      ) : null}
    </div>
  )
}

function studentName(f:FeeRecord):string{
  if (typeof f.student === 'object' && f.student !== null) return f.student.name ?? ''
  return (f.student as string) ?? ''
}

function className(f: FeeRecord):string{
  if (typeof f.class === 'object' && f.class !== null) return f.class.name ?? ''
  return (f.class as string) ?? ''
}

function studentId(f: FeeRecord):string{
  if (typeof f.student === 'object' && f.student !== null) return f.student._id ?? ''
  return (f.student as string) ?? ''
}

function classId(f: FeeRecord):string{
  if (typeof f.class === 'object' && f.class !== null) return f.class._id ?? ''
  return (f.class as string) ?? ''
}

function hasPaymentHistory(f: FeeRecord): boolean {
  return f.paidAmount > 0 || (f.payments?.length ?? 0) > 0
}

function normalizeFeeRecord(f: FeeRecordResponse): FeeRecord {
  const id = f._id ?? f.id
  if (!id) throw new Error('The server returned a fee record without an ID.')
  const totalAmount = Number(f.totalAmount)
  const paidAmount = Number(f.paidAmount)
  const discountAmount = Number(f.discountAmount)
  const fineAmount = Number(f.fineAmount)
  const balanceDue = Number(f.balanceDue)
  if (![totalAmount,paidAmount,discountAmount,fineAmount].every(Number.isFinite)) {
    throw new Error('The server returned invalid fee amounts.')
  }
  const remaining = Math.max(0,totalAmount-paidAmount-discountAmount+fineAmount)
  const status:FeeStatus = ['paid','partial','pending','overdue'].includes(f.status)
    ? f.status
    : remaining === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'pending'
  return {
    ...f,
    id,
    _id:id,
    totalAmount,
    paidAmount,
    discountAmount,
    fineAmount,
    balanceDue:Number.isFinite(balanceDue) ? Math.max(0,balanceDue) : remaining,
    dueDate:typeof f.dueDate === 'string' ? f.dueDate : '',
    status,
    payments:Array.isArray(f.payments) ? f.payments : [],
  }
}

function recordToForm(f:FeeRecord):FeeForm {
  return {
    student:        studentId(f),
    class:          classId(f),
    session:        f.session,
    feeType:        f.feeType,
    totalAmount:    String(f.totalAmount),
    paidAmount:     String(f.paidAmount),
    discountAmount: String(f.discountAmount),
    fineAmount:     String(f.fineAmount),
    dueDate:        f.dueDate ? f.dueDate.slice(0, 10) : '',
  }
}

/**
 * Builds a compact page-number sequence with ellipsis gaps, e.g.
 * [1, '…', 4, 5, 6, '…', 42] — always keeps first, last, and a
 * window around the current page visible.
 */
function getPageNumbers(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set<number>([1, 2, total - 1, total, current - 1, current, current + 1])
  const sorted = Array.from(pages).filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  let prev = 0
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push('…')
    out.push(p)
    prev = p
  }
  return out
}

const labelStyle: React.CSSProperties = {
  display: 'block',fontSize:12.5,fontWeight:600,
  color: '#374151',marginBottom:5,
}
const dialogStyle: React.CSSProperties = {
  position: 'fixed', top: '50%', left:'50%',
  transform: 'translate(-50%,-50%)',
  background: '#fff', borderRadius: 18,
  padding: '28px 28px 24px', width: '100%',maxWidth:520,
  boxShadow: '0 32px 72px rgba(0,0,0,0.2)',zIndex:1001,
  maxHeight: '90vh', overflowY:'auto',
}

interface ModalHeaderProps {
  icon:string;title:string;subtitle:string
  onClose:()=> void;accentBg?:string
}

function ModalHeader({icon,title,subtitle,onClose,accentBg = '#e0e7ff'}: ModalHeaderProps){
  return (
    <>
      <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20}}>
        <div>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:4}}>
            <div style={{background:accentBg,borderRadius:8,padding:'6px 8px',fontSize:18,lineHeight:1}}>{icon}</div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1e3a5f', margin:0 }}>{title}</h2>
          </div>
          <p style={{ fontSize: 12.5, color: '#64748b', margin: 0, paddingLeft: 2 }}>{subtitle}</p>
        </div>
        <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex', marginLeft: 12, flexShrink:0}}>
          <X size={17} color="#64748b"/>
        </button>
      </div>
      <div style={{borderTop:'1px solid #f1f5f9',marginBottom:20}}/>
    </>
  )
}
interface ModalFooterProps {
  onCancel: () => void; onConfirm: () => void
  confirmLabel: string; confirmIcon: React.ReactNode
  confirmColor: string; loading?: boolean
}

function ModalFooter({onCancel,onConfirm,confirmLabel,confirmIcon,confirmColor,loading}:ModalFooterProps){
  return (
    <div style={{display:'flex',gap:10,marginTop:20}}>
      <button className="btn btn-outline" style={{flex:1}} onClick={onCancel} disabled={loading}>Cancel</button>
      <button
        onClick={onConfirm} disabled={loading}
        style={{ flex: 1,display:'flex',alignItems:'center', justifyContent: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: confirmColor, color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
      >
        {loading ? <Loader2 size={14} style={{animation:'spin 1s linear infinite'}}/> : confirmIcon}
        {loading ? 'Please wait…' : confirmLabel}
      </button>
    </div>
  )
}

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (p: number) => void
  onPageSizeChange: (n: number) => void
}

function Pagination({ page, pageSize, total, onPageChange, onPageSizeChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  const pageBtnStyle = (active: boolean): React.CSSProperties => ({
    minWidth: 30,
    height: 30,
    padding: '0 8px',
    borderRadius: 7,
    border: active ? '1px solid #1e3a5f' : '1px solid #e2e8f0',
    background: active ? '#1e3a5f' : '#fff',
    color: active ? '#fff' : '#334155',
    fontSize: 12.5,
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
  })

  const navBtnStyle = (disabled: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    borderRadius: 7,
    border: '1px solid #e2e8f0',
    background: disabled ? '#f8fafc' : '#fff',
    color: disabled ? '#cbd5e1' : '#334155',
    cursor: disabled ? 'not-allowed' : 'pointer',
  })

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        padding: '14px 18px',
        borderTop: '1px solid #f1f5f9',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#64748b' }}>
        <span>
          {total === 0 ? 'No records' : (
            <>Showing <strong style={{ color: '#1e293b' }}>{start}–{end}</strong> of{' '}
            <strong style={{ color: '#1e293b' }}>{total}</strong></>
          )}
        </span>
        <span style={{ width: 1, height: 16, background: '#e2e8f0' }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Rows per page
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              padding: '3px 6px',
              fontSize: 12.5,
              color: '#334155',
              background: '#fff',
            }}
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
            style={navBtnStyle(page === 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
          </button>
          {getPageNumbers(page, totalPages).map((p, idx) =>
            p === '…' ? (
              <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: '#94a3b8', fontSize: 12.5 }}>…</span>
            ) : (
              <button key={p} onClick={() => onPageChange(p)} style={pageBtnStyle(p === page)}>
                {p}
              </button>
            )
          )}
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page === totalPages}
            style={navBtnStyle(page === totalPages)}
            aria-label="Next page"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

export function FeesManagementPage({view = 'records'}:{view?:FeeView}){
  const [fees, setFees]         = useState<FeeRecord[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses]   = useState<Class[]>([])
  const [loading, setLoading]   = useState(true)
  const [dropdownLoading, setDropdownLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [search, setSearch]     = useState('')
  const [filter, setFilter]     = useState('All')
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selected, setSelected]   = useState<FeeRecord | null>(null)
  const [form, setForm]           = useState<FeeForm>(EMPTY_FORM)
  const [paymentForm, setPaymentForm] = useState<PaymentForm>(EMPTY_PAYMENT)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [payingFeeIds, setPayingFeeIds] = useState<Set<string>>(new Set())
  const [accessMode,setAccessMode] = useState<'checking'|'manage'|'readOnly'>('checking')
  const [teacherSummary,setTeacherSummary] = useState<TeacherFeeSummary | null>(null)
  const [page, setPage]         = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const fetchTeacherFeeSummary = useCallback(async ()=>{
    setLoading(true)
    setApiError('')
    setTeacherSummary(null)
    try {
      const response = await apiRequest<{data?:{
        fees?:{totalAmount?:number;paidAmount?:number;pendingCount?:number;collectionPct?:number}
        topDefaulters?:Array<{name?:string;class?:string;amountDue?:number}>
      }}>('/dashboard')
      const fees = response.data?.fees
      if (!fees) throw new Error('The server did not return a fee summary.')
      const totalAmount = Number(fees.totalAmount)
      const paidAmount = Number(fees.paidAmount)
      const pendingCount = Number(fees.pendingCount)
      const collectionPct = Number(fees.collectionPct)
      if (![totalAmount,paidAmount,pendingCount,collectionPct].every(Number.isFinite)) {
        throw new Error('The server returned an invalid fee summary.')
      }
      setTeacherSummary({
        totalAmount,
        paidAmount,
        pendingCount,
        collectionPct,
        topDefaulters:(Array.isArray(response.data?.topDefaulters) ? response.data.topDefaulters : []).map((student) => ({
          name:student.name ?? '',
          class:student.class ?? '',
          amountDue:Number.isFinite(Number(student.amountDue)) ? Number(student.amountDue) : 0,
        })),
      })
    } catch (err:unknown) {
      const message = err instanceof ApiError && err.status === 403
        ? 'The server also restricts fee summaries for this account. Ask an administrator to enable read-only fee-summary access.'
        : err instanceof Error ? err.message : 'Failed to load the fee summary.'
      setTeacherSummary(null)
      setApiError(message)
    } finally {
      setLoading(false)
    }
  },[])

  const fetchFees = useCallback(async ()=>{
    setLoading(true)
    setApiError('')
    try {
      const firstPage = await apiRequest<{ data?: FeeRecordResponse[]; pages?:number }>('/fees?page=1&limit=100')
      if (!Array.isArray(firstPage.data)) throw new Error('The server returned an invalid fee list.')
      const additionalPageCount = typeof firstPage.pages === 'number' && Number.isFinite(firstPage.pages)
        ? Math.max(0, Math.floor(firstPage.pages) - 1)
        : 0
      const pages = await Promise.all(
        Array.from({length:additionalPageCount},(_,index) =>
          apiRequest<{data?:FeeRecordResponse[]}>(`/fees?page=${index + 2}&limit=100`)
        )
      )
      if (pages.some((page) => !Array.isArray(page.data))) {
        throw new Error('The server returned an invalid fee list.')
      }
      setFees([...firstPage.data,...pages.flatMap((page) => page.data ?? [])].map(normalizeFeeRecord))
    } catch (err: unknown){
      if (err instanceof ApiError && err.status === 403) {
        setAccessMode('readOnly')
        await fetchTeacherFeeSummary()
      } else {
        setApiError(err instanceof Error ? err.message : 'Failed to load fee records.')
      }
    } finally {
      setLoading(false)
    }
  }, [fetchTeacherFeeSummary])
  const fetchDropdownData = useCallback(async ()=>{
    setDropdownLoading(true)
    try {
      const [firstPage, classResponse] = await Promise.all([
        apiRequest<{ data?: Student[]; pages?: number }>('/students?page=1&limit=100'),
        apiRequest<{ data?: Class[] }>('/classes'),
      ])
      if (!Array.isArray(firstPage.data) || !Array.isArray(classResponse.data)) {
        throw new Error('The server returned invalid student or class data.')
      }
      const additionalPageCount = typeof firstPage.pages === 'number' && Number.isFinite(firstPage.pages)
        ? Math.max(0, Math.floor(firstPage.pages) - 1)
        : 0
      const pages = await Promise.all(
        Array.from({ length: additionalPageCount }, (_, index) =>
          apiRequest<{ data?: Student[] }>(`/students?page=${index + 2}&limit=100`)
        )
      )
      if (pages.some((page) => !Array.isArray(page.data))) {
        throw new Error('The server returned an invalid student list.')
      }
      setStudents([...firstPage.data, ...pages.flatMap((page) => page.data ?? [])])
      setClasses(classResponse.data)
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to load students and classes.')
    } finally {
      setDropdownLoading(false)
    }
  }, [])

  useEffect(() => {
    if (getStoredRole() === 'teacher') {
      setAccessMode('readOnly')
      fetchTeacherFeeSummary()
    } else {
      setAccessMode('manage')
      fetchFees()
    }
  },[fetchFees,fetchTeacherFeeSummary])

  // Any change to the search term or status filter invalidates the
  // current page — jump back to page 1 so the user isn't stranded on
  // an out-of-range page with zero visible rows.
  useEffect(() => { setPage(1) }, [search, filter])

  const total     = fees.reduce((a, f) => a + f.totalAmount, 0)
  const collected = fees.reduce((a, f) => a + f.paidAmount,  0)
  const pending   = fees.reduce((a, f) => a + f.balanceDue,  0)
  const collPct   = total > 0 ? Math.round((collected / total) * 100) : 0

  const filtered = fees.filter((f) => {
    const query = search.trim().toLowerCase()
    const matchSearch = !query || [studentName(f),className(f),f.feeType,f.session]
      .some((value) => value.toLowerCase().includes(query))
    const matchFilter = filter === 'All' || f.status === filter
    const matchView = view !== 'dues' && view !== 'collect' || f.balanceDue > 0
    return matchSearch && matchFilter && matchView
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const handlePageSizeChange = (n: number) => {
    setPageSize(n)
    setPage(1)
  }

  const openAdd = () => {
    setForm(EMPTY_FORM)
    setPaymentForm(EMPTY_PAYMENT)
    setFormError('')
    setSelected(null)
    setModalMode('add')
    fetchDropdownData()  
  }
  const openEdit = (f: FeeRecord) => {
    setSelected(f)
    setForm(recordToForm(f))
    setFormError('')
    setModalMode('edit')
    fetchDropdownData()
  }
  const openPayment = (f:FeeRecord) => {
    setSelected(f)
    setPaymentForm({...EMPTY_PAYMENT,amount:String(f.balanceDue)})
    setFormError('')
    setModalMode('payment')
  }
  const openDelete = (f: FeeRecord) => { setSelected(f); setFormError(''); setModalMode('delete') }
  const closeModal = () => {
    setModalMode(null)
    setSelected(null)
    setForm(EMPTY_FORM)
    setPaymentForm(EMPTY_PAYMENT)
    setFormError('')
  }

  const switchToReadOnlyIfForbidden = (err:unknown):boolean => {
    if (!(err instanceof ApiError) || err.status !== 403) return false
    setAccessMode('readOnly')
    closeModal()
    fetchTeacherFeeSummary()
    return true
  }

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const {name,value} = e.target
    setForm((prev) => {
      const next = {...prev,[name]:value}
      if (name === 'student') {
        const student = students.find((item) => item._id === value)
        next.class = typeof student?.class === 'object' && student.class !== null
          ? student.class._id
          : student?.class ?? ''
      }
      return next
    })
    setFormError('')
  }

  function buildPayload(includePaidAmount = true): Record<string, unknown> | null {
    const { student, class: cls, session, feeType, totalAmount, paidAmount, discountAmount, fineAmount, dueDate } = form
    if (!student || !cls || !session.trim() || !feeType || !totalAmount || !dueDate) {
      setFormError('Please fill in all required fields.'); return null
    }
    const tot  = Number(totalAmount)
    const paid = Number(paidAmount     || '0')
    const disc = Number(discountAmount || '0')
    const fine = Number(fineAmount     || '0')
    if (!Number.isFinite(tot) || tot <= 0) { setFormError('Total amount must be a positive number.'); return null }
    if (!Number.isFinite(paid) || paid < 0) { setFormError('Paid amount cannot be negative.'); return null }
    if (!Number.isFinite(disc) || disc < 0) { setFormError('Discount cannot be negative.'); return null }
    if (disc > tot) { setFormError('Discount cannot exceed the total amount.'); return null }
    if (!Number.isFinite(fine) || fine < 0) { setFormError('Fine cannot be negative.'); return null }
    if (paid > tot - disc + fine) { setFormError('Paid amount cannot exceed the fee after discount and fine.'); return null }
    return {
      student, class: cls, session, feeType, totalAmount: tot,
      ...(includePaidAmount ? { paidAmount: paid } : {}),
      discountAmount: disc, fineAmount: fine, dueDate,
    }
  }

  const handleAdd = async () => {
    const payload = buildPayload()
    if (!payload) return
    setSubmitting(true)
    try {
      const json = await apiRequest<{ data?: FeeRecordResponse }>('/fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!json.data) throw new Error('The server did not return the created fee record.')
      const created = normalizeFeeRecord(json.data)
      setFees((prev) => [created, ...prev])
      setPage(1)
      closeModal()
    } catch (err: unknown) {
      if (!switchToReadOnlyIfForbidden(err)) {
        setFormError(err instanceof Error ? err.message : 'Failed to create fee record.')
      }
    } finally {
      setSubmitting(false)
    }
  }
  
  const handleEdit = async () => {
    const payload = buildPayload(false)
    if (!payload || !selected) return
    setSubmitting(true)
    try {
      const json = await apiRequest<{ data?: FeeRecordResponse }>(`/fees/${encodeURIComponent(selected._id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!json.data) throw new Error('The server did not return the updated fee record.')
      const updated = normalizeFeeRecord(json.data)
      setFees((prev) => prev.map((f) => f._id === updated._id ? updated : f))
      closeModal()
    } catch (err: unknown) {
      if (!switchToReadOnlyIfForbidden(err)) {
        setFormError(err instanceof Error ? err.message : 'Failed to update fee record.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async ()=>{
    if (!selected) return
    setSubmitting(true)
    try {
      await apiRequest(`/fees/${encodeURIComponent(selected._id)}`, { method: 'DELETE' })
      setFees((prev) => prev.filter((f) => f._id !== selected._id))
      closeModal()
    } catch (err: unknown){
      if (!switchToReadOnlyIfForbidden(err)) {
        setFormError(err instanceof Error ? err.message : 'Failed to delete fee record.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handlePayment = async ()=>{
    if (!selected || payingFeeIds.has(selected._id)) return
    const amount = Number(paymentForm.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Enter a payment amount greater than zero.')
      return
    }
    if (amount > selected.balanceDue) {
      setFormError('Payment cannot exceed the remaining balance.')
      return
    }
    if (!paymentForm.method) {
      setFormError('Select a payment method.')
      return
    }
    const fee = selected
    setPayingFeeIds((ids) => new Set(ids).add(fee._id))
    try {
      const json = await apiRequest<{ data?: FeeRecordResponse }>(`/fees/${encodeURIComponent(fee._id)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json'},
        body: JSON.stringify({
          amount,
          method: paymentForm.method,
          remarks: paymentForm.remarks.trim(),
        }),
      })
      if (!json.data) throw new Error('The server did not return the updated fee record.')
      const updated = normalizeFeeRecord(json.data)
      setFees((prev) => prev.map((f) => f._id === updated._id ? updated : f))
      closeModal()
    } catch (err: unknown) {
      if (!switchToReadOnlyIfForbidden(err)) {
        setFormError(err instanceof Error ? err.message : 'Failed to record payment.')
      }
    } finally {
      setPayingFeeIds((ids) => {
        const next = new Set(ids)
        next.delete(fee._id)
        return next
      })
    }
  }
  const structureSummary = Array.from(fees.reduce((groups,f) => {
    const key = `${className(f)}|${f.session}|${f.feeType}`
    const group = groups.get(key) ?? {
      className:className(f),
      session:f.session,
      feeType:f.feeType,
      records:0,
      billed:0,
      collected:0,
      due:0,
    }
    group.records += 1
    group.billed += f.totalAmount
    group.collected += f.paidAmount
    group.due += f.balanceDue
    groups.set(key,group)
    return groups
  },new Map<string,{className:string;session:string;feeType:string;records:number;billed:number;collected:number;due:number}>()).values())
  const pageTitle:Record<FeeView,string> = {
    records:'Fee Management',
    structure:'Fee Structure',
    collect:'Collect Fee',
    advance:'Advance Fee',
    dues:'Due & Defaulters',
    reports:'Fee Reports',
  }
  const pageSubtitle:Record<FeeView,string> = {
    records:'Manage fee records, payments, and balances.',
    structure:'Review assigned fees by class, session, and fee type.',
    collect:'Record full or partial payments against outstanding fees.',
    advance:'Create a fee record with an upfront payment.',
    dues:'Review outstanding balances and overdue fee records.',
    reports:'Review collection totals and export a fee report.',
  }
  const downloadCsv = () => {
    const rows = [
      ['Student','Class','Session','Fee type','Total','Paid','Balance due','Status','Due date'],
      ...filtered.map((f) => [studentName(f),className(f),f.session,f.feeType,f.totalAmount,f.paidAmount,f.balanceDue,f.status,f.dueDate]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g,'""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const link = document.createElement('a')
    link.href = url
    link.download = `fee-report-${new Date().toISOString().slice(0,10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }
  const selectedStudentName = students.find((s) => s._id === form.student)?.name ?? ''
  const selectedClassName   = classes.find((c) => c._id === form.class)?.name ?? ''

  const renderForm = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <label style={labelStyle}>
          Student <span style={{ color: '#dc2626' }}>*</span>
        </label>
        {dropdownLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: 8, color: '#94a3b8', fontSize: 13 }}>
            <Loader2 size={14} style={{ animation:'spin 1s linear infinite'}}/> Loading students…
          </div>
        ) : students.length > 0 ? (
          <select
            className="form-control"
            name="student"
            value={form.student}
            onChange={handleFormChange}
            style={{ width: '100%'}}
          >
            <option value="">— Select Student —</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}{s.rollNumber ? ` (${s.rollNumber})` : ''}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input
              className="form-control"
              name="student"
              placeholder="Student ObjectId"
              value={form.student}
              onChange={handleFormChange}
              style={{ width: '100%' }}
            />
            <span style={{ fontSize: 11, color: '#f59e0b' }}>
              ⚠️ Could not load student list — check console for API response shape, then enter ObjectId manually
            </span>
          </>
        )}
        {selectedStudentName && (
          <span style={{ fontSize: 11, color: '#059669', marginTop: 3, display: 'block' }}>
            ✓ {selectedStudentName}
          </span>
        )}
      </div>
      <div>
        <label style={labelStyle}>
          Class <span style={{ color: '#dc2626' }}>*</span>
        </label>
        {dropdownLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: 8, color: '#94a3b8', fontSize: 13 }}>
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Loading classes…
          </div>
        ) : classes.length > 0 ? (
          <select
            className="form-control"
            name="class"
            value={form.class}
            onChange={handleFormChange}
            style={{ width: '100%' }}
          >
            <option value="">— Select Class —</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}{c.section ? ` — ${c.section}` : ''}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input
              className="form-control"
              name="class"
              placeholder="Class ObjectId"
              value={form.class}
              onChange={handleFormChange}
              style={{ width: '100%' }}
            />
            <span style={{ fontSize: 11, color: '#f59e0b' }}>
              ⚠️ Could not load class list — check console for API response shape, then enter ObjectId manually
            </span>
          </>
        )}
        {selectedClassName && (
          <span style={{ fontSize: 11, color: '#059669', marginTop: 3, display: 'block' }}>
            ✓ {selectedClassName}
          </span>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={labelStyle}>Session <span style={{ color: '#dc2626' }}>*</span></label>
          <input
            className="form-control"
            name="session"
            placeholder="e.g. 2025"
            value={form.session}
            onChange={handleFormChange}
            style={{ width: '100%' }}
          />
        </div>
        <div>
          <label style={labelStyle}>Fee Type <span style={{ color: '#dc2626' }}>*</span></label>
          <select className="form-control" name="feeType" value={form.feeType} onChange={handleFormChange} style={{ width: '100%' }}>
            {FEE_TYPES.map((t) => (
              <option key={t} value={t} style={{ textTransform: 'capitalize' }}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={labelStyle}>Total Amount (₹) <span style={{ color: '#dc2626' }}>*</span></label>
          <input className="form-control" name="totalAmount" type="number" min="0"
            placeholder="e.g. 5000" value={form.totalAmount} onChange={handleFormChange} style={{ width: '100%' }} />
        </div>
        <div>
          <label style={labelStyle}>Amount Paid (₹)</label>
          <input className="form-control" name="paidAmount" type="number" min="0"
            placeholder="0" value={form.paidAmount} onChange={handleFormChange}
            disabled={modalMode === 'edit'} style={{ width: '100%' }} />
          {modalMode === 'edit' && (
            <span style={{ display: 'block', marginTop: 4, fontSize: 11, color: '#64748b' }}>
              Payments are recorded separately and cannot be changed here.
            </span>
          )}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={labelStyle}>Discount (₹)</label>
          <input className="form-control" name="discountAmount" type="number" min="0"
            placeholder="0" value={form.discountAmount} onChange={handleFormChange} style={{ width: '100%' }} />
        </div>
        <div>
          <label style={labelStyle}>Fine (₹)</label>
          <input className="form-control" name="fineAmount" type="number" min="0"
            placeholder="0" value={form.fineAmount} onChange={handleFormChange} style={{ width: '100%' }} />
        </div>
      </div>
      <div>
        <label style={labelStyle}>Due Date <span style={{ color: '#dc2626' }}>*</span></label>
        <input className="form-control" name="dueDate" type="date"
          value={form.dueDate} onChange={handleFormChange} style={{ width: '100%' }} />
      </div>
      {form.totalAmount && (
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px', fontSize: 12.5, color: '#475569', display: 'flex', gap: 16 }}>
          <span>Balance Due: <strong style={{ color: '#dc2626' }}>
            ₹{Math.max(0,
              parseFloat(form.totalAmount    || '0')
              - parseFloat(form.paidAmount     || '0')
              - parseFloat(form.discountAmount || '0')
              + parseFloat(form.fineAmount     || '0')
            ).toLocaleString()}
          </strong></span>
        </div>
      )}
      {formError && (
        <div style={{background: '#fee2e2', color: '#dc2626', padding: '9px 13px', borderRadius: 8, fontSize: 12.5, fontWeight: 500 }}>
          ⚠️ {formError}
        </div>
      )}
    </div>
  )
  return (
    <AppLayout title={pageTitle[view]} subtitle={pageSubtitle[view]}>
      {accessMode === 'checking' ? (
        <div className="card fee-readonly-loading" role="status"><Loader2 size={20} className="fee-spinner"/> Checking fee access…</div>
      ) : accessMode === 'readOnly' ? (
        <FeeReadOnlyOverview
          view={view}
          loading={loading}
          error={apiError}
          summary={teacherSummary}
          onRetry={fetchTeacherFeeSummary}
        />
      ) : (
      <div className="fees-page">
      <nav className="fee-section-nav" aria-label="Fee management sections">
        {FEE_VIEWS.map((item) => (
          <Link key={item.id} href={item.href} className={view === item.id ? 'active' : ''} aria-current={view === item.id ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>
      {view === 'advance' && (
        <div className="fee-info-banner">
          Add a fee record and enter any amount already received in the form. The remaining balance stays available for later collection.
          <button className="btn btn-primary" onClick={openAdd}><Plus size={15}/> Add advance payment</button>
        </div>
      )}
      {apiError && (
        <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 16px', borderRadius: 10, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
          <span>⚠️ {apiError}</span>
          <button onClick={() => setApiError('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontWeight: 700, fontSize: 16 }}>×</button>
        </div>
      )}
      <div className="fee-stats-grid">
        {[
          { label: 'Total Fees',   value: `₹${total.toLocaleString()}`,     color: '#1e3a5f', bg: '#e0e7ff', icon: '💼' },
          { label: 'Collected',    value: `₹${collected.toLocaleString()}`, color: '#059669', bg: '#d1fae5', icon: '✅' },
          { label: 'Pending',      value: `₹${pending.toLocaleString()}`,   color: '#d97706', bg: '#fef3c7', icon: '⏳' },
          { label: 'Collection %', value: `${collPct}%`,                    color: '#7c3aed', bg: '#ede9fe', icon: '📊' },
        ].map((s, i) => (
          <div key={i} style={{ background: s.bg, borderRadius: 12, padding: 18 }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontFamily: 'Syne, sans-serif' }}>{s.value}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{s.label}</div>
          </div>
        ))}
      </div>
      {view === 'structure' && (
        <div className="card fee-report-card">
          <div className="fee-card-heading"><h2>Assigned fees by class</h2><span>{structureSummary.length} fee groups</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Class</th><th>Session</th><th>Fee type</th><th>Students</th><th>Billed</th><th>Collected</th><th>Balance</th></tr></thead>
              <tbody>
                {structureSummary.length === 0 ? <tr><td colSpan={7} className="fee-empty-cell">No fee records to summarize.</td></tr> : structureSummary.map((group) => (
                  <tr key={`${group.className}-${group.session}-${group.feeType}`}>
                    <td>{group.className || '—'}</td><td>{group.session || '—'}</td><td style={{textTransform:'capitalize'}}>{group.feeType}</td>
                    <td>{group.records}</td><td>₹{group.billed.toLocaleString('en-IN')}</td><td>₹{group.collected.toLocaleString('en-IN')}</td><td>₹{group.due.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fee-note">These are summaries of assigned student fee records. Reusable fee templates require a fee-structure API.</p>
        </div>
      )}
      {view === 'reports' && (
        <div className="card fee-report-card">
          <div className="fee-card-heading"><h2>Collection report</h2><span>{fees.length} records</span></div>
          <div className="fee-report-grid">
            {(['paid','partial','pending','overdue'] as FeeStatus[]).map((status) => {
              const rows = fees.filter((fee) => fee.status === status)
              return <div key={status} className="fee-report-stat"><span className={`badge badge-${STATUS_COLOR[status]}`}>{status}</span><strong>{rows.length}</strong><small>₹{rows.reduce((sum,fee) => sum + fee.balanceDue,0).toLocaleString('en-IN')} outstanding</small></div>
            })}
          </div>
          <div className="fee-report-footnote">Amounts are calculated from the fee records currently returned by the fee API.</div>
        </div>
      )}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#64748b', marginBottom: 8 }}>
            <span>Overall Fee Collection Progress</span><strong>{collPct}%</strong>
          </div>
          <div className="progress-bar" style={{ height: 10 }}>
            <div className="progress-fill" style={{ width: `${collPct}%`, background: 'linear-gradient(90deg,#1e3a5f,#3b82f6)' }} />
          </div>
        </div>
      </div>
      <div className="toolbar fee-toolbar" style={{ marginBottom: 16 }}>
        <div className="search-bar">
          <Search size={16} className="search-icon" />
          <input placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 'auto' }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All</option>
          <option value="paid">Paid</option>
          <option value="partial">Partially paid</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
        </select>
        <button className="btn btn-outline btn-sm" onClick={fetchFees} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          🔄 Refresh
        </button>
        {view === 'reports' && <button className="btn btn-outline btn-sm fee-export-button" onClick={downloadCsv}><Download size={14}/> Export CSV</button>}
        <button className="btn btn-primary fee-add-button" onClick={openAdd}>
          <Plus size={15} /> {view === 'advance' ? 'Add advance payment' : 'Add Fee Record'}
        </button>
      </div>
      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{ textAlign: 'center', padding: 48, color: '#94a3b8' }}>
              <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', marginBottom: 8 }} />
              <div>Loading fee records…</div>
            </div>
          ) : (
            <table className="fee-records-table">
              <thead>
                <tr>
                  <th>#</th><th>Student</th><th>Class</th><th>Fee Type</th>
                  <th>Total</th><th>Paid</th><th>Balance</th>
                  <th>Discount</th><th>Fine</th>
                  <th>Due Date</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={12} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>No records found.</td>
                  </tr>
                ) : paginated.map((f, i) => (
                  <tr key={f._id}>
                    <td style={{ color: '#94a3b8' }}>{(safePage - 1) * pageSize + i + 1}</td>
                    <td style={{ fontWeight: 600 }}>{studentName(f)}</td>
                    <td><span className="badge badge-info">{className(f)}</span></td>
                    <td style={{ textTransform: 'capitalize' }}>{f.feeType}</td>
                    <td>₹{f.totalAmount.toLocaleString()}</td>
                    <td style={{ color: '#059669', fontWeight: 600 }}>₹{f.paidAmount.toLocaleString()}</td>
                    <td style={{ color: f.balanceDue > 0 ? '#dc2626' : '#059669', fontWeight: 600 }}>₹{f.balanceDue.toLocaleString()}</td>
                    <td style={{ color: '#7c3aed' }}>{f.discountAmount > 0 ? `₹${f.discountAmount.toLocaleString()}` : '—'}</td>
                    <td style={{ color: '#d97706' }}>{f.fineAmount > 0 ? `₹${f.fineAmount.toLocaleString()}` : '—'}</td>
                    <td style={{ color: '#64748b', fontSize: 13 }}>{f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-IN') : '—'}</td>
                    <td><span className={`badge badge-${STATUS_COLOR[f.status]}`}>{f.status}</span></td>
                    <td className="fee-actions-cell">
                      <div className="fee-row-actions">
                        {f.balanceDue > 0 ? (
                          <button className="btn btn-sm fee-action fee-action-collect" onClick={() => openPayment(f)} disabled={payingFeeIds.has(f._id)} title="Record a full or partial payment">
                            <HandCoins size={13}/> Collect
                          </button>
                        ) : (
                          <span className="fee-paid-indicator"><CheckCircle size={13}/> Paid</span>
                        )}
                        <button className="btn btn-sm fee-action fee-action-edit" onClick={() => openEdit(f)} title="Edit fee record">
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          className="btn btn-sm fee-action fee-action-delete"
                          onClick={() => openDelete(f)}
                          disabled={hasPaymentHistory(f)}
                          title={hasPaymentHistory(f) ? 'Fee records with payment history cannot be deleted.' : 'Delete fee record'}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && (
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>
      {modalMode && (
        <>
          <div onClick={closeModal} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)', zIndex: 1000 }} />
          {modalMode === 'add' && (
            <div style={dialogStyle}>
              <ModalHeader icon="💰" title="Add Fee Record" subtitle="Fill in the details to create a new fee record." onClose={closeModal} />
              {renderForm()}
              <ModalFooter onCancel={closeModal} onConfirm={handleAdd} confirmLabel="Add Fee Record" confirmIcon={<Plus size={14} />} confirmColor="#1e3a5f" loading={submitting} />
            </div>
          )}
          {modalMode === 'edit' && selected && (
            <div style={dialogStyle}>
              <ModalHeader icon="✏️" title="Edit Fee Record" subtitle={`Editing record for ${studentName(selected)}`} onClose={closeModal} accentBg="#fef3c7" />
              {renderForm()}
              <ModalFooter onCancel={closeModal} onConfirm={handleEdit} confirmLabel="Save Changes" confirmIcon={<Pencil size={14} />} confirmColor="#d97706" loading={submitting} />
            </div>
          )}
          {modalMode === 'payment' && selected && (
            <div style={dialogStyle}>
              <ModalHeader icon="💳" title="Collect Fee" subtitle={`Record a payment for ${studentName(selected)}.`} onClose={closeModal} accentBg="#d1fae5" />
              <div className="fee-payment-summary">
                <span>Outstanding balance</span><strong>₹{selected.balanceDue.toLocaleString('en-IN')}</strong>
              </div>
              <div className="fee-payment-fields">
                <div>
                  <label style={labelStyle}>Amount (₹) <span style={{color:'#dc2626'}}>*</span></label>
                  <input className="form-control" type="number" min="0.01" max={selected.balanceDue} step="0.01" value={paymentForm.amount} onChange={(e) => {setPaymentForm((prev) => ({...prev,amount:e.target.value}));setFormError('')}} autoFocus />
                </div>
                <div>
                  <label style={labelStyle}>Payment method</label>
                  <div className="form-control fee-payment-method">Cash</div>
                </div>
                <div>
                  <label style={labelStyle}>Remarks</label>
                  <input className="form-control" value={paymentForm.remarks} onChange={(e) => setPaymentForm((prev) => ({...prev,remarks:e.target.value}))} maxLength={200} placeholder="Optional payment note" />
                </div>
              </div>
              {formError && <div style={{background:'#fee2e2',color:'#dc2626',padding:'9px 13px',borderRadius:8,fontSize:12.5,fontWeight:500,marginTop:14}}>⚠️ {formError}</div>}
              <ModalFooter onCancel={closeModal} onConfirm={handlePayment} confirmLabel="Record Payment" confirmIcon={<CheckCircle size={14}/>} confirmColor="#047857" loading={payingFeeIds.has(selected._id)} />
            </div>
          )}
          {modalMode === 'delete' && selected && (
            <div style={{ ...dialogStyle, maxWidth: 420 }}>
              <div style={{ textAlign: 'center', padding: '8px 0 20px' }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <AlertTriangle size={26} color="#dc2626" />
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>Delete Unpaid Fee Record?</h2>
                <p style={{ fontSize: 13.5, color: '#64748b', margin: 0, lineHeight: 1.6 }}>
                  You are about to permanently delete the fee record for{' '}
                  <strong style={{ color: '#1e293b' }}>{studentName(selected)}</strong>{' '}
                  ({selected.feeType} — {selected.session}). This action cannot be undone.
                  Fee records with payment history are retained to protect the accounting trail.
                </p>
              </div>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
                {[
                  { label: 'Total Amount', value: `₹${selected.totalAmount.toLocaleString()}` },
                  { label: 'Paid',         value: `₹${selected.paidAmount.toLocaleString()}` },
                  { label: 'Balance Due',  value: `₹${selected.balanceDue.toLocaleString()}` },
                  { label: 'Discount',     value: `₹${selected.discountAmount.toLocaleString()}` },
                  { label: 'Fine',         value: `₹${selected.fineAmount.toLocaleString()}` },
                  { label: 'Status',       value: selected.status },
                  { label: 'Due Date',     value: selected.dueDate ? new Date(selected.dueDate).toLocaleDateString('en-IN') : '—' },
                ].map((row) => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b' }}>{row.label}</span>
                    <strong style={{ color: '#1e293b', textTransform: 'capitalize' }}>{row.value}</strong>
                  </div>
                ))}
              </div>
              {formError && (
                <div style={{ background: '#fee2e2', color: '#dc2626', padding: '9px 13px', borderRadius: 8, fontSize: 12.5, fontWeight: 500, marginBottom: 12 }}>
                  ⚠️ {formError}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-outline" style={{ flex: 1 }} onClick={closeModal} disabled={submitting}>Cancel</button>
                <button
                  onClick={handleDelete} disabled={submitting}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Trash2 size={14} />}
                  {submitting ? 'Deleting…' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
      </div>
      )}
    </AppLayout>
  )
}

export default function FeesPage(){
  return <FeesManagementPage />
}