'use client'
import { Fragment, useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { apiRequest } from '@/lib/api';
import { classDisplayName } from '@/lib/classes';
import Link from 'next/link';
import { Search, CheckCircle, X, Plus, Pencil, Trash2, AlertTriangle, Loader2, ChevronLeft, ChevronRight, Download, HandCoins, Receipt, Bell, Save, Wallet, Clock, TrendingUp, RefreshCw, Inbox } from 'lucide-react';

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

/* ------------------------------------------------------------------ */
/* Tailwind style tokens (presentation only)                           */
/* ------------------------------------------------------------------ */
const ui = {
  card: 'rounded-xl border border-slate-200 bg-white shadow-sm',
  input:
    'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20 disabled:cursor-not-allowed disabled:bg-slate-50',
  label: 'mb-1.5 block text-xs font-semibold text-slate-700',
  btn: 'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f]/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60',
  btnPrimary: 'bg-[#1e3a5f] text-white shadow-sm hover:bg-[#16304f]',
  btnOutline: 'border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50',
  btnSm: '!px-2.5 !py-1.5 !text-xs',
  btnDangerOutline: 'border border-rose-200 bg-white text-rose-700 shadow-sm hover:bg-rose-50',
  btnSuccessOutline: 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  th: 'whitespace-nowrap bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500',
  td: 'whitespace-nowrap px-4 py-3 text-sm text-slate-700',
  emptyCell: 'px-4 py-12 text-center text-sm text-slate-500',
  cardHeading: 'flex flex-col gap-1 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5',
}

const BADGE_TONE: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

function btn(...parts: string[]) {
  return [ui.btn, ...parts].join(' ')
}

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

/* ------------------------------------------------------------------ */
/* Small presentational components                                     */
/* ------------------------------------------------------------------ */

function Spinner({ size = 14 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" />
}

function Alert({ children, onDismiss, className = '' }: { children: React.ReactNode; onDismiss?: () => void; className?: string }) {
  return (
    <div role="alert" className={`flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ${className}`}>
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <span className="flex-1">{children}</span>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Dismiss error" className="rounded p-0.5 text-rose-600 transition hover:bg-rose-100 hover:text-rose-800">
          <X size={16} />
        </button>
      )}
    </div>
  )
}

function Notice({ children, onDismiss }: { children: React.ReactNode; onDismiss: () => void }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between">
      <span>{children}</span>
      <button className={btn(ui.btnOutline, ui.btnSm, 'self-start sm:self-auto')} onClick={onDismiss}>Dismiss</button>
    </div>
  )
}

function Field({ label, required, className = '', children }: { label: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className={ui.label}>
        {label} {required && <span className="text-rose-600">*</span>}
      </span>
      {children}
    </label>
  )
}

function StatusBadge({ status }: { status: FeeStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${BADGE_TONE[STATUS_COLOR[status]]}`}>
      {status}
    </span>
  )
}

function CardHeading({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className={ui.cardHeading}>
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200">{children}</table>
    </div>
  )
}

function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className={ui.emptyCell}>
        <div className="mx-auto flex max-w-md flex-col items-center gap-2">
          <Inbox size={26} className="text-slate-300" />
          <span className="whitespace-normal">{children}</span>
        </div>
      </td>
    </tr>
  )
}

function StatCard({ label, value, icon, tone }: { label: string; value: string; icon: React.ReactNode; tone: string }) {
  return (
    <div className={`${ui.card} flex items-center gap-4 p-4 sm:p-5`}>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${tone}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="truncate text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>
      </div>
    </div>
  )
}

function MiniStat({ label, value, hint, badge }: { label?: string; value: string | number; hint?: string; badge?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      {badge ?? <span className="text-xs font-medium text-slate-500">{label}</span>}
      <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

interface ModalHeaderProps {
  icon: React.ReactNode; title: string; subtitle: string
  onClose: () => void; accentClass?: string
}

function ModalHeader({ icon, title, subtitle, onClose, accentClass = 'bg-indigo-50 text-indigo-700' }: ModalHeaderProps) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
      <div className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accentClass}`}>{icon}</div>
        <div>
          <h2 className="text-lg font-semibold text-[#1e3a5f]">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      <button onClick={onClose} aria-label="Close dialog" className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700">
        <X size={18} />
      </button>
    </div>
  )
}
interface ModalFooterProps {
  onCancel: () => void; onConfirm: () => void
  confirmLabel: string; confirmIcon: React.ReactNode
  confirmClass: string; loading?: boolean
}

function ModalFooter({ onCancel, onConfirm, confirmLabel, confirmIcon, confirmClass, loading }: ModalFooterProps) {
  return (
    <div className="mt-6 flex gap-3">
      <button className={btn(ui.btnOutline, 'flex-1')} onClick={onCancel} disabled={loading}>Cancel</button>
      <button onClick={onConfirm} disabled={loading} className={btn(confirmClass, 'flex-1')}>
        {loading ? <Spinner /> : confirmIcon}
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

  const navBtn = 'flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-300'

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
        <span>
          {total === 0 ? 'No records' : (
            <>Showing <strong className="font-semibold text-slate-900">{start}–{end}</strong> of{' '}
              <strong className="font-semibold text-slate-900">{total}</strong></>
          )}
        </span>
        <label className="flex items-center gap-2">
          Rows per page
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-700 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-1">
          <button onClick={() => onPageChange(page - 1)} disabled={page === 1} className={navBtn} aria-label="Previous page">
            <ChevronLeft size={15} />
          </button>
          {getPageNumbers(page, totalPages).map((p, idx) =>
            p === '…' ? (
              <span key={`ellipsis-${idx}`} className="px-1 text-sm text-slate-400">…</span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
                className={`h-8 min-w-8 rounded-md border px-2 text-sm transition ${
                  p === page
                    ? 'border-[#1e3a5f] bg-[#1e3a5f] font-semibold text-white'
                    : 'border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            )
          )}
          <button onClick={() => onPageChange(page + 1)} disabled={page === totalPages} className={navBtn} aria-label="Next page">
            <ChevronRight size={15} />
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

  const incomeTotal = financeRows.filter((row) => row.type === 'income').reduce((sum, row) => sum + row.amount, 0)
  const expenseTotal = financeRows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + row.amount, 0)

  const loadingBox = (text: string) => (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
      <Spinner /> {text}
    </div>
  )

  const renderForm = () => (
    <div className="flex flex-col gap-4">
      <div>
        <span className={ui.label}>Student <span className="text-rose-600">*</span></span>
        {dropdownLoading ? loadingBox('Loading students…') : students.length > 0 ? (
          <select className={ui.input} name="student" value={form.student} onChange={handleFormChange} aria-label="Student">
            <option value="">— Select Student —</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}{s.rollNumber ? ` (${s.rollNumber})` : ''}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input className={ui.input} name="student" placeholder="Student ObjectId" value={form.student} onChange={handleFormChange} aria-label="Student ID" />
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600">
              <AlertTriangle size={12} /> Could not load student list — check console for API response shape, then enter ObjectId manually
            </p>
          </>
        )}
        {selectedStudentName && (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-emerald-600"><CheckCircle size={12} /> {selectedStudentName}</p>
        )}
      </div>
      <div>
        <span className={ui.label}>Class <span className="text-rose-600">*</span></span>
        {dropdownLoading ? loadingBox('Loading classes…') : classes.length > 0 ? (
          <select className={ui.input} name="class" value={form.class} onChange={handleFormChange} aria-label="Class">
            <option value="">— Select Class —</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {classDisplayName(c, true)}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input className={ui.input} name="class" placeholder="Class ObjectId" value={form.class} onChange={handleFormChange} aria-label="Class ID" />
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600">
              <AlertTriangle size={12} /> Could not load class list — check console for API response shape, then enter ObjectId manually
            </p>
          </>
        )}
        {selectedClassName && (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-emerald-600"><CheckCircle size={12} /> {selectedClassName}</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Session" required>
          <input className={ui.input} name="session" placeholder="e.g. 2025" value={form.session} onChange={handleFormChange} />
        </Field>
        <Field label="Fee Type" required>
          <select className={ui.input} name="feeType" value={form.feeType} onChange={handleFormChange}>
            {availableFeeTypes.map((t) => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Total Amount (₹)" required>
          <input className={ui.input} name="totalAmount" type="number" min="0" placeholder="e.g. 5000" value={form.totalAmount} onChange={handleFormChange} />
        </Field>
        <Field label="Amount Paid (₹)">
          <input className={ui.input} name="paidAmount" type="number" min="0" step="0.01" placeholder="0" value={form.paidAmount} onChange={handleFormChange} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Discount (₹)">
          <input className={ui.input} name="discountAmount" type="number" min="0" placeholder="0" value={form.discountAmount} onChange={handleFormChange} />
        </Field>
        <Field label="Fine (₹)">
          <input className={ui.input} name="fineAmount" type="number" min="0" placeholder="0" value={form.fineAmount} onChange={handleFormChange} />
        </Field>
      </div>
      <Field label="Due Date" required>
        <input className={ui.input} name="dueDate" type="date" value={form.dueDate} onChange={handleFormChange} />
      </Field>
      {form.totalAmount && (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
          <span>Balance due</span>
          <strong className="text-rose-600">
            ₹{Math.max(0,
              parseFloat(form.totalAmount || '0')
              - parseFloat(form.paidAmount || '0')
              - parseFloat(form.discountAmount || '0')
              + parseFloat(form.fineAmount || '0')
            ).toLocaleString()}
          </strong>
        </div>
      )}
      {formError && <Alert>{formError}</Alert>}
    </div>
  )

  const dialogWrap = 'w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-slate-900/5 sm:p-7'

  return (
    <AppLayout title={pageTitle[view]} subtitle={pageSubtitle[view]}>
      <div className="space-y-5">
        <nav className="-mx-1 overflow-x-auto px-1 pb-1" aria-label="Fee management sections">
          <div className="inline-flex min-w-full gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {FEE_VIEWS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                aria-current={view === item.id ? 'page' : undefined}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  view === item.id
                    ? 'bg-[#1e3a5f] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        {view === 'advance' && (
          <div className="flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl">Add a fee record and enter any amount already received in the form. The remaining balance stays available for later collection.</p>
            <button className={btn(ui.btnPrimary)} onClick={openAdd}><Plus size={15} /> Add advance payment</button>
          </div>
        )}
        {apiError && <Alert onDismiss={() => setApiError('')}>{apiError}</Alert>}
        {actionMessage && <Notice onDismiss={() => setActionMessage('')}>{actionMessage}</Notice>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Fees" value={`₹${total.toLocaleString()}`} tone="bg-indigo-50 text-[#1e3a5f]" icon={<Wallet size={20} />} />
          <StatCard label="Collected" value={`₹${collected.toLocaleString()}`} tone="bg-emerald-50 text-emerald-600" icon={<CheckCircle size={20} />} />
          <StatCard label="Pending" value={`₹${pending.toLocaleString()}`} tone="bg-amber-50 text-amber-600" icon={<Clock size={20} />} />
          <StatCard label="Collection %" value={`${collPct}%`} tone="bg-violet-50 text-violet-600" icon={<TrendingUp size={20} />} />
        </div>

        {view === 'structure' && (
          <div className="space-y-5">
            <section className={ui.card}>
              <CardHeading title={editingStructureId ? 'Edit fee structure' : 'Create fee structure'} subtitle="Reusable charges for a class and academic session" />
              <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
                <Field label="Class">
                  <select className={ui.input} value={structureForm.class} onChange={(e) => setStructureForm((prev) => ({ ...prev, class: e.target.value }))}>
                    <option value="">Select class</option>{classes.map((cls) => <option key={cls._id} value={cls._id}>{classDisplayName(cls, true)}</option>)}
                  </select>
                </Field>
                <Field label="Academic session">
                  <input className={ui.input} value={structureForm.session} onChange={(e) => setStructureForm((prev) => ({ ...prev, session: e.target.value }))} placeholder="e.g. 2026-27" />
                </Field>
                <Field label="Fee category">
                  <select className={ui.input} value={structureForm.feeType} onChange={(e) => setStructureForm((prev) => ({ ...prev, feeType: e.target.value }))}>
                    {availableFeeTypes.map((category) => <option key={category} value={category}>{category.replace(/(^\w|\s\w)/g, (letter: string) => letter.toUpperCase())}</option>)}
                  </select>
                </Field>
                <Field label="Amount (₹)">
                  <input className={ui.input} type="number" min="0.01" step="0.01" value={structureForm.amount} onChange={(e) => setStructureForm((prev) => ({ ...prev, amount: e.target.value }))} placeholder="0.00" />
                </Field>
                <Field label="Billing frequency">
                  <select className={ui.input} value={structureForm.frequency} onChange={(e) => setStructureForm((prev) => ({ ...prev, frequency: e.target.value as FeeFrequency }))}>
                    <option value="monthly">Monthly</option><option value="annual">Annual</option><option value="one-time">One-time</option>
                  </select>
                </Field>
                <Field label="Due day (1–28)">
                  <input className={ui.input} type="number" min="1" max="28" value={structureForm.dueDay} onChange={(e) => setStructureForm((prev) => ({ ...prev, dueDay: e.target.value }))} />
                </Field>
                <Field label="Description" className="sm:col-span-2">
                  <input className={ui.input} maxLength={300} value={structureForm.description} onChange={(e) => setStructureForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Optional details for this charge" />
                </Field>
              </div>
              {formError && <div className="px-4 pb-3 sm:px-5"><Alert>{formError}</Alert></div>}
              <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-4 sm:px-5">
                <button className={btn(ui.btnPrimary)} onClick={saveStructure} disabled={submitting}><Save size={15} />{submitting ? 'Saving…' : editingStructureId ? 'Save changes' : 'Save structure'}</button>
                {editingStructureId && <button className={btn(ui.btnOutline)} onClick={() => { setEditingStructureId(''); setStructureForm({ class: '', session: new Date().getFullYear().toString(), feeType: 'tuition', amount: '', frequency: 'monthly', dueDay: '10', description: '' }); setFormError('') }}>Cancel edit</button>}
              </div>
            </section>

            <section className={ui.card}>
              <CardHeading title="Custom fee categories" subtitle="Create additional fee labels such as activity or lab fees" />
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:p-5">
                <input className={`${ui.input} sm:max-w-sm`} value={categoryName} onChange={(e) => setCategoryName(e.target.value)} maxLength={80} placeholder="New category name" aria-label="New fee category" />
                <button className={btn(ui.btnOutline)} onClick={addCategory} disabled={!categoryName.trim()}><Plus size={15} /> Add category</button>
              </div>
              {categoryError && <div className="px-4 pb-3 sm:px-5"><Alert>{categoryError}</Alert></div>}
              <div className="flex flex-wrap gap-2 px-4 pb-5 sm:px-5">
                {categories.map((category) => (
                  <span key={category.id} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm capitalize text-slate-700">
                    {category.name}
                    {!category.isDefault && (
                      <button onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name} category`} className="rounded-full text-rose-600 transition hover:text-rose-800"><X size={14} /></button>
                    )}
                  </span>
                ))}
              </div>
            </section>

            <section className={ui.card}>
              <CardHeading title="Fee structures" subtitle={`${structures.length} configured charges`}>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  Billing month
                  <input className={`${ui.input} !w-auto`} type="month" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} />
                </label>
              </CardHeading>
              <TableShell>
                <thead><tr><th className={ui.th}>Class</th><th className={ui.th}>Session</th><th className={ui.th}>Category</th><th className={ui.th}>Frequency</th><th className={ui.th}>Amount</th><th className={ui.th}>Due day</th><th className={ui.th}>Actions</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {structures.length ? structures.map((structure) => (
                    <tr key={structure._id} className="transition hover:bg-slate-50/60">
                      <td className={ui.td}>{typeof structure.class === 'string' ? 'Class' : structure.class?.name ?? '—'}</td>
                      <td className={ui.td}>{structure.session}</td>
                      <td className={`${ui.td} capitalize`}>{structure.feeType}</td>
                      <td className={`${ui.td} capitalize`}>{structure.frequency}</td>
                      <td className={`${ui.td} font-semibold text-slate-900`}>₹{structure.amount.toLocaleString('en-IN')}</td>
                      <td className={ui.td}>{structure.dueDay}</td>
                      <td className={ui.td}>
                        <div className="flex gap-2">
                          <button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => generateFromStructure(structure)} disabled={submitting}><Plus size={13} /> Generate bills</button>
                          <button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => startEditingStructure(structure)}><Pencil size={13} /> Edit</button>
                          <button className={btn(ui.btnDangerOutline, ui.btnSm)} onClick={() => removeStructure(structure)}><Trash2 size={13} /> Delete</button>
                        </div>
                      </td>
                    </tr>
                  )) : <EmptyRow colSpan={7}>No structures created yet. Create one above to set class-level monthly, annual, or one-time fees.</EmptyRow>}
                </tbody>
              </TableShell>
            </section>
          </div>
        )}

        {view === 'history' && (
          <section className={ui.card}>
            <CardHeading title="Payment transactions" subtitle={`${paymentHistory.length} payments`} />
            <TableShell>
              <thead><tr><th className={ui.th}>Date</th><th className={ui.th}>Receipt</th><th className={ui.th}>Student</th><th className={ui.th}>Class</th><th className={ui.th}>Category</th><th className={ui.th}>Method</th><th className={ui.th}>Remarks</th><th className={ui.th}>Amount</th><th className={ui.th}>Receipt action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {paymentHistory.length ? paymentHistory.map((payment, index) => (
                  <tr key={payment._id ?? `${payment.feeId}-${payment.paidOn}-${index}`} className="transition hover:bg-slate-50/60">
                    <td className={ui.td}>{payment.paidOn ? new Date(payment.paidOn).toLocaleDateString('en-IN') : '—'}</td>
                    <td className={ui.td}>{payment.receiptNo || '—'}</td>
                    <td className={`${ui.td} font-medium text-slate-900`}>{payment.student?.name || '—'}</td>
                    <td className={ui.td}>{payment.class?.name || '—'}</td>
                    <td className={`${ui.td} capitalize`}>{payment.feeType || '—'}</td>
                    <td className={`${ui.td} capitalize`}>{payment.method || '—'}</td>
                    <td className={`${ui.td} max-w-[220px] truncate`}>{payment.remarks || '—'}</td>
                    <td className={`${ui.td} font-semibold text-emerald-700`}>₹{Number(payment.amount || 0).toLocaleString('en-IN')}</td>
                    <td className={ui.td}><button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => printPaymentReceipt(payment)}><Receipt size={14} /> Print receipt</button></td>
                  </tr>
                )) : <EmptyRow colSpan={9}>No payment history is available.</EmptyRow>}
              </tbody>
            </TableShell>
          </section>
        )}

        {view === 'finance' && (
          <div className="space-y-5">
            <section className={ui.card}>
              <CardHeading title={editingFinanceId ? 'Edit finance entry' : 'Record income or expense'} />
              <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
                <Field label="Entry type"><select className={ui.input} value={financeForm.type} onChange={(e) => setFinanceForm((prev) => ({ ...prev, type: e.target.value as FinanceType }))}><option value="income">Income</option><option value="expense">Expense</option></select></Field>
                <Field label="Description"><input className={ui.input} value={financeForm.description} onChange={(e) => setFinanceForm((prev) => ({ ...prev, description: e.target.value }))} maxLength={160} placeholder="e.g. Stationery purchase" /></Field>
                <Field label="Category"><input className={ui.input} value={financeForm.category} onChange={(e) => setFinanceForm((prev) => ({ ...prev, category: e.target.value }))} maxLength={80} placeholder="e.g. Supplies" /></Field>
                <Field label="Amount (₹)"><input className={ui.input} type="number" min="0.01" step="0.01" value={financeForm.amount} onChange={(e) => setFinanceForm((prev) => ({ ...prev, amount: e.target.value }))} /></Field>
                <Field label="Date"><input className={ui.input} type="date" value={financeForm.date} onChange={(e) => setFinanceForm((prev) => ({ ...prev, date: e.target.value }))} /></Field>
                <Field label="Payment method"><select className={ui.input} value={financeForm.method} onChange={(e) => setFinanceForm((prev) => ({ ...prev, method: e.target.value }))}><option value="cash">Cash</option><option value="online">Online / UPI (record only)</option><option value="cheque">Cheque</option><option value="dd">Demand draft</option><option value="bank-transfer">Bank transfer</option></select></Field>
                <Field label="Reference"><input className={ui.input} value={financeForm.reference} onChange={(e) => setFinanceForm((prev) => ({ ...prev, reference: e.target.value }))} maxLength={100} placeholder="Optional reference" /></Field>
                <Field label="Notes"><input className={ui.input} value={financeForm.notes} onChange={(e) => setFinanceForm((prev) => ({ ...prev, notes: e.target.value }))} maxLength={500} placeholder="Optional notes" /></Field>
              </div>
              {formError && <div className="px-4 pb-3 sm:px-5"><Alert>{formError}</Alert></div>}
              <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-4 sm:px-5">
                <button className={btn(ui.btnPrimary)} onClick={saveFinanceEntry} disabled={submitting}><Plus size={15} />{submitting ? 'Saving…' : editingFinanceId ? 'Save changes' : 'Add entry'}</button>
                {editingFinanceId && <button className={btn(ui.btnOutline)} onClick={() => { setEditingFinanceId(''); setFinanceForm(EMPTY_FINANCE_FORM) }}>Cancel edit</button>}
              </div>
            </section>
            <section className={ui.card}>
              <div className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5">
                <MiniStat label="Income" value={`₹${incomeTotal.toLocaleString('en-IN')}`} />
                <MiniStat label="Expenses" value={`₹${expenseTotal.toLocaleString('en-IN')}`} />
                <MiniStat label="Net balance" value={`₹${(incomeTotal - expenseTotal).toLocaleString('en-IN')}`} />
              </div>
              <div className="border-t border-slate-100">
                <TableShell>
                  <thead><tr><th className={ui.th}>Date</th><th className={ui.th}>Type</th><th className={ui.th}>Description</th><th className={ui.th}>Category</th><th className={ui.th}>Method</th><th className={ui.th}>Reference</th><th className={ui.th}>Amount</th><th className={ui.th}>Actions</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {financeRows.length ? financeRows.map((entry) => (
                      <tr key={entry._id} className="transition hover:bg-slate-50/60">
                        <td className={ui.td}>{new Date(entry.date).toLocaleDateString('en-IN')}</td>
                        <td className={ui.td}>
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${entry.type === 'income' ? BADGE_TONE.success : BADGE_TONE.danger}`}>{entry.type}</span>
                        </td>
                        <td className={`${ui.td} font-medium text-slate-900`}>{entry.description}</td>
                        <td className={ui.td}>{entry.category}</td>
                        <td className={`${ui.td} capitalize`}>{entry.method}</td>
                        <td className={ui.td}>{entry.reference || '—'}</td>
                        <td className={`${ui.td} font-semibold ${entry.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}`}>{entry.type === 'income' ? '+' : '−'}₹{entry.amount.toLocaleString('en-IN')}</td>
                        <td className={ui.td}>
                          <div className="flex gap-2">
                            <button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => startEditingFinance(entry)}><Pencil size={13} /> Edit</button>
                            <button className={btn(ui.btnDangerOutline, ui.btnSm)} onClick={() => deleteFinanceEntry(entry)}><Trash2 size={13} /> Delete</button>
                          </div>
                        </td>
                      </tr>
                    )) : <EmptyRow colSpan={8}>No income or expense records. Add the first entry above.</EmptyRow>}
                  </tbody>
                </TableShell>
              </div>
            </section>
          </div>
        )}

        {view === 'reports' && (
          <section className={ui.card}>
            <CardHeading title="Collection report" subtitle={`${fees.length} records`} />
            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {(['paid', 'partial', 'pending', 'overdue'] as FeeStatus[]).map((status) => {
                  const rows = fees.filter((fee) => fee.status === status)
                  return (
                    <MiniStat
                      key={status}
                      badge={<StatusBadge status={status} />}
                      value={rows.length}
                      hint={`₹${rows.reduce((sum, fee) => sum + fee.balanceDue, 0).toLocaleString('en-IN')} outstanding`}
                    />
                  )
                })}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { label: 'Other income', value: incomeTotal },
                  { label: 'Expenses', value: expenseTotal },
                ].map((item) => (
                  <MiniStat key={item.label} label={item.label} value={`₹${item.value.toLocaleString('en-IN')}`} hint="Recorded finance entries" />
                ))}
              </div>
              <p className="text-xs text-slate-500">Amounts are calculated from the fee records currently returned by the fee API.</p>
            </div>
          </section>
        )}

        {(['records', 'collect', 'advance', 'dues', 'reports'] as FeeView[]).includes(view) && <>
          <div className={`${ui.card} p-4 sm:p-5`}>
            <div className="mb-2 flex items-center justify-between text-sm text-slate-500">
              <span>Overall fee collection progress</span>
              <strong className="font-semibold text-slate-900">{collPct}%</strong>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={collPct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-gradient-to-r from-[#1e3a5f] to-blue-500 transition-all duration-500" style={{ width: `${collPct}%` }} />
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
            <div className="relative min-w-0 flex-1 lg:min-w-[240px]">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className={`${ui.input} !pl-9`} placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search student" />
            </div>
            <select className={`${ui.input} lg:!w-auto`} value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
              <option>All</option>
              <option value="paid">Paid</option>
              <option value="partial">Partially paid</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
            </select>
            {(['records', 'collect', 'dues'] as FeeView[]).includes(view) && (
              <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <span className="whitespace-nowrap">Due month</span>
                <input className={`${ui.input} lg:!w-auto`} type="month" value={feeMonth} onChange={(e) => setFeeMonth(e.target.value)} />
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button className={btn(ui.btnOutline)} onClick={fetchFees} disabled={loading}>
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
              </button>
              {view === 'dues' && <button className={btn(ui.btnOutline)} onClick={sendFeeReminders} disabled={sendingReminders}><Bell size={14} />{sendingReminders ? 'Sending reminders…' : 'Send due reminders'}</button>}
              {view === 'reports' && <button className={btn(ui.btnOutline)} onClick={downloadCsv}><Download size={14} /> Export CSV</button>}
              <button className={btn(ui.btnPrimary)} onClick={openAdd}>
                <Plus size={15} /> {view === 'advance' ? 'Add advance payment' : 'Add Fee Record'}
              </button>
            </div>
          </div>

          <div className={`${ui.card} overflow-hidden`}>
            {loading ? (
              <div className="flex flex-col items-center gap-2 px-4 py-16 text-sm text-slate-500">
                <Spinner size={28} />
                <span>Loading fee records…</span>
              </div>
            ) : (
              <TableShell>
                <thead>
                  <tr>
                    <th className={ui.th}>#</th><th className={ui.th}>Student</th><th className={ui.th}>Class</th><th className={ui.th}>Fee Type</th>
                    <th className={ui.th}>Total</th><th className={ui.th}>Paid</th><th className={ui.th}>Balance</th>
                    <th className={ui.th}>Discount</th><th className={ui.th}>Fine</th>
                    <th className={ui.th}>Due Date</th><th className={ui.th}>Status</th><th className={ui.th}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.length === 0 ? (
                    <EmptyRow colSpan={12}>No records found.</EmptyRow>
                  ) : paginated.map((f, i) => (
                    <Fragment key={f._id}>
                      <tr className="transition hover:bg-slate-50/60">
                        <td className={`${ui.td} text-slate-400`}>{(safePage - 1) * pageSize + i + 1}</td>
                        <td className={`${ui.td} font-semibold text-slate-900`}>{studentName(f)}</td>
                        <td className={ui.td}><span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">{className(f)}</span></td>
                        <td className={`${ui.td} capitalize`}>{f.feeType}</td>
                        <td className={ui.td}>₹{f.totalAmount.toLocaleString()}</td>
                        <td className={`${ui.td} font-semibold text-emerald-600`}>₹{f.paidAmount.toLocaleString()}</td>
                        <td className={`${ui.td} font-semibold ${f.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>₹{f.balanceDue.toLocaleString()}</td>
                        <td className={`${ui.td} text-violet-600`}>{f.discountAmount > 0 ? `₹${f.discountAmount.toLocaleString()}` : '—'}</td>
                        <td className={`${ui.td} text-amber-600`}>{f.fineAmount > 0 ? `₹${f.fineAmount.toLocaleString()}` : '—'}</td>
                        <td className={`${ui.td} text-slate-500`}>{f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-IN') : '—'}</td>
                        <td className={ui.td}><StatusBadge status={f.status} /></td>
                        <td className={ui.td}>
                          <div className="flex items-center gap-1.5">
                            {f.balanceDue > 0 ? (
                              <button className={btn(ui.btnSuccessOutline, ui.btnSm)} onClick={() => openPayment(f)} disabled={payingFeeIds.has(f._id)} title="Record a full or partial payment">
                                <HandCoins size={13} /> Collect
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1 text-xs font-semibold text-emerald-600"><CheckCircle size={13} /> Paid</span>
                            )}
                            <button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => openEdit(f)} title="Edit fee record">
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              className={btn(ui.btnDangerOutline, ui.btnSm)}
                              onClick={() => openDelete(f)}
                              title={hasPaymentHistory(f) ? 'Fee records with payment history cannot be deleted.' : 'Delete fee record'}
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                            {f.payments?.length ? <button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => setExpandedFeeId((current) => current === f._id ? '' : f._id)} title="View payment history"><Receipt size={12} /> Payments</button> : null}
                          </div>
                        </td>
                      </tr>
                      {expandedFeeId === f._id && (
                        <tr>
                          <td colSpan={12} className="bg-slate-50 p-4">
                            <div className="space-y-2">
                              {(f.payments ?? []).map((payment, index) => (
                                <div key={payment._id ?? `${payment.paidOn}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                                  <span className="text-slate-600">{payment.paidOn ? new Date(payment.paidOn).toLocaleDateString('en-IN') : '—'} · {payment.method || '—'} · Receipt {payment.receiptNo || '—'}</span>
                                  <strong className="text-emerald-700">₹{Number(payment.amount || 0).toLocaleString('en-IN')}</strong>
                                  <button className={btn(ui.btnOutline, ui.btnSm)} onClick={() => printPaymentReceipt({ ...payment, feeType: f.feeType, session: f.session, student: typeof f.student === 'object' ? f.student : { name: studentName(f) }, class: typeof f.class === 'object' ? f.class : { name: className(f) } })}><Receipt size={13} /> Print receipt</button>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </TableShell>
            )}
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
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm"
            onClick={closeModal}
          >
            {modalMode === 'add' && (
              <div className={`${dialogWrap} max-w-[520px]`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <ModalHeader icon={<Wallet size={18} />} title="Add Fee Record" subtitle="Fill in the details to create a new fee record." onClose={closeModal} />
                {renderForm()}
                <ModalFooter onCancel={closeModal} onConfirm={handleAdd} confirmLabel="Add Fee Record" confirmIcon={<Plus size={14} />} confirmClass="bg-[#1e3a5f] text-white shadow-sm hover:bg-[#16304f]" loading={submitting} />
              </div>
            )}
            {modalMode === 'edit' && selected && (
              <div className={`${dialogWrap} max-w-[520px]`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <ModalHeader icon={<Pencil size={18} />} title="Edit Fee Record" subtitle={`Editing record for ${studentName(selected)}`} onClose={closeModal} accentClass="bg-amber-50 text-amber-600" />
                {renderForm()}
                <ModalFooter onCancel={closeModal} onConfirm={handleEdit} confirmLabel="Save Changes" confirmIcon={<Pencil size={14} />} confirmClass="bg-amber-600 text-white shadow-sm hover:bg-amber-700" loading={submitting} />
              </div>
            )}
            {modalMode === 'payment' && selected && (
              <div className={`${dialogWrap} max-w-[520px]`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <ModalHeader icon={<HandCoins size={18} />} title="Collect Fee" subtitle={`Record a payment for ${studentName(selected)}.`} onClose={closeModal} accentClass="bg-emerald-50 text-emerald-600" />
                <div className="mb-4 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span>Outstanding balance</span>
                  <strong className="text-lg text-rose-600">₹{selected.balanceDue.toLocaleString('en-IN')}</strong>
                </div>
                <div className="flex flex-col gap-4">
                  <Field label="Amount (₹)" required>
                    <input className={ui.input} type="number" min="0.01" max={selected.balanceDue} step="0.01" value={paymentForm.amount} onChange={(e) => { setPaymentForm((prev) => ({ ...prev, amount: e.target.value })); setFormError('') }} autoFocus />
                  </Field>
                  <Field label="Payment method">
                    <select className={ui.input} value={paymentForm.method} onChange={(e) => setPaymentForm((prev) => ({ ...prev, method: e.target.value }))}>
                      <option value="cash">Cash</option><option value="online">Online / UPI (record only)</option><option value="cheque">Cheque</option><option value="dd">Demand draft</option>
                    </select>
                  </Field>
                  <Field label="Remarks">
                    <input className={ui.input} value={paymentForm.remarks} onChange={(e) => setPaymentForm((prev) => ({ ...prev, remarks: e.target.value }))} maxLength={200} placeholder="Optional payment note" />
                  </Field>
                </div>
                {formError && <Alert className="mt-4">{formError}</Alert>}
                <ModalFooter onCancel={closeModal} onConfirm={handlePayment} confirmLabel="Record Payment" confirmIcon={<CheckCircle size={14} />} confirmClass="bg-emerald-700 text-white shadow-sm hover:bg-emerald-800" loading={payingFeeIds.has(selected._id)} />
              </div>
            )}
            {modalMode === 'delete' && selected && (
              <div className={`${dialogWrap} max-w-[420px]`} role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <div className="pb-5 pt-1 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
                    <AlertTriangle size={26} className="text-rose-600" />
                  </div>
                  <h2 className="mb-2 text-lg font-semibold text-slate-900">{hasPaymentHistory(selected) ? 'Fee Record Has Payment History' : 'Delete Unpaid Fee Record?'}</h2>
                  <p className="text-sm leading-relaxed text-slate-500">
                    {hasPaymentHistory(selected) ? 'This fee record cannot be deleted because it has payment history. Keeping it preserves the accounting trail for ' : 'You are about to permanently delete the fee record for '}
                    <strong className="text-slate-900">{studentName(selected)}</strong>{' '}
                    ({selected.feeType} — {selected.session}).{hasPaymentHistory(selected) ? '' : ' This action cannot be undone.'}
                  </p>
                </div>
                <dl className="mb-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2">
                  {[
                    { label: 'Total Amount', value: `₹${selected.totalAmount.toLocaleString()}` },
                    { label: 'Paid', value: `₹${selected.paidAmount.toLocaleString()}` },
                    { label: 'Balance Due', value: `₹${selected.balanceDue.toLocaleString()}` },
                    { label: 'Discount', value: `₹${selected.discountAmount.toLocaleString()}` },
                    { label: 'Fine', value: `₹${selected.fineAmount.toLocaleString()}` },
                    { label: 'Status', value: selected.status },
                    { label: 'Due Date', value: selected.dueDate ? new Date(selected.dueDate).toLocaleDateString('en-IN') : '—' },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between border-b border-slate-200/70 py-2 text-sm last:border-b-0">
                      <dt className="text-slate-500">{row.label}</dt>
                      <dd className="font-semibold capitalize text-slate-900">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                {formError && <Alert className="mb-3">{formError}</Alert>}
                <div className="flex gap-3">
                  <button className={btn(ui.btnOutline, 'flex-1')} onClick={closeModal} disabled={submitting}>Cancel</button>
                  {hasPaymentHistory(selected) ? (
                    <button className={btn(ui.btnPrimary, 'flex-1')} onClick={closeModal}><CheckCircle size={14} /> Keep record</button>
                  ) : (
                    <button onClick={handleDelete} disabled={submitting} className={btn('flex-1 bg-rose-600 text-white shadow-sm hover:bg-rose-700')}>
                      {submitting ? <Spinner /> : <Trash2 size={14} />}
                      {submitting ? 'Deleting…' : 'Yes, Delete'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  )
}

export default function FeesPage() {
  return <FeesManagementPage />
}