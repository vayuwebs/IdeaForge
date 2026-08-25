"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Banknote,
  Building2,
  ChevronDown,
  Calendar,
  CheckSquare,
  FileText,
  Home,
  Loader2,
  Lightbulb,
  Mail,
  Plus,
  Settings,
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
} as const;

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<AppRole>('member');
  const [workspaceName, setWorkspaceName] = useState('IdeaForge Workspace');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string; role: string }>>([]);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [isSwitchingWorkspace, setIsSwitchingWorkspace] = useState(false);
  const [switchingWorkspaceId, setSwitchingWorkspaceId] = useState<string | null>(null);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);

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
        if (data?.workspaceState?.activeWorkspaceId) {
          setActiveWorkspaceId(data.workspaceState.activeWorkspaceId);
        }
        if (Array.isArray(data?.workspaceState?.workspaces)) {
          setWorkspaces(data.workspaceState.workspaces);
        }
      } catch (error) {
        console.error('Failed to load sidebar access context:', error);
      }
    }

    loadAccess();
  }, []);

  const links = getSidebarLinks(role);
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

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

  async function switchWorkspace(workspaceId: string, name: string) {
    if (!workspaceId || workspaceId === activeWorkspaceId || isSwitchingWorkspace) {
      setWorkspaceMenuOpen(false);
      return;
    }

    try {
      setIsSwitchingWorkspace(true);
      setSwitchingWorkspaceId(workspaceId);
      const res = await fetch('/api/workspaces/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      });

      if (!res.ok) {
        throw new Error('Failed to switch workspace');
      }

      setActiveWorkspaceId(workspaceId);
      setWorkspaceName(name);
      setWorkspaceMenuOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to switch workspace:', error);
    } finally {
      setIsSwitchingWorkspace(false);
      setSwitchingWorkspaceId(null);
    }
  }

  async function createWorkspace() {
    const name = newWorkspaceName.trim();
    if (!name || isCreatingWorkspace) return;

    try {
      setIsCreatingWorkspace(true);
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.workspace?.id) {
        throw new Error(data?.error || 'Failed to create workspace');
      }

      const nextWorkspace = {
        id: data.workspace.id,
        name: data.workspace.name,
        role: 'owner',
      };

      setWorkspaces((current) =>
        [...current.filter((workspace) => workspace.id !== nextWorkspace.id), nextWorkspace].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
      setActiveWorkspaceId(nextWorkspace.id);
      setWorkspaceName(nextWorkspace.name);
      setNewWorkspaceName('');
      setWorkspaceMenuOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to create workspace:', error);
    } finally {
      setIsCreatingWorkspace(false);
    }
  }

  return (
    <aside
      className="group no-scrollbar fixed left-0 top-0 z-50 hidden h-screen w-[72px] hover:w-[248px] overflow-y-auto overflow-x-hidden bg-[#f0f4f7] text-[#2a3439] md:flex md:flex-col transition-[width] duration-300 ease-in-out border-r border-slate-200"
    >
      <div className="flex w-[248px] flex-col py-6">
        <div className="mb-10 px-3">
          <div className="mb-2 flex items-center gap-3 pl-[3px]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#455f87] to-[#39537a] text-white shadow-[0_18px_40px_rgba(69,95,135,0.15)]">
              <Lightbulb size={18} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#1e3a5f] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">IdeaForge</h1>
          </div>
          <div className="relative mt-2 pl-[3px]">
            <button
              type="button"
              onClick={() => setWorkspaceMenuOpen((open) => !open)}
              className="flex w-[calc(100%-6px)] items-center justify-between rounded-xl bg-white px-3 py-2 text-left shadow-sm ring-1 ring-[rgba(169,180,185,0.12)] transition-colors hover:bg-[#f7f9fb]"
            >
              <div className="flex shrink-0 w-4 justify-center group-hover:hidden">
                <span className="text-[11px] font-bold text-[#455f87]">{workspaceName.charAt(0)}</span>
              </div>
              <span className="truncate text-[11px] font-medium tracking-wide text-[#566166] opacity-0 group-hover:opacity-100 hidden group-hover:block transition-opacity">{workspaceName}</span>
              <ChevronDown size={14} className={`text-[#566166] transition-transform opacity-0 group-hover:opacity-100 hidden group-hover:block ${workspaceMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {workspaceMenuOpen && (
              <div className="absolute left-[3px] right-[3px] top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_40px_rgba(42,52,57,0.12)]">
                {workspaces.length === 0 ? (
                  <div className="px-3 py-3 text-xs text-slate-500">No other workspaces available.</div>
                ) : (
                  workspaces.map((workspace) => {
                    const isCurrent = workspace.id === activeWorkspaceId;
                    return (
                      <button
                        key={workspace.id}
                        type="button"
                        onClick={() => switchWorkspace(workspace.id, workspace.name)}
                        disabled={isSwitchingWorkspace}
                        className={`flex w-full items-center justify-between px-3 py-3 text-left transition-colors ${
                          isCurrent ? 'bg-[#eef3f8] text-[#1e3a5f]' : 'text-[#566166] hover:bg-[#f7f9fb]'
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{workspace.name}</span>
                          <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">{workspace.role}</span>
                        </span>
                        {switchingWorkspaceId === workspace.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#455f87]" />
                        ) : isCurrent ? (
                          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#455f87]">Open</span>
                        ) : null}
                      </button>
                    );
                  })
                )}
                <div className="border-t border-slate-200 bg-[#f8fafc] px-3 py-3">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Create Workspace</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newWorkspaceName}
                      onChange={(event) => setNewWorkspaceName(event.target.value)}
                      placeholder="New workspace name"
                      className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-sm text-[#2a3439] ring-1 ring-[rgba(169,180,185,0.12)] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                    />
                    <button
                      type="button"
                      onClick={createWorkspace}
                      disabled={isCreatingWorkspace || !newWorkspaceName.trim()}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#455f87] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isCreatingWorkspace ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                      {isCreatingWorkspace ? 'Creating...' : 'Create'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          <p className="mt-3 ml-3 inline-flex rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#455f87] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            {roleLabel} View
          </p>
        </div>
        <nav className="flex-1 space-y-1.5 pb-4 px-3">
          {links.map((link) => {
            const isActive = isLinkActive(link.href);
            const Icon = iconMap[link.icon as keyof typeof iconMap];
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch
                onMouseEnter={() => router.prefetch(link.href)}
                className={`flex items-center rounded-xl p-3 text-[0.875rem] font-medium transition-all ${
                  isActive
                    ? 'bg-white text-[#1e3a5f] shadow-sm'
                    : 'text-[#566166] hover:bg-[#e1e9ee] hover:text-[#1e3a5f]'
                }`}
              >
                <div className="flex w-6 shrink-0 items-center justify-center">
                  <Icon size={20} />
                </div>
                <span className="ml-3 truncate opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

