"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Banknote,
  Building2,
  Calendar,
  CheckSquare,
  FileText,
  Home,
  Lightbulb,
  Mail,
  Settings,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import type { AppRole } from '@/lib/access';
import { getSidebarLinks } from '@/components/layout/navigation';

const iconMap = {
  home: Home,
  building2: Building2,
  checkSquare: CheckSquare,
  calendar: Calendar,
  fileText: FileText,
  lightbulb: Lightbulb,
  sparkles: Sparkles,
  users: Users,
  banknote: Banknote,
  mail: Mail,
  settings: Settings,
  shield: Shield,
} as const;

export default function Sidebar() {
  const pathname = usePathname();
  const [role, setRole] = useState<AppRole>('member');
  const [workspaceName, setWorkspaceName] = useState('IdeaForge Workspace');

  useEffect(() => {
    async function loadAccess() {
      try {
        const res = await fetch('/api/access/context', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.access?.role) {
          setRole(data.access.role);
          if (data.access.workspace?.name) {
            setWorkspaceName(data.access.workspace.name);
          }
        }
      } catch (error) {
        console.error('Failed to load sidebar access context:', error);
      }
    }

    loadAccess();
  }, []);

  const links = getSidebarLinks(role);
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-screen w-[248px] flex-col bg-[#f0f4f7] px-5 py-6 text-[#2a3439] md:flex">
      <div className="mb-10 px-2">
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#455f87] to-[#39537a] text-white shadow-[0_18px_40px_rgba(69,95,135,0.15)]">
            <Lightbulb size={18} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1e3a5f]">IdeaForge</h1>
        </div>
        <p className="text-[11px] font-medium tracking-wide text-[#566166]">{workspaceName}</p>
        <p className="mt-2 inline-flex rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#455f87]">
          {roleLabel} View
        </p>
      </div>
      <nav className="flex-1 space-y-1.5">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname?.startsWith(link.href + '/'));
          const Icon = iconMap[link.icon as keyof typeof iconMap];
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
              <Icon size={20} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-[rgba(169,180,185,0.15)] px-4 pt-6">
        <p className="text-[11px] leading-5 text-[#566166]">
          Role-based workspaces are now enabled. Managers get team control, members get focused execution,
          and evaluation stays available as one core module.
        </p>
      </div>
    </aside>
  );
}
