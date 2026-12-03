'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import AppLayout from '@/components/layout/AppLayout'

export default function StudentRegistrationPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/students?register=1') }, [router])
  return (
    <AppLayout title="Student Registration" subtitle="Create a student profile and enroll them into a class">
      <div role="status" className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600 motion-reduce:animate-none" />
        <p className="font-semibold text-slate-900">Preparing student registration</p>
        <p className="mt-1 text-sm text-slate-500">The student form will open in a moment.</p>
      </div>
    </AppLayout>
  )
}
