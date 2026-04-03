import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="bg-bg text-slate-900 min-h-screen pb-24 md:pb-0">
      <Sidebar />
      <main className="md:ml-[240px] min-h-screen">
        {children}
      </main>
      <MobileNav />
    </div>
  )
}
