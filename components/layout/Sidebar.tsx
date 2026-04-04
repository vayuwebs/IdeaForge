"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Lightbulb, Users, Calendar, Settings, User, Shield, Banknote, CheckSquare, FileText, Mail } from 'lucide-react';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function Sidebar() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from('profiles').select('role').eq('id', user.id).single().then(({ data }) => {
          setIsAdmin(data?.role === 'admin');
        });
      }
    });
  }, []);

  const links = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/evaluate', label: 'Evaluate Idea', icon: Lightbulb },
    { href: '/ideas', label: 'My Ideas', icon: Users },
    { href: '/management/finance', label: 'Finance', icon: Banknote },
    { href: '/management/email', label: 'Email', icon: Mail },
    { href: '/management/tasks', label: 'Tasks', icon: CheckSquare },
    { href: '/management/notes', label: 'Notes', icon: FileText },
    { href: '/management/calendar', label: 'Calendar', icon: Calendar },
    { href: '/management', label: 'Command Centre', icon: Settings },
  ];

  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-screen w-[248px] flex-col bg-[#f0f4f7] px-5 py-6 text-[#2a3439] md:flex">
      <div className="mb-10 px-2">
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#455f87] to-[#39537a] text-white shadow-[0_18px_40px_rgba(69,95,135,0.15)]">
            <Lightbulb size={18} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1e3a5f]">IdeaForge</h1>
        </div>
        <p className="text-[11px] font-medium tracking-wide text-[#566166]">Decision Intelligence</p>
      </div>
      <nav className="flex-1 space-y-1.5">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname?.startsWith(link.href + '/'));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[0.875rem] font-medium transition-all ${
                isActive
                  ? 'bg-white text-[#1e3a5f] shadow-sm'
                  : 'text-[#566166] hover:bg-[#e1e9ee] hover:text-[#1e3a5f]'
              }`}
            >
              <link.icon size={20} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-1.5 border-t border-[rgba(169,180,185,0.15)] pt-6">
        <Link href="/management/staff" className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[0.875rem] font-medium transition-all ${
          pathname === '/management/staff' ? 'bg-white text-[#1e3a5f] shadow-sm' : 'text-[#566166] hover:bg-[#e1e9ee] hover:text-[#1e3a5f]'
        }`}>
          <User size={20} />
          <span>Staff</span>
        </Link>
        {isAdmin && (
          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-[0.875rem] font-medium text-[#566166] transition-colors hover:bg-[#e1e9ee] hover:text-[#1e3a5f]"
          >
            <Shield size={20} />
            <span>Admin Panel</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
