'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function TeacherRegistrationPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/teachers?register=1') }, [router])
  return <div style={{ padding: 32, textAlign: 'center' }}>Opening teacher registration…</div>
}
