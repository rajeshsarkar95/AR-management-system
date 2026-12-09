'use client';
import Image from 'next/image';
import { type FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import { AlertCircle, BookOpen, Eye, EyeOff, Loader2, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';

export default function LoginPage(){
  const router = useRouter();
  const [role, setRole] = useState<'admin' | 'teacher'>('admin');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(false);
  const [form, setForm] = useState({email:'',password:''});
  
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.email.trim()){
      setError('Please enter your email address.');
      return;
    }
    if (!form.password){
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ token?: string; user?: unknown }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          role,
        }),
      })
      if (!data?.token){
        throw new Error('No token received. Please try again.');
      }
      const storage = remember ? localStorage : sessionStorage;
      for (const store of [localStorage, sessionStorage]){
        for (const key of ['token', 'accessToken', 'authToken', 'user', 'auth', 'accountRole']){
          store.removeItem(key);
        }
      }
      storage.setItem('token',data.token);
      storage.setItem('accountRole',role);
      if (data?.user){
        storage.setItem('user',JSON.stringify(data.user));
      }
      router.push('/dashboard');
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'TypeError') {
        setError('Cannot reach the server. Check your internet connection.');
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-8 sm:px-6 lg:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-[30rem] w-[30rem] rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30 md:min-h-[640px] md:grid-cols-[1.05fr_0.95fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 px-7 py-9 text-white sm:px-10 sm:py-11 lg:px-12 lg:py-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full border border-white/10" />

          <div className="relative">
            <div className="mb-10 flex items-center gap-4 md:mb-16">
              <Image
                src="/images/ARPS_Public_School_logo.svg"
                alt="A.R. Public School emblem"
                width={76}
                height={76}
                priority
                className="h-[68px] w-[68px] rounded-full border border-white/20 bg-white object-cover shadow-lg sm:h-[76px] sm:w-[76px]"
              />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">School portal</p>
                <p className="mt-1 text-lg font-bold tracking-tight sm:text-xl">A.R. Public School</p>
              </div>
            </div>

            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Welcome back</p>
            <h1 className="max-w-md text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]">
              Everything your school needs, in one place.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/80 sm:text-base">
              Sign in to manage students, teachers, admissions, and everyday school operations.
            </p>
          </div>

          <div className="relative mt-10 flex items-center gap-2 text-xs text-blue-100/70">
            <LockKeyhole size={15} aria-hidden="true" />
            <span>Secure access for authorized school users</span>
          </div>
        </section>

        <section className="flex items-center px-6 py-9 sm:px-10 sm:py-12 lg:px-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8">
              <p className="text-sm font-semibold text-blue-700">A.R. Public School</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Sign in to your account</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Choose your account type, then enter your credentials.</p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5" aria-label="Choose account type">
              {(['admin', 'teacher'] as const).map((accountRole) => {
                const selected = role === accountRole;
                const RoleIcon = accountRole === 'admin' ? ShieldCheck : BookOpen;
                return (
                  <button
                    key={accountRole}
                    type="button"
                    onClick={() => { setRole(accountRole); setError(''); }}
                    aria-pressed={selected}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                      selected
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <RoleIcon size={16} aria-hidden="true" />
                    {accountRole === 'admin' ? 'Administrator' : 'Teacher'}
                  </button>
                );
              })}
            </div>

            {error && (
              <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
                <div className="relative">
                  <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    placeholder={role === 'admin' ? 'admin@school.edu' : 'teacher@school.edu'}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    autoComplete="email"
                    required
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="login-password"
                    name="password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    autoComplete="current-password"
                    required
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((visible) => !visible)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    aria-pressed={showPass}
                    className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    {showPass ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-700 focus:ring-blue-600"
                  />
                  Remember me
                </label>
                <span className="text-right text-xs text-slate-500">Need access? Contact your administrator.</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-950/15 transition hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                    Signing in…
                  </>
                ) : (
                  `Sign in as ${role === 'admin' ? 'Administrator' : 'Teacher'}`
                )}
              </button>
            </form>

            <p className="mt-7 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-slate-400">
              Your credentials are used only to access the school management portal.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
const styles: Record<string, React.CSSProperties> = {
  wrap: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f2544 0%, #1a3a6b 60%, #0f3460 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    fontFamily: "'DM Sans', sans-serif",
  },
  card: {
    background: '#fff',
    borderRadius: 20,
    padding: '2.5rem',
    width: '100%',
    maxWidth: 420,
    boxShadow: '0 24px 64px rgba(0,0,0,0.28)',
  },
  logoRow: {
    textAlign: 'center',
    marginBottom: '2rem',
  },
  appTitle: {
    fontSize: 26,
    fontWeight: 700,
    color: '#0f2544',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  appSub: {
    fontSize: 13,
    color: '#94a3b8',
  },
  roleRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
    marginBottom: '1.5rem',
    background: '#f1f5f9',
    borderRadius: 12,
    padding: 4,
  },
  roleBtn: {
    padding: '9px 12px',
    border: 'none',
    borderRadius: 9,
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    background: 'transparent',
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    transition: 'all 0.2s',
  },
  roleBtnActive: {
    background: '#0f2544',
    color: '#fff',
    boxShadow: '0 2px 8px rgba(15,37,68,0.25)',
  },
  errorBox: {
    background: '#fef2f2',
    border: '1.5px solid #fecaca',
    borderRadius: 10,
    padding: '10px 14px',
    marginBottom: '1.1rem',
    color: '#b91c1c',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  field: {
    marginBottom: '1.1rem',
  },
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: '#475569',
    marginBottom: 6,
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#94a3b8',
    pointerEvents: 'none',
  },
  input: {
    width: '100%',
    border: '1.5px solid #e2e8f0',
    borderRadius: 10,
    padding: '11px 12px 11px 38px',
    fontSize: 14,
    color: '#0f2544',
    outline: 'none',
    background: '#fafbfc',
    fontFamily: 'inherit',
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#94a3b8',
    display: 'flex',
    alignItems: 'center',
    padding: 0,
  },
  extras: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.4rem',
  },
  rememberLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 13,
    color: '#64748b',
    cursor: 'pointer',
  },
  forgot: {
    fontSize: 13,
    color: '#1a3a6b',
    fontWeight: 600,
    textDecoration: 'none',
  },
  submitBtn: {
    width: '100%',
    padding: '13px',
    borderRadius: 12,
    border: 'none',
    background: '#0f2544',
    color: '#fff',
    fontSize: 15,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    fontFamily: 'inherit',
  },
  spinner: {
    display: 'inline-block',
    width: 16,
    height: 16,
    border: '2px solid rgba(255,255,255,0.35)',
    borderTopColor: '#fff',
    borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  },
  footerNote: {
    textAlign: 'center',
    marginTop: '1.25rem',
    fontSize: 12,
    color: '#cbd5e1',
  },
};