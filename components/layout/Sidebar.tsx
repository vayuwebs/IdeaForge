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
      <nav className="flex-1 space-y-1">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname?.startsWith(link.href + '/'));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors font-medium ${
                isActive
                  ? 'text-white bg-white/15'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <link.icon size={20} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-1 pt-6 border-t border-white/10">
        <Link href="/management/staff" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors font-medium ${
          pathname === '/management/staff' ? 'text-white bg-white/15' : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`}>
          <User size={20} />
          <span>Staff</span>
        </Link>
        {isAdmin && (
          <Link
            href="/admin"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-indigo-300 hover:text-white hover:bg-indigo-500/20 transition-colors font-medium"
          >
            <Shield size={20} />
            <span>Admin Panel</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
