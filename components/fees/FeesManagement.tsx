'use client'
import { Fragment, useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { apiRequest } from '@/lib/api';
import { classDisplayName } from '@/lib/classes';
import Link from 'next/link';
import { Search, CheckCircle, X, Plus, Pencil, Trash2, AlertTriangle, Loader2, ChevronLeft, ChevronRight, Download, HandCoins, Receipt, Bell, Save } from 'lucide-react';

type FeeStatus = 'paid' | 'partial' | 'pending' | 'overdue';
type FeeView = 'records' | 'structure' | 'collect' | 'advance' | 'dues' | 'reports' | 'history' | 'finance';
type ModalMode = 'add' | 'edit' | 'delete' | 'payment' | null;
type FeeFrequency = 'monthly' | 'annual' | 'one-time';
type FinanceType = 'income' | 'expense';

interface Student {
  _id: string
  name: string
  rollNumber?: string
  className?: string | { name: string }
  class?: string | { _id: string; name?: string }
}

interface Class {
  _id: string
  name: string
  section?: string
}

interface FeeRecord {
  id: string
  _id: string
  student: string | { _id: string; name: string }
  class: string | { _id: string; name: string }
  session: string
  feeType: string
  totalAmount: number
  paidAmount: number
  discountAmount: number
  fineAmount: number
  balanceDue: number
  dueDate: string
  status: FeeStatus
  payments?: Array<PaymentRecord>
}
interface PaymentRecord {
  _id?: string
  amount: number
  paidOn: string
  method: string
  receiptNo?: string
  remarks?: string
  feeId?: string
  feeType?: string
  session?: string
  student?: { _id?: string; name?: string; rollNumber?: string }
  class?: { _id?: string; name?: string; section?: string }
}

type FeeRecordResponse = Omit<FeeRecord, 'id' | '_id'> & {
  id?: string
  _id?: string
}

interface FeeForm {
  student: string
  class: string
  session: string
  feeType: string
  totalAmount: string
  paidAmount: string
  discountAmount: string
  fineAmount: string
  dueDate: string
}

interface PaymentForm {
  amount: string
  method: string
  remarks: string
}

interface FeeStructure {
  _id: string
  class: string | { _id: string; name: string; section?: string } | null
  session: string
  feeType: string
  amount: number
  frequency: FeeFrequency
  dueDay: number
  description?: string
}

interface FeeCategory {
  id: string
  name: string
  isDefault: boolean
}

interface FinanceTransaction {
  _id: string
  type: FinanceType
  description: string
  category: string
  amount: number
  date: string
  method: string
  reference?: string
  notes?: string
}

interface FinanceForm {
  type: FinanceType
  description: string
  category: string
  amount: string
  date: string
  method: string
  reference: string
  notes: string
}

const FEE_VIEWS: Array<{ id: FeeView; label: string; href: string }> = [
  { id: 'records', label: 'Monthly & Fee Records', href: '/fees' },
  { id: 'structure', label: 'Fee Structure', href: '/fees/structure' },
  { id: 'collect', label: 'Collect Fee', href: '/fees/collect' },
  { id: 'advance', label: 'Advance Fee', href: '/fees/advance' },
  { id: 'dues', label: 'Dues & Reminders', href: '/fees/dues' },
  { id: 'history', label: 'Payment History & Receipts', href: '/fees/history' },
  { id: 'finance', label: 'Income & Expenses', href: '/fees/finance' },
  { id: 'reports', label: 'Financial Reports', href: '/fees/reports' },
]

const STATUS_COLOR: Record<FeeStatus, string> = {
  paid: 'success',
  partial: 'warning',
  pending: 'warning',
  overdue: 'danger',
}
const EMPTY_FORM: FeeForm = {
  student: '',
  class: '',
  session: new Date().getFullYear().toString(),
  feeType: 'tuition',
  totalAmount: '',
  paidAmount: '0',
  discountAmount: '0',
  fineAmount: '0',
  dueDate: '',
}
const EMPTY_PAYMENT: PaymentForm = {
  amount: '',
  method: 'cash',
  remarks: '',
}
const EMPTY_FINANCE_FORM: FinanceForm = {
  type: 'expense',
  description: '',
  category: '',
  amount: '',
  date: new Date().toISOString().slice(0, 10),
  method: 'cash',
  reference: '',
  notes: '',
}

const FEE_TYPES = ['tuition', 'admission', 'exam', 'transport', 'hostel', 'library', 'sports', 'annual', 'other']
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

function studentName(f: FeeRecord): string {
  if (typeof f.student === 'object' && f.student !== null) return f.student.name ?? ''
  return (f.student as string) ?? ''
}

function className(f: FeeRecord): string {
  if (typeof f.class === 'object' && f.class !== null) return f.class.name ?? ''
  return (f.class as string) ?? ''
}

function studentId(f: FeeRecord): string {
  if (typeof f.student === 'object' && f.student !== null) return f.student._id ?? ''
  return (f.student as string) ?? ''
}

function classId(f: FeeRecord): string {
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
  if (![totalAmount, paidAmount, discountAmount, fineAmount].every(Number.isFinite)) {
    throw new Error('The server returned invalid fee amounts.')
  }
  const remaining = Math.max(0, totalAmount - paidAmount - discountAmount + fineAmount)
  const status: FeeStatus = ['paid', 'partial', 'pending', 'overdue'].includes(f.status)
    ? f.status
    : remaining === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'pending'
  return {
    ...f,
    id,
    _id: id,
    totalAmount,
    paidAmount,
    discountAmount,
    fineAmount,
    balanceDue: Number.isFinite(balanceDue) ? Math.max(0, balanceDue) : remaining,
    dueDate: typeof f.dueDate === 'string' ? f.dueDate : '',
    status,
    payments: Array.isArray(f.payments) ? f.payments : [],
  }
}

function recordToForm(f: FeeRecord): FeeForm {
  return {
    student: studentId(f),
    class: classId(f),
    session: f.session,
    feeType: f.feeType,
    totalAmount: String(f.totalAmount),
    paidAmount: String(f.paidAmount),
    discountAmount: String(f.discountAmount),
    fineAmount: String(f.fineAmount),
    dueDate: f.dueDate ? f.dueDate.slice(0, 10) : '',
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

function printPaymentReceipt(payment: PaymentRecord) {
  const receiptWindow = window.open('', '_blank', 'width=800,height=700')
  if (!receiptWindow) {
    window.alert('Allow pop-ups to print the payment receipt.')
    return
  }
  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character] ?? character))
  const student = payment.student?.name ?? 'Student'
  const issuedOn = payment.paidOn ? new Date(payment.paidOn).toLocaleDateString('en-IN') : '—'
  receiptWindow.onload = () => receiptWindow.print()
  receiptWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Payment Receipt</title><style>
    body{font-family:Arial,sans-serif;color:#172033;padding:36px}.receipt{max-width:680px;margin:auto;border:2px solid #1e3a5f;border-radius:12px;padding:32px}
    h1{margin:0;color:#1e3a5f;font-size:24px}.muted{color:#64748b}.top{display:flex;justify-content:space-between;gap:24px;border-bottom:1px solid #dbe3ee;padding-bottom:20px}
    .amount{font-size:24px;font-weight:700;color:#047857}.row{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid #e2e8f0}
    .label{color:#64748b}.thanks{text-align:center;margin-top:28px;color:#64748b;font-size:13px}@media print{body{padding:0}.receipt{border-radius:0}}
  </style></head><body><main class="receipt"><header class="top"><div><h1>Payment Receipt</h1><p class="muted">School fee payment confirmation</p></div><div><strong>Receipt No.</strong><br>${escapeHtml(payment.receiptNo || 'Not assigned')}<br><span class="muted">${escapeHtml(issuedOn)}</span></div></header>
  <div class="row"><span class="label">Received from</span><strong>${escapeHtml(student)}</strong></div>
  <div class="row"><span class="label">Student / Class</span><strong>${escapeHtml(payment.student?.rollNumber || '—')} / ${escapeHtml(payment.class?.name || '—')}</strong></div>
  <div class="row"><span class="label">Fee category</span><strong>${escapeHtml(payment.feeType || 'Fee')}</strong></div>
  <div class="row"><span class="label">Academic session</span><strong>${escapeHtml(payment.session || '—')}</strong></div>
  <div class="row"><span class="label">Payment method</span><strong>${escapeHtml(payment.method || '—')}</strong></div>
  <div class="row"><span class="label">Amount received</span><strong class="amount">₹${Number(payment.amount || 0).toLocaleString('en-IN')}</strong></div>
  ${payment.remarks ? `<div class="row"><span class="label">Remarks</span><strong>${escapeHtml(payment.remarks)}</strong></div>` : ''}
  <p class="thanks">Thank you. Please retain this receipt for your records.</p></main></body></html>`)
  receiptWindow.document.close()
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 12.5, fontWeight: 600,
  color: '#374151', marginBottom: 5,
}
const dialogStyle: React.CSSProperties = {
  position: 'fixed', top: '50%', left: '50%',
  transform: 'translate(-50%,-50%)',
  background: '#fff', borderRadius: 18,
  padding: '28px 28px 24px', width: '100%', maxWidth: 520,
  boxShadow: '0 32px 72px rgba(0,0,0,0.2)', zIndex: 1001,
  maxHeight: '90vh', overflowY: 'auto',
}

interface ModalHeaderProps {
  icon: string; title: string; subtitle: string
  onClose: () => void; accentBg?: string
}

function ModalHeader({ icon, title, subtitle, onClose, accentBg = '#e0e7ff' }: ModalHeaderProps) {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <div style={{ background: accentBg, borderRadius: 8, padding: '6px 8px', fontSize: 18, lineHeight: 1 }}>{icon}</div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1e3a5f', margin: 0 }}>{title}</h2>
          </div>
          <p style={{ fontSize: 12.5, color: '#64748b', margin: 0, paddingLeft: 2 }}>{subtitle}</p>
        </div>
        <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex', marginLeft: 12, flexShrink: 0 }}>
          <X size={17} color="#64748b" />
        </button>
      </div>
      <div style={{ borderTop: '1px solid #f1f5f9', marginBottom: 20 }} />
    </>
  )
}
interface ModalFooterProps {
  onCancel: () => void; onConfirm: () => void
  confirmLabel: string; confirmIcon: React.ReactNode
  confirmColor: string; loading?: boolean
}

function ModalFooter({ onCancel, onConfirm, confirmLabel, confirmIcon, confirmColor, loading }: ModalFooterProps) {
  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
      <button className="btn btn-outline" style={{ flex: 1 }} onClick={onCancel} disabled={loading}>Cancel</button>
      <button
        onClick={onConfirm} disabled={loading}
        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: confirmColor, color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
      >
        {loading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : confirmIcon}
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

export function FeesManagementPage({ view = 'records' }: { view?: FeeView }) {
  const [fees, setFees] = useState<FeeRecord[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [structures, setStructures] = useState<FeeStructure[]>([])
  const [categories, setCategories] = useState<FeeCategory[]>([])
  const [paymentHistory, setPaymentHistory] = useState<PaymentRecord[]>([])
  const [financeRows, setFinanceRows] = useState<FinanceTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [dropdownLoading, setDropdownLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [feeMonth, setFeeMonth] = useState('')
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selected, setSelected] = useState<FeeRecord | null>(null)
  const [form, setForm] = useState<FeeForm>(EMPTY_FORM)
  const [paymentForm, setPaymentForm] = useState<PaymentForm>(EMPTY_PAYMENT)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [payingFeeIds, setPayingFeeIds] = useState<Set<string>>(new Set())
  const [structureForm, setStructureForm] = useState({ class: '', session: new Date().getFullYear().toString(), feeType: 'tuition', amount: '', frequency: 'monthly' as FeeFrequency, dueDay: '10', description: '' })
  const [editingStructureId, setEditingStructureId] = useState('')
  const [billingPeriod, setBillingPeriod] = useState(new Date().toISOString().slice(0, 7))
  const [categoryName, setCategoryName] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [financeForm, setFinanceForm] = useState<FinanceForm>(EMPTY_FINANCE_FORM)
  const [editingFinanceId, setEditingFinanceId] = useState('')
  const [sendingReminders, setSendingReminders] = useState(false)
  const [actionMessage, setActionMessage] = useState('')
  const [expandedFeeId, setExpandedFeeId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const fetchFees = useCallback(async () => {
    setLoading(true)
    setApiError('')
    try {
      const firstPage = await apiRequest<{ data?: FeeRecordResponse[]; pages?: number }>('/fees?page=1&limit=100')
      if (!Array.isArray(firstPage.data)) throw new Error('The server returned an invalid fee list.')
      const additionalPageCount = typeof firstPage.pages === 'number' && Number.isFinite(firstPage.pages)
        ? Math.max(0, Math.floor(firstPage.pages) - 1)
        : 0
      const pages = await Promise.all(
        Array.from({ length: additionalPageCount }, (_, index) =>
          apiRequest<{ data?: FeeRecordResponse[] }>(`/fees?page=${index + 2}&limit=100`)
        )
      )
      if (pages.some((page) => !Array.isArray(page.data))) {
        throw new Error('The server returned an invalid fee list.')
      }
      setFees([...firstPage.data, ...pages.flatMap((page) => page.data ?? [])].map(normalizeFeeRecord))
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to load fee records.')
    } finally {
      setLoading(false)
    }
  }, [])
  const fetchDropdownData = useCallback(async () => {
    setDropdownLoading(true)
    try {
      const [firstPage, classResponse, categoryResponse] = await Promise.all([
        apiRequest<{ data?: Student[]; pages?: number }>('/students?page=1&limit=100'),
        apiRequest<{ data?: Class[] }>('/classes'),
        apiRequest<{ data?: FeeCategory[] }>('/fee-management/categories'),
      ])
      if (!Array.isArray(firstPage.data) || !Array.isArray(classResponse.data) || !Array.isArray(categoryResponse.data)) {
        throw new Error('The server returned invalid student, class, or category data.')
      }
      setCategories(categoryResponse.data)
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

  useEffect(() => { fetchFees() }, [fetchFees])

  const fetchStructures = useCallback(async () => {
    try {
      const [structureResponse, categoryResponse] = await Promise.all([
        apiRequest<{ data?: FeeStructure[] }>('/fee-management/structures'),
        apiRequest<{ data?: FeeCategory[] }>('/fee-management/categories'),
      ])
      if (!Array.isArray(structureResponse.data) || !Array.isArray(categoryResponse.data)) throw new Error('The server returned invalid fee setup data.')
      setStructures(structureResponse.data)
      setCategories(categoryResponse.data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to load fee structures and categories.')
    }
  }, [])

  const fetchPaymentHistory = useCallback(async () => {
    try {
      const response = await apiRequest<{ data?: PaymentRecord[] }>('/fees/history')
      if (!Array.isArray(response.data)) throw new Error('The server returned invalid payment history.')
      setPaymentHistory(response.data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to load payment history.')
    }
  }, [])

  const fetchFinanceRows = useCallback(async () => {
    try {
      const response = await apiRequest<{ data?: FinanceTransaction[] }>('/finance')
      if (!Array.isArray(response.data)) throw new Error('The server returned invalid financial entries.')
      setFinanceRows(response.data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to load income and expense entries.')
    }
  }, [])

  useEffect(() => {
    if (view === 'structure') {
      fetchStructures()
      fetchDropdownData()
    }
    if (view === 'history') fetchPaymentHistory()
    if (view === 'finance' || view === 'reports') fetchFinanceRows()
  }, [view, fetchStructures, fetchPaymentHistory, fetchFinanceRows])

  // Any change to the search term or status filter invalidates the
  // current page — jump back to page 1 so the user isn't stranded on
  // an out-of-range page with zero visible rows.
  useEffect(() => { setPage(1) }, [search, filter, feeMonth])

  const total = fees.reduce((a, f) => a + f.totalAmount, 0)
  const collected = fees.reduce((a, f) => a + f.paidAmount, 0)
  const pending = fees.reduce((a, f) => a + f.balanceDue, 0)
  const collPct = total > 0 ? Math.round((collected / total) * 100) : 0

  const filtered = fees.filter((f) => {
    const query = search.trim().toLowerCase()
    const matchSearch = !query || [studentName(f), className(f), f.feeType, f.session]
      .some((value) => value.toLowerCase().includes(query))
    const matchFilter = filter === 'All' || f.status === filter
    const matchMonth = !feeMonth || f.dueDate.slice(0, 7) === feeMonth
    const matchView = view !== 'dues' && view !== 'collect' || f.balanceDue > 0
    return matchSearch && matchFilter && matchMonth && matchView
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

  const openPayment = (f: FeeRecord) => {
    setSelected(f)
    setPaymentForm({ ...EMPTY_PAYMENT, amount: String(f.balanceDue) })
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

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((prev) => {
      const next = { ...prev, [name]: value }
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
    const tot = Number(totalAmount)
    const paid = Number(paidAmount || '0')
    const disc = Number(discountAmount || '0')
    const fine = Number(fineAmount || '0')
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
      setFormError(err instanceof Error ? err.message : 'Failed to create fee record.')
    } finally {
      setSubmitting(false)
    }
  }

const handleEdit = async () => {
  const payload = buildPayload()   // was buildPayload(false)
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
    if (updated.paidAmount !== payload.paidAmount) {
      setFormError('Saved, but the server did not change the paid amount. The backend update route needs to allow it.')
      return
    }
    closeModal()
  } catch (err: unknown) {
    setFormError(err instanceof Error ? err.message : 'Failed to update fee record.')
  } finally {
    setSubmitting(false)
  }
}

  const handleDelete = async () => {
    if (!selected) return
    if (hasPaymentHistory(selected)) {
      setFormError('This fee has payment history and cannot be deleted. Keep it to preserve the accounting trail.')
      return
    }
    setSubmitting(true)
    try {
      await apiRequest(`/fees/${encodeURIComponent(selected._id)}`, { method: 'DELETE' })
      setFees((prev) => prev.filter((f) => f._id !== selected._id))
      closeModal()
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to delete fee record.')
    } finally {
      setSubmitting(false)
    }
  }

  const handlePayment = async () => {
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
        headers: { 'Content-Type': 'application/json' },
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
      setFormError(err instanceof Error ? err.message : 'Failed to record payment.')
    } finally {
      setPayingFeeIds((ids) => {
        const next = new Set(ids)
        next.delete(fee._id)
        return next
      })
    }
  }

  const saveStructure = async () => {
    const amount = Number(structureForm.amount)
    if (!structureForm.class || !structureForm.session.trim() || !structureForm.feeType.trim() || !Number.isFinite(amount) || amount <= 0) {
      setFormError('Choose a class and category, enter a session and a positive amount.')
      return
    }
    setSubmitting(true)
    setFormError('')
    try {
      const path = editingStructureId
        ? `/fee-management/structures/${encodeURIComponent(editingStructureId)}`
        : '/fee-management/structures'
      const response = await apiRequest<{ data?: FeeStructure }>(path, {
        method: editingStructureId ? 'PUT' : 'POST',
        body: JSON.stringify({ ...structureForm, amount, dueDay: Number(structureForm.dueDay) }),
      })
      if (!response.data) throw new Error('The server did not return the saved fee structure.')
      setStructures((prev) => editingStructureId
        ? prev.map((item) => item._id === response.data?._id ? response.data! : item)
        : [response.data!, ...prev])
      setStructureForm({ class: '', session: new Date().getFullYear().toString(), feeType: 'tuition', amount: '', frequency: 'monthly', dueDay: '10', description: '' })
      setEditingStructureId('')
      setActionMessage('Fee structure saved.')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save fee structure.')
    } finally {
      setSubmitting(false)
    }
  }

  const removeStructure = async (structure: FeeStructure) => {
    if (!window.confirm(`Delete the ${structure.feeType} structure? Existing fee records are not affected.`)) return
    try {
      await apiRequest(`/fee-management/structures/${encodeURIComponent(structure._id)}`, { method: 'DELETE' })
      setStructures((prev) => prev.filter((item) => item._id !== structure._id))
      setActionMessage('Fee structure deleted.')
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete fee structure.')
    }
  }

  const generateFromStructure = async (structure: FeeStructure) => {
    if (!window.confirm(`Generate ${billingPeriod} ${structure.feeType} bills for all students in this class? Existing bills for the same period will be skipped.`)) return
    setSubmitting(true)
    setApiError('')
    try {
      const result = await apiRequest<{ message?: string }>(`/fee-management/structures/${encodeURIComponent(structure._id)}/generate`, {
        method: 'POST',
        body: JSON.stringify({ billingPeriod }),
      })
      setActionMessage(result.message ?? 'Fee records generated.')
      await fetchFees()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to generate monthly fees.')
    } finally {
      setSubmitting(false)
    }
  }

  const addCategory = async () => {
    if (!categoryName.trim()) return
    setCategoryError('')
    try {
      const response = await apiRequest<{ data?: { _id: string; name: string } }>('/fee-management/categories', {
        method: 'POST',
        body: JSON.stringify({ name: categoryName.trim() }),
      })
      if (!response.data) throw new Error('The server did not return the new category.')
      const savedCategory = response.data
      setCategories((prev) => [...prev.filter((item) => item.name.toLowerCase() !== savedCategory.name.toLowerCase()), {
        id: savedCategory._id, name: savedCategory.name, isDefault: false,
      }])
      setCategoryName('')
      setActionMessage('Custom fee category added.')
    } catch (err) {
      setCategoryError(err instanceof Error ? err.message : 'Failed to add fee category.')
    }
  }

  const deleteCategory = async (category: FeeCategory) => {
    if (category.isDefault || !window.confirm(`Delete custom category "${category.name}"?`)) return
    try {
      await apiRequest(`/fee-management/categories/${encodeURIComponent(category.id)}`, { method: 'DELETE' })
      setCategories((prev) => prev.filter((item) => item.id !== category.id))
      setActionMessage('Custom fee category deleted.')
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete fee category.')
    }
  }

  const saveFinanceEntry = async () => {
    const amount = Number(financeForm.amount)
    if (!financeForm.description.trim() || !financeForm.category.trim() || !Number.isFinite(amount) || amount <= 0 || !financeForm.date) {
      setFormError('Enter a description, category, valid date, and positive amount.')
      return
    }
    setSubmitting(true)
    setFormError('')
    try {
      const path = editingFinanceId ? `/finance/${encodeURIComponent(editingFinanceId)}` : '/finance'
      const response = await apiRequest<{ data?: FinanceTransaction }>(path, {
        method: editingFinanceId ? 'PUT' : 'POST',
        body: JSON.stringify({ ...financeForm, amount }),
      })
      if (!response.data) throw new Error('The server did not return the saved finance entry.')
      setFinanceRows((prev) => editingFinanceId
        ? prev.map((row) => row._id === response.data?._id ? response.data! : row)
        : [response.data!, ...prev])
      setFinanceForm(EMPTY_FINANCE_FORM)
      setEditingFinanceId('')
      setActionMessage('Financial entry saved.')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save financial entry.')
    } finally {
      setSubmitting(false)
    }
  }

  const deleteFinanceEntry = async (entry: FinanceTransaction) => {
    if (!window.confirm(`Delete ${entry.type} entry "${entry.description}"?`)) return
    try {
      await apiRequest(`/finance/${encodeURIComponent(entry._id)}`, { method: 'DELETE' })
      setFinanceRows((prev) => prev.filter((row) => row._id !== entry._id))
      setActionMessage('Financial entry deleted.')
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete financial entry.')
    }
  }

  const sendFeeReminders = async () => {
    setSendingReminders(true)
    setApiError('')
    setActionMessage('')
    try {
      const response = await apiRequest<{ message?: string }>('/fees/send-reminders', { method: 'POST' })
      setActionMessage(response.message ?? 'Fee reminders sent.')
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to send fee reminders.')
    } finally {
      setSendingReminders(false)
    }
  }

  const startEditingStructure = (structure: FeeStructure) => {
    setEditingStructureId(structure._id)
    setStructureForm({
      class: typeof structure.class === 'string' ? structure.class : structure.class?._id ?? '',
      session: structure.session,
      feeType: structure.feeType,
      amount: String(structure.amount),
      frequency: structure.frequency,
      dueDay: String(structure.dueDay),
      description: structure.description ?? '',
    })
  }

  const startEditingFinance = (entry: FinanceTransaction) => {
    setEditingFinanceId(entry._id)
    setFinanceForm({
      type: entry.type,
      description: entry.description,
      category: entry.category,
      amount: String(entry.amount),
      date: entry.date.slice(0, 10),
      method: entry.method,
      reference: entry.reference ?? '',
      notes: entry.notes ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pageTitle: Record<FeeView, string> = {
    records: 'Fee Management',
    structure: 'Fee Structure',
    collect: 'Collect Fee',
    advance: 'Advance Fee',
    dues: 'Due & Defaulters',
    reports: 'Fee Reports',
    history: 'Payment History & Receipts',
    finance: 'Income & Expense Management',
  }
  const pageSubtitle: Record<FeeView, string> = {
    records: 'Manage fee records, payments, and balances.',
    structure: 'Review assigned fees by class, session, and fee type.',
    collect: 'Record full or partial payments against outstanding fees.',
    advance: 'Create a fee record with an upfront payment.',
    dues: 'Review outstanding balances and overdue fee records.',
    reports: 'Review collection totals and export a fee report.',
    history: 'Search recorded payments and print receipts for each transaction.',
    finance: 'Record school income and expenses and review the current cash flow.',
  }
  const downloadCsv = () => {
    const rows = [
      ['Entry type', 'Student / description', 'Class / category', 'Session', 'Fee type', 'Total / amount', 'Paid', 'Balance due', 'Status / transaction type', 'Date'],
      ...filtered.map((f) => ['Fee', studentName(f), className(f), f.session, f.feeType, f.totalAmount, f.paidAmount, f.balanceDue, f.status, f.dueDate]),
      ...financeRows.map((entry) => [entry.type, entry.description, entry.category, '', '', entry.amount, '', '', '', entry.date]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `fee-report-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }
  const selectedStudentName = students.find((s) => s._id === form.student)?.name ?? ''
  const selectedClassName = classes.find((c) => c._id === form.class)?.name ?? ''
  const availableFeeTypes = FEE_TYPES.concat(
    categories.map((category) => category.name.toLowerCase())
      .filter((category, index, all) => all.indexOf(category) === index && !FEE_TYPES.includes(category))
  )

  const renderForm = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <label style={labelStyle}>
          Student <span style={{ color: '#dc2626' }}>*</span>
        </label>
        {dropdownLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: 8, color: '#94a3b8', fontSize: 13 }}>
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Loading students…
          </div>
        ) : students.length > 0 ? (
          <select
            className="form-control"
            name="student"
            value={form.student}
            onChange={handleFormChange}
            style={{ width: '100%' }}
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
                {classDisplayName(c, true)}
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
            {availableFeeTypes.map((t) => (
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
          <input
            className="form-control"
            name="paidAmount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={form.paidAmount}
            onChange={handleFormChange}
            style={{ width: '100%' }}
          />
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
              parseFloat(form.totalAmount || '0')
              - parseFloat(form.paidAmount || '0')
              - parseFloat(form.discountAmount || '0')
              + parseFloat(form.fineAmount || '0')
            ).toLocaleString()}
          </strong></span>
        </div>
      )}
      {formError && (
        <div style={{ background: '#fee2e2', color: '#dc2626', padding: '9px 13px', borderRadius: 8, fontSize: 12.5, fontWeight: 500 }}>
          ⚠️ {formError}
        </div>
      )}
    </div>
  )
  return (
    <AppLayout title={pageTitle[view]} subtitle={pageSubtitle[view]}>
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
            <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add advance payment</button>
          </div>
        )}
        {apiError && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 16px', borderRadius: 10, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
            <span>⚠️ {apiError}</span>
            <button onClick={() => setApiError('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontWeight: 700, fontSize: 16 }}>×</button>
          </div>
        )}
        {actionMessage && <div className="fee-info-banner" role="status">{actionMessage}<button className="btn btn-outline btn-sm" onClick={() => setActionMessage('')}>Dismiss</button></div>}
        <div className="fee-stats-grid">
          {[
            { label: 'Total Fees', value: `₹${total.toLocaleString()}`, color: '#1e3a5f', bg: '#e0e7ff', icon: '💼' },
            { label: 'Collected', value: `₹${collected.toLocaleString()}`, color: '#059669', bg: '#d1fae5', icon: '✅' },
            { label: 'Pending', value: `₹${pending.toLocaleString()}`, color: '#d97706', bg: '#fef3c7', icon: '⏳' },
            { label: 'Collection %', value: `${collPct}%`, color: '#7c3aed', bg: '#ede9fe', icon: '📊' },
          ].map((s, i) => (
            <div key={i} style={{ background: s.bg, borderRadius: 12, padding: 18 }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontFamily: 'Syne, sans-serif' }}>{s.value}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>{s.label}</div>
            </div>
          ))}
        </div>
        {view === 'structure' && (
          <div className="space-y-4">
            <section className="card fee-report-card">
              <div className="fee-card-heading"><h2>{editingStructureId ? 'Edit fee structure' : 'Create fee structure'}</h2><span>Reusable charges for a class and academic session</span></div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="fee-form-label">Class
                  <select className="form-control" value={structureForm.class} onChange={(e) => setStructureForm((prev) => ({ ...prev, class: e.target.value }))}>
                    <option value="">Select class</option>{classes.map((cls) => <option key={cls._id} value={cls._id}>{classDisplayName(cls, true)}</option>)}
                  </select>
                </label>
                <label className="fee-form-label">Academic session
                  <input className="form-control" value={structureForm.session} onChange={(e) => setStructureForm((prev) => ({ ...prev, session: e.target.value }))} placeholder="e.g. 2026-27" />
                </label>
                <label className="fee-form-label">Fee category
                  <select className="form-control" value={structureForm.feeType} onChange={(e) => setStructureForm((prev) => ({ ...prev, feeType: e.target.value }))}>
                    {availableFeeTypes.map((category) => <option key={category} value={category}>{category.replace(/(^\w|\s\w)/g, (letter: string) => letter.toUpperCase())}</option>)}
                  </select>
                </label>
                <label className="fee-form-label">Amount (₹)
                  <input className="form-control" type="number" min="0.01" step="0.01" value={structureForm.amount} onChange={(e) => setStructureForm((prev) => ({ ...prev, amount: e.target.value }))} placeholder="0.00" />
                </label>
                <label className="fee-form-label">Billing frequency
                  <select className="form-control" value={structureForm.frequency} onChange={(e) => setStructureForm((prev) => ({ ...prev, frequency: e.target.value as FeeFrequency }))}>
                    <option value="monthly">Monthly</option><option value="annual">Annual</option><option value="one-time">One-time</option>
                  </select>
                </label>
                <label className="fee-form-label">Due day (1–28)
                  <input className="form-control" type="number" min="1" max="28" value={structureForm.dueDay} onChange={(e) => setStructureForm((prev) => ({ ...prev, dueDay: e.target.value }))} />
                </label>
                <label className="fee-form-label sm:col-span-2">Description
                  <input className="form-control" maxLength={300} value={structureForm.description} onChange={(e) => setStructureForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Optional details for this charge" />
                </label>
              </div>
              {formError && <p className="mx-4 mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{formError}</p>}
              <div className="flex flex-wrap gap-2 px-4 pb-4">
                <button className="btn btn-primary" onClick={saveStructure} disabled={submitting}><Save size={15} />{submitting ? 'Saving…' : editingStructureId ? 'Save changes' : 'Save structure'}</button>
                {editingStructureId && <button className="btn btn-outline" onClick={() => { setEditingStructureId(''); setStructureForm({ class: '', session: new Date().getFullYear().toString(), feeType: 'tuition', amount: '', frequency: 'monthly', dueDay: '10', description: '' }); setFormError('') }}>Cancel edit</button>}
              </div>
            </section>
            <section className="card fee-report-card">
              <div className="fee-card-heading"><div><h2>Custom fee categories</h2><span>Create additional fee labels such as activity or lab fees</span></div></div>
              <div className="flex flex-col gap-3 p-4 sm:flex-row">
                <input className="form-control sm:max-w-sm" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} maxLength={80} placeholder="New category name" aria-label="New fee category" />
                <button className="btn btn-outline" onClick={addCategory} disabled={!categoryName.trim()}><Plus size={15} /> Add category</button>
              </div>
              {categoryError && <p className="mx-4 mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{categoryError}</p>}
              <div className="flex flex-wrap gap-2 px-4 pb-4">{categories.map((category) => <span key={category.id} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm capitalize text-slate-700">{category.name}{!category.isDefault && <button onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name} category`} className="text-rose-600 hover:text-rose-800"><X size={14} /></button>}</span>)}</div>
            </section>
            <section className="card fee-report-card">
              <div className="fee-card-heading flex-col items-start sm:flex-row sm:items-center"><div><h2>Fee structures</h2><span>{structures.length} configured charges</span></div><label className="fee-form-label flex items-center gap-2">Billing month<input className="form-control" type="month" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} /></label></div>
              <div className="table-wrap"><table>
                <thead><tr><th>Class</th><th>Session</th><th>Category</th><th>Frequency</th><th>Amount</th><th>Due day</th><th>Actions</th></tr></thead>
                <tbody>{structures.length ? structures.map((structure) => <tr key={structure._id}>
                  <td>{typeof structure.class === 'string' ? 'Class' : structure.class?.name ?? '—'}</td><td>{structure.session}</td><td className="capitalize">{structure.feeType}</td><td className="capitalize">{structure.frequency}</td><td>₹{structure.amount.toLocaleString('en-IN')}</td><td>{structure.dueDay}</td>
                  <td><div className="flex flex-wrap gap-2"><button className="btn btn-sm btn-outline" onClick={() => generateFromStructure(structure)} disabled={submitting}><Plus size={13} /> Generate bills</button><button className="btn btn-sm btn-outline" onClick={() => startEditingStructure(structure)}><Pencil size={13} /> Edit</button><button className="btn btn-sm btn-outline text-rose-700" onClick={() => removeStructure(structure)}><Trash2 size={13} /> Delete</button></div></td>
                </tr>) : <tr><td colSpan={7} className="fee-empty-cell">No structures created yet. Create one above to set class-level monthly, annual, or one-time fees.</td></tr>}</tbody>
              </table></div>
            </section>
          </div>
        )}
        {view === 'history' && (
          <section className="card fee-report-card">
            <div className="fee-card-heading"><h2>Payment transactions</h2><span>{paymentHistory.length} payments</span></div>
            <div className="table-wrap"><table>
              <thead><tr><th>Date</th><th>Receipt</th><th>Student</th><th>Class</th><th>Category</th><th>Method</th><th>Remarks</th><th>Amount</th><th>Receipt action</th></tr></thead>
              <tbody>{paymentHistory.length ? paymentHistory.map((payment, index) => <tr key={payment._id ?? `${payment.feeId}-${payment.paidOn}-${index}`}>
                <td>{payment.paidOn ? new Date(payment.paidOn).toLocaleDateString('en-IN') : '—'}</td><td>{payment.receiptNo || '—'}</td><td>{payment.student?.name || '—'}</td><td>{payment.class?.name || '—'}</td><td className="capitalize">{payment.feeType || '—'}</td><td className="capitalize">{payment.method || '—'}</td><td>{payment.remarks || '—'}</td><td className="font-semibold text-emerald-700">₹{Number(payment.amount || 0).toLocaleString('en-IN')}</td><td><button className="btn btn-sm btn-outline" onClick={() => printPaymentReceipt(payment)}><Receipt size={14} /> Print receipt</button></td>
              </tr>) : <tr><td colSpan={9} className="fee-empty-cell">No payment history is available.</td></tr>}</tbody>
            </table></div>
          </section>
        )}
        {view === 'finance' && (
          <div className="space-y-4">
            <section className="card fee-report-card">
              <div className="fee-card-heading"><h2>{editingFinanceId ? 'Edit finance entry' : 'Record income or expense'}</h2></div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="fee-form-label">Entry type<select className="form-control" value={financeForm.type} onChange={(e) => setFinanceForm((prev) => ({ ...prev, type: e.target.value as FinanceType }))}><option value="income">Income</option><option value="expense">Expense</option></select></label>
                <label className="fee-form-label">Description<input className="form-control" value={financeForm.description} onChange={(e) => setFinanceForm((prev) => ({ ...prev, description: e.target.value }))} maxLength={160} placeholder="e.g. Stationery purchase" /></label>
                <label className="fee-form-label">Category<input className="form-control" value={financeForm.category} onChange={(e) => setFinanceForm((prev) => ({ ...prev, category: e.target.value }))} maxLength={80} placeholder="e.g. Supplies" /></label>
                <label className="fee-form-label">Amount (₹)<input className="form-control" type="number" min="0.01" step="0.01" value={financeForm.amount} onChange={(e) => setFinanceForm((prev) => ({ ...prev, amount: e.target.value }))} /></label>
                <label className="fee-form-label">Date<input className="form-control" type="date" value={financeForm.date} onChange={(e) => setFinanceForm((prev) => ({ ...prev, date: e.target.value }))} /></label>
                <label className="fee-form-label">Payment method<select className="form-control" value={financeForm.method} onChange={(e) => setFinanceForm((prev) => ({ ...prev, method: e.target.value }))}><option value="cash">Cash</option><option value="online">Online / UPI (record only)</option><option value="cheque">Cheque</option><option value="dd">Demand draft</option><option value="bank-transfer">Bank transfer</option></select></label>
                <label className="fee-form-label">Reference<input className="form-control" value={financeForm.reference} onChange={(e) => setFinanceForm((prev) => ({ ...prev, reference: e.target.value }))} maxLength={100} placeholder="Optional reference" /></label>
                <label className="fee-form-label">Notes<input className="form-control" value={financeForm.notes} onChange={(e) => setFinanceForm((prev) => ({ ...prev, notes: e.target.value }))} maxLength={500} placeholder="Optional notes" /></label>
              </div>
              {formError && <p className="mx-4 mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{formError}</p>}
              <div className="flex gap-2 px-4 pb-4"><button className="btn btn-primary" onClick={saveFinanceEntry} disabled={submitting}><Plus size={15} />{submitting ? 'Saving…' : editingFinanceId ? 'Save changes' : 'Add entry'}</button>{editingFinanceId && <button className="btn btn-outline" onClick={() => { setEditingFinanceId(''); setFinanceForm(EMPTY_FINANCE_FORM) }}>Cancel edit</button>}</div>
            </section>
            <section className="card fee-report-card">
              <div className="fee-stats-grid p-4">
                <div className="fee-readonly-stat"><span>Income</span><strong>₹{financeRows.filter((row) => row.type === 'income').reduce((sum, row) => sum + row.amount, 0).toLocaleString('en-IN')}</strong></div>
                <div className="fee-readonly-stat"><span>Expenses</span><strong>₹{financeRows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + row.amount, 0).toLocaleString('en-IN')}</strong></div>
                <div className="fee-readonly-stat"><span>Net balance</span><strong>₹{(financeRows.filter((row) => row.type === 'income').reduce((sum, row) => sum + row.amount, 0) - financeRows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + row.amount, 0)).toLocaleString('en-IN')}</strong></div>
              </div>
              <div className="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Category</th><th>Method</th><th>Reference</th><th>Amount</th><th>Actions</th></tr></thead>
                <tbody>{financeRows.length ? financeRows.map((entry) => <tr key={entry._id}><td>{new Date(entry.date).toLocaleDateString('en-IN')}</td><td className="capitalize">{entry.type}</td><td>{entry.description}</td><td>{entry.category}</td><td className="capitalize">{entry.method}</td><td>{entry.reference || '—'}</td><td className={entry.type === 'income' ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>{entry.type === 'income' ? '+' : '−'}₹{entry.amount.toLocaleString('en-IN')}</td><td><div className="flex gap-2"><button className="btn btn-sm btn-outline" onClick={() => startEditingFinance(entry)}><Pencil size={13} /> Edit</button><button className="btn btn-sm btn-outline text-rose-700" onClick={() => deleteFinanceEntry(entry)}><Trash2 size={13} /> Delete</button></div></td></tr>) : <tr><td colSpan={8} className="fee-empty-cell">No income or expense records. Add the first entry above.</td></tr>}</tbody>
              </table></div>
            </section>
          </div>
        )}
        {view === 'reports' && (
          <div className="card fee-report-card">
            <div className="fee-card-heading"><h2>Collection report</h2><span>{fees.length} records</span></div>
            <div className="fee-report-grid">
              {(['paid', 'partial', 'pending', 'overdue'] as FeeStatus[]).map((status) => {
                const rows = fees.filter((fee) => fee.status === status)
                return <div key={status} className="fee-report-stat"><span className={`badge badge-${STATUS_COLOR[status]}`}>{status}</span><strong>{rows.length}</strong><small>₹{rows.reduce((sum, fee) => sum + fee.balanceDue, 0).toLocaleString('en-IN')} outstanding</small></div>
              })}
            </div>
            <div className="fee-report-grid">
              {[
                { label: 'Other income', value: financeRows.filter((row) => row.type === 'income').reduce((sum, row) => sum + row.amount, 0) },
                { label: 'Expenses', value: financeRows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + row.amount, 0) },
              ].map((item) => <div key={item.label} className="fee-report-stat"><span>{item.label}</span><strong>₹{item.value.toLocaleString('en-IN')}</strong><small>Recorded finance entries</small></div>)}
            </div>
            <div className="fee-report-footnote">Amounts are calculated from the fee records currently returned by the fee API.</div>
          </div>
        )}
        {(['records', 'collect', 'advance', 'dues', 'reports'] as FeeView[]).includes(view) && <>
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
            {(['records', 'collect', 'dues'] as FeeView[]).includes(view) && <label className="fee-month-filter">Due month<input className="form-control" type="month" value={feeMonth} onChange={(e) => setFeeMonth(e.target.value)} /></label>}
            <button className="btn btn-outline btn-sm" onClick={fetchFees} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              🔄 Refresh
            </button>
            {view === 'dues' && <button className="btn btn-outline btn-sm" onClick={sendFeeReminders} disabled={sendingReminders}><Bell size={14} />{sendingReminders ? 'Sending reminders…' : 'Send due reminders'}</button>}
            {view === 'reports' && <button className="btn btn-outline btn-sm fee-export-button" onClick={downloadCsv}><Download size={14} /> Export CSV</button>}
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
                      <Fragment key={f._id}><tr>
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
                                <HandCoins size={13} /> Collect
                              </button>
                            ) : (
                              <span className="fee-paid-indicator"><CheckCircle size={13} /> Paid</span>
                            )}
                            <button className="btn btn-sm fee-action fee-action-edit" onClick={() => openEdit(f)} title="Edit fee record">
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              className="btn btn-sm fee-action fee-action-delete"
                              onClick={() => openDelete(f)}
                              title={hasPaymentHistory(f) ? 'Fee records with payment history cannot be deleted.' : 'Delete fee record'}
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                            {f.payments?.length ? <button className="btn btn-sm fee-action fee-action-edit" onClick={() => setExpandedFeeId((current) => current === f._id ? '' : f._id)} title="View payment history"><Receipt size={12} /> Payments</button> : null}
                          </div>
                        </td>
                      </tr>
                        {expandedFeeId === f._id && <tr><td colSpan={12} className="bg-slate-50 p-4">
                          <div className="space-y-2">{(f.payments ?? []).map((payment, index) => <div key={payment._id ?? `${payment.paidOn}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                            <span>{payment.paidOn ? new Date(payment.paidOn).toLocaleDateString('en-IN') : '—'} · {payment.method || '—'} · Receipt {payment.receiptNo || '—'}</span><strong className="text-emerald-700">₹{Number(payment.amount || 0).toLocaleString('en-IN')}</strong>
                            <button className="btn btn-sm btn-outline" onClick={() => printPaymentReceipt({ ...payment, feeType: f.feeType, session: f.session, student: typeof f.student === 'object' ? f.student : { name: studentName(f) }, class: typeof f.class === 'object' ? f.class : { name: className(f) } })}><Receipt size={13} /> Print receipt</button>
                          </div>)}</div>
                        </td></tr>}</Fragment>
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
        </>}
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
                    <label style={labelStyle}>Amount (₹) <span style={{ color: '#dc2626' }}>*</span></label>
                    <input className="form-control" type="number" min="0.01" max={selected.balanceDue} step="0.01" value={paymentForm.amount} onChange={(e) => { setPaymentForm((prev) => ({ ...prev, amount: e.target.value })); setFormError('') }} autoFocus />
                  </div>
                  <div>
                    <label style={labelStyle}>Payment method</label>
                    <select className="form-control fee-payment-method" value={paymentForm.method} onChange={(e) => setPaymentForm((prev) => ({ ...prev, method: e.target.value }))}>
                      <option value="cash">Cash</option><option value="online">Online / UPI (record only)</option><option value="cheque">Cheque</option><option value="dd">Demand draft</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Remarks</label>
                    <input className="form-control" value={paymentForm.remarks} onChange={(e) => setPaymentForm((prev) => ({ ...prev, remarks: e.target.value }))} maxLength={200} placeholder="Optional payment note" />
                  </div>
                </div>
                {formError && <div style={{ background: '#fee2e2', color: '#dc2626', padding: '9px 13px', borderRadius: 8, fontSize: 12.5, fontWeight: 500, marginTop: 14 }}>⚠️ {formError}</div>}
                <ModalFooter onCancel={closeModal} onConfirm={handlePayment} confirmLabel="Record Payment" confirmIcon={<CheckCircle size={14} />} confirmColor="#047857" loading={payingFeeIds.has(selected._id)} />
              </div>
            )}
            {modalMode === 'delete' && selected && (
              <div style={{ ...dialogStyle, maxWidth: 420 }}>
                <div style={{ textAlign: 'center', padding: '8px 0 20px' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <AlertTriangle size={26} color="#dc2626" />
                  </div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>{hasPaymentHistory(selected) ? 'Fee Record Has Payment History' : 'Delete Unpaid Fee Record?'}</h2>
                  <p style={{ fontSize: 13.5, color: '#64748b', margin: 0, lineHeight: 1.6 }}>
                    {hasPaymentHistory(selected) ? 'This fee record cannot be deleted because it has payment history. Keeping it preserves the accounting trail for ' : 'You are about to permanently delete the fee record for '}
                    <strong style={{ color: '#1e293b' }}>{studentName(selected)}</strong>{' '}
                    ({selected.feeType} — {selected.session}).{hasPaymentHistory(selected) ? '' : ' This action cannot be undone.'}
                  </p>
                </div>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
                  {[
                    { label: 'Total Amount', value: `₹${selected.totalAmount.toLocaleString()}` },
                    { label: 'Paid', value: `₹${selected.paidAmount.toLocaleString()}` },
                    { label: 'Balance Due', value: `₹${selected.balanceDue.toLocaleString()}` },
                    { label: 'Discount', value: `₹${selected.discountAmount.toLocaleString()}` },
                    { label: 'Fine', value: `₹${selected.fineAmount.toLocaleString()}` },
                    { label: 'Status', value: selected.status },
                    { label: 'Due Date', value: selected.dueDate ? new Date(selected.dueDate).toLocaleDateString('en-IN') : '—' },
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
                  {hasPaymentHistory(selected) ? (
                    <button className="btn btn-primary" style={{ flex: 1 }} onClick={closeModal}><CheckCircle size={14} /> Keep record</button>
                  ) : (
                    <button
                      onClick={handleDelete} disabled={submitting}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}
                    >
                      {submitting ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Trash2 size={14} />}
                      {submitting ? 'Deleting…' : 'Yes, Delete'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
        <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
      </div>
    </AppLayout>
  )
}

export default function FeesPage() {
  return <FeesManagementPage />
}
