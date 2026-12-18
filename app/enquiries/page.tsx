'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import { Table, TableCard } from '@/components/application/table/table'
import { apiRequest } from '@/lib/api'

type Enquiry = {
  _id: string; referenceNumber?: string; studentName: string; fatherName?: string; motherName?: string;
  guardianName?: string; parentName?: string; phone: string; whatsappNumber?: string; email?: string;
  classApplying: string; academicSession?: string; dateOfBirth?: string; gender?: string;
  previousSchool?: string; address?: string; city?: string; state?: string; pinCode?: string;
  admissionType?: string; message?: string; status?: string; remarks?: string; createdAt?: string;
  reportCard?: { name?: string; url?: string };
}

const columns = [
  { id: 'student', label: 'Student', isRowHeader: true }, { id: 'parent', label: 'Parent' },
  { id: 'class', label: 'Class' }, { id: 'phone', label: 'Mobile' },
  { id: 'session', label: 'Session' }, { id: 'status', label: 'Status' }, { id: 'actions', label: 'Actions' },
] as const
const statuses = ['New', 'Contacted', 'Follow-up', 'Approved', 'Rejected']

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [sessionFilter, setSessionFilter] = useState('')
  const [selected, setSelected] = useState<Enquiry | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (classFilter) params.set('classApplying', classFilter)
      if (sessionFilter) params.set('academicSession', sessionFilter)
      const response = await apiRequest<{ data: Enquiry[] }>(`/admissions/enquiries${params.size ? `?${params}` : ''}`)
      setEnquiries(response.data ?? [])
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load enquiries.') }
    finally { setLoading(false) }
  }, [search, classFilter, sessionFilter])

  useEffect(() => { void load() }, [load])

  const classes = useMemo(() => Array.from(new Set(enquiries.map((item) => item.classApplying).filter(Boolean))).sort(), [enquiries])
  const sessions = useMemo(() => Array.from(new Set(enquiries.map((item) => item.academicSession).filter(Boolean))).sort(), [enquiries])

  const update = async (id: string, patch: { status?: string; remarks?: string }) => {
    await apiRequest<{ data: Enquiry }>(`/admissions/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    await load()
  }
  const remove = async (id: string) => {
    if (!window.confirm('Delete this admission enquiry? This cannot be undone.')) return
    await apiRequest(`/admissions/enquiries/${id}`, { method: 'DELETE' })
    setSelected(null)
    await load()
  }
  const exportCsv = () => {
    const headings = ['Reference','Student','Parent','Mobile','Class','Session','Status','Email','Address','Remarks']
    const rows = enquiries.map((item) => [item.referenceNumber,item.studentName,item.parentName || item.fatherName,item.phone,item.classApplying,item.academicSession,item.status,item.email,[item.address,item.city,item.state,item.pinCode].filter(Boolean).join(', '),item.remarks])
    const csv = [headings, ...rows].map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g,'""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'admission-enquiries.csv'; link.click(); URL.revokeObjectURL(url)
  }

  return (
    <AppLayout title="Admission Enquiries" subtitle="Manage website admission leads">
      <TableCard.Root className="rounded-xl shadow-sm">
        <TableCard.Header title="Enquiries" badge={`${enquiries.length} records`} description="Search, review and manage admission leads"
          contentTrailing={<button onClick={exportCsv} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">Export CSV</button>} />
        <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_180px_180px]">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student or mobile number" className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm"><option value="">All classes</option>{classes.map((item) => <option key={item}>{item}</option>)}</select>
          <select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm"><option value="">All sessions</option>{sessions.map((item) => <option key={item}>{item}</option>)}</select>
        </div>
        {loading ? <p className="p-5 text-sm text-slate-500">Loading enquiries…</p> : error ? <p role="alert" className="p-5 text-sm text-red-600">{error}</p> : enquiries.length === 0 ? <p className="p-5 text-sm text-slate-500">No enquiries found.</p> : (
          <Table aria-label="Admission enquiries">
            <Table.Header columns={columns}>{(column) => <Table.Head id={column.id} isRowHeader={column.id === 'student'} label={column.label} />}</Table.Header>
            <Table.Body items={enquiries}>{(item) => (
              <Table.Row id={item._id} columns={columns}>{(column) => (
                <Table.Cell>
                  {column.id === 'student' && <button onClick={() => setSelected(item)} className="font-semibold text-blue-700">{item.studentName}</button>}
                  {column.id === 'parent' && (item.parentName || item.fatherName || '—')}
                  {column.id === 'class' && item.classApplying}
                  {column.id === 'phone' && item.phone}
                  {column.id === 'session' && (item.academicSession || '—')}
                  {column.id === 'status' && (
                    <select value={item.status || 'New'} onChange={(e) => void update(item._id, { status: e.target.value })} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
                      {statuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  )}
                  {column.id === 'actions' && <button onClick={() => setSelected(item)} className="text-sm font-semibold text-blue-700">View</button>}
                </Table.Cell>
              )}</Table.Row>
            )}</Table.Body>
          </Table>
        )}
      </TableCard.Root>

      {selected && (
        <div className="fixed inset-0 z-[80] flex justify-end bg-slate-950/40" role="dialog" aria-modal="true" aria-label="Enquiry details">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">{selected.referenceNumber || 'Admission enquiry'}</p><h2 className="mt-1 text-2xl font-bold text-slate-900">{selected.studentName}</h2></div>
              <button onClick={() => setSelected(null)} className="size-9 rounded-lg border border-slate-300" aria-label="Close">×</button>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {([
                ['Parent', selected.parentName || selected.fatherName], ['Mobile', selected.phone], ['Class', selected.classApplying],
                ['Session', selected.academicSession], ['Date of birth', selected.dateOfBirth ? new Date(selected.dateOfBirth).toLocaleDateString() : '—'],
                ['Gender', selected.gender], ['Email', selected.email], ['Admission type', selected.admissionType],
                ['Address', [selected.address, selected.city, selected.state, selected.pinCode].filter(Boolean).join(', ')],
              ] as [string,string|undefined][]).map(([label,value]) => <div key={label} className={label === 'Address' ? 'col-span-2' : ''}><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-slate-900">{value || '—'}</dd></div>)}
            </dl>
            {selected.message && <p className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">{selected.message}</p>}
            {selected.reportCard?.url && <a href={selected.reportCard.url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-blue-700">View report card</a>}
            <label className="mt-6 block text-sm font-semibold">Status<select value={selected.status || 'New'} onChange={(e) => { const status=e.target.value; setSelected({...selected,status}); void update(selected._id,{status}) }} className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3">{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="mt-5 block text-sm font-semibold">Internal remarks<textarea defaultValue={selected.remarks || ''} onBlur={(e) => void update(selected._id,{remarks:e.target.value})} className="mt-2 min-h-28 w-full rounded-lg border border-slate-300 p-3" /></label>
            <button onClick={() => void remove(selected._id)} className="mt-6 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Delete enquiry</button>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
