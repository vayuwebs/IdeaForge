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
    <nav className="fixed bottom-0 left-0 z-50 flex w-full justify-around rounded-t-[1.5rem] border-t border-[rgba(169,180,185,0.15)] bg-[rgba(247,249,251,0.88)] px-4 py-3 pb-safe shadow-[0_-18px_50px_rgba(42,52,57,0.06)] backdrop-blur-xl md:hidden">
      {links.map((link) => {
        const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname?.startsWith(link.href + '/'));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex flex-col items-center justify-center ${
              isActive ? 'rounded-xl bg-white px-3 py-1 text-[#455f87] shadow-sm' : 'text-[#717c82]'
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
