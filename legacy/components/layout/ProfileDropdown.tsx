"use client";

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { LogOut, User, Shield, ChevronDown, Building2, Loader2, CreditCard } from 'lucide-react';
import Link from 'next/link';
import type { AppRole } from '@/lib/access';

interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  email?: string;
}

export default function ProfileDropdown() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string>('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [accessRole, setAccessRole] = useState<AppRole>('member');
  const [workspaceName, setWorkspaceName] = useState('Personal Workspace');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      setEmail(user.email || '');

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileData) {
        setProfile({
          ...profileData,
          role: profileData.role || 'user',
        });
      } else {
        setProfile({
          id: user.id,
          full_name: user.user_metadata?.full_name || user.user_metadata?.name || null,
          avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
          role: 'user',
        });
      }
      setLoading(false);
    }

    loadProfile();

    async function loadAccess() {
      try {
        const res = await fetch('/api/access/context', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.access?.role) {
          setAccessRole(data.access.role);
        }
        if (data?.access?.workspace?.name) {
          setWorkspaceName(data.access.workspace.name);
        }
      } catch (error) {
        console.error('Failed to load profile access context:', error);
      }
    }

    loadAccess();
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : email?.[0]?.toUpperCase() || '?';
  const roleLabel = accessRole.charAt(0).toUpperCase() + accessRole.slice(1);
  const canAccessAdmin = accessRole === 'owner' || accessRole === 'admin';

  if (loading) {
    return <div className="h-9 w-9 animate-pulse rounded-full bg-[#e1e9ee]" />;
  }

  if (!profile) {
    return (
      <Link href="/login" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90">
        Sign In
      </Link>
    );
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="group flex items-center gap-2 rounded-full bg-white/70 p-1.5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)] backdrop-blur-sm transition-colors hover:bg-white"
        id="profile-dropdown-trigger"
      >
        {profile.avatar_url ? (
          <Image
            src={profile.avatar_url}
            alt={profile.full_name || 'Profile'}
            width={32}
            height={32}
            className="h-8 w-8 rounded-full object-cover ring-2 ring-[#e1e9ee] transition-all group-hover:ring-[#d5e3ff]"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#455f87] to-[#39537a] text-xs font-bold text-white ring-2 ring-[#e1e9ee] transition-all group-hover:ring-[#d5e3ff]">
            {initials}
          </div>
        )}
        <div className="hidden text-left lg:block">
          <p className="text-xs font-semibold leading-none text-[#2a3439]">{profile.full_name || 'User'}</p>
          <p className="mt-0.5 text-[10px] leading-none text-[#717c82]">{email}</p>
        </div>
        <ChevronDown size={14} className={`text-[#717c82] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="animate-in fade-in slide-in-from-top-2 absolute right-0 top-full z-[100] mt-2 w-64 overflow-hidden rounded-[1.25rem] bg-[#f7f9fb] shadow-[0_30px_60px_rgba(42,52,57,0.08)] ring-1 ring-[rgba(169,180,185,0.12)] duration-200">
          <div className="bg-[#f0f4f7] px-4 py-3">
            <div className="flex items-center gap-3">
              {profile.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#455f87] to-[#39537a] text-sm font-bold text-white">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#2a3439]">{profile.full_name || 'User'}</p>
                <p className="truncate text-xs text-[#566166]">{email}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#455f87]">
                <Shield size={10} /> {roleLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#566166]">
                <Building2 size={10} /> {workspaceName}
              </span>
            </div>
          </div>

          <div className="py-2">
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#2a3439] transition-colors hover:bg-white"
            >
              <User size={16} className="text-slate-400" />
              My Dashboard
            </Link>
            {canAccessAdmin && (
              <Link
                href="/billing"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#2a3439] transition-colors hover:bg-white"
              >
                <CreditCard size={16} className="text-slate-400" />
                Billing
              </Link>
            )}
            {canAccessAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#2a3439] transition-colors hover:bg-white"
              >
                <Shield size={16} className="text-indigo-500" />
                Admin Panel
              </Link>
            )}
          </div>

          <div className="border-t border-[rgba(169,180,185,0.12)] py-2">
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
            >
              {isSigningOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
              {isSigningOut ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
