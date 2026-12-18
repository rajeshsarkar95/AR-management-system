'use client'
import { useCallback, useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'
import { classDisplayName } from '@/lib/classes'
import { Send, MessageSquare } from 'lucide-react'

interface ClassOption {
  _id: string
  name: string
  section?: string
}

interface ApiSmsLog {
  _id: string
  recipientType: string
  recipientPhone?: string
  recipientName?: string
  message: string
  smsType: string
  status: string
  errorMessage?: string
  sentAt?: string
  createdAt: string
}
interface SmsLog {
  id: string
  to: string
  message: string
  type: string
  status: string
  errorMessage?: string
  time: string
}
interface SmsStats {
  total: number
  sentToday: number
  failed: number
  byType: Array<{ _id: string; count: number }>
}
interface SendFeedback {
  tone: 'success' | 'warning' | 'error'
  message: string
}

export default function SMSPage() {
  const [logs, setLogs] = useState<SmsLog[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [stats, setStats] = useState<SmsStats | null>(null)
  const [form, setForm] = useState({ to: 'all', class: '', phone: '', message: '' })
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sendFeedback, setSendFeedback] = useState<SendFeedback | null>(null)
  const [activeTab, setActiveTab] = useState<'compose'|'logs'>('compose')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const limit = 100
      const [statsResponse, firstPage, classResponse] = await Promise.all([
        apiRequest<{ data: SmsStats }>('/sms/stats'),
        apiRequest<{ data: ApiSmsLog[]; total: number }>('/sms/logs?page=1&limit=100'),
        apiRequest<{ data: ClassOption[] }>('/classes'),
      ])
      const pages = Math.ceil(firstPage.total / limit)
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
          apiRequest<{ data: ApiSmsLog[] }>(`/sms/logs?page=${index + 2}&limit=${limit}`)
        )
      )
      setStats(statsResponse.data)
      setClasses(classResponse.data)
      setForm((current) => ({ ...current, class: current.class || classResponse.data[0]?._id || '' }))
      setLogs([...firstPage.data, ...remainingPages.flatMap((page) => page.data)].map((log) => ({
        id: log._id,
        to: log.recipientName || log.recipientPhone || log.recipientType,
        message: log.message,
        type: log.smsType,
        status: log.status,
        errorMessage: log.errorMessage,
        time: new Date(log.sentAt || log.createdAt).toLocaleString('en-IN', {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
      })))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load SMS records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadData() }, [loadData])

  const templates = [
    { label: '🔴 Absent Alert',      msg: '{student} was ABSENT today ({date}). Please check with the school if needed.' },
    { label: '📢 Notice Alert',      msg: 'Important Notice from school: Please check the school portal for updates.' },
    { label: '💰 Fee Reminder',      msg: 'Dear Parent, fee submission deadline is approaching. Kindly pay the due amount.' },
    { label: '📅 PTM Reminder',      msg: 'Parent-Teacher Meeting is scheduled on {date}. Please attend at 10:00 AM.' },
    { label: '🎉 Holiday Notice',    msg: 'School will remain closed on {date} for a public holiday. Enjoy the break!' },
  ]

  const handleSend = async () => {
    if (!form.message.trim()) {
      setError('Please write a message before sending.')
      return
    }
    if (form.to === 'class' && !form.class) {
      setError('Select a class before sending.')
      return
    }
    if (form.to === 'individual' && !form.phone.trim()) {
      setError('Enter the recipient phone number.')
      return
    }
    setSending(true)
    setError('')
    setSendFeedback(null)
    try {
      const response = await apiRequest<{ message?: string; data?: { sent: number; failed: number; total: number; failureReasons?: string[] } }>('/sms/send', {
        method: 'POST',
        body: JSON.stringify({
          message: form.message.trim(),
          recipientType: form.to === 'class' ? 'class' : form.to === 'individual' ? 'parent' : 'all',
          ...(form.to === 'class' ? { targetClass: form.class } : {}),
          ...(form.to === 'individual' ? { phones: [form.phone.trim()] } : {}),
        }),
      })
      if (response.data && response.data.sent > 0) {
        setForm((current) => ({ ...current, message: '', phone: '' }))
      }
      await loadData()
      if (response.data) {
        const { sent, failed, total, failureReasons = [] } = response.data
        const reasons = Array.from(new Set(failureReasons))
        setSendFeedback({
          tone: failed === 0 ? 'success' : sent === 0 ? 'error' : 'warning',
          message: `${sent} sent, ${failed} failed (${total} recipient(s)).${reasons.length ? ` Reason: ${reasons.join('; ')}` : ''}`,
        })
      } else {
        setSendFeedback({
          tone: 'success',
          message: response.message ?? 'SMS request completed.',
        })
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send SMS.')
    } finally {
      setSending(false)
    }
  }

  const statusColor: Record<string, string> = { sent: 'success', failed: 'danger', pending: 'warning', queued: 'warning' }
  const typeColor:   Record<string, string> = { attendance: 'info', absent: 'danger', notice: 'warning', general: 'purple' }
  const absentAlerts = stats?.byType.find((item) => item._id === 'absent')?.count ?? 0

  return (
    <AppLayout title="SMS System" subtitle="Send SMS alerts to parents">

      {/* Stats row */}
      {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', padding: 12, borderRadius: 8, marginBottom: 16 }}>{error}</div>}
      {sendFeedback && <div role={sendFeedback.tone === 'error' ? 'alert' : 'status'} style={{
        background: sendFeedback.tone === 'success' ? '#ecfdf5' : sendFeedback.tone === 'warning' ? '#fffbeb' : '#fef2f2',
        color: sendFeedback.tone === 'success' ? '#047857' : sendFeedback.tone === 'warning' ? '#b45309' : '#b91c1c',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
      }}>{sendFeedback.message}</div>}
      <div style={{ display: 'flex', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Sent Today',   value: stats?.sentToday ?? 0, color: '#059669', bg: '#d1fae5', icon: '✅' },
          { label: 'Failed',       value: stats?.failed ?? 0, color: '#dc2626', bg: '#fee2e2', icon: '❌' },
          { label: 'Absent Alerts',value: absentAlerts, color: '#d97706', bg: '#fef3c7', icon: '🔴' },
          { label: 'Total Logs',   value: stats?.total ?? 0, color: '#1e3a5f', bg: '#e0e7ff', icon: '📱' },
        ].map((s, i) => (
          <div key={i} style={{ background: s.bg, borderRadius: 10, padding: '14px 20px', flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 22 }}>{s.icon}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: s.color, fontFamily: 'Syne, sans-serif' }}>{loading ? '—' : s.value}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: '#f0f4f8', borderRadius: 10, padding: 4, marginBottom: 20, width: 'fit-content' }}>
        {(['compose', 'logs'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            style={{ padding: '8px 22px', borderRadius: 8, border: 'none', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'Plus Jakarta Sans, sans-serif',
              background: activeTab === tab ? '#1e3a5f' : 'transparent',
              color: activeTab === tab ? '#fff' : '#64748b', transition: 'all 0.2s' }}>
            {tab === 'compose' ? '✍️ Compose SMS' : '📋 SMS Logs'}
          </button>
        ))}
      </div>

      {activeTab === 'compose' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Composer */}
          <div>
            <div className="sms-composer">
              <h3>📱 Compose SMS</h3>
              <p>Send SMS to parents manually or use a template</p>
              <textarea rows={5} placeholder="Type your message here…"
                value={form.message} onChange={e => setForm({...form, message: e.target.value})} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select style={{ padding: '8px 12px', borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 13, fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                    value={form.to} onChange={e => setForm({...form, to: e.target.value})}>
                    <option value="all">📢 All Parents</option>
                    <option value="class">📚 Specific Class</option>
                    <option value="individual">👤 Individual</option>
                  </select>
                  {form.to === 'class' && (
                    <select style={{ padding: '8px 12px', borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 13, fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                      value={form.class} onChange={e => setForm({...form, class: e.target.value})}>
                      {classes.map((item) => <option key={item._id} value={item._id}>{classDisplayName(item, true)}</option>)}
                    </select>
                  )}
                  {form.to === 'individual' && (
                    <input aria-label="Recipient phone number" inputMode="tel" placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, opacity: 0.6 }}>{form.message.length} / 160 chars</span>
                <button className="btn btn-accent" onClick={handleSend} disabled={sending}>
                  <Send size={15} /> {sending ? 'Sending…' : 'Send SMS'}
                </button>
              </div>
            </div>

            {/* Templates */}
            <div className="card">
              <div className="card-header"><h3>⚡ Quick Templates</h3></div>
              <div className="card-body" style={{ padding: '14px 20px' }}>
                {templates.map((t, i) => (
                  <button key={i} onClick={() => setForm({...form, message: t.msg})}
                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', marginBottom: 6, borderRadius: 8, border: '1.5px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontSize: 13, fontFamily: 'Plus Jakarta Sans, sans-serif', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#1e3a5f'; e.currentTarget.style.background = '#f0f4f8' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#fff' }}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recent logs preview */}
          <div className="card">
            <div className="card-header"><h3>📋 Recent SMS Logs</h3></div>
            <div style={{ padding: '0 4px' }}>
              {loading ? <p style={{ padding: 20, color: '#64748b' }}>Loading logs…</p> : logs.slice(0, 6).map(l => (
                <div key={l.id} style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className={`badge badge-${typeColor[l.type] || 'gray'}`} style={{ fontSize: 10 }}>{l.type}</span>
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{l.to}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span className={`badge badge-${statusColor[l.status]}`} style={{ fontSize: 10 }}>{l.status}</span>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>{l.time}</span>
                    </div>
                  </div>
                  <p style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.5 }}>{l.message}</p>
                  {l.status === 'failed' && l.errorMessage && (
                    <p style={{ marginTop: 6, fontSize: 12, color: '#b91c1c' }}>Delivery failed: {l.errorMessage}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="card">
          <div className="card-header"><h3>📋 All SMS Logs</h3>
            <span className="badge badge-info">{logs.length} total</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Recipient</th><th>Message</th><th>Type</th><th>Status</th><th>Failure reason</th><th>Time</th></tr></thead>
              <tbody>
                {!logs.length && !loading && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No SMS logs.</td></tr>}
                {logs.map((l, i) => (
                  <tr key={l.id}>
                    <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                    <td style={{ fontWeight: 600 }}>{l.to}</td>
                    <td style={{ maxWidth: 260, color: '#475569' }}>{l.message}</td>
                    <td><span className={`badge badge-${typeColor[l.type] || 'gray'}`}>{l.type}</span></td>
                    <td><span className={`badge badge-${statusColor[l.status]}`}>{l.status}</span></td>
                    <td style={{ maxWidth: 280, color: l.errorMessage ? '#b91c1c' : '#94a3b8' }}>{l.errorMessage || '—'}</td>
                    <td style={{ color: '#94a3b8' }}>{l.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
