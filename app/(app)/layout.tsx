import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'
import CommandCentreShortcut from '@/components/layout/CommandCentreShortcut'
import AppTopbar from '@/components/layout/AppTopbar'
import { ActionLockProvider } from '@/components/ui/action-lock-provider'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ActionLockProvider>
      <div className="min-h-screen bg-background text-foreground pb-24 md:pb-0">
        <Sidebar />
        <main className="md:ml-[248px] min-h-screen flex flex-col min-w-0 overflow-x-hidden">
          <AppTopbar />
          {children}
        </main>
        <CommandCentreShortcut />
        <MobileNav />
      </div>
    </ActionLockProvider>
  )
}
