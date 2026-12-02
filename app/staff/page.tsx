'use client'

import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

interface Staff {
  _id: string
  employeeNumber?: string
  name: string
  role: string
  department?: string
  email?: string
  phone?: string
  joiningDate?: string
  status: 'active' | 'inactive' | 'on leave'
}
interface Department { _id: string; name: string; isActive: boolean }
type StaffForm = Omit<Staff, '_id' | 'joiningDate'> & { joiningDate: string }
const EMPTY: StaffForm = { employeeNumber: '', name: '', role: '', department: '', email: '', phone: '', joiningDate: new Date().toISOString().slice(0, 10), status: 'active' }

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<Staff[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [form, setForm] = useState<StaffForm>(EMPTY)
  const [editing, setEditing] = useState<Staff | null>(null)
  const [modal, setModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [staffResponse, departmentResponse] = await Promise.all([
        apiRequest<{ data: Staff[] }>('/staff'),
        apiRequest<{ data: Department[] }>('/departments'),
      ])
      setStaff(staffResponse.data)
      setDepartments(departmentResponse.data)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])

  const openNew = () => { setEditing(null); setForm(EMPTY); setModal(true); setError('') }
  const openEdit = (item: Staff) => {
    setEditing(item)
    setForm({ employeeNumber: item.employeeNumber ?? '', name: item.name, role: item.role, department: item.department ?? '', email: item.email ?? '', phone: item.phone ?? '', joiningDate: item.joiningDate?.slice(0, 10) ?? '', status: item.status })
    setModal(true)
    setError('')
  }
  const save = async () => {
    if (!form.name.trim() || !form.role.trim()) { setError('Enter an employee name and role.'); return }
    setSaving(true)
    setError('')
    try {
      await apiRequest(editing ? `/staff/${encodeURIComponent(editing._id)}` : '/staff', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ ...form, name: form.name.trim(), role: form.role.trim(), employeeNumber: form.employeeNumber || undefined, department: form.department || undefined, email: form.email || undefined, phone: form.phone || undefined }),
      })
      setModal(false)
      await load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save staff member.') }
    finally { setSaving(false) }
  }
  const remove = async (item: Staff) => {
    if (!window.confirm(`Delete ${item.name}?`)) return
    try {
      await apiRequest(`/staff/${encodeURIComponent(item._id)}`, { method: 'DELETE' })
      setStaff((current) => current.filter((entry) => entry._id !== item._id))
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete staff member.') }
  }
  const filtered = staff.filter((item) => `${item.name} ${item.role} ${item.department ?? ''} ${item.employeeNumber ?? ''}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <AppLayout title="Staff Management" subtitle="Manage non-teaching employees and their departments">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div className="toolbar"><input className="form-control" style={{ maxWidth: 320 }} placeholder="Search staff…" value={search} onChange={(event) => setSearch(event.target.value)} /><div style={{ flex: 1 }} /><button className="btn btn-primary" onClick={openNew}>Add Staff Member</button></div>
      <div className="card">{loading ? <div className="card-body" style={{ textAlign: 'center' }}>Loading staff…</div> : <div className="table-wrap"><table><thead><tr><th>Employee No.</th><th>Name</th><th>Role</th><th>Department</th><th>Contact</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        {filtered.length ? filtered.map((item) => <tr key={item._id}><td>{item.employeeNumber || '—'}</td><td>{item.name}</td><td>{item.role}</td><td>{item.department || '—'}</td><td>{item.phone || item.email || '—'}</td><td>{item.status}</td><td><button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>Edit</button> <button className="btn btn-outline btn-sm" onClick={() => void remove(item)}>Delete</button></td></tr>) : <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24 }}>No staff members found.</td></tr>}
      </tbody></table></div>}</div>
      {modal && <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !saving && setModal(false)}><div className="modal"><div className="modal-header"><h3>{editing ? 'Edit Staff Member' : 'Add Staff Member'}</h3></div><div className="modal-body grid-2">
        <div className="form-group"><label className="form-label">Name *</label><input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
        <div className="form-group"><label className="form-label">Employee number</label><input className="form-control" value={form.employeeNumber ?? ''} onChange={(event) => setForm({ ...form, employeeNumber: event.target.value })} /></div>
        <div className="form-group"><label className="form-label">Role *</label><input className="form-control" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} /></div>
        <div className="form-group"><label className="form-label">Department</label><select className="form-control" value={form.department ?? ''} onChange={(event) => setForm({ ...form, department: event.target.value })}><option value="">Select department</option>{departments.filter((department) => department.isActive || department.name === form.department).map((department) => <option key={department._id}>{department.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone ?? ''} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div>
        <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email ?? ''} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div>
        <div className="form-group"><label className="form-label">Joining date</label><input className="form-control" type="date" value={form.joiningDate} onChange={(event) => setForm({ ...form, joiningDate: event.target.value })} /></div>
        <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as StaffForm['status'] })}><option value="active">Active</option><option value="inactive">Inactive</option><option value="on leave">On leave</option></select></div>
      </div><div className="modal-footer"><button className="btn btn-outline" onClick={() => setModal(false)} disabled={saving}>Cancel</button><button className="btn btn-primary" onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : 'Save Staff'}</button></div></div></div>}
    </AppLayout>
  )
}
