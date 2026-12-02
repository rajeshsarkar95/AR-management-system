'use client'

import { useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { apiRequest } from '@/lib/api'

interface Person { _id: string; name: string; role: string; employeeType: 'teacher' | 'staff'; employeeNumber?: string; phone?: string }
interface Teacher { _id: string; name: string; subject: string; phone: string }
interface Staff { _id: string; name: string; role: string; phone?: string; employeeNumber?: string }

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char))
}

export default function EmployeeIdCardsPage() {
  const [people, setPeople] = useState<Person[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Teacher[]; totalPages: number }>('/teachers?page=1&limit=100'),
      apiRequest<{ data: Staff[] }>('/staff'),
    ]).then(async ([teacherPage, staffResponse]) => {
      const extra = await Promise.all(Array.from({ length: Math.max(0, teacherPage.totalPages - 1) }, (_, index) =>
        apiRequest<{ data: Teacher[] }>(`/teachers?page=${index + 2}&limit=100`)
      ))
      setPeople([
        ...[...teacherPage.data, ...extra.flatMap((page) => page.data)].map((item) => ({ _id: item._id, name: item.name, role: 'Teacher · ' + item.subject, phone: item.phone, employeeType: 'teacher' as const })),
        ...staffResponse.data.map((item) => ({ _id: item._id, name: item.name, role: item.role, phone: item.phone, employeeNumber: item.employeeNumber, employeeType: 'staff' as const })),
      ])
    }).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load employees.'))
  }, [])
  const print = () => {
    const cards = people.filter((person) => selected.has(`${person.employeeType}:${person._id}`))
    if (!cards.length) { setError('Select at least one employee.'); return }
    const page = window.open('', '_blank')
    if (!page) { setError('Allow pop-ups to print employee cards.'); return }
    page.opener = null
    page.document.write(`<!doctype html><html><head><title>Employee ID Cards</title><style>body{font-family:Arial}.cards{display:grid;grid-template-columns:repeat(2,3.4in);gap:16px}.card{border:1px solid #183153;border-radius:12px;padding:18px;height:2.1in;box-sizing:border-box}.school{text-align:center;color:#183153;font-weight:bold}.name{font-size:20px;font-weight:bold;margin-top:24px}.role{color:#475569;margin:6px 0}.id{font-size:12px;color:#64748b}.foot{margin-top:24px;font-size:11px}@media print{.card{break-inside:avoid}}</style></head><body><div class="cards">${cards.map((person) => `<section class="card"><div class="school">AR PUBLIC SCHOOL</div><div class="name">${escapeHtml(person.name)}</div><div class="role">${escapeHtml(person.role)}</div><div class="id">Employee ID: ${escapeHtml(person.employeeNumber || `${person.employeeType.toUpperCase()}-${person._id.slice(-6)}`)}</div><div class="foot">${escapeHtml(person.phone || '')}</div></section>`).join('')}</div><script>window.print()</script></body></html>`)
    page.document.close()
  }
  return <AppLayout title="Employee ID Cards" subtitle="Select employees to create printable ID cards">
    {error && <div role="alert" style={{ background: '#fef2f2', color: '#b91c1c', borderRadius: 8, padding: 12, marginBottom: 16 }}>{error}</div>}
    <div className="toolbar"><span>{selected.size} selected</span><div style={{ flex: 1 }} /><button className="btn btn-primary" onClick={print}>Print Selected Cards</button></div>
    <div className="card"><div className="table-wrap"><table><thead><tr><th>Select</th><th>Employee</th><th>Role</th><th>ID</th><th>Phone</th></tr></thead><tbody>{people.map((person) => {
      const key = `${person.employeeType}:${person._id}`
      return <tr key={key}><td><input type="checkbox" checked={selected.has(key)} onChange={(event) => setSelected((current) => { const next = new Set(current); if (event.target.checked) next.add(key); else next.delete(key); return next })} /></td><td>{person.name}</td><td>{person.role}</td><td>{person.employeeNumber || key}</td><td>{person.phone || '—'}</td></tr>
    })}</tbody></table></div></div>
  </AppLayout>
}
