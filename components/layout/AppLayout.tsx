'use client'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

interface AppLayoutProps {
  children: React.ReactNode
  title: string
  subtitle?: string
}
export default function AppLayout({ children, title, subtitle }: AppLayoutProps) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content min-w-0">
        <Topbar title={title} subtitle={subtitle} />
        <main className="page-content page-enter min-w-0">
          {children}
        </main>
      </div>
    </div>
  )
}
