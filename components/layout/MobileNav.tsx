"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Lightbulb, Settings, Calendar, User, Mail } from 'lucide-react';

export default function MobileNav() {
  const pathname = usePathname();

  const links = [
    { href: '/dashboard', label: 'Home', icon: Home },
    { href: '/evaluate', label: 'Evaluate', icon: Lightbulb },
    { href: '/management/email', label: 'Email', icon: Mail },
    { href: '/management', label: 'Manage', icon: Settings },
    { href: '/management/calendar', label: 'Events', icon: Calendar },
    { href: '/management/staff', label: 'Staff', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full flex justify-around items-center px-4 py-3 pb-safe bg-white/80 backdrop-blur-xl z-50 rounded-t-2xl shadow-[0_-10px_40px_rgba(2,36,72,0.08)] border-t border-slate-100">
      {links.map((link) => {
        const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname?.startsWith(link.href + '/'));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex flex-col items-center justify-center ${
              isActive ? 'text-accent bg-blue-50 rounded-xl px-3 py-1' : 'text-slate-400'
            }`}
          >
            <link.icon size={20} />
            <span className="text-[10px] font-medium uppercase tracking-widest mt-1">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
