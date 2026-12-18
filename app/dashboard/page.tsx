'use client'
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { API_BASE_URL } from '@/lib/api';
import Link from 'next/link';
import {
  RefreshCw, Download, Bell, Search, Printer, Moon, Sun, X, CheckCircle2, AlertCircle,
  GraduationCap, Users, BookOpen, UserCheck, UserX, Wallet, Megaphone, MessageSquare,
  UserPlus, FilePlus2, ClipboardCheck, AlertTriangle, ArrowUpRight, ArrowDownRight,
  Activity, CalendarDays, TrendingUp, School, Zap, Circle, Globe, type LucideIcon,
} from 'lucide-react';
interface Exam {
  _id:string; name:string; class:string; subject:string; examDate:string;
  totalMarks:number; status: 'upcoming' | 'completed' | 'cancelled';
  createdAt:string; updatedAt:string; __v:number;
}
interface DashboardData {
  students:{total:number;presentToday:number;absentToday:number};
  teachers:{total:number};
  classes:{total:number};
  fees:{totalAmount:number;paidAmount:number;pendingCount:number;collectionPct:number};
  notices:{total:number};
  sms: {sentToday:number};
  upcomingExams:Exam[];
  classAttendance?: { class:string; present:number; total:number }[];
  topDefaulters?: { name:string; class:string; amountDue:number }[];
}
interface StatCard { label:string; value:number; suffix?:string; icon:string; color:string; bg:string; change:string; up:boolean; isCurrency?:boolean }
interface ActivityItem {icon:string;text:string;time:string;color:string}
interface QuickAction  { href: string; label: string; icon: string; color:string;bg:string}
interface FeeSummaryItem { label: string; value: string; color:string;bg:string}
interface Toast { id:number; type:'success'|'error'|'info'; text:string }
interface AdmissionEnquiry {
  _id:string;
  parentName:string;
  studentName:string;
  classApplying:string;
  phone:string;
  status?:string;
  createdAt?:string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { href:'/attendance',label: 'Mark Attendance',icon:'✅',color:'#059669',bg:'#d1fae5'},
  { href:'/sms',label:'Send SMS',icon:'📱',color:'#0284c7',bg:'#e0f2fe'},
  { href:'/students',label:'Add Student',icon:'➕',color:'#7c3aed',bg:'#ede9fe'},
  { href:'/notices',label:'Post Notice',icon:'📢',color:'#db2777',bg:'#fce7f3'},
  { href:'/fees',label:'Collect Fee',icon:'💰',color:'#d97706',bg:'#fef3c7'},
  { href:'/exams',label:'Add Exam',icon:'📝',color:'#1e3a5f',bg:'#e0e7ff'},
  { href:'/enquiries',label:'View Enquiries',icon:'📋',color:'#0369a1',bg:'#e0f2fe'},
];
const WEBSITE_PAGES = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/academics', label: 'Academics' },
  { href: '/facilities', label: 'Facilities' },
  { href: '/admissions', label: 'Admissions' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/contact', label: 'Contact' },
];
const ATTENDANCE_TREND = [
  { day: 'Mon', pct: 92 }, { day: 'Tue', pct: 88 }, { day: 'Wed', pct: 95 },
  { day: 'Thu', pct: 90 }, { day: 'Fri', pct: 93 }, { day: 'Sat', pct: 85 },
];
const API_URL  = `${API_BASE_URL}/dashboard`;
const TIMEOUT_MS = 20_000;
const MAX_RETRY  = 2;
const AUTO_REFRESH_MS = 60_000;

const LIGHT = '[--surface:#ffffff] [--muted-surface:#f8fafc] [--line:#e2e8f0] [--ink:#0f172a] [--muted:#64748b]';
const DARK  = '[--surface:#111827] [--muted-surface:#1e293b] [--line:#263449] [--ink:#f1f5f9] [--muted:#94a3b8]';
const CARD = 'min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-sm transition-shadow duration-200 hover:shadow-md print:break-inside-avoid print:shadow-none';
const BUTTON = 'relative inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)] shadow-sm transition hover:bg-[var(--muted-surface)] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500';
const CARD_LINK = 'inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 transition hover:text-indigo-400';
const ICONS: Record<string, LucideIcon> = {
  '🎓':GraduationCap, '👩‍🏫':Users, '📚':BookOpen, '✅':UserCheck, '❌':UserX, '💰':Wallet,
  '📢':Megaphone, '📱':MessageSquare, '➕':UserPlus, '📝':FilePlus2, '⚠️':AlertTriangle,
};

function formatINR(amount: number):string{
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(1)}L`;
  if (amount >= 1_000) return `₹${(amount / 1_000).toFixed(1)}K`;
  return `₹${amount}`;
}
function deduplicateExams(exams:Exam[]):Exam[]{
  const seen = new Map<string,Exam>();
  for (const exam of exams){
    const key = `${exam.name}-${exam.class}-${exam.subject}-${exam.examDate}`;
    if (!seen.has(key)) seen.set(key,exam);
  }
  return Array.from(seen.values());
}
function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of ['token', 'accessToken', 'authToken']) {
      const value = storage.getItem(key)?.trim().replace(/^Bearer\s+/i, '');
      if (value && value !== 'null' && value !== 'undefined') return value;
    }
  }
  return null;
}
function clearSession(){
  ['token', 'accessToken', 'authToken', 'user', 'auth', 'accountRole'].forEach((k)=>{ localStorage.removeItem(k); sessionStorage.removeItem(k); });
}
async function fetchWithTimeout(url:string,options:RequestInit,ms:number):Promise<Response>{
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),ms);
  try { return await fetch(url,{...options, signal:controller.signal}); }
  finally { clearTimeout(timer); }
}
function downloadCSV(stats: StatCard[]) {
  const rows = [
    ['Metric', 'Value', 'Detail'],
    ...stats.map(s => [s.label, s.isCurrency ? formatINR(s.value) : String(s.value), s.change]),
  ];
  const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dashboard-snapshot-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
interface RecentActivityResponse {
  recentSms: Array<{ _id: string; student?: { name?: string }; recipientName?: string; status: string; smsType: string; createdAt: string }>;
  recentNotices: Array<{ _id: string; title: string; publishedAt: string }>;
  recentFees: Array<{ _id: string; student?: { name?: string }; payments?: Array<{ amount: number; paidOn?: string }>; updatedAt: string }>;
}
function mapRecentActivity(data: RecentActivityResponse): ActivityItem[] {
  const items: Array<ActivityItem & { timestamp: number }> = [
    ...data.recentSms.map((item) => ({
      icon: item.status === 'failed' ? '⚠️' : '📱',
      text: `${item.smsType.replace(/_/g, ' ')} SMS ${item.status}${item.student?.name ? ` — ${item.student.name}` : ''}`,
      time: new Date(item.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      color: item.status === 'failed' ? '#fee2e2' : '#e0f2fe',
      timestamp: Date.parse(item.createdAt),
    })),
    ...data.recentNotices.map((item) => ({
      icon: '📢',
      text: `Notice published: ${item.title}`,
      time: new Date(item.publishedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      color: '#e0f2fe',
      timestamp: Date.parse(item.publishedAt),
    })),
    ...data.recentFees.map((item) => {
      const payment = item.payments?.[item.payments.length - 1];
      const timestamp = Date.parse(payment?.paidOn || item.updatedAt);
      return {
        icon: '💰',
        text: `Fee received${item.student?.name ? `: ${item.student.name}` : ''}${payment ? ` — ₹${payment.amount.toLocaleString('en-IN')}` : ''}`,
        time: new Date(timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        color: '#d1fae5',
        timestamp,
      };
    }),
  ];
  return items
    .filter((item) => Number.isFinite(item.timestamp))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 6)
    .map(({ timestamp: _timestamp, ...item }) => item);
}
function useCountUp(target: number, durationMs = 700) {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    const start = performance.now();
    const from = 0;
    function tick(now: number) {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3); 
      setValue(Math.round(from + (target - from) * eased));
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
    }
    frameRef.current = requestAnimationFrame(tick);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [target, durationMs]);
  return value;
}
function StatCardView({ stat, index }: { stat: StatCard; index: number }) {
  const animated = useCountUp(stat.value);
  const displayValue = stat.isCurrency ? formatINR(animated) : `${animated}${stat.suffix ?? ''}`;
  const Icon = ICONS[stat.icon] ?? Circle;
  const Trend = stat.up ? ArrowUpRight : ArrowDownRight;
  return (
    <div className={`${CARD} group relative overflow-hidden p-5 transition-all hover:-translate-y-0.5`} style={{ transitionDelay: `${index * 10}ms` }}>
      <div className="absolute inset-x-0 top-0 h-0.5 opacity-0 transition-opacity group-hover:opacity-100" style={{ background: stat.color }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-sm font-medium text-[var(--muted)]">{stat.label}</p>
          <h3 className="m-0 mt-2 text-3xl font-semibold tabular-nums tracking-tight text-[var(--ink)]">{displayValue}</h3>
        </div>
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-110" style={{ background: stat.bg, color: stat.color }}>
          <Icon size={20} />
        </div>
      </div>
      <div className={`mt-4 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${stat.up ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>
        <Trend size={12} /> {stat.change}
      </div>
    </div>
  );
}
function AttendanceTrendChart({ data }: { data: { day: string; pct: number }[] }) {
  const max = 100;
  return (
    <div className="flex h-52 items-stretch gap-2 sm:gap-4" role="img" aria-label="Attendance trend, last 6 days">
      {data.map((d) => (
        <div key={d.day} className="group flex flex-1 flex-col items-center gap-2" title={`${d.day}: ${d.pct}%`}>
          <span className="text-xs font-semibold tabular-nums text-[var(--ink)]">{d.pct}%</span>
          <div className="flex w-full flex-1 items-end rounded-lg bg-[var(--muted-surface)]">
            <div className="w-full rounded-lg transition-all duration-300 group-hover:brightness-110"
              style={{ height: `${(d.pct / max) * 100}%`, background: d.pct >= 90 ? '#059669' : d.pct >= 80 ? '#0891b2' : '#d97706' }} />
          </div>
          <span className="text-xs text-[var(--muted)]">{d.day}</span>
        </div>
      ))}
    </div>
  );
}
function StatSkeleton(){
  return (
    <div className={`${CARD} animate-pulse p-5`}>
      <div className="flex justify-between">
        <div className="h-3 w-24 rounded bg-[var(--line)]" />
        <div className="h-11 w-11 rounded-xl bg-[var(--line)]" />
      </div>
      <div className="h-7 w-20 rounded bg-[var(--line)]" />
      <div className="mt-4 h-4 w-28 rounded-full bg-[var(--line)]" />
    </div>
  );
}
function CardHeader({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
      <h3 className="m-0 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
        <Icon size={16} className="text-indigo-500" /> {title}
      </h3>
      {children}
    </div>
  );
}
function Badge({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-500">{children}</span>;
}
function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="m-0 py-8 text-center text-sm text-[var(--muted)]">{children}</p>;
}

let toastIdCounter = 0;

export default function Dashboard(){
  const [dashData,setDashData] = useState<DashboardData | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [admissionEnquiries,setAdmissionEnquiries] = useState<AdmissionEnquiry[]>([]);
  const [loading,setLoading]  = useState(true);
  const [retrying,setRetrying] = useState(false);
  const [error,setError]    = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [examSearch, setExamSearch] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const pushToast = useCallback((type: Toast['type'], text: string) => {
    const id = ++toastIdCounter;
    setToasts(t => [...t, { id, type, text }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);
  useEffect(() => {
    const saved = localStorage.getItem('dashboard-theme');
    if (saved === 'dark') setDarkMode(true);
  }, []);
  useEffect(() => {
    localStorage.setItem('dashboard-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);
  const fetchDashboard = useCallback(async (attempt = 1, silent = false)=>{
    try {
      if (!silent) setLoading(true);
      setError(null);
      const token = getToken();
      if (!token) throw new Error('You are not signed in. Please sign in to view the dashboard.');
      let response:Response;
      let activityResponse:Response;
      let enquiriesResponse:Response;
      try {
        [response, activityResponse, enquiriesResponse] = await Promise.all([
          fetchWithTimeout(API_URL, { method:'GET',headers:{Authorization:`Bearer ${token}`}}, TIMEOUT_MS),
          fetchWithTimeout(`${API_URL}/recent-activity`, { method:'GET',headers:{Authorization:`Bearer ${token}`}}, TIMEOUT_MS),
          fetchWithTimeout(`${API_BASE_URL}/admissions/enquiries`, { method:'GET',headers:{Authorization:`Bearer ${token}`}}, TIMEOUT_MS),
        ]);
      } catch (fetchErr:any){
        if (attempt < MAX_RETRY){
          setRetrying(true);
          await new Promise((r)=> setTimeout(r,3000));
          setRetrying(false);
          return fetchDashboard(attempt + 1, silent);
        }
        throw new Error('Cannot reach the server. It may be waking up — please wait a moment and try again.');
      }
      if (response.status === 401 || activityResponse.status === 401) {
        clearSession();
        throw new Error('Your session expired. Please sign in again.');
      }
      const [json, activityJson, enquiriesJson] = await Promise.all([
        response.json(),
        activityResponse.json(),
        enquiriesResponse.json().catch(() => ({})),
      ]);
      if (!response.ok){ throw new Error(json?.message || `Server error (${response.status})`); }
      if (!activityResponse.ok) throw new Error(activityJson?.message || `Server error (${activityResponse.status})`);
      if (enquiriesResponse.ok && enquiriesJson.success) {
        setAdmissionEnquiries(Array.isArray(enquiriesJson.data) ? enquiriesJson.data : []);
      }
      if (json.success && json.data){
        setDashData(json.data);
        if (activityJson.success && activityJson.data) setRecentActivity(mapRecentActivity(activityJson.data));
        setLastUpdated(new Date());
        if (silent) pushToast('success', 'Dashboard refreshed');
      } else {
        throw new Error(json?.message || 'Unexpected response from server.');
      }
    } catch (err:any){
      setError(err.message || 'Something went wrong.');
      if (silent) pushToast('error', 'Refresh failed');
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  },[pushToast]);
  useEffect(()=> {fetchDashboard();},[fetchDashboard]);
  useEffect(() => {
    const loadAdmissionEnquiries = async () => {
      const token = getToken();
      if (!token) return;
      try {
        const response = await fetchWithTimeout(
          `${API_BASE_URL}/admissions/enquiries`,
          { method:'GET', headers:{Authorization:`Bearer ${token}`}},
          TIMEOUT_MS,
        );
        if (!response.ok) return;
        const json = await response.json();
        if (json.success && Array.isArray(json.data)) setAdmissionEnquiries(json.data);
      } catch {
        // Keep the last successfully loaded enquiries visible when polling fails.
      }
    };
    const id = window.setInterval(loadAdmissionEnquiries, AUTO_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => fetchDashboard(1, true), AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, fetchDashboard]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifs(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);
  
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'r' || e.key === 'R') { fetchDashboard(1, true); }
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus(); }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [fetchDashboard]);
  const students      = dashData?.students      ?? {total:0,presentToday:0,absentToday:0};
  const teachers      = dashData?.teachers      ?? {total:0};
  const classes       = dashData?.classes       ?? {total:0};
  const fees          = dashData?.fees          ?? {totalAmount:0,paidAmount:0,pendingCount:0,collectionPct:0};
  const notices       = dashData?.notices       ?? {total:0};
  const sms           = dashData?.sms           ?? {sentToday:0};
  const upcomingExams = dashData?.upcomingExams ?? [];
  const classAttendance = dashData?.classAttendance ?? [];
  const topDefaulters = dashData?.topDefaulters ?? [];
  const pendingFees   = fees.totalAmount - fees.paidAmount;
  const attendancePct = students.total > 0 ? ((students.presentToday / students.total) * 100).toFixed(1) : '0.0';
  const absentPct     = students.total > 0 ? ((students.absentToday  / students.total) * 100).toFixed(1) : '0.0';
  const stats: StatCard[] = useMemo(() => [
    { label:'Total Students',value: students.total,icon:'🎓',color:'#1e3a5f',bg:'#e0e7ff',change:'Enrolled',up:true},
    { label:'Teachers',value:teachers.total,icon:'👩‍🏫',color:'#7c3aed',bg:'#ede9fe',change:'On staff',up:true},
    { label:'Classes',value: classes.total,icon:'📚',color:'#0891b2', bg: '#e0f2fe',change:'All active',up:true},
    { label:'Present Today',value: students.presentToday,icon:'✅',color:'#059669',bg:'#d1fae5', change:`${attendancePct}% attendance`,up:true},
    { label: 'Absent Today',value: students.absentToday,icon:'❌',color:'#dc2626',bg:'#fee2e2',change:`${absentPct}% absent`,up: false},
    { label:'Fee Pending',value:pendingFees,icon:'💰',color:'#d97706',bg: '#fef3c7',change: `${fees.pendingCount} students`, up: false, isCurrency:true},
    { label: 'Notices',value: notices.total,icon:'📢',color:'#db2777',bg:'#fce7f3',change:'Published',up:false},
    { label: 'SMS Sent Today',value: sms.sentToday,icon:'📱',color:'#0284c7',bg:'#e0f2fe',change: 'Alerts sent',up:true},
  ], [students, teachers, classes, fees, notices, sms, attendancePct, absentPct, pendingFees]);
  const feeSummary: FeeSummaryItem[] = useMemo(() => [
    { label:'Total Collected',value:formatINR(fees.paidAmount),color:'#059669',bg:'#d1fae5'},
    { label:'Pending',value:formatINR(pendingFees),color:'#d97706',bg:'#fef3c7'},
    { label:'Overdue',value:'₹0',color:'#dc2626',bg:'#fee2e2'},
    { label:'Collection Rate',value: `${fees.collectionPct}%`,color:'#1e3a5f',bg:'#e0e7ff'},
  ], [fees, pendingFees]);
  const filteredExams = useMemo(() => {
    const deduped = deduplicateExams(upcomingExams);
    if (!examSearch.trim()) return deduped;
    const q = examSearch.toLowerCase();
    return deduped.filter(e => e.name.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q) || e.class.toLowerCase().includes(q));
  }, [upcomingExams, examSearch]);

  const notifications = useMemo(() => ([
    { text: `${notices.total} notices published`, time: 'Today' },
    { text: `${students.absentToday} students absent today`, time: 'Today' },
    { text: `${fees.pendingCount} students have pending fees`, time: 'Today' },
  ]), [notices.total, students.absentToday, fees.pendingCount]);

  return (
    <AppLayout title="Dashboard" subtitle={`Welcome back! Today is ${new Date().toDateString()}`}>
      <div className={`${darkMode ? `dark ${DARK}` : LIGHT} min-h-full space-y-2 rounded-2xl text-[var(--ink)] antialiased ${darkMode ? 'bg-[#0b1120] p-3 sm:p-5' : ''}`}>
        <div className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-80 print:hidden" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-sm shadow-xl">
              <span className={t.type === 'success' ? 'text-emerald-500' : t.type === 'error' ? 'text-rose-500' : 'text-indigo-500'}>
                {t.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              </span>
              <span className="flex-1">{t.text}</span>
              <button type="button" className="border-0 bg-transparent p-1 text-[var(--muted)]" onClick={() => setToasts(ts => ts.filter(x => x.id !== t.id))} aria-label="Dismiss"><X size={14} /></button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {lastUpdated && (
            <span className="mr-auto inline-flex w-full items-center gap-2 text-xs text-[var(--muted)] sm:w-auto">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <label className={`${BUTTON} cursor-pointer`}>
              <input type="checkbox" className="accent-indigo-600" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />
              Auto-refresh
            </label>
            <button onClick={() => fetchDashboard(1, true)} className={BUTTON} title="Refresh now (R)" aria-label="Refresh dashboard">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> <span className="hidden sm:inline">Refresh</span>
            </button>
            <button onClick={() => { downloadCSV(stats); pushToast('info', 'CSV export started'); }} className={BUTTON} title="Export snapshot as CSV" aria-label="Export CSV">
              <Download size={14} /> <span className="hidden sm:inline">Export</span>
            </button>
            <button onClick={() => window.print()} className={BUTTON} title="Print dashboard" aria-label="Print dashboard">
              <Printer size={14} /> <span className="hidden sm:inline">Print</span>
            </button>
            <button onClick={() => setDarkMode(d => !d)} className={BUTTON} title="Toggle theme" aria-label="Toggle dark mode">
              {darkMode ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <div ref={notifRef} className="static sm:relative">
              <button onClick={() => setShowNotifs(v => !v)} className={BUTTON} title="Notifications" aria-label="Notifications" aria-expanded={showNotifs}>
                <Bell size={14} />
                {notifications.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />}
              </button>
              {showNotifs && (
                <div className="absolute left-4 right-4 z-40 mt-2 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl sm:left-auto sm:right-0 sm:w-72">
                  <div className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold">Notifications</div>
                  {notifications.map((n, i) => (
                    <div key={i} className="px-4 py-3 transition hover:bg-[var(--muted-surface)]">
                      <p className="m-0 text-sm">{n.text}</p><span className="text-xs text-[var(--muted)]">{n.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600">
            <span className="flex items-center gap-2"><AlertTriangle size={16} /> {error}</span>
            <button onClick={() => fetchDashboard()} className="rounded-lg border-0 bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500">Retry</button>
          </div>
        )}
        {retrying && <div className="animate-pulse rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-600">⏳ Server is waking up, retrying…</div>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <StatSkeleton key={i} />)
            : stats.map((s, i) => <StatCardView key={s.label} stat={s} index={i} />)}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
            <div className={`${CARD}`}>
              <CardHeader icon={Activity} title="Recent Activity"><Badge>Today</Badge></CardHeader>
              <div className="px-5 py-3">
                {recentActivity.map((a, i)=>{
                  const Icon = ICONS[a.icon] ?? Circle;
                  return (
                    <div key={i} className="relative flex gap-3 py-3">
                      {i < recentActivity.length - 1 && <span className="absolute bottom-0 left-[17px] top-12 w-px bg-[var(--line)]" />}
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-700" style={{background:a.color}}><Icon size={16} /></div>
                      <div className="min-w-0">
                        <h4 className="m-0 break-words text-sm font-medium">{a.text}</h4>
                        <p className="m-0 mt-0.5 text-xs text-[var(--muted)]">{a.time}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={CARD}>
              <CardHeader icon={TrendingUp} title="Attendance Trend"><Badge>Last 6 days</Badge></CardHeader>
              <div className="p-5"><AttendanceTrendChart data={ATTENDANCE_TREND} /></div>
            </div>
            <div className={`${CARD} flex-1`}>
              <CardHeader icon={Wallet} title="Fee Collection Overview">
                <Link href="/fees" className={`${BUTTON} no-underline`}>Manage Fees</Link>
              </CardHeader>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-3">
                  {feeSummary.map((f,i)=>(
                    <div key={i} className="rounded-xl border border-[var(--line)] bg-[var(--muted-surface)] p-4">
                      <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                        <span className="h-2 w-2 rounded-full" style={{ background:f.color }} />{f.label}
                      </div>
                      <div className="mt-2 text-xl font-semibold tabular-nums">{f.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-xs text-[var(--muted)]">
                    <span>Collection Progress</span><span>{fees.collectionPct}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--muted-surface)]">
                    <div className="h-full rounded-full bg-indigo-600 transition-all duration-700" style={{ width: `${fees.collectionPct}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <div className={`${CARD} print:hidden`}>
              <CardHeader icon={Globe} title="Public Website" />
              <div className="grid grid-cols-2 gap-2 p-4">
                {WEBSITE_PAGES.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--ink)] no-underline transition hover:-translate-y-0.5 hover:bg-[var(--muted-surface)]"
                  >
                    {page.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className={`${CARD} print:hidden`}>
              <CardHeader icon={GraduationCap} title="Admission Enquiries">
                <Link href="/enquiries" className={CARD_LINK}>View all</Link>
              </CardHeader>
              {admissionEnquiries.length === 0 ? (
                <p className="p-4 text-sm text-[var(--muted)]">No admission enquiries yet.</p>
              ) : (
                <div className="divide-y divide-[var(--line)] px-4">
                  {admissionEnquiries.slice(0, 5).map((enquiry) => (
                    <div key={enquiry._id} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--ink)]">{enquiry.studentName}</p>
                          <p className="truncate text-xs text-[var(--muted)]">Parent: {enquiry.parentName}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-indigo-500/10 px-2 py-1 text-[11px] font-semibold text-indigo-500">
                          Class {enquiry.classApplying}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)]">{enquiry.phone}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className={`${CARD} print:hidden`}>
              <CardHeader icon={Zap} title="Quick Actions" />
              <div className="grid grid-cols-2 gap-3 p-4">
                {QUICK_ACTIONS.map((a)=>{
                  const Icon = a.href === '/attendance' ? ClipboardCheck : ICONS[a.icon] ?? Circle;
                  return (
                    <Link key={a.href} href={a.href}
                      className="group flex flex-col items-start gap-2 rounded-xl border border-[var(--line)] p-3 no-underline transition hover:-translate-y-0.5 hover:bg-[var(--muted-surface)] hover:shadow-sm">
                      <span className="grid h-8 w-8 place-items-center rounded-lg transition-transform group-hover:scale-110" style={{ background:a.bg, color:a.color }}><Icon size={16} /></span>
                      <span className="text-xs font-semibold text-[var(--ink)]">{a.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
            <div className={CARD}>
              <CardHeader icon={CalendarDays} title="Upcoming Exams">
                <Link href="/exams" className={CARD_LINK}>View all</Link>
              </CardHeader>
              <div className="px-4 py-3">
                <div className="relative mb-2 print:hidden">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    ref={searchRef}
                    value={examSearch}
                    onChange={(e) => setExamSearch(e.target.value)}
                    placeholder="Search by name, subject or class… (/)"
                    aria-label="Search exams"
                    className="box-border h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--muted-surface)] pl-9 pr-3 text-sm text-[var(--ink)] outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                {loading ? (
                  <EmptyState>Loading…</EmptyState>
                ) : filteredExams.length === 0 ? (
                  <EmptyState>{examSearch ? 'No matching exams' : 'No upcoming exams'}</EmptyState>
                ) : (
                  filteredExams.map((exam)=> (
                    <div key={exam._id} className="flex items-start gap-3 border-b border-[var(--line)] py-3 last:border-b-0">
                      <Badge>Class {exam.class}</Badge>
                      <div className="min-w-0">
                        <p className="m-0 text-sm font-semibold">{exam.name} – {exam.subject}</p>
                        <p className="m-0 text-xs text-[var(--muted)]">
                          {new Date(exam.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {' · '}{exam.totalMarks} marks
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className={CARD}>
              <CardHeader icon={School} title="Class-wise Attendance">
                <Link href="/attendance" className={CARD_LINK}>Details</Link>
              </CardHeader>
              <div className="px-5 py-4">
                {classAttendance.length === 0 ? (
                  <EmptyState>No class-wise data available yet</EmptyState>
                ) : (
                  classAttendance.map(c => {
                    const pct = c.total > 0 ? Math.round((c.present / c.total) * 100) : 0;
                    return (
                      <div key={c.class} className="mb-4 last:mb-0">
                        <div className="mb-1.5 flex justify-between text-xs">
                          <span className="font-semibold">Class {c.class}</span>
                          <span className="tabular-nums text-[var(--muted)]">{c.present}/{c.total} ({pct}%)</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--muted-surface)]">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: pct >= 90 ? '#059669' : pct >= 75 ? '#0891b2' : '#dc2626' }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            <div className={`${CARD} flex-1`}>
              <CardHeader icon={AlertTriangle} title="Top Fee Defaulters">
                <Link href="/fees" className={CARD_LINK}>View all</Link>
              </CardHeader>
              <div className="px-3 py-2">
                {topDefaulters.length === 0 ? (
                  <EmptyState>No defaulter data available yet</EmptyState>
                ) : (
                  topDefaulters.slice(0, 5).map((d, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition hover:bg-[var(--muted-surface)]">
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-semibold">{d.name}</p>
                        <p className="m-0 text-xs text-[var(--muted)]">Class {d.class}</p>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-rose-500">{formatINR(d.amountDue)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}