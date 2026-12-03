import { notFound } from 'next/navigation'
import { FeesManagementPage } from '@/components/fees/FeesManagement'

const SECTION_VIEWS = {
  structure: 'structure',
  collect: 'collect',
  advance: 'advance',
  dues: 'dues',
  reports: 'reports',
  history: 'history',
  finance: 'finance',
} as const

export default function FeeSectionPage({ params }: { params: { section: string } }) {
  const view = Object.entries(SECTION_VIEWS).find(([section]) => section === params.section)?.[1]
  if (!view) notFound()
  return <FeesManagementPage view={view} />
}
