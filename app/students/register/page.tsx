'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function StudentRegistrationPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/students?register=1') }, [router])
  return <div style={{ padding: 32, textAlign: 'center' }}>Opening student registration…</div>
}
