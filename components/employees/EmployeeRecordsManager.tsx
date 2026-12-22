'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

export type EmployeeRecordMode = 'attendance' | 'leave' | 'salary' | 'payroll' | 'evaluation'
export type EmployeeKind = 'teacher' | 'staff'

interface Employee {
  id: string
  employeeType: EmployeeKind
  name: string
  role: string
  status: string
}

interface EmployeeRecord {
  _id: string
  employeeId: string
  employeeType: EmployeeKind
  recordType: EmployeeRecordMode
  date: string
  startDate?: string
  endDate?: string
  month?: string
  title?: string
  description?: string
  status: string
  amount?: number
  allowances?: number
  deductions?: number
  netAmount?: number
  rating?: number
  paidAt?: string
}

interface FormState {
  employeeKey: string
  date: string
  startDate: string
  endDate: string
  title: string
  description: string
  status: string
  amount: string
  allowances: string
  deductions: string
  rating: string
}

const today = () => new Date().toISOString().slice(0, 10)
const thisMonth = () => today().slice(0, 7)
const BLANK_FORM: FormState = {
  employeeKey: '', date: today(), startDate: today(), endDate: today(),
  title: '', description: '', status: 'present', amount: '', allowances: '0',
  deductions: '0', rating: '5',
}

const PAGE_CONFIG: Record<EmployeeRecordMode, { title: string; subtitle: string; recordTitle: string }> = {
  attendance: { title: 'Employee Attendance', subtitle: 'Record and review daily staff attendance', recordTitle: 'Attendance' },
  leave: { title: 'Leave Management', subtitle: 'Submit leave requests and record approval decisions', recordTitle: 'Leave Requests' },
  salary: { title: 'Salary Management', subtitle: 'Maintain monthly salary, allowances, and deductions', recordTitle: 'Salary Records' },
  payroll: { title: 'Payroll Processing', subtitle: 'Prepare monthly payroll and record payments', recordTitle: 'Payroll' },
  evaluation: { title: 'Teacher Performance Evaluation', subtitle: 'Record periodic teacher evaluations and ratings', recordTitle: 'Evaluations'},
}

export default function EmployeeRecordsManager({
  mode,
  employeeType,
}: {
  mode: EmployeeRecordMode
  employeeType?: EmployeeKind
}) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [records, setRecords] = useState<EmployeeRecord[]>([])
  const [month, setMonth] = useState(thisMonth())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<EmployeeRecord | null>(null)
  const [form, setForm] = useState<FormState>(BLANK_FORM)
  const [payrollSkipped, setPayrollSkipped] = useState<string[]>([])
  const config = PAGE_CONFIG[mode]
  
  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [teacherPage, staffResponse, recordResponse] = await Promise.all([
        apiRequest<{ data: Array<{ _id: string; name: string; subject?: string; status: string }>; totalPages: number }>('/teachers?page=1&limit=100'),
        apiRequest<{ data: Array<{ _id: string; name: string; role: string; status: string }> }>('/staff'),
        apiRequest<{ data: EmployeeRecord[] }>(`/employee-records?recordType=${mode}${mode === 'payroll' ? `&month=${encodeURIComponent(month)}` : ''}`),
      ])
      const teacherPages = await Promise.all(
        Array.from({ length: Math.max(0, teacherPage.totalPages - 1) }, (_, index) =>
          apiRequest<{ data: Array<{ _id: string; name: string; subject?: string; status: string }> }>(`/teachers?page=${index + 2}&limit=100`)
        )
      )
      const teachers: Employee[] = [...teacherPage.data, ...teacherPages.flatMap((page) => page.data)].map((item) => ({
        id: item._id,
        employeeType: 'teacher',
        name: item.name,
        role: item.subject || 'Teacher',
        status: item.status,
      }))
      const staff: Employee[] = staffResponse.data.map((item) => ({
        id: item._id,
        employeeType: 'staff',
        name: item.name,
        role: item.role,
        status: item.status,
      }))
      setEmployees([...teachers, ...staff].filter((item) => !employeeType || item.employeeType === employeeType))
      setRecords(recordResponse.data.filter((record) => !employeeType || record.employeeType === employeeType))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employee records.')
    } finally {
      setLoading(false)
    }
  }, [employeeType, mode, month])

  useEffect(() => { void loadData() }, [loadData])

  const employeeMap = useMemo(() => new Map(employees.map((employee) => [`${employee.employeeType}:${employee.id}`, employee])), [employees])
  const openNew = () => {
    setEditing(null)
    setForm({ ...BLANK_FORM, employeeKey: '', status: mode === 'leave' ? 'pending' : 'present' })
    setError('')
    setModal(true)
  }
  const openEdit = (record: EmployeeRecord) => {
    setEditing(record)
    setForm({
      employeeKey: `${record.employeeType}:${record.employeeId}`,
      date: record.date ? record.date.slice(0, 10) : today(),
      startDate: record.startDate ? record.startDate.slice(0, 10) : today(),
      endDate: record.endDate ? record.endDate.slice(0, 10) : today(),
      title: record.title ?? '',
      description: record.description ?? '',
      status: record.status,
      amount: String(record.amount ?? ''),
      allowances: String(record.allowances ?? 0),
      deductions: String(record.deductions ?? 0),
      rating: String(record.rating ?? 5),
    })
    setError('')
    setModal(true)
  }

  const save = async () => {
    const employee = employeeMap.get(form.employeeKey)
    if (!editing && mode !== 'payroll' && !employee) {
      setError('Select an employee.')
      return
    }
    if (mode === 'leave' && (!form.startDate || !form.endDate || new Date(form.endDate) < new Date(form.startDate))) {
      setError('Enter valid leave dates and ensure the end date is not before the start date.')
      return
    }
    if (mode === 'salary' && (
      !form.amount.trim() ||
      [form.amount, form.allowances, form.deductions].some((value) => !Number.isFinite(Number(value)) || Number(value) < 0) ||
      Number(form.amount) + Number(form.allowances) < Number(form.deductions)
    )) {
      setError('Enter valid salary amounts and ensure deductions do not exceed gross pay.')
      return
    }
    if (mode === 'evaluation' && (!Number.isFinite(Number(form.rating)) || Number(form.rating) < 1 || Number(form.rating) > 5)) {
      setError('Evaluation rating must be between 1 and 5.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const payload = {
        employeeType: employee?.employeeType ?? editing?.employeeType,
        employeeId: employee?.id ?? editing?.employeeId,
        recordType: mode,
        date: form.date,
        ...(mode === 'leave' ? {
          startDate: form.startDate,
          endDate: form.endDate,
          title: form.title.trim(),
          description: form.description.trim(),
        } : {}),
        ...(mode === 'attendance' ? { status: form.status, description: form.description.trim() } : {}),
        ...(mode === 'salary' ? {
          amount: Number(form.amount),
          allowances: Number(form.allowances),
          deductions: Number(form.deductions),
          title: 'Monthly salary',
        } : {}),
        ...(mode === 'evaluation' ? {
          title: form.title.trim(),
          description: form.description.trim(),
          rating: Number(form.rating),
        } : {}),
      }
      if (mode === 'payroll') return
      await apiRequest(editing ? `/employee-records/${encodeURIComponent(editing._id)}` : '/employee-records', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setModal(false)
      setMessage(mode === 'leave' ? 'Leave request submitted for approval.' : 'Record saved.')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this record.')
    } finally {
      setSaving(false)
    }
  }

  const runPayroll = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await apiRequest<{ message?: string; skipped?: string[] }>('/employee-records/payroll/run', {
        method: 'POST',
        body: JSON.stringify({ month }),
      })
      setMessage(response.message ?? 'Payroll prepared.')
      setPayrollSkipped(response.skipped ?? [])
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare payroll.')
    } finally {
      setSaving(false)
    }
  }

  const markPaid = async (record: EmployeeRecord) => {
    setError('')
    try {
      await apiRequest(`/employee-records/payroll/${encodeURIComponent(record._id)}/pay`, { method: 'POST' })
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark payroll as paid.')
    }
  }

  const updateLeave = async (record: EmployeeRecord, status: 'approved' | 'rejected') => {
    setError('')
    try {
      await apiRequest(`/employee-records/${encodeURIComponent(record._id)}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update leave request.')
    }
  }

  const remove = async (record: EmployeeRecord) => {
    if (!window.confirm('Delete this record?')) return
    try {
      await apiRequest(`/employee-records/${encodeURIComponent(record._id)}`, { method: 'DELETE' })
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete record.')
    }
  }

  const totalPayroll = records.reduce((sum, record) => sum + (record.netAmount ?? 0), 0)

  return (
    <AppLayout title={config.title} subtitle={config.subtitle}>
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      {message && <div role="status" style={{ background: '#ecfdf5', color: '#047857', borderRadius: 8, padding: 12, marginBottom: 16 }}>{message}</div>}
      {payrollSkipped.length > 0 && <div role="status" style={{ background: '#fffbeb', color: '#92400e', borderRadius: 8, padding: 12, marginBottom: 16 }}>No salary setup found for: {payrollSkipped.join(', ')}</div>}
      <div className="toolbar">
        {mode === 'payroll' ? (
          <>
            <div className="form-group" style={{ margin: 0 }}><label className="form-label">Payroll month</label><input className="form-control" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></div>
            <div style={{ flex: 1 }} />
            <strong>Net payroll: ₹{totalPayroll.toLocaleString('en-IN')}</strong>
            <button className="btn btn-primary" onClick={() => void runPayroll()} disabled={saving}>{saving ? 'Preparing…' : 'Run Payroll'}</button>
          </>
        ) : (
          <>
            <div style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={openNew}>{mode === 'salary' ? 'Set Salary' : mode === 'leave' ? 'Request Leave' : mode === 'evaluation' ? 'Add Evaluation' : 'Mark Attendance'}</button>
          </>
        )}
      </div>
      <div className="card">
        {loading ? <div className="card-body" style={{ textAlign: 'center' }}>Loading employee records…</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Employee</th>
                {mode === 'attendance' && <><th>Date</th><th>Status</th><th>Notes</th></>}
                {mode === 'leave' && <><th>Leave dates</th><th>Reason</th><th>Status</th><th>Decision</th></>}
                {mode === 'salary' && <><th>Base salary</th><th>Allowances</th><th>Deductions</th><th>Net monthly</th><th>Actions</th></>}
                {mode === 'payroll' && <><th>Month</th><th>Net pay</th><th>Status</th><th>Payment</th></>}
                {mode === 'evaluation' && <><th>Date</th><th>Rating</th><th>Evaluation</th><th>Details</th><th>Actions</th></>}
              </tr></thead>
              <tbody>
                {!records.length ? <tr><td colSpan={mode === 'salary' || mode === 'evaluation' ? 6 : mode === 'attendance' || mode === 'payroll' ? 4 : 5} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No {mode} records found.</td></tr>
                  : records.map((record) => {
                    const employee = employeeMap.get(`${record.employeeType}:${record.employeeId}`)
                    return <tr key={record._id}>
                      <td>{employee?.name ?? 'Former employee'}<div style={{ fontSize: 12, color: '#64748b' }}>{employee?.role ?? record.employeeType}</div></td>
                      {mode === 'attendance' && <><td>{new Date(record.date).toLocaleDateString()}</td><td><span className={`badge badge-${record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'danger'}`}>{record.status}</span></td><td>{record.description || '—'}</td></>}
                      {mode === 'leave' && <><td>{record.startDate ? new Date(record.startDate).toLocaleDateString() : '—'} – {record.endDate ? new Date(record.endDate).toLocaleDateString() : '—'}</td><td>{record.title || '—'}{record.description ? ` · ${record.description}` : ''}</td><td>{record.status}</td><td>{record.status === 'pending' ? <div style={{ display: 'flex', gap: 6 }}><button className="btn btn-outline btn-sm" onClick={() => void updateLeave(record, 'approved')}>Approve</button><button className="btn btn-outline btn-sm" onClick={() => void updateLeave(record, 'rejected')}>Reject</button></div> : '—'} <button className="btn btn-outline btn-sm" onClick={() => void remove(record)}>Delete</button></td></>}
                      {mode === 'salary' && <><td>₹{(record.amount ?? 0).toLocaleString('en-IN')}</td><td>₹{(record.allowances ?? 0).toLocaleString('en-IN')}</td><td>₹{(record.deductions ?? 0).toLocaleString('en-IN')}</td><td>₹{(record.netAmount ?? 0).toLocaleString('en-IN')}</td><td><button className="btn btn-outline btn-sm" onClick={() => openEdit(record)}>Edit</button></td></>}
                      {mode === 'payroll' && <><td>{record.month}</td><td>₹{(record.netAmount ?? 0).toLocaleString('en-IN')}</td><td>{record.status}</td><td>{record.status === 'paid' ? new Date(record.paidAt ?? record.date).toLocaleDateString() : <button className="btn btn-outline btn-sm" onClick={() => void markPaid(record)}>Mark paid</button>}</td></>}
                      {mode === 'evaluation' && <><td>{new Date(record.date).toLocaleDateString()}</td><td>{record.rating}/5</td><td>{record.title || '—'}</td><td>{record.description || '—'}</td><td><button className="btn btn-outline btn-sm" onClick={() => openEdit(record)}>Edit</button> <button className="btn btn-outline btn-sm" onClick={() => void remove(record)}>Delete</button></td></>}
                    </tr>
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {modal && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !saving && setModal(false)}>
          <div className="modal">
            <div className="modal-header"><h3>{editing ? 'Edit Record' : config.recordTitle}</h3></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Employee</label><select className="form-control" value={form.employeeKey} disabled={!!editing} onChange={(event) => setForm({ ...form, employeeKey: event.target.value })}><option value="">Select employee</option>{employees.map((employee) => <option key={`${employee.employeeType}:${employee.id}`} value={`${employee.employeeType}:${employee.id}`}>{employee.name} · {employee.role} ({employee.employeeType})</option>)}</select></div>
              {mode === 'attendance' && <>
                <div className="form-group"><label className="form-label">Date</label><input className="form-control" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select></div>
                <div className="form-group"><label className="form-label">Notes</label><input className="form-control" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
              </>}
              {mode === 'leave' && <>
                <div className="form-group"><label className="form-label">Reason / leave type</label><input className="form-control" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></div>
                <div className="grid-2"><div className="form-group"><label className="form-label">Start date</label><input className="form-control" type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></div><div className="form-group"><label className="form-label">End date</label><input className="form-control" type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></div></div>
                <div className="form-group"><label className="form-label">Details</label><textarea className="form-control" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
              </>}
              {mode === 'salary' && <>
                <div className="form-group"><label className="form-label">Monthly base salary (₹)</label><input className="form-control" type="number" min="0" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></div>
                <div className="grid-2"><div className="form-group"><label className="form-label">Monthly allowances (₹)</label><input className="form-control" type="number" min="0" value={form.allowances} onChange={(event) => setForm({ ...form, allowances: event.target.value })} /></div><div className="form-group"><label className="form-label">Monthly deductions (₹)</label><input className="form-control" type="number" min="0" value={form.deductions} onChange={(event) => setForm({ ...form, deductions: event.target.value })} /></div></div>
              </>}
              {mode === 'evaluation' && <>
                <div className="form-group"><label className="form-label">Evaluation title</label><input className="form-control" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></div>
                <div className="form-group"><label className="form-label">Rating (1–5)</label><input className="form-control" type="number" min="1" max="5" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-control" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
              </>}
            </div>
            <div className="modal-footer"><button className="btn btn-outline" onClick={() => setModal(false)} disabled={saving}>Cancel</button><button className="btn btn-primary" onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : mode === 'leave' ? 'Submit Request' : 'Save'}</button></div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
