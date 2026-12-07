'use client'
import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { classDisplayName } from '@/lib/classes'
import { Plus, X, Trash2, Bell, Loader2, Pencil } from 'lucide-react'

interface ClassOption {
  _id: string
  name: string
  section?: string
}
interface ApiNotice {
  _id: string
  title: string
  content: string
  priority: 'urgent' | 'high' | 'medium' | 'low'
  targetType: string
  targetClasses?: Array<string | ClassOption>
  publishedAt: string
  smsSent: boolean
}
interface Notice {
  id: string
  title: string
  content: string
  priority: ApiNotice['priority']
  target: string
  targetId: string
  sms: boolean
  date: string
}
interface NoticeForm {
  title: string
  content: string
  priority: ApiNotice['priority']
  target: string
  sms: boolean
}

const EMPTY_FORM: NoticeForm = { title: '', content: '', priority: 'medium', target: 'all', sms: false }

function classLabel(value: string | ClassOption): string {
  if (typeof value === 'string') return classDisplayName(value)
  return classDisplayName(value, true)
}

function mapNotice(notice: ApiNotice): Notice {
  const target = notice.targetType === 'class'
    ? (notice.targetClasses ?? []).map(classLabel).join(', ') || 'Selected classes'
    : notice.targetType === 'all' ? 'All' : notice.targetType
  return {
    id: notice._id,
    title: notice.title,
    content: notice.content,
    priority: notice.priority,
    target,
    targetId: notice.targetType === 'class'
      ? (() => {
        const first = notice.targetClasses?.[0]
        return typeof first === 'string' ? first : first?._id ?? ''
      })()
      : 'all',
    sms: notice.smsSent,
    date: notice.publishedAt ? new Date(notice.publishedAt).toISOString().slice(0, 10) : '',
  }
}

export default function NoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<NoticeForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [noticeResponse, classResponse] = await Promise.all([
        apiRequest<{ data: ApiNotice[] }>('/notices'),
        apiRequest<{ data: ClassOption[] }>('/classes'),
      ])
      setNotices(noticeResponse.data.map(mapNotice))
      setClasses(classResponse.data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load notices.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadData() }, [loadData])

  const handleSave = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      setError('Enter both a title and notice content.')
      return
    }
    if (form.target !== 'all' && !classes.some((item) => item._id === form.target)) {
      setError('Select a valid target class.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const response = await apiRequest<{ data?: ApiNotice }>(
        editingId ? `/notices/${encodeURIComponent(editingId)}` : '/notices',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify({
            title: form.title.trim(),
            content: form.content.trim(),
            priority: form.priority,
            targetType: form.target === 'all' ? 'all' : 'class',
            targetClasses: form.target === 'all' ? [] : [form.target],
            ...(!editingId ? { sendSms: form.sms } : {}),
          }),
        },
      )
      const created = response.data
      if (!created && !editingId) throw new Error('The server did not return the published notice.')
      if (editingId) await loadData()
      else if (created) setNotices((current) => [mapNotice(created), ...current])
      setForm(EMPTY_FORM)
      setModal(false)
      setEditingId(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to publish notice.')
    } finally {
      setSaving(false)
    }
  }
  const openNewNotice = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setModal(true)
  }
  const openEditNotice = (notice: Notice) => {
    setEditingId(notice.id)
    setForm({
      title: notice.title,
      content: notice.content,
      priority: notice.priority,
      target: notice.targetId,
      sms: notice.sms,
    })
    setError('')
    setModal(true)
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    setError('')
    try {
      await apiRequest(`/notices/${encodeURIComponent(id)}`, { method: 'DELETE' })
      setNotices((current) => current.filter((notice) => notice.id !== id))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete notice.')
    } finally {
      setDeletingId(null)
    }
  }

  const priorityColor: Record<string, string> = {
    urgent: 'danger', high: 'warning', medium: 'info', low: 'gray',
  }

  return (
    <AppLayout title="Notices & Announcements" subtitle="Post and manage school notices">
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
      <div className="toolbar">
        <div style={{ flex: 1 }} />
        <button className="btn btn-primary" onClick={openNewNotice}>
          <Plus size={16} /> New Notice
        </button>
      </div>
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}><Loader2 size={20} /> Loading notices…</div>
      ) : notices.length === 0 ? (
        <div className="card card-body" style={{ color: '#64748b', textAlign: 'center' }}>No published notices.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {notices.map((notice) => (
            <div key={notice.id} className="card" style={{ border: notice.priority === 'urgent' ? '1.5px solid #fca5a5' : undefined }}>
              <div className="card-body" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                      <Bell size={16} color={notice.priority === 'urgent' ? '#dc2626' : '#64748b'} />
                      <h3 style={{ fontSize: 15, fontWeight: 700 }}>{notice.title}</h3>
                      <span className={`badge badge-${priorityColor[notice.priority]}`}>{notice.priority}</span>
                      <span className="badge badge-purple">📍 {notice.target}</span>
                      {notice.sms && <span className="badge badge-success">📱 SMS Sent</span>}
                    </div>
                    <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.6, marginBottom: 10 }}>{notice.content}</p>
                    <span style={{ fontSize: 11.5, color: '#94a3b8' }}>📅 {notice.date}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-outline btn-sm btn-icon" onClick={() => openEditNotice(notice)} aria-label={`Edit ${notice.title}`}>
                      <Pencil size={14} />
                    </button>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => void handleDelete(notice.id)} disabled={deletingId === notice.id} aria-label={`Delete ${notice.title}`}>
                      {deletingId === notice.id ? <Loader2 size={14} /> : <Trash2 size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !saving && setModal(false)}>
          <div className="modal" style={{ maxWidth: 620 }}>
            <div className="modal-header">
              <h3>{editingId ? 'Edit Notice' : '📢 New Notice / Announcement'}</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setModal(false)} disabled={saving}><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-control" placeholder="Notice title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Content</label>
                <textarea className="form-control" rows={4} placeholder="Write notice content…" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} style={{ resize: 'vertical' }} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-control" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as NoticeForm['priority'] })}>
                    <option value="low">Low</option><option value="medium">Medium</option>
                    <option value="high">High</option><option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target</label>
                  <select className="form-control" value={form.target} onChange={(event) => setForm({ ...form, target: event.target.value })}>
                    <option value="all">All parents</option>
                    {classes.map((item) => (
                      <option key={item._id} value={item._id}>{classDisplayName(item, true)}</option>
                    ))}
                  </select>
                </div>
              </div>
              {!editingId && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                  <input type="checkbox" checked={form.sms} onChange={(event) => setForm({ ...form, sms: event.target.checked })} />
                  <span>📱 Send SMS notification to parents</span>
                </label>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void handleSave()} disabled={saving || !form.title.trim() || !form.content.trim()}>
                {saving ? <><Loader2 size={14} /> Saving…</> : editingId ? 'Save Changes' : 'Publish Notice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
