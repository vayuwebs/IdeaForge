import Link from 'next/link';
import { Home, Lightbulb, Settings, Calendar, User } from 'lucide-react';

export default function MobileNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full flex justify-around items-center px-4 py-3 pb-safe bg-white/80 backdrop-blur-xl z-50 rounded-t-2xl shadow-[0_-10px_40px_rgba(2,36,72,0.08)] border-t border-slate-100">
      <Link href="/" className="flex flex-col items-center justify-center text-accent bg-blue-50 rounded-xl px-3 py-1">
        <Home size={20} />
        <span className="text-[10px] font-medium uppercase tracking-widest mt-1">Home</span>
      </Link>
      <Link href="/evaluate" className="flex flex-col items-center justify-center text-slate-400">
        <Lightbulb size={20} />
        <span className="text-[10px] font-medium uppercase tracking-widest mt-1">Evaluate</span>
      </Link>
      <Link href="/management" className="flex flex-col items-center justify-center text-slate-400">
        <Settings size={20} />
        <span className="text-[10px] font-medium uppercase tracking-widest mt-1">Manage</span>
      </Link>
      <Link href="/management/calendar" className="flex flex-col items-center justify-center text-slate-400">
        <Calendar size={20} />
        <span className="text-[10px] font-medium uppercase tracking-widest mt-1">Events</span>
      </Link>
      <Link href="/management/staff" className="flex flex-col items-center justify-center text-slate-400">
        <User size={20} />
        <span className="text-[10px] font-medium uppercase tracking-widest mt-1">Profile</span>
      </Link>
    </nav>
  );
}
