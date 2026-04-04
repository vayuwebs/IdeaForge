"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, Calendar, CheckSquare, FileText, Home, Settings, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppRole } from '@/lib/access';
import { getMobileLinks } from '@/components/layout/navigation';

const iconMap = {
  home: Home,
  building2: Building2,
  checkSquare: CheckSquare,
  fileText: FileText,
  calendar: Calendar,
  settings: Settings,
  sparkles: Sparkles,
} as const;

export default function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<AppRole>('member');

  useEffect(() => {
    async function loadAccess() {
      try {
        const res = await fetch('/api/access/context', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.access?.role) {
          setRole(data.access.role);
        }
      } catch (error) {
        console.error('Failed to load mobile navigation access context:', error);
      }
    }

    loadAccess();
  }, []);

  const links = getMobileLinks(role);

  useEffect(() => {
    for (const link of links) {
      router.prefetch(link.href);
    }
  }, [links, router]);

  function isLinkActive(href: string) {
    if (!pathname) return false;
    if (pathname === href) return true;
    if (href === '/dashboard' || href === '/management') return false;
    return pathname.startsWith(href + '/');
  }

  return (
    <nav className="fixed bottom-0 left-0 z-50 flex w-full justify-around rounded-t-[1.5rem] border-t border-[rgba(169,180,185,0.15)] bg-[rgba(247,249,251,0.88)] px-4 py-3 pb-safe shadow-[0_-18px_50px_rgba(42,52,57,0.06)] backdrop-blur-xl md:hidden">
      {links.map((link) => {
        const isActive = isLinkActive(link.href);
        const Icon = iconMap[link.icon as keyof typeof iconMap];
        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch
            onTouchStart={() => router.prefetch(link.href)}
            onMouseEnter={() => router.prefetch(link.href)}
            className={`flex flex-col items-center justify-center ${
              isActive ? 'rounded-xl bg-white px-3 py-1 text-[#455f87] shadow-sm' : 'text-[#717c82]'
            }`}
          >
            <Icon size={20} />
            <span className="text-[10px] font-medium uppercase tracking-widest mt-1">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
