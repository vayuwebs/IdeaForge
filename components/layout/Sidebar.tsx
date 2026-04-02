import Link from 'next/link';
import { Home, Lightbulb, Users, Calendar, Settings, User } from 'lucide-react';

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] bg-navy flex flex-col py-6 px-4 z-50 hidden md:flex text-white">
      <div className="flex items-center gap-3 mb-10 px-2">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white shadow-lg">
          <Lightbulb size={18} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight leading-none">IdeaForge</h1>
          <p className="text-[10px] text-blue-200 font-medium tracking-widest uppercase mt-1">The AI Platform</p>
        </div>
      </div>
      <nav className="flex-1 space-y-2">
        <Link href="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium">
          <Home size={20} />
          <span>Dashboard</span>
        </Link>
        <Link href="/evaluate" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium">
          <Lightbulb size={20} />
          <span>Evaluate Idea</span>
        </Link>
        <Link href="/ideas" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium">
          <Users size={20} />
          <span>My Ideas</span>
        </Link>
        <Link href="/management" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium">
          <Settings size={20} />
          <span>Command Centre</span>
        </Link>
        <Link href="/management/calendar" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium">
          <Calendar size={20} />
          <span>Calendar</span>
        </Link>
      </nav>
      <div className="mt-auto space-y-2 pt-6 border-t border-white/10">
        <Link href="/management/staff" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium">
            <User size={20} />
            <span>Staff</span>
        </Link>
      </div>
    </aside>
  );
}
