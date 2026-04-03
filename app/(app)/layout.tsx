import AppTopbar from "@/components/layout/AppTopbar";
import MobileNav from "@/components/layout/MobileNav";
import Sidebar from "@/components/layout/Sidebar";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="shell-grid min-h-screen pb-28 text-slate-900 md:pb-0">
      <Sidebar />
      <main className="min-h-screen md:ml-[288px]">
        <AppTopbar />
        <div className="px-4 pb-8 pt-4 md:px-6 md:pb-10">{children}</div>
      </main>
      <MobileNav />
    </div>
  );
}
