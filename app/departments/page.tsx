'use client'

import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

interface Department { _id: string; name: string; description?: string; head?: string; isActive: boolean }
type DepartmentForm = Omit<Department, '_id'>
const EMPTY: DepartmentForm = { name: '', description: '', head: '', isActive: true }

export default function DepartmentsPage() {
  const [items, setItems] = useState<Department[]>([])
  const [form, setForm] = useState<DepartmentForm>(EMPTY)
  const [editing, setEditing] = useState<Department | null>(null)
  const [modal, setModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try { const response = await apiRequest<{ data: Department[] }>('/departments'); setItems(response.data); setError('') }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to load departments.') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  const open = (item?: Department) => {
    setEditing(item ?? null)
    setForm(item ? { name: item.name, description: item.description ?? '', head: item.head ?? '', isActive: item.isActive } : EMPTY)
    setModal(true)
    setError('')
  }
  const save = async () => {
    if (!form.name.trim()) { setError('Department name is required.'); return }
    setSaving(true)
    try {
      await apiRequest(editing ? `/departments/${encodeURIComponent(editing._id)}` : '/departments', { method: editing ? 'PUT' : 'POST', body: JSON.stringify({ ...form, name: form.name.trim() }) })
      setModal(false)
      await load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save department.') }
    finally { setSaving(false) }
  }
  const remove = async (item: Department) => {
    if (!window.confirm(`Delete department "${item.name}"?`)) return
    try { await apiRequest(`/departments/${encodeURIComponent(item._id)}`, { method: 'DELETE' }); await load() }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete department.') }
  }
  return <AppLayout title="Department Management" subtitle="Create and maintain staff departments">
    {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
    <div className="toolbar"><div style={{ flex: 1 }} /><button className="btn btn-primary" onClick={() => open()}>Add Department</button></div>
    <div className="card">{loading ? <div className="card-body" style={{ textAlign: 'center' }}>Loading departments…</div> : <div className="table-wrap"><table><thead><tr><th>Department</th><th>Head</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.length ? items.map((item) => <tr key={item._id}><td>{item.name}</td><td>{item.head || '—'}</td><td>{item.description || '—'}</td><td>{item.isActive ? 'Active' : 'Inactive'}</td><td><button className="btn btn-outline btn-sm" onClick={() => open(item)}>Edit</button> <button className="btn btn-outline btn-sm" onClick={() => void remove(item)}>Delete</button></td></tr>) : <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24 }}>No departments configured.</td></tr>}</tbody></table></div>}</div>
    {modal && <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !saving && setModal(false)}><div className="modal"><div className="modal-header"><h3>{editing ? 'Edit Department' : 'Add Department'}</h3></div><div className="modal-body">
      <div className="form-group"><label className="form-label">Department name *</label><input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
      <div className="form-group"><label className="form-label">Department head</label><input className="form-control" value={form.head ?? ''} onChange={(event) => setForm({ ...form, head: event.target.value })} /></div>
      <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" value={form.description ?? ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
      <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.isActive ? 'active' : 'inactive'} onChange={(event) => setForm({ ...form, isActive: event.target.value === 'active' })}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
    </div><div className="modal-footer"><button className="btn btn-outline" onClick={() => setModal(false)} disabled={saving}>Cancel</button><button className="btn btn-primary" onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></div></div></div>}
  </AppLayout>
}
