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
      <div className="h-screen bg-background text-foreground overflow-hidden">
        <Sidebar />
        <main className="md:ml-[248px] h-screen flex flex-col min-w-0 overflow-x-hidden">
          <AppTopbar />
          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </main>
        <CommandCentreShortcut />
        <MobileNav />
      </div>
    </ActionLockProvider>
  )
}
